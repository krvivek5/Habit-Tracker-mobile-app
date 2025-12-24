"use client";

import { useEffect, useMemo, useState } from "react";
import type { Habit, HabitSession, TrackingState } from "@/components/types";
import { Badge, Button, Card, Select } from "@/components/ui";

const TRACKING_STORAGE_KEY = "gentle-tracking:v1";
const SESSIONS_STORAGE_KEY = "gentle-sessions:v1";

function formatTime(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return h > 0
    ? `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function newId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function safeParseTracking(value: string | null): TrackingState | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed as TrackingState;
  } catch {
    return null;
  }
}

function safeParseSessions(value: string | null): HabitSession[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as HabitSession[]) : [];
  } catch {
    return [];
  }
}

function computeTotalSeconds(t: TrackingState, nowMs: number) {
  if (!t.running || !t.startedAt) return Math.max(0, t.accumulatedSeconds);
  const extra = Math.floor((nowMs - t.startedAt) / 1000);
  return Math.max(0, t.accumulatedSeconds + extra);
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

export default function TrackingScreen(props: { habits: Habit[] }) {
  const timerHabits = useMemo(() => props.habits.filter((h) => !!h.enableTimer), [props.habits]);

  const [tracking, setTracking] = useState<TrackingState>(() => ({
    selectedHabitId: null,
    lastHabitId: null,
    running: false,
    startedAt: null,
    accumulatedSeconds: 0,
    updatedAt: Date.now(),
  }));

  const [sessions, setSessions] = useState<HabitSession[]>([]);
  const [didHydrate, setDidHydrate] = useState(false);
  const [didHydrateSessions, setDidHydrateSessions] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const fromStorage = safeParseTracking(localStorage.getItem(TRACKING_STORAGE_KEY));
    if (fromStorage) {
      // guard against corrupted shapes
      setTracking({
        selectedHabitId: fromStorage.selectedHabitId ?? null,
        lastHabitId: fromStorage.lastHabitId ?? null,
        running: Boolean(fromStorage.running),
        startedAt: fromStorage.startedAt ?? null,
        accumulatedSeconds: Number(fromStorage.accumulatedSeconds ?? 0),
        updatedAt: Number(fromStorage.updatedAt ?? Date.now()),
      });
    }
    setDidHydrate(true);
  }, []);

  useEffect(() => {
    const fromStorage = safeParseSessions(localStorage.getItem(SESSIONS_STORAGE_KEY));
    setSessions(fromStorage);
    setDidHydrateSessions(true);
  }, []);

  useEffect(() => {
    if (!didHydrate) return;
    try {
      localStorage.setItem(TRACKING_STORAGE_KEY, JSON.stringify(tracking));
    } catch {}
  }, [tracking, didHydrate]);

  useEffect(() => {
    if (!didHydrateSessions) return;
    try {
      localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    } catch {}
  }, [sessions, didHydrateSessions]);

  useEffect(() => {
    if (!tracking.running) return;
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [tracking.running]);

  const selectedHabit = useMemo(() => {
    if (!tracking.selectedHabitId) return null;
    return props.habits.find((h) => h.id === tracking.selectedHabitId) ?? null;
  }, [props.habits, tracking.selectedHabitId]);

  const totalSeconds = computeTotalSeconds(tracking, nowMs);

  const selectedHabitSessions = useMemo(() => {
    if (!tracking.selectedHabitId) return [];
    return sessions.filter((s) => s.habitId === tracking.selectedHabitId);
  }, [sessions, tracking.selectedHabitId]);

  const timeTotals = useMemo(() => {
    const now = new Date();
    const todayStart = startOfLocalDayMs(now);
    const weekStart = startOfLocalDayMs(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6));

    const forHabit = (habitId: string | null) => {
      if (!habitId) return { todaySeconds: 0, weekSeconds: 0, allSeconds: 0 };

      let todaySeconds = 0;
      let weekSeconds = 0;
      let allSeconds = 0;

      for (const s of sessions) {
        if (s.habitId !== habitId) continue;
        allSeconds += s.durationSeconds;

        const end = s.endedAt;
        if (end >= todayStart) todaySeconds += s.durationSeconds;
        if (end >= weekStart) weekSeconds += s.durationSeconds;
      }

      return { todaySeconds, weekSeconds, allSeconds };
    };

    return forHabit(tracking.selectedHabitId);
  }, [sessions, tracking.selectedHabitId]);

  function selectHabit(id: string | null) {
    setTracking((t) => ({
      ...t,
      selectedHabitId: id,
      updatedAt: Date.now(),
    }));
  }

  function start() {
    if (!tracking.selectedHabitId) return;
    if (tracking.running) return;
    setTracking((t) => ({
      ...t,
      running: true,
      startedAt: Date.now(),
      lastHabitId: t.selectedHabitId,
      updatedAt: Date.now(),
    }));
  }

  function pause() {
    if (!tracking.running) return;
    setTracking((t) => {
      const now = Date.now();
      const nextTotal = computeTotalSeconds(t, now);
      return {
        ...t,
        running: false,
        startedAt: null,
        accumulatedSeconds: nextTotal,
        updatedAt: now,
      };
    });
  }

  function stopAndSave() {
    if (!tracking.selectedHabitId) return;

    const endedAt = Date.now();
    const durationSeconds = computeTotalSeconds(tracking, endedAt);

    if (durationSeconds > 0) {
      const next: HabitSession = {
        id: newId(),
        habitId: tracking.selectedHabitId,
        startedAt: endedAt - durationSeconds * 1000,
        endedAt,
        durationSeconds,
      };
      setSessions((prev) => [next, ...prev].slice(0, 200));
    }

    setTracking((t) => ({
      ...t,
      running: false,
      startedAt: null,
      accumulatedSeconds: 0,
      lastHabitId: t.selectedHabitId,
      updatedAt: endedAt,
    }));
  }

  function resumeLast() {
    if (!tracking.lastHabitId) return;
    selectHabit(tracking.lastHabitId);
  }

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
          <Badge tone={tracking.running ? "active" : "neutral"}>
            {tracking.running ? "Running" : "Ready"}
          </Badge>
        </div>

        <div className="mt-3">
          <div className="text-[42px] font-semibold tracking-tight tabular-nums text-zinc-900 dark:text-zinc-100">
            {formatTime(totalSeconds)}
          </div>
          <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {selectedHabit ? `For: ${selectedHabit.name}` : "Choose a timer-enabled habit to begin."}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <Button
            variant="primary"
            onClick={start}
            disabled={!tracking.selectedHabitId || tracking.running}
            title={!tracking.selectedHabitId ? "Select a habit to track" : undefined}
          >
            Start
          </Button>
          <Button variant="secondary" onClick={pause} disabled={!tracking.running}>
            Pause
          </Button>
          <Button variant="ghost" onClick={stopAndSave} disabled={!tracking.selectedHabitId}>
            Stop
          </Button>
        </div>

        <div className="mt-3 flex gap-2">
          <Button size="sm" variant="ghost" onClick={resumeLast} disabled={!tracking.lastHabitId}>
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
            value={tracking.selectedHabitId ?? "none"}
            onChange={(e) => selectHabit(e.target.value === "none" ? null : e.target.value)}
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
