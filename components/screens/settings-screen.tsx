"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, Field, Input, Select, Switch, Textarea } from "@/components/ui";

function getInitialTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export default function SettingsScreen() {
  const [theme, setTheme] = useState<"light" | "dark">(useMemo(getInitialTheme, []));
  const [notifEnabled, setNotifEnabled] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Settings
            </div>
            <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Keep it personal, calm, and consistent.
            </div>
          </div>
          <Badge>MVP</Badge>
        </div>
      </Card>

      <Card className="p-4">
        <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Profile</div>
        <div className="mt-3 space-y-3">
          <Field label="Name" hint="Optional">
            <Input placeholder="Your name" />
          </Field>
          <Field label="Purpose / goal" hint="Optional">
            <Textarea placeholder="Why are you building these habits?" />
          </Field>
        </div>
      </Card>

      <Card className="p-4">
        <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Preferences
        </div>

        <div className="mt-3 space-y-2">
          <Switch
            checked={notifEnabled}
            onChange={setNotifEnabled}
            label="Notifications"
            description="Step 5 will add preference details (no push setup in MVP)."
          />

          <div className="rounded-xl border border-zinc-200/70 bg-white/70 p-3 shadow-sm dark:border-zinc-800/70 dark:bg-zinc-950/50">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Theme</div>
                <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Light / Dark (no persistence yet)
                </div>
              </div>
              <Select value={theme} onChange={(e) => setTheme(e.target.value as "light" | "dark")}>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </Select>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Data export
            </div>
            <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Basic export for peace of mind.
            </div>
          </div>
          <Button variant="secondary" disabled title="Step 5: basic export">
            Export
          </Button>
        </div>
      </Card>
    </div>
  );
}
