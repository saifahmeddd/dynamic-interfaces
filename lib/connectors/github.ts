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
  PRMetrics,
  EngineerCycleTime,
  FailingTest,
  MentionItem,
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
          url: `https://github.com/${org}/${repo.name}/deployments/${dep.id}`,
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

// ─── New: PR review metrics for CodeReviewMetrics primitive ───────────────────

/**
 * PR review metrics for the current user: avg time to first review,
 * avg time to merge, and approval rate.
 * Used by CodeReviewMetrics primitive (Engineer).
 */
export async function getPRMetrics(token: string): Promise<PRMetrics> {
  const octokit = makeClient(token);
  const username = process.env.GITHUB_USERNAME;
  const org = process.env.GITHUB_ORG;

  if (!username) {
    return { avgTimeToFirstReview: 0, avgTimeToMerge: 0, approvalRate: 0, totalReviewed: 0 };
  }

  const q = `is:pr is:merged author:${username}${org ? ` org:${org}` : ""} created:>${new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]}`;

  const { data } = await octokit.rest.search.issuesAndPullRequests({
    q,
    per_page: 30,
    sort: "updated",
  });

  if (data.items.length === 0) {
    return { avgTimeToFirstReview: 0, avgTimeToMerge: 0, approvalRate: 0, totalReviewed: 0 };
  }

  let totalFirstReviewHours = 0;
  let totalMergeHours = 0;
  let approvedCount = 0;
  let counted = 0;

  for (const item of data.items.slice(0, 15)) {
    try {
      const created = new Date(item.created_at).getTime();
      const closed = item.closed_at ? new Date(item.closed_at).getTime() : Date.now();
      const mergeHours = (closed - created) / (1000 * 60 * 60);

      const repoParts = item.repository_url.split("/");
      const [owner, repo] = [repoParts[repoParts.length - 2], repoParts[repoParts.length - 1]];
      const prNumber = parseInt(item.url.split("/").pop() ?? "0", 10);

      if (!prNumber || !owner || !repo) continue;

      const { data: reviews } = await octokit.rest.pulls.listReviews({
        owner, repo,
        pull_number: prNumber,
        per_page: 10,
      });

      const firstReview = reviews.find((r) => r.submitted_at);
      const firstReviewHours = firstReview
        ? (new Date(firstReview.submitted_at ?? "").getTime() - created) / (1000 * 60 * 60)
        : mergeHours;

      const approved = reviews.some((r) => r.state === "APPROVED");

      totalFirstReviewHours += Math.max(0, firstReviewHours);
      totalMergeHours += Math.max(0, mergeHours);
      if (approved) approvedCount++;
      counted++;
    } catch {
      // skip this PR on error
    }
  }

  if (counted === 0) {
    return { avgTimeToFirstReview: 0, avgTimeToMerge: 0, approvalRate: 0, totalReviewed: data.items.length };
  }

  return {
    avgTimeToFirstReview: totalFirstReviewHours / counted,
    avgTimeToMerge: totalMergeHours / counted,
    approvalRate: (approvedCount / counted) * 100,
    totalReviewed: data.items.length,
  };
}

// ─── New: Failing CI check runs for FailingTestsPanel ─────────────────────────

/**
 * Returns check runs with conclusion "failure" across the org's most active repos.
 * Used by FailingTestsPanel primitive (Engineer).
 */
export async function getFailingTests(token: string): Promise<import("@/types").FailingTest[]> {
  const octokit = makeClient(token);
  const org = process.env.GITHUB_ORG;

  if (!org) return [];

  try {
    const { data: repos } = await octokit.rest.repos.listForOrg({
      org,
      sort: "pushed",
      per_page: 8,
    });

    const checkResults = await Promise.allSettled(
      repos.map(async (repo) => {
        try {
          const { data: commits } = await octokit.rest.repos.listCommits({
            owner: org,
            repo: repo.name,
            per_page: 1,
          });
          if (!commits[0]) return [];

          const { data: checkRuns } = await octokit.rest.checks.listForRef({
            owner: org,
            repo: repo.name,
            ref: commits[0].sha,
            filter: "latest",
            per_page: 20,
          });

          return checkRuns.check_runs
            .filter((run) => run.conclusion === "failure")
            .map((run) => ({
              id: String(run.id),
              name: run.name,
              repo: `${org}/${repo.name}`,
              branch: commits[0].commit.message.split("\n")[0].slice(0, 60),
              failedAt: run.completed_at ?? run.started_at ?? new Date().toISOString(),
              url: run.html_url ?? undefined,
            }));
        } catch {
          return [];
        }
      })
    );

    const all: import("@/types").FailingTest[] = [];
    for (const r of checkResults) {
      if (r.status === "fulfilled") all.push(...r.value);
    }
    return all.slice(0, 20);
  } catch {
    return [];
  }
}

// ─── New: Mentions and review requests for MentionsCommentsPanel ───────────────

/**
 * Returns unread GitHub notifications where the user was mentioned or
 * requested as a reviewer.
 * Used by MentionsCommentsPanel primitive (Engineer).
 */
export async function getMentionsAndComments(token: string): Promise<import("@/types").MentionItem[]> {
  const octokit = makeClient(token);

  try {
    const { data: notifications } = await octokit.rest.activity.listNotificationsForAuthenticatedUser({
      all: false,
      participating: true,
      per_page: 30,
    });

    return notifications
      .filter((n) => n.reason === "mention" || n.reason === "review_requested")
      .map((n) => {
        const reason = n.reason as string;
        const type: import("@/types").MentionItem["type"] =
          reason === "review_requested" ? "review"
          : n.subject.type === "PullRequest" ? "pr_comment"
          : "issue_comment";

        return {
          id: n.id,
          body: n.subject.title,
          author: "",
          repo: n.repository.full_name,
          url: n.subject.url.replace("api.github.com/repos", "github.com").replace("/pulls/", "/pull/"),
          createdAt: n.updated_at,
          type,
        };
      });
  } catch {
    return [];
  }
}

// ─── New: Per-engineer PR cycle time for TeamPRCycleTime primitive ────────────

/**
 * Average PR open-to-merge time per engineer across the org.
 * Used by TeamPRCycleTime primitive (CTO).
 */
export async function getTeamPRCycleTime(token: string): Promise<EngineerCycleTime[]> {
  const octokit = makeClient(token);
  const org = process.env.GITHUB_ORG;

  if (!org) return [];

  const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  const q = `is:pr is:merged org:${org} merged:>${since}`;

  const { data } = await octokit.rest.search.issuesAndPullRequests({
    q,
    per_page: 50,
    sort: "updated",
  });

  const authorMap = new Map<string, { totalHours: number; count: number }>();

  for (const item of data.items) {
    const author = (item.user as { login: string } | null)?.login;
    if (!author) continue;
    if (!item.closed_at) continue;

    const created = new Date(item.created_at).getTime();
    const closed = new Date(item.closed_at).getTime();
    const hours = (closed - created) / (1000 * 60 * 60);

    if (!authorMap.has(author)) {
      authorMap.set(author, { totalHours: 0, count: 0 });
    }
    const entry = authorMap.get(author)!;
    entry.totalHours += hours;
    entry.count++;
  }

  return Array.from(authorMap.entries())
    .map(([name, { totalHours, count }]) => ({
      name,
      avgCycleHours: count > 0 ? totalHours / count : 0,
      prCount: count,
    }))
    .sort((a, b) => b.avgCycleHours - a.avgCycleHours)
    .slice(0, 10);
}
