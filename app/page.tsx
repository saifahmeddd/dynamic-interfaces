"use client";

import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  function selectRole(role: "engineer" | "cto") {
    localStorage.setItem("role", role);
    router.push("/dashboard");
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="bg-surface border border-border rounded-xl p-10 flex flex-col items-center gap-6 w-full max-w-sm">
        <div className="text-center">
          <h1 className="text-textprimary text-2xl font-semibold">
            Dynamic UI
          </h1>
          <p className="text-textmuted text-sm mt-2">
            Your interface. Built for your role.
          </p>
        </div>
        <div className="w-full flex flex-col gap-3">
          <button
            onClick={() => selectRole("engineer")}
            className="w-full bg-engineer hover:opacity-90 text-white font-medium py-2.5 px-4 rounded-lg transition-opacity"
          >
            Continue as Engineer
          </button>
          <button
            onClick={() => selectRole("cto")}
            className="w-full bg-surface border border-border hover:border-engineer text-textprimary font-medium py-2.5 px-4 rounded-lg transition-colors"
          >
            Continue as CTO
          </button>
        </div>
      </div>
    </div>
  );
}
