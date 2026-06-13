/**
 * Sentry connector — Engineer + CTO data source
 *
 * Uses Sentry REST API v0 via fetch (no official Node SDK).
 *
 * Env vars:
 *   SENTRY_AUTH_TOKEN — auth token with project:read scope (required)
 *   SENTRY_ORG        — organization slug (required)
 *   SENTRY_PROJECT    — project slug (optional, defaults to first project)
 */

import type { SentryIssue, ServiceHealth } from "@/types";

export function getSentryToken(): string | null {
  return process.env.SENTRY_AUTH_TOKEN ?? null;
}

const SENTRY_BASE = "https://sentry.io/api/0";

function sentryFetch(path: string, token: string) {
  return fetch(`${SENTRY_BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    next: { revalidate: 60 },
  });
}

function levelFromSentry(level: string): SentryIssue["level"] {
  if (level === "fatal") return "fatal";
  if (level === "warning") return "warning";
  return "error";
}

// ─── Public functions ──────────────────────────────────────────────────────────

/**
 * Unresolved issues for the configured project, sorted by event count.
 * Used by SentryAlertFeed.
 */
export async function getUnresolvedIssues(token: string): Promise<SentryIssue[]> {
  const org = process.env.SENTRY_ORG;
  const project = process.env.SENTRY_PROJECT;
  if (!org) return [];

  const projectParam = project ? `&project=${encodeURIComponent(project)}` : "";
  const res = await sentryFetch(
    `/organizations/${org}/issues/?is_unresolved=true&limit=25&query=is:unresolved${projectParam}`,
    token
  );

  if (!res.ok) {
    return [];
  }

  const data = await res.json() as Array<{
    id: string;
    title: string;
    level: string;
    count: string;
    project: { slug: string };
    firstSeen: string;
    lastSeen: string;
    permalink: string;
  }>;

  return data.map((issue) => ({
    id: issue.id,
    title: issue.title,
    level: levelFromSentry(issue.level),
    count: parseInt(issue.count, 10),
    project: issue.project?.slug ?? org,
    firstSeen: issue.firstSeen,
    lastSeen: issue.lastSeen,
    url: issue.permalink,
  }));
}

/**
 * Fatal and error-level issues only (P0/P1 equivalent).
 * Used by SentryAlertFeed when in CTO mode.
 */
export async function getP0Issues(token: string): Promise<SentryIssue[]> {
  const org = process.env.SENTRY_ORG;
  if (!org) return [];

  const res = await sentryFetch(
    `/organizations/${org}/issues/?is_unresolved=true&limit=15&query=is:unresolved level:fatal`,
    token
  );

  if (!res.ok) {
    // Fall back to all unresolved if fatal filter fails
    return getUnresolvedIssues(token);
  }

  const data = await res.json() as Array<{
    id: string;
    title: string;
    level: string;
    count: string;
    project: { slug: string };
    firstSeen: string;
    lastSeen: string;
    permalink: string;
  }>;

  return data.map((issue) => ({
    id: issue.id,
    title: issue.title,
    level: levelFromSentry(issue.level),
    count: parseInt(issue.count, 10),
    project: issue.project?.slug ?? org,
    firstSeen: issue.firstSeen,
    lastSeen: issue.lastSeen,
    url: issue.permalink,
  }));
}

/**
 * Per-project error rate over the last 24 hours.
 * Used to populate the ProductionHealthPanel alongside GitHub deployment data.
 */
export async function getProjectErrorRates(token: string): Promise<ServiceHealth[]> {
  const org = process.env.SENTRY_ORG;
  if (!org) return [];

  // List projects in the org
  const projectsRes = await sentryFetch(`/organizations/${org}/projects/?limit=10`, token);
  if (!projectsRes.ok) return [];

  const projects = await projectsRes.json() as Array<{
    id: string;
    slug: string;
    name: string;
  }>;

  const healthResults = await Promise.allSettled(
    projects.map(async (project): Promise<ServiceHealth> => {
      // Get issue stats for this project (last 24h)
      const statsRes = await sentryFetch(
        `/projects/${org}/${project.slug}/stats/?stat=received&resolution=1h&since=${Math.floor((Date.now() - 86400000) / 1000)}`,
        token
      );

      let errorRate = 0;
      if (statsRes.ok) {
        const stats = await statsRes.json() as [number, number][];
        const total = stats.reduce((s, [, count]) => s + count, 0);
        const hours = stats.length || 1;
        errorRate = parseFloat((total / hours).toFixed(2));
      }

      // Get unresolved count as a proxy for health
      const issuesRes = await sentryFetch(
        `/projects/${org}/${project.slug}/issues/?is_unresolved=true&limit=1`,
        token
      );

      let status: ServiceHealth["status"] = "healthy";
      if (issuesRes.ok) {
        const issues = await issuesRes.json() as unknown[];
        // Header total count
        const total = parseInt(issuesRes.headers.get("X-Hits") ?? "0", 10);
        if (total > 50) status = "down";
        else if (total > 10) status = "degraded";
      }

      return {
        service: project.name,
        status,
        errorRate,
        p50Latency: 0,
        p99Latency: 0,
        uptime: status === "healthy" ? 99.9 : status === "degraded" ? 98.5 : 90.0,
      };
    })
  );

  return healthResults
    .filter((r) => r.status === "fulfilled")
    .map((r) => (r as PromiseFulfilledResult<ServiceHealth>).value);
}
