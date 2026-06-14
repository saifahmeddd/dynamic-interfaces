/**
 * Render connector — Engineer + CTO data source
 *
 * Reads deployment and service health data from the Render API v1.
 * All functions use Promise.allSettled-safe patterns.
 *
 * Env vars:
 *   RENDER_API_KEY        — Render personal API key (required)
 *   RENDER_OWNER_ID       — Owner/team ID (tea-... or usr-...)
 *   RENDER_SERVICE_IDS    — Comma-separated list of service IDs to monitor
 */

import type {
  RenderDeploy,
  RenderDeployStatus,
  RenderServiceSummary,
  RenderInfraSnapshot,
  RenderServiceType,
} from "@/types";

const RENDER_API_BASE = "https://api.render.com/v1";

export function getRenderToken(): string | null {
  return process.env.RENDER_API_KEY ?? null;
}

export function getRenderOwner(): string | null {
  return process.env.RENDER_OWNER_ID ?? null;
}

export function getRenderServiceIds(): string[] {
  const raw = process.env.RENDER_SERVICE_IDS ?? "";
  return raw
    .split(",")
    .map((id) => id.trim())
    .filter((id) => id.length > 0);
}

// ─── API helpers ───────────────────────────────────────────────────────────────

async function renderFetch<T>(
  path: string,
  token: string
): Promise<T> {
  const res = await fetch(`${RENDER_API_BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    throw new Error(`Render API ${path} returned ${res.status}`);
  }

  return res.json() as Promise<T>;
}

// ─── Raw Render API response shapes ────────────────────────────────────────────

interface RenderServiceRaw {
  id: string;
  name: string;
  type: string;
  serviceDetails?: {
    url?: string;
    branch?: string;
  };
}

interface RenderDeployRaw {
  deploy: {
    id: string;
    status: string;
    trigger: string;
    createdAt: string;
    updatedAt: string;
    finishedAt?: string;
    commit?: {
      message?: string;
      id?: string;
    };
  };
}

// ─── Normalizers ───────────────────────────────────────────────────────────────

function normalizeDeployStatus(raw: string): RenderDeployStatus {
  const known: RenderDeployStatus[] = [
    "live",
    "build_in_progress",
    "update_in_progress",
    "deactivated",
    "build_failed",
    "update_failed",
    "canceled",
    "pre_deploy_in_progress",
    "pre_deploy_failed",
  ];
  return (known.includes(raw as RenderDeployStatus)
    ? raw
    : "live") as RenderDeployStatus;
}

function normalizeServiceType(raw: string): RenderServiceType {
  const known: RenderServiceType[] = [
    "web_service",
    "private_service",
    "background_worker",
    "static_site",
    "cron_job",
  ];
  return (known.includes(raw as RenderServiceType)
    ? raw
    : "web_service") as RenderServiceType;
}

function normalizeTrigger(
  raw: string
): RenderDeploy["trigger"] {
  const known: RenderDeploy["trigger"][] = [
    "api",
    "deploy_hook",
    "auto",
    "manual",
    "rollback",
    "other",
  ];
  return (known.includes(raw as RenderDeploy["trigger"])
    ? raw
    : "other") as RenderDeploy["trigger"];
}

// ─── Per-service fetchers ──────────────────────────────────────────────────────

async function fetchService(
  serviceId: string,
  token: string
): Promise<RenderServiceRaw> {
  // Render API v1 returns the service object directly (not wrapped in { service: ... })
  const raw = await renderFetch<RenderServiceRaw>(
    `/services/${serviceId}`,
    token
  );
  return raw;
}

async function fetchRecentDeploys(
  serviceId: string,
  token: string,
  limit = 5
): Promise<RenderDeploy[]> {
  const raw = await renderFetch<RenderDeployRaw[]>(
    `/services/${serviceId}/deploys?limit=${limit}`,
    token
  );

  // Render API v1 returns deploys as [{ deploy: {...} }] — each item has a deploy key
  // but guard defensively in case the shape is ever flat
  return raw.map((d) => {
    const dep = d.deploy ?? (d as unknown as RenderDeployRaw["deploy"]);
    return {
      id: dep.id,
      status: normalizeDeployStatus(dep.status),
      trigger: normalizeTrigger(dep.trigger),
      createdAt: dep.createdAt,
      updatedAt: dep.updatedAt,
      finishedAt: dep.finishedAt,
      commitMessage: dep.commit?.message,
      commitId: dep.commit?.id,
    };
  });
}

// ─── Public: per-service summary ──────────────────────────────────────────────

async function fetchServiceSummary(
  serviceId: string,
  token: string
): Promise<RenderServiceSummary> {
  const [serviceResult, deploysResult] = await Promise.allSettled([
    fetchService(serviceId, token),
    fetchRecentDeploys(serviceId, token, 5),
  ]);

  const svc =
    serviceResult.status === "fulfilled"
      ? serviceResult.value
      : ({ id: serviceId, name: serviceId, type: "web_service" } as RenderServiceRaw);

  const deploys =
    deploysResult.status === "fulfilled" ? deploysResult.value : [];

  const latestDeploy = deploys[0] as RenderDeploy | undefined;
  const recentFailures = deploys.filter(
    (d) => d.status === "build_failed" || d.status === "update_failed" || d.status === "pre_deploy_failed"
  ).length;

  return {
    id: svc.id,
    name: svc.name,
    type: normalizeServiceType(svc.type),
    status: latestDeploy?.status ?? "deactivated",
    serviceUrl: svc.serviceDetails?.url,
    branch: svc.serviceDetails?.branch,
    latestDeploy,
    recentFailures,
  };
}

// ─── Public: Engineer view — per-service detail ────────────────────────────────

export async function getEngineerRenderServices(
  token: string
): Promise<RenderServiceSummary[]> {
  const serviceIds = getRenderServiceIds();
  if (serviceIds.length === 0) return [];

  const results = await Promise.allSettled(
    serviceIds.map((id) => fetchServiceSummary(id, token))
  );

  return results
    .filter(
      (r): r is PromiseFulfilledResult<RenderServiceSummary> =>
        r.status === "fulfilled"
    )
    .map((r) => r.value);
}

// ─── Public: CTO view — infrastructure snapshot ───────────────────────────────

export async function getCTORenderSnapshot(
  token: string
): Promise<RenderInfraSnapshot> {
  const services = await getEngineerRenderServices(token);

  const liveStatuses: RenderDeployStatus[] = ["live"];
  const failedStatuses: RenderDeployStatus[] = [
    "build_failed",
    "update_failed",
    "pre_deploy_failed",
  ];
  const buildingStatuses: RenderDeployStatus[] = [
    "build_in_progress",
    "update_in_progress",
    "pre_deploy_in_progress",
  ];

  return {
    totalServices: services.length,
    liveCount: services.filter((s) => liveStatuses.includes(s.status)).length,
    failedCount: services.filter((s) => failedStatuses.includes(s.status)).length,
    buildingCount: services.filter((s) => buildingStatuses.includes(s.status)).length,
    deactivatedCount: services.filter((s) => s.status === "deactivated").length,
    services,
  };
}
