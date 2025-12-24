"use client";

import BottomTabs from "@/components/bottom-tabs";
import type { ReactNode } from "react";

export type TabKey = "habits" | "calendar" | "tracking" | "insights" | "settings";

export default function AppShell(props: {
  title: string;
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 selection:bg-zinc-900/10 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto min-h-screen w-full max-w-md">
        <header className="sticky top-0 z-30 border-b border-zinc-200/70 bg-zinc-50/80 px-4 pb-3 pt-5 backdrop-blur dark:border-zinc-800/70 dark:bg-zinc-950/70">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Gentle progress, daily.
              </p>
              <h1 className="truncate text-xl font-semibold tracking-tight">
                {props.title}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden sm:block rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-600 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                Minimal • Calm
              </div>
              <div className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-600 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                MVP
              </div>
            </div>
          </div>

          <div className="mt-3">
            <div className="h-px w-full bg-gradient-to-r from-transparent via-zinc-200 to-transparent dark:via-zinc-800" />
          </div>
        </header>

        <main className="px-4 pb-24 pt-4">{props.children}</main>

        <BottomTabs activeTab={props.activeTab} onTabChange={props.onTabChange} />
      </div>
    </div>
  );
}
