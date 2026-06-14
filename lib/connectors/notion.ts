/**
 * Notion Connector — CTO data source
 *
 * Reads from the "Engineering Docs" database via Notion API v5.
 * Uses dataSources.query (the v5 SDK query method) with the data_source_id.
 *
 * Auth: NOTION_API_KEY env var (internal integration token).
 * No OAuth flow — the integration is connected at the workspace level.
 *
 * Data source ID: 37f62d3a-fd1b-8063-b223-000b4a825e8c
 * (distinct from the database/page ID in the browser URL)
 */

import { Client } from "@notionhq/client";
import type { NotionDoc, NotionOKR, NotionDocType } from "@/types";

const DATA_SOURCE_ID =
  process.env.NOTION_DATA_SOURCE_ID ?? "37f62d3a-fd1b-8063-b223-000b4a825e8c";

const DOC_TYPES: Set<string> = new Set(["ADR", "RFC", "OKR", "Meeting Notes"]);

function makeClient(token: string): Client {
  return new Client({ auth: token });
}

function resolveToken(accessToken?: string | null): string | null {
  return accessToken ?? process.env.NOTION_API_KEY ?? null;
}

// ─── Internal page shape returned by dataSources.query ────────────────────────

interface NotionPageProperty {
  type: string;
  title?: Array<{ plain_text: string }>;
  rich_text?: Array<{ plain_text: string }>;
  select?: { name: string } | null;
  number?: number | null;
}

interface NotionPageResult {
  object: string;
  id: string;
  last_edited_time: string;
  url: string;
  properties?: Record<string, NotionPageProperty>;
}

function extractTitle(page: NotionPageResult): string {
  const nameProp = page.properties?.["Name"];
  if (nameProp?.type === "title" && nameProp.title?.length) {
    return nameProp.title[0].plain_text;
  }
  return "Untitled";
}

function extractSelect(page: NotionPageResult, key: string): string {
  const prop = page.properties?.[key];
  if (prop?.type === "select" && prop.select) {
    return prop.select.name;
  }
  return "";
}

function extractRichText(page: NotionPageResult, key: string): string {
  const prop = page.properties?.[key];
  if (prop?.type === "rich_text" && prop.rich_text?.length) {
    return prop.rich_text[0].plain_text;
  }
  return "";
}

function extractNumber(page: NotionPageResult, key: string): number {
  const prop = page.properties?.[key];
  if (prop?.type === "number" && typeof prop.number === "number") {
    return prop.number;
  }
  return 0;
}

// ─── Public connector functions ────────────────────────────────────────────────

/**
 * Returns the 10 most recently edited pages from the Engineering Docs database.
 * Sorted by last_edited_time descending (Notion returns this order by default).
 */
export async function getEngineeringDocs(
  accessToken?: string | null
): Promise<NotionDoc[]> {
  const token = resolveToken(accessToken);
  if (!token) return [];

  try {
    const notion = makeClient(token);
    const response = await notion.dataSources.query({
      data_source_id: DATA_SOURCE_ID,
      page_size: 10,
      sorts: [{ timestamp: "last_edited_time", direction: "descending" }],
    });

    const results = (response.results ?? []) as NotionPageResult[];

    return results
      .filter((p) => p.object === "page" || p.object === "data_source_item")
      .map((p) => {
        const rawType = extractSelect(p, "Type");
        return {
          id: p.id,
          title: extractTitle(p),
          author: extractRichText(p, "Author"),
          type: DOC_TYPES.has(rawType) ? (rawType as NotionDocType) : rawType,
          lastEdited: p.last_edited_time,
          url: p.url,
          status: extractSelect(p, "Status"),
        };
      });
  } catch {
    return [];
  }
}

/**
 * Returns OKR pages from the Engineering Docs database.
 * Filters by Type = "OKR". Returns empty array if Type property is absent.
 */
export async function getOKRs(
  accessToken?: string | null
): Promise<NotionOKR[]> {
  const token = resolveToken(accessToken);
  if (!token) return [];

  try {
    const notion = makeClient(token);
    const response = await notion.dataSources.query({
      data_source_id: DATA_SOURCE_ID,
      page_size: 20,
      filter: {
        property: "Type",
        select: { equals: "OKR" },
      },
      sorts: [{ timestamp: "last_edited_time", direction: "descending" }],
    });

    const results = (response.results ?? []) as NotionPageResult[];

    return results
      .filter((p) => p.object === "page" || p.object === "data_source_item")
      .map((p) => ({
        id: p.id,
        title: extractTitle(p),
        status: extractSelect(p, "Status"),
        progress: Math.min(100, Math.max(0, extractNumber(p, "Progress"))),
        lastEdited: p.last_edited_time,
        url: p.url,
      }));
  } catch {
    return [];
  }
}

/**
 * Resolves the Notion API token from env vars.
 */
export function getNotionToken(): string | null {
  return process.env.NOTION_API_KEY ?? null;
}
