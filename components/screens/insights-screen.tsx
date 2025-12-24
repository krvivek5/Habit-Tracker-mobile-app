"use client";

import { useEffect, useMemo, useState } from "react";
import type { DayProgress, Habit, HabitSession } from "@/components/types";
import { Badge, Card } from "@/components/ui";

function toISODate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function addDays(d: Date, delta: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + delta);
  return x;
}
function weekdayKey(d: Date): Weekday {
  const map: Weekday[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  return map[d.getDay()] ?? "mon";
}
function isDueOn(h: Habit, date: Date) {
  if (h.frequency.type === "daily") return true;
  return h.frequency.days.includes(weekdayKey(date));
}
function unique(ids: string[]) {
  return Array.from(new Set(ids));
}
function pct(num: number, den: number) {
  if (den <= 0) return 0;
  return Math.round((num / den) * 100);
}

function MiniBar(props: { label: string; valuePct: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <div className="text-xs font-medium text-zinc-700 dark:text-zinc-200">{props.label}</div>
        <div className="text-[11px] text-zinc-500 dark:text-zinc-400">{props.valuePct}%</div>
      </div>
      <div className="mt-2 h-2 w-full rounded-full bg-zinc-200/70 dark:bg-zinc-800/70">
        <div
          className="h-2 rounded-full bg-zinc-900 dark:bg-white"
          style={{ width: `${Math.max(0, Math.min(100, props.valuePct))}%` }}
        />
      </div>
    </div>
  );
}

const SESSIONS_STORAGE_KEY = "gentle-sessions:v1";

function safeParseSessions(value: string | null): HabitSession[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as HabitSession[]) : [];
  } catch {
    return [];
  }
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

export default function InsightsScreen(props: {
  habits: Habit[];
  progressByDate: Record<string, DayProgress>;
}) {
  const today = useMemo(() => new Date(), []);
  const [sessions, setSessions] = useState<HabitSession[]>([]);

  useEffect(() => {
    setSessions(safeParseSessions(localStorage.getItem(SESSIONS_STORAGE_KEY)));
  }, []);

  const timeMetrics = useMemo(() => {
    const now = new Date();
    const todayStart = startOfLocalDayMs(now);
    const weekStart = startOfLocalDayMs(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6));

    let todaySeconds = 0;
    let weekSeconds = 0;

    const byHabitWeek: Record<string, number> = {};

    for (const s of sessions) {
      if (s.endedAt >= todayStart) todaySeconds += s.durationSeconds;
      if (s.endedAt >= weekStart) {
        weekSeconds += s.durationSeconds;
        byHabitWeek[s.habitId] = (byHabitWeek[s.habitId] ?? 0) + s.durationSeconds;
      }
    }

    const top = Object.entries(byHabitWeek)
      .map(([habitId, seconds]) => ({
        habitId,
        seconds,
        name: props.habits.find((h) => h.id === habitId)?.name ?? "Unknown habit",
      }))
      .sort((a, b) => b.seconds - a.seconds)
      .slice(0, 3);

    return { todaySeconds, weekSeconds, top };
  }, [sessions, props.habits]);

  const metrics = useMemo(() => {
    const day0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    const last7 = Array.from({ length: 7 }, (_, i) => addDays(day0, -i)).reverse();
    const prev7 = Array.from({ length: 7 }, (_, i) => addDays(day0, -(i + 7))).reverse();

    function sumWindow(days: Date[]) {
      let dueTotal = 0;
      let doneTotal = 0;

      for (const d of days) {
        const iso = toISODate(d);
        const due = props.habits.filter((h) => isDueOn(h, d));
        const completedIds = unique(props.progressByDate[iso]?.completedHabitIds ?? []);
        const done = completedIds.filter((id) => due.some((h) => h.id === id)).length;

        dueTotal += due.length;
        doneTotal += done;
      }

      return { dueTotal, doneTotal, ratePct: pct(doneTotal, dueTotal) };
    }

    const todayDue = props.habits.filter((h) => isDueOn(h, day0));
    const todayIso = toISODate(day0);
    const todayCompletedIds = unique(props.progressByDate[todayIso]?.completedHabitIds ?? []);
    const todayDone = todayCompletedIds.filter((id) => todayDue.some((h) => h.id === id)).length;

    const w1 = sumWindow(last7);
    const w0 = sumWindow(prev7);

    // per-habit stats (last 14 days)
    const last14 = Array.from({ length: 14 }, (_, i) => addDays(day0, -i)).reverse();
    const perHabit = props.habits.map((h) => {
      let dueDays = 0;
      let doneDays = 0;

      for (const d of last14) {
        if (!isDueOn(h, d)) continue;
        dueDays += 1;
        const iso = toISODate(d);
        const completedIds = unique(props.progressByDate[iso]?.completedHabitIds ?? []);
        if (completedIds.includes(h.id)) doneDays += 1;
      }

      return {
        id: h.id,
        name: h.name,
        dueDays,
        doneDays,
        ratePct: pct(doneDays, dueDays),
      };
    });

    const strongest = perHabit
      .filter((x) => x.dueDays >= 3)
      .sort((a, b) => b.ratePct - a.ratePct)
      .slice(0, 3);

    // momentum: compare last 7 due/done vs previous 7 due/done per habit
    const momentum = props.habits
      .map((h) => {
        function habitWindow(days: Date[]) {
          let due = 0;
          let done = 0;
          for (const d of days) {
            if (!isDueOn(h, d)) continue;
            due += 1;
            const iso = toISODate(d);
            const completedIds = unique(props.progressByDate[iso]?.completedHabitIds ?? []);
            if (completedIds.includes(h.id)) done += 1;
          }
          return { due, done, rate: due ? done / due : 0 };
        }

        const a = habitWindow(last7);
        const b = habitWindow(prev7);
        const deltaPct = Math.round((a.rate - b.rate) * 100);

        return {
          id: h.id,
          name: h.name,
          last7RatePct: Math.round(a.rate * 100),
          prev7RatePct: Math.round(b.rate * 100),
          deltaPct,
          last7Due: a.due,
        };
      })
      .filter((x) => x.last7Due >= 2)
      .sort((a, b) => a.deltaPct - b.deltaPct)
      .slice(0, 3);

    return {
      today: { done: todayDone, due: todayDue.length, ratePct: pct(todayDone, todayDue.length) },
      week: w1,
      weekDeltaPct: w1.ratePct - w0.ratePct,
      strongest,
      losingMomentum: momentum,
    };
  }, [props.habits, props.progressByDate, today]);

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Insights</div>
            <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Gentle accountability — just enough signal to help you follow through.
            </div>
          </div>
          <Badge>Daily • Weekly</Badge>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <Card className="p-3">
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Today</div>
            <div className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {metrics.today.done}/{metrics.today.due}
            </div>
            <div className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              {metrics.today.ratePct}% progress
            </div>
          </Card>

          <Card className="p-3">
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Last 7 days
            </div>
            <div className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {metrics.week.ratePct}%
            </div>
            <div className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              {metrics.week.doneTotal}/{metrics.week.dueTotal} done
            </div>
          </Card>

          <Card className="p-3">
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Momentum</div>
            <div className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {metrics.weekDeltaPct >= 0 ? `+${metrics.weekDeltaPct}` : metrics.weekDeltaPct}%
            </div>
            <div className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              vs previous week
            </div>
          </Card>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Time invested
          </div>
          <Badge>Timer</Badge>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <Card className="p-3">
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Today</div>
            <div className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {formatShort(timeMetrics.todaySeconds)}
            </div>
          </Card>
          <Card className="p-3">
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Last 7 days</div>
            <div className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {formatShort(timeMetrics.weekSeconds)}
            </div>
          </Card>
        </div>

        <div className="mt-4">
          <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            Most focused habits (7 days)
          </div>

          <div className="mt-2 space-y-2">
            {timeMetrics.top.length === 0 ? (
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                Start a timer session to see focus totals here.
              </div>
            ) : (
              timeMetrics.top.map((h) => (
                <div
                  key={h.habitId}
                  className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200/70 bg-white/70 px-3 py-3 text-sm dark:border-zinc-800/70 dark:bg-zinc-950/50"
                >
                  <div className="min-w-0 truncate font-medium text-zinc-900 dark:text-zinc-100">
                    {h.name}
                  </div>
                  <Badge tone="active">{formatShort(h.seconds)}</Badge>
                </div>
              ))
            )}
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Consistency trends
          </div>
          <Badge>Last 7 days</Badge>
        </div>

        <div className="mt-4 space-y-4">
          <MiniBar label="Overall progress" valuePct={metrics.week.ratePct} />
          <MiniBar
            label="Today's progress"
            valuePct={metrics.today.ratePct}
          />
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Strongest habits
          </div>
          <Badge>Helpful wins</Badge>
        </div>

        <div className="mt-3 space-y-2">
          {metrics.strongest.length === 0 ? (
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              Once you log a few days in Calendar, your strongest habits will show up here.
            </div>
          ) : (
            metrics.strongest.map((h) => (
              <div key={h.id} className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200/70 bg-white/70 px-3 py-3 text-sm dark:border-zinc-800/70 dark:bg-zinc-950/50">
                <div className="min-w-0 truncate font-medium text-zinc-900 dark:text-zinc-100">
                  {h.name}
                </div>
                <Badge tone="good">{h.ratePct}%</Badge>
              </div>
            ))
          )}
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Habits losing momentum
          </div>
          <Badge>Gentle nudge</Badge>
        </div>

        <div className="mt-3 space-y-2">
          {metrics.losingMomentum.length === 0 ? (
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              No momentum signals yet — that's okay. Keep logging progress.
            </div>
          ) : (
            metrics.losingMomentum.map((h) => (
              <div key={h.id} className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200/70 bg-white/70 px-3 py-3 text-sm dark:border-zinc-800/70 dark:bg-zinc-950/50">
                <div className="min-w-0">
                  <div className="truncate font-medium text-zinc-900 dark:text-zinc-100">{h.name}</div>
                  <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    {h.last7RatePct}% this week • {h.prev7RatePct}% last week
                  </div>
                </div>
                <Badge tone="neutral">{h.deltaPct >= 0 ? `+${h.deltaPct}%` : `${h.deltaPct}%`}</Badge>
              </div>
            ))
          )}
        </div>
      </Card>

      <Card className="p-4">
        <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Monthly & yearly (not default)
        </div>
        <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Available later without turning this into a chart-heavy app.
        </div>
      </Card>
    </div>
  );
}
