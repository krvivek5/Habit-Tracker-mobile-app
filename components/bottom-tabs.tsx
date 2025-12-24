"use client";

import type { TabKey } from "@/components/app-shell";

function TabIcon(props: {
  tab: TabKey;
  active: boolean;
  className?: string;
}) {
  const common = `h-5 w-5 ${props.className ?? ""}`;
  const stroke = props.active ? "stroke-zinc-900 dark:stroke-zinc-50" : "stroke-zinc-500 dark:stroke-zinc-400";

  switch (props.tab) {
    case "habits":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={common}>
          <path
            className={stroke}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"
          />
        </svg>
      );
    case "calendar":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={common}>
          <path
            className={stroke}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M7 3v3M17 3v3M4 8h16M6 6h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"
          />
        </svg>
      );
    case "tracking":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={common}>
          <path
            className={stroke}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 8v5l3 2M12 22a10 10 0 1 0-10-10 10 10 0 0 0 10 10Z"
          />
        </svg>
      );
    case "insights":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={common}>
          <path
            className={stroke}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 19V5M4 19h16M8 16v-5M12 16V8M16 16v-3"
          />
        </svg>
      );
    case "settings":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={common}>
          <path
            className={stroke}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm8.5-3.5a7.9 7.9 0 0 0-.1-1l2-1.5-2-3.4-2.4 1a8.6 8.6 0 0 0-1.7-1l-.3-2.6H10l-.3 2.6a8.6 8.6 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.5a7.9 7.9 0 0 0-.1 1 7.9 7.9 0 0 0 .1 1l-2 1.5 2 3.4 2.4-1a8.6 8.6 0 0 0 1.7 1L10 22h4l.3-2.6a8.6 8.6 0 0 0 1.7-1l2.4 1 2-3.4-2-1.5a7.9 7.9 0 0 0 .1-1Z"
          />
        </svg>
      );
    default:
      return null;
  }
}

const tabs: Array<{ key: TabKey; label: string }> = [
  { key: "habits", label: "Habits" },
  { key: "calendar", label: "Calendar" },
  { key: "tracking", label: "Tracking" },
  { key: "insights", label: "Insights" },
  { key: "settings", label: "Settings" },
];

export default function BottomTabs(props: {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
}) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40">
      <div className="mx-auto w-full max-w-md border-t border-zinc-200/70 bg-white/85 px-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur dark:border-zinc-800/70 dark:bg-zinc-950/80">
        <div className="grid grid-cols-5 gap-1">
          {tabs.map((t) => {
            const active = props.activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => props.onTabChange(t.key)}
                className={[
                  "flex flex-col items-center justify-center rounded-xl px-2 py-2 text-[11px] font-medium transition",
                  active
                    ? "bg-zinc-900 text-white shadow-sm dark:bg-white dark:text-zinc-900"
                    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900",
                ].join(" ")}
                aria-current={active ? "page" : undefined}
              >
                <TabIcon
                  tab={t.key}
                  active={active}
                  className={active ? "stroke-white dark:stroke-zinc-900" : undefined}
                />
                <span className="mt-1 leading-none">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
