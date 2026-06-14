import { Client } from "@notionhq/client";
import { config } from "dotenv";

config({ path: ".env.local" });

const notion = new Client({ auth: process.env.NOTION_API_KEY });

const db = await notion.databases.retrieve({ 
  database_id: process.env.NOTION_DATABASE_ID 
});

console.log(JSON.stringify(db, null, 2));
