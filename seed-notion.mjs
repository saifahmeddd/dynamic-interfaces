/**
 * seed-notion.mjs
 * 
 * Seeds your Notion database with realistic engineering data
 * for the Dynamic UI Dashboard project.
 * 
 * Usage:
 *   node seed-notion.mjs
 * 
 * Requirements:
 *   npm install @notionhq/client dotenv
 *   NOTION_API_KEY and NOTION_DATABASE_ID must be in .env.local
 */

import { Client } from "@notionhq/client";
import { config } from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: join(__dirname, ".env.local") });

const notion = new Client({ auth: process.env.NOTION_API_KEY });
const DATABASE_ID = process.env.NOTION_DATABASE_ID;

if (!process.env.NOTION_API_KEY || !DATABASE_ID) {
  console.error("Missing NOTION_API_KEY or NOTION_DATABASE_ID in .env.local");
  process.exit(1);
}

// ─── Seed Data ────────────────────────────────────────────────────────────────

const ENGINEERING_DOCS = [
  {
    title: "ADR-001: Adopt LangGraph for Agent Orchestration",
    type: "ADR",
    author: "Saif Ahmed",
    status: "On Track",
    progress: null,
    body: `Context\nWe need a stateful agent orchestration framework that supports multi-node graphs with conditional edges.\n\nDecision\nAdopt LangGraph.js for all agent orchestration in the project.\n\nConsequences\n- Clean separation of agent nodes\n- Built-in state management between nodes\n- Easy to add new nodes without breaking existing flow`,
  },
  {
    title: "ADR-002: Text-to-Hydration over Code Generation",
    type: "ADR",
    author: "Saif Ahmed",
    status: "On Track",
    progress: null,
    body: `Context\nThe agent needs to produce UI without writing JSX or HTML.\n\nDecision\nAgent outputs a JSON LayoutSpec referencing pre-built primitives. The frontend hydrates components from the registry.\n\nConsequences\n- UI is always production-quality\n- Agent cannot produce broken markup\n- Primitives registry is the contract between agent and UI`,
  },
  {
    title: "ADR-003: NVIDIA NIM for LLM Inference",
    type: "ADR",
    author: "Mira",
    status: "On Track",
    progress: null,
    body: `Context\nWe need a free LLM API for hackathon development without rate limit issues.\n\nDecision\nUse NVIDIA NIM endpoints. DeepSeek V4 Pro for layout planning, Nemotron 3 Ultra for role profiling.\n\nConsequences\n- No API costs during development\n- Two specialized models per task\n- OpenAI-compatible API simplifies integration`,
  },
  {
    title: "ADR-004: Supabase for Internal Data Persistence",
    type: "ADR",
    author: "Saif Ahmed",
    status: "On Track",
    progress: null,
    body: `Context\nUsers need to create and edit tasks inside the dashboard. This data must persist.\n\nDecision\nUse Supabase PostgreSQL for all internal platform data. External connector data remains API-fetched.\n\nConsequences\n- Real-time updates via Supabase subscriptions\n- Clean separation between internal and external data\n- Free tier sufficient for hackathon scale`,
  },
  {
    title: "ADR-005: AG-UI Protocol for Agent-to-UI Streaming",
    type: "ADR",
    author: "Mira",
    status: "On Track",
    progress: null,
    body: `Context\nThe UI needs to assemble visibly in real time as the agent makes decisions.\n\nDecision\nImplement AG-UI event stream over SSE. Events: AGENT_THINKING, TOOL_CALL_START, TOOL_CALL_END, RUN_FINISHED.\n\nConsequences\n- UI assembles slot by slot in front of the user\n- Each slot shows skeleton immediately on TOOL_CALL_START\n- Data hydrates on TOOL_CALL_END\n- Assembly animation is the core demo moment`,
  },
  {
    title: "RFC-001: Multi-user Connector Architecture via MCP",
    type: "RFC",
    author: "Saif Ahmed",
    status: "At Risk",
    progress: null,
    body: `Problem\nCurrent connector layer uses a single API key, meaning all users see the same person's data.\n\nProposed Solution\nMigrate connector layer to MCP. Each user connects their own accounts via OAuth through an MCP server.\n\nStatus\nConnector layer is MCP-ready via userContext pattern. Full MCP migration planned post-hackathon.`,
  },
  {
    title: "RFC-002: Prompt-based Layout Customization",
    type: "RFC",
    author: "Mira",
    status: "On Track",
    progress: null,
    body: `Problem\nUsers may want to adjust their dashboard beyond what the agent decides.\n\nProposed Solution\nAllow users to type natural language prompts into the dashboard. The agent re-assembles the layout based on the prompt plus current context signals.\n\nImplementation\nPromptBar component at bottom of dashboard. Same /api/agent route accepts optional userPrompt field. Assembly animation re-runs on every prompt submission.`,
  },
  {
    title: "OKR Q3: Ship Dynamic UI Dashboard at Hackathon",
    type: "OKR",
    author: "Saif Ahmed",
    status: "On Track",
    progress: 72,
    body: `Objective\nDeliver a production-quality dynamic UI dashboard demo at the hackathon.\n\nKey Results\n- KR1: All 16 primitives built and registered (100%)\n- KR2: Agent assembles correct layouts for Engineer and CTO roles (90%)\n- KR3: Prompt-based re-assembly works end to end (60%)\n- KR4: Three live connectors returning real data (40%)\n- KR5: Notion and Vercel connectors integrated (30%)`,
  },
  {
    title: "OKR Q3: Establish Clean Codebase Standards",
    type: "OKR",
    author: "Mira",
    status: "On Track",
    progress: 85,
    body: `Objective\nMaintain a production-grade codebase throughout the hackathon build.\n\nKey Results\n- KR1: Zero TypeScript errors at all times (100%)\n- KR2: No any types in the codebase (100%)\n- KR3: All components handle loading, error, empty states (80%)\n- KR4: CLAUDE.md kept up to date with all decisions (90%)\n- KR5: Clean git history with descriptive commits (75%)`,
  },
  {
    title: "OKR Q3: Connector Coverage for Both Roles",
    type: "OKR",
    author: "Saif Ahmed",
    status: "At Risk",
    progress: 45,
    body: `Objective\nHave all connectors returning real data for Engineer and CTO roles before the demo.\n\nKey Results\n- KR1: GitHub connector live for Engineer PRs and CI (70%)\n- KR2: Linear connector live for issues and velocity (50%)\n- KR3: Sentry connector live for error feeds (40%)\n- KR4: Vercel connector live for deployments (30%)\n- KR5: Notion connector live for CTO docs and OKRs (20%)`,
  },
  {
    title: "OKR Q4: Multi-user Production Architecture",
    type: "OKR",
    author: "Saif Ahmed",
    status: "Off Track",
    progress: 10,
    body: `Objective\nMigrate from single API key to full MCP-based multi-user architecture post-hackathon.\n\nKey Results\n- KR1: MCP server set up for Linear OAuth (0%)\n- KR2: MCP server set up for GitHub OAuth (0%)\n- KR3: User token storage in Supabase (0%)\n- KR4: Full multi-user demo with two separate accounts (10%)\n- KR5: Designer and PM roles added with their own connectors (20%)`,
  },
  {
    title: "Meeting: Hackathon Kickoff and Architecture Review",
    type: "Meeting Notes",
    author: "Saif Ahmed",
    status: "On Track",
    progress: null,
    body: `Attendees\nSaif Ahmed, Mira\n\nDecisions Made\n- Two roles for hackathon: Engineer and CTO only\n- Three connectors: GitHub, Linear, Sentry\n- No auth: role via URL param\n- Stack: Next.js 15, TypeScript, ShadCN, LangGraph, NVIDIA NIM\n- Supabase for internal data\n\nAction Items\n- Saif: Agent layer, connectors, API route\n- Mira: Shell, primitives, Zustand store, useAgentStream`,
  },
  {
    title: "Meeting: Phase 2 Review — All 16 Primitives Complete",
    type: "Meeting Notes",
    author: "Mira",
    status: "On Track",
    progress: null,
    body: `Attendees\nSaif Ahmed, Mira\n\nStatus\nAll 16 primitives built and TypeScript clean. Registry audit complete.\n\nNew Primitives Added\n- RecentCommitsPanel (Engineer)\n- DeploymentStatusPanel (Engineer)\n- ProductionHealthPanel (CTO)\n- SprintCompletionRate (CTO)\n\nNext Steps\n- Phase 3: Agent implementation\n- Wire LangGraph nodes\n- Integrate NVIDIA NIM`,
  },
  {
    title: "Meeting: Connector Strategy — API Key vs MCP",
    type: "Meeting Notes",
    author: "Saif Ahmed",
    status: "On Track",
    progress: null,
    body: `Attendees\nSaif Ahmed, Mira\n\nDecision\nUse API keys for hackathon demo. Implement userContext pattern to make connectors MCP-ready.\n\nRationale\nOAuth flow setup time too high for hackathon timeline. Single key demo sufficient to prove the thesis. MCP migration is clean since connector functions are already abstracted.`,
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildChildren(body) {
  if (!body) return [];

  return body.split("\n").map((line) => {
    if (line.startsWith("- ")) {
      return {
        object: "block",
        type: "bulleted_list_item",
        bulleted_list_item: {
          rich_text: [{ type: "text", text: { content: line.slice(2) } }],
        },
      };
    }

    const trimmed = line.trim();
    if (!trimmed) {
      return {
        object: "block",
        type: "paragraph",
        paragraph: { rich_text: [] },
      };
    }

    // Section headings (short lines with no punctuation at end)
    const isHeading =
      trimmed.length < 40 &&
      !trimmed.endsWith(".") &&
      !trimmed.endsWith("%") &&
      !trimmed.endsWith(")");

    if (isHeading) {
      return {
        object: "block",
        type: "heading_3",
        heading_3: {
          rich_text: [{ type: "text", text: { content: trimmed } }],
        },
      };
    }

    return {
      object: "block",
      type: "paragraph",
      paragraph: {
        rich_text: [{ type: "text", text: { content: trimmed } }],
      },
    };
  });
}

function buildProperties(doc) {
  // Use only the Name (title) property which always exists
  // Add extra info as rich text in the page body instead
  // This avoids the issue of missing select/number properties
  return {
    Name: {
      title: [{ text: { content: doc.title } }],
    },
  };
}

// ─── Clear Existing ───────────────────────────────────────────────────────────

async function clearExistingPages() {
  console.log("Clearing existing pages...");

  let cursor = undefined;
  let total = 0;

  do {
    const response = await notion.databases.query({
      database_id: DATABASE_ID,
      page_size: 100,
      start_cursor: cursor,
    });

    for (const page of response.results) {
      await notion.pages.update({ page_id: page.id, archived: true });
      total++;
    }

    cursor = response.has_more ? response.next_cursor : undefined;
  } while (cursor);

  if (total === 0) {
    console.log("Database is already empty");
  } else {
    console.log(`Cleared ${total} existing pages`);
  }
}

// ─── Seed ─────────────────────────────────────────────────────────────────────

async function seedPage(doc, index) {
  try {
    // Build a rich body that includes type/author/status/progress
    // as text since we don't know the DB schema
    const metaLines = [
      `Type: ${doc.type}`,
      `Author: ${doc.author}`,
      `Status: ${doc.status}`,
      doc.progress !== null ? `Progress: ${doc.progress}%` : null,
    ]
      .filter(Boolean)
      .join("  |  ");

    const children = [
      {
        object: "block",
        type: "callout",
        callout: {
          rich_text: [{ type: "text", text: { content: metaLines } }],
          icon: { type: "emoji", emoji: "📋" },
          color: "gray_background",
        },
      },
      ...buildChildren(doc.body),
    ];

    await notion.pages.create({
      parent: { database_id: DATABASE_ID },
      properties: buildProperties(doc),
      children,
    });

    const typeLabel = doc.type.padEnd(14);
    console.log(
      `  [${String(index + 1).padStart(2)}/${ENGINEERING_DOCS.length}] ${typeLabel} ${doc.title}`
    );
    return true;
  } catch (error) {
    console.error(`  Failed: ${doc.title} — ${error.message}`);
    return false;
  }
}

async function seedAll() {
  console.log("\nSeeding engineering docs...\n");
  const results = [];

  for (let i = 0; i < ENGINEERING_DOCS.length; i++) {
    const ok = await seedPage(ENGINEERING_DOCS[i], i);
    results.push(ok);
    await new Promise((r) => setTimeout(r, 350));
  }

  return results;
}

// ─── Summary ──────────────────────────────────────────────────────────────────

function printSummary(results) {
  const succeeded = results.filter(Boolean).length;
  const failed = results.length - succeeded;

  const byType = ENGINEERING_DOCS.reduce((acc, doc) => {
    acc[doc.type] = (acc[doc.type] || 0) + 1;
    return acc;
  }, {});

  console.log("\n─────────────────────────────────────────");
  console.log("Seed complete");
  console.log("─────────────────────────────────────────");
  console.log(`Total:    ${ENGINEERING_DOCS.length}`);
  console.log(`Success:  ${succeeded}`);
  console.log(`Failed:   ${failed}`);
  console.log("");
  console.log("Breakdown:");
  for (const [type, count] of Object.entries(byType)) {
    console.log(`  ${type.padEnd(16)} ${count}`);
  }
  console.log("─────────────────────────────────────────");
  console.log(
    `View: https://notion.so/${DATABASE_ID.replace(/-/g, "")}`
  );
  console.log("");

  if (failed > 0) {
    console.log("Some pages failed. Check integration permissions and retry.");
  } else {
    console.log("All pages seeded successfully.");
  }
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log("Dynamic UI Dashboard — Notion Seeder");
  console.log("─────────────────────────────────────────");
  console.log(`Database ID: ${DATABASE_ID}`);
  console.log("");

  try {
    await clearExistingPages();
    const results = await seedAll();
    printSummary(results);
  } catch (error) {
    console.error("\nSeeder failed:", error.message);
    if (error.code === "object_not_found") {
      console.error(
        "\nDatabase not found. Check:\n" +
          "1. NOTION_DATABASE_ID is correct in .env.local\n" +
          "2. Integration is connected to the database\n" +
          "   Notion page → ... → Connections → add dynamic-interfaces"
      );
    }
    process.exit(1);
  }
}

main();
