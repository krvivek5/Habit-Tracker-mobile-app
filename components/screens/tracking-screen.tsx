"use client";

import { useEffect, useMemo, useState } from "react";
import type { Habit, HabitSession, TrackingState } from "@/components/types";
import { Badge, Button, Card, Select } from "@/components/ui";

const TRACKING_STORAGE_KEY = "gentle-tracking:v1";
const SESSIONS_STORAGE_KEY = "gentle-sessions:v1";

// Methods moved to hooks/useHabitTracking.ts: computeTotalSeconds
// Helper format functions:
function formatTime(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return h > 0
    ? `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function startOfLocalDayMs(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function formatShort(seconds: number) {
  const m = Math.floor(seconds / 60);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  if (h <= 0) return `${mm}m`;
  return `${h}h ${String(mm).padStart(2, "0")}m`;
}

export default function TrackingScreen(props: {
  habits: Habit[];
  tracking: TrackingState;
  sessions: HabitSession[];
  totalSeconds: number;
  selectHabitToTrack: (id: string | null) => void;
  startTimer: () => void;
  pauseTimer: () => void;
  stopAndSaveTimer: () => void;
  resumeLastTimer: () => void;
}) {
  const timerHabits = useMemo(() => props.habits.filter((h) => !!h.enableTimer), [props.habits]);

  // Removed internal state and effects. Using props.

  const selectedHabit = useMemo(() => {
    if (!props.tracking.selectedHabitId) return null;
    return props.habits.find((h) => h.id === props.tracking.selectedHabitId) ?? null;
  }, [props.habits, props.tracking.selectedHabitId]);

  // totalSeconds passed as prop

  const selectedHabitSessions = useMemo(() => {
    if (!props.tracking.selectedHabitId) return [];
    return props.sessions.filter((s) => s.habitId === props.tracking.selectedHabitId);
  }, [props.sessions, props.tracking.selectedHabitId]);

  const timeTotals = useMemo(() => {
    const now = new Date();
    const todayStart = startOfLocalDayMs(now);
    const weekStart = startOfLocalDayMs(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6));

    const forHabit = (habitId: string | null) => {
      if (!habitId) return { todaySeconds: 0, weekSeconds: 0, allSeconds: 0 };

      let todaySeconds = 0;
      let weekSeconds = 0;
      let allSeconds = 0;

      for (const s of props.sessions) {
        if (s.habitId !== habitId) continue;
        allSeconds += s.durationSeconds;

        const end = s.endedAt;
        if (end >= todayStart) todaySeconds += s.durationSeconds;
        if (end >= weekStart) weekSeconds += s.durationSeconds;
      }

      return { todaySeconds, weekSeconds, allSeconds };
    };

    return forHabit(props.tracking.selectedHabitId);
  }, [props.sessions, props.tracking.selectedHabitId]);

  // Actions now just call props
  // selectHabit, start, pause, stopAndSave, resumeLast

  const recentForSelected = useMemo(
    () => selectedHabitSessions.slice(0, 8),
    [selectedHabitSessions]
  );

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Active tracking
            </div>
            <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Track time only when it helps. Sessions save on this device.
            </div>
          </div>
          <Badge tone={props.tracking.running ? "active" : "neutral"}>
            {props.tracking.running ? "Running" : "Ready"}
          </Badge>
        </div>

        <div className="mt-3">
          <div className="text-[42px] font-semibold tracking-tight tabular-nums text-zinc-900 dark:text-zinc-100">
            {formatTime(props.totalSeconds)}
          </div>
          <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {selectedHabit ? `For: ${selectedHabit.name}` : "Choose a timer-enabled habit to begin."}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <Button
            variant="primary"
            onClick={props.startTimer}
            disabled={!props.tracking.selectedHabitId || props.tracking.running}
            title={!props.tracking.selectedHabitId ? "Select a habit to track" : undefined}
          >
            Start
          </Button>
          <Button variant="secondary" onClick={props.pauseTimer} disabled={!props.tracking.running}>
            Pause
          </Button>
          <Button variant="ghost" onClick={props.stopAndSaveTimer} disabled={!props.tracking.selectedHabitId}>
            Stop
          </Button>
        </div>

        <div className="mt-3 flex gap-2">
          <Button size="sm" variant="ghost" onClick={props.resumeLastTimer} disabled={!props.tracking.lastHabitId}>
            Resume last
          </Button>
          {selectedHabit?.timerTargetMinutes ? (
            <Badge tone="neutral">{selectedHabit.timerTargetMinutes} min target</Badge>
          ) : null}
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Time totals
          </div>
          {selectedHabit ? (
            <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              {selectedHabit.name}
            </div>
          ) : null}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <Card className="p-3">
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Today</div>
            <div className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {formatShort(timeTotals.todaySeconds)}
            </div>
          </Card>
          <Card className="p-3">
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">7 days</div>
            <div className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {formatShort(timeTotals.weekSeconds)}
            </div>
          </Card>
          <Card className="p-3">
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">All time</div>
            <div className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {formatShort(timeTotals.allSeconds)}
            </div>
          </Card>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Select a habit
          </div>
          <Badge>{timerHabits.length} enabled</Badge>
        </div>

        <div className="mt-3">
          <Select
            value={props.tracking.selectedHabitId ?? "none"}
            onChange={(e) => props.selectHabitToTrack(e.target.value === "none" ? null : e.target.value)}
          >
            <option value="none">Choose a timer-enabled habit…</option>
            {timerHabits.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </Select>
        </div>

        {timerHabits.length === 0 ? (
          <div className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
            Enable "Timer" on a habit (Edit habit → Optional → Enable timer) to track time here.
          </div>
        ) : null}
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Recent sessions
          </div>
        </div>

        <div className="mt-3 space-y-2">
          {!selectedHabit ? (
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              Select a habit to see sessions.
            </div>
          ) : recentForSelected.length === 0 ? (
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              No sessions yet — start a timer to log time.
            </div>
          ) : (
            recentForSelected.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200/70 bg-white/70 px-3 py-3 text-sm dark:border-zinc-800/70 dark:bg-zinc-950/50"
              >
                <div className="text-xs text-zinc-600 dark:text-zinc-300">
                  {new Date(s.endedAt).toLocaleString(undefined, {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
                <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {formatShort(s.durationSeconds)}
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
