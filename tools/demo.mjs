// Runs Prism in demo mode: sample data, no sign-in, no Supabase project or connector logins.
// Values already set in your shell or .env.local win over the placeholders below.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const env = {
  ...process.env,
  DEMO_MODE: "1",
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://demo.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "demo",
  NEXT_TELEMETRY_DISABLED: "1",
};
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const mode = process.argv[2] === "start" ? ["build", "start"] : ["dev"];

const run = (cmd) =>
  new Promise((resolve) => spawn(process.execPath, [next, cmd], { stdio: "inherit", env }).on("exit", resolve));

for (const cmd of mode) {
  const code = await run(cmd);
  if (code) process.exit(code);
}
