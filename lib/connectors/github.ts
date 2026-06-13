/**
 * GitHub connector — Engineer + CTO data source
 *
 * Uses @octokit/rest with a personal access token.
 * All functions use Promise.allSettled-safe patterns —
 * they throw on error so callers can handle via allSettled.
 *
 * Env vars:
 *   GITHUB_TOKEN    — personal access token (required)
 *   GITHUB_ORG      — org name for throughput + deployments
 *   GITHUB_USERNAME — username for assigned PRs + recent commits
 */

import { Octokit } from "@octokit/rest";
import type {
  PRItem,
  CommitItem,
  DeploymentItem,
  ThroughputDataPoint,
} from "@/types";

export function getGitHubToken(): string | null {
  return process.env.GITHUB_TOKEN ?? null;
}

function makeClient(token: string): Octokit {
  return new Octokit({ auth: token });
}

// ─── PR helpers ────────────────────────────────────────────────────────────────

function ciStatusFromConclusion(
  conclusion: string | null | undefined
): PRItem["ciStatus"] {
  if (conclusion === "success") return "passing";
  if (conclusion === "failure" || conclusion === "timed_out") return "failing";
  return "pending";
}

function prStatusFromDraft(isDraft: boolean, reviewRequested: boolean): PRItem["status"] {
  if (isDraft) return "draft";
  if (reviewRequested) return "review_requested";
  return "open";
}

// ─── Public functions ──────────────────────────────────────────────────────────

/**
 * PRs assigned to the configured username across all org repos.
 * Falls back to authenticated user's PRs if GITHUB_USERNAME not set.
 */
export async function getAssignedPRs(token: string): Promise<PRItem[]> {
  const octokit = makeClient(token);
  const username = process.env.GITHUB_USERNAME;
  const org = process.env.GITHUB_ORG;

  const q = username
    ? `is:pr is:open assignee:${username}${org ? ` org:${org}` : ""}`
    : `is:pr is:open assignee:@me${org ? ` org:${org}` : ""}`;

  const { data } = await octokit.rest.search.issuesAndPullRequests({
    q,
    per_page: 20,
    sort: "updated",
  });

  return data.items.map((item) => {
    const repoParts = item.repository_url.split("/");
    const repo = repoParts.slice(-2).join("/");
    return {
      id: String(item.id),
      title: item.title,
      repo,
      status: prStatusFromDraft(
        (item as { draft?: boolean }).draft ?? false,
        false
      ),
      ciStatus: "pending",
      createdAt: item.created_at,
      url: item.html_url,
    };
  });
}

/**
 * PRs where the authenticated user has been requested as a reviewer.
 */
export async function getReviewRequestedPRs(token: string): Promise<PRItem[]> {
  const octokit = makeClient(token);
  const username = process.env.GITHUB_USERNAME;
  const org = process.env.GITHUB_ORG;

  const q = username
    ? `is:pr is:open review-requested:${username}${org ? ` org:${org}` : ""}`
    : `is:pr is:open review-requested:@me${org ? ` org:${org}` : ""}`;

  const { data } = await octokit.rest.search.issuesAndPullRequests({
    q,
    per_page: 20,
    sort: "updated",
  });

  return data.items.map((item) => {
    const repoParts = item.repository_url.split("/");
    const repo = repoParts.slice(-2).join("/");
    return {
      id: String(item.id),
      title: item.title,
      repo,
      status: "review_requested" as const,
      ciStatus: "pending" as const,
      createdAt: item.created_at,
      url: item.html_url,
    };
  });
}

/**
 * Weekly merged PR count for the org over the last 8 weeks.
 * Used by ThroughputChart.
 */
export async function getOrgThroughput(token: string): Promise<ThroughputDataPoint[]> {
  const octokit = makeClient(token);
  const org = process.env.GITHUB_ORG;

  if (!org) {
    // Return placeholder weekly data if no org configured
    return Array.from({ length: 8 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (7 - i) * 7);
      return {
        week: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        merged: 0,
      };
    });
  }

  // Search merged PRs in the last 8 weeks per week
  const weeks: ThroughputDataPoint[] = [];
  for (let i = 7; i >= 0; i--) {
    const to = new Date();
    to.setDate(to.getDate() - i * 7);
    const from = new Date(to);
    from.setDate(from.getDate() - 7);

    const fromStr = from.toISOString().split("T")[0];
    const toStr = to.toISOString().split("T")[0];

    try {
      const { data } = await octokit.rest.search.issuesAndPullRequests({
        q: `is:pr is:merged org:${org} merged:${fromStr}..${toStr}`,
        per_page: 1,
      });
      weeks.push({
        week: from.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        merged: data.total_count,
      });
    } catch {
      weeks.push({
        week: from.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        merged: 0,
      });
    }
  }

  return weeks;
}

/**
 * Recent commits by the configured user across org repos.
 * Used by RecentCommitsPanel.
 */
export async function getRecentCommits(token: string): Promise<CommitItem[]> {
  const octokit = makeClient(token);
  const username = process.env.GITHUB_USERNAME;
  const org = process.env.GITHUB_ORG;

  if (!username) return [];

  const q = `author:${username}${org ? ` org:${org}` : ""} sort:author-date`;

  const { data } = await octokit.rest.search.commits({
    q,
    per_page: 15,
    sort: "author-date",
    order: "desc",
  });

  return data.items.map((item) => {
    const repoParts = (item.repository as { full_name: string }).full_name ?? "";
    return {
      sha: item.sha.slice(0, 7),
      message: item.commit.message.split("\n")[0],
      repo: repoParts,
      branch: "main",
      authoredAt: item.commit.author?.date ?? new Date().toISOString(),
    };
  });
}

/**
 * Recent deployments from the org's repos.
 * Used by DeploymentStatusPanel.
 */
export async function getRecentDeployments(token: string): Promise<DeploymentItem[]> {
  const octokit = makeClient(token);
  const org = process.env.GITHUB_ORG;

  if (!org) return [];

  // List repos in the org, then get deployments from the top ones
  const { data: repos } = await octokit.rest.repos.listForOrg({
    org,
    sort: "pushed",
    per_page: 5,
  });

  const deploymentResults = await Promise.allSettled(
    repos.map(async (repo) => {
      const { data: deployments } = await octokit.rest.repos.listDeployments({
        owner: org,
        repo: repo.name,
        per_page: 3,
      });

      const items: DeploymentItem[] = [];
      for (const dep of deployments) {
        const { data: statuses } = await octokit.rest.repos.listDeploymentStatuses({
          owner: org,
          repo: repo.name,
          deployment_id: dep.id,
          per_page: 1,
        });
        const latest = statuses[0];
        const rawState = latest?.state ?? "pending";

        let status: DeploymentItem["status"];
        if (rawState === "success") status = "success";
        else if (rawState === "failure" || rawState === "error") status = "failed";
        else if (rawState === "in_progress" || rawState === "queued") status = "in_progress";
        else status = "cancelled";

        const env = dep.environment.toLowerCase();
        let environment: DeploymentItem["environment"] = "preview";
        if (env.includes("prod")) environment = "production";
        else if (env.includes("stag")) environment = "staging";

        items.push({
          id: String(dep.id),
          environment,
          status,
          service: repo.name,
          branch: dep.ref,
          deployedAt: dep.created_at,
          triggeredBy: (dep.creator as { login: string } | null)?.login ?? "unknown",
        });
      }
      return items;
    })
  );

  const all: DeploymentItem[] = [];
  for (const r of deploymentResults) {
    if (r.status === "fulfilled") all.push(...r.value);
  }
  return all.sort(
    (a, b) => new Date(b.deployedAt).getTime() - new Date(a.deployedAt).getTime()
  ).slice(0, 10);
}

// ─── CI status enrichment (best-effort) ───────────────────────────────────────

/**
 * Given a list of PRItems, attempts to enrich with CI status.
 * Silently skips on failure — CI status is non-blocking.
 */
export async function enrichPRsWithCIStatus(
  prs: PRItem[],
  token: string
): Promise<PRItem[]> {
  const octokit = makeClient(token);
  const org = process.env.GITHUB_ORG;
  if (!org || prs.length === 0) return prs;

  const enriched = await Promise.allSettled(
    prs.map(async (pr) => {
      try {
        const [owner, repo] = pr.repo.split("/");
        const { data: checkRuns } = await octokit.rest.checks.listForRef({
          owner,
          repo,
          ref: "HEAD",
          per_page: 1,
        });
        const conclusion = checkRuns.check_runs[0]?.conclusion ?? null;
        return { ...pr, ciStatus: ciStatusFromConclusion(conclusion) };
      } catch {
        return pr;
      }
    })
  );

  return enriched.map((r, i) => (r.status === "fulfilled" ? r.value : prs[i]));
}
