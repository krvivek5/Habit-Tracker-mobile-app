"use client";

import { useMemo, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { DayProgress, Habit, Weekday } from "@/components/types";
import { Badge, Button, Card, Field, Modal, Textarea } from "@/components/ui";

type DayCell = { date: Date; inMonth: boolean };

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
function endOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}
function toISODate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function weekdayKey(d: Date): Weekday {
  const map: Weekday[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  return map[d.getDay()] ?? "mon";
}

function isDueOn(h: Habit, date: Date) {
  if (h.frequency.type === "daily") return true;
  const wd = weekdayKey(date);
  return h.frequency.days.includes(wd);
}

function uniqueIds(ids: string[]) {
  return Array.from(new Set(ids));
}

export default function CalendarScreen(props: {
  habits: Habit[];
  progressByDate: Record<string, DayProgress>;
  setProgressByDate: Dispatch<SetStateAction<Record<string, DayProgress>>>;
}) {
  const today = useMemo(() => new Date(), []);
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  const [selected, setSelected] = useState<Date | null>(null);
  const selectedISO = selected ? toISODate(selected) : null;

  const [draftNote, setDraftNote] = useState("");
  const [draftCompleted, setDraftCompleted] = useState<string[]>([]);

  const monthLabel = useMemo(
    () =>
      cursor.toLocaleDateString(undefined, {
        month: "long",
        year: "numeric",
      }),
    [cursor]
  );

  const grid = useMemo(() => {
    const start = startOfMonth(cursor);
    const end = endOfMonth(cursor);

    // Monday-start grid
    const startDow = (start.getDay() + 6) % 7; // 0=Mon ... 6=Sun
    const firstCell = new Date(start);
    firstCell.setDate(start.getDate() - startDow);

    const cells: DayCell[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(firstCell);
      d.setDate(firstCell.getDate() + i);
      cells.push({ date: d, inMonth: d.getMonth() === cursor.getMonth() });
    }
    return { start, end, cells };
  }, [cursor]);

  const selectedLabel = selected
    ? selected.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })
    : "";

  const dueHabitsForSelected = useMemo(() => {
    if (!selected) return [];
    return props.habits.filter((h) => isDueOn(h, selected));
  }, [props.habits, selected]);

  function openDay(d: Date) {
    const iso = toISODate(d);
    const existing = props.progressByDate[iso];
    setSelected(d);
    setDraftNote(existing?.note ?? "");
    setDraftCompleted(existing?.completedHabitIds ?? []);
  }

  function toggleHabitComplete(habitId: string) {
    setDraftCompleted((prev) => {
      const has = prev.includes(habitId);
      return has ? prev.filter((x) => x !== habitId) : [...prev, habitId];
    });
  }

  function markAllDue() {
    setDraftCompleted(uniqueIds(dueHabitsForSelected.map((h) => h.id)));
  }

  function clearProgress() {
    setDraftCompleted([]);
  }

  function saveDay() {
    if (!selectedISO) return;

    const cleanedCompleted = uniqueIds(draftCompleted).filter((id) =>
      dueHabitsForSelected.some((h) => h.id === id)
    );
    const cleanedNote = draftNote.trim() ? draftNote.trim() : null;

    // if nothing stored, remove entry to keep storage light
    if (cleanedCompleted.length === 0 && !cleanedNote) {
      props.setProgressByDate((prev) => {
        const next = { ...prev };
        delete next[selectedISO];
        return next;
      });
      setSelected(null);
      return;
    }

    props.setProgressByDate((prev) => ({
      ...prev,
      [selectedISO]: {
        completedHabitIds: cleanedCompleted,
        note: cleanedNote,
        updatedAt: Date.now(),
      },
    }));
    setSelected(null);
  }

  function dayCounts(date: Date) {
    const iso = toISODate(date);
    const due = props.habits.filter((h) => isDueOn(h, date));
    const completed = (props.progressByDate[iso]?.completedHabitIds ?? []).filter((id) =>
      due.some((h) => h.id === id)
    );
    return { dueCount: due.length, completedCount: uniqueIds(completed).length };
  }

  const selectedCounts = useMemo(() => {
    if (!selected) return { dueCount: 0, completedCount: 0 };
    const dueCount = dueHabitsForSelected.length;
    const completedCount = uniqueIds(draftCompleted).filter((id) =>
      dueHabitsForSelected.some((h) => h.id === id)
    ).length;
    return { dueCount, completedCount };
  }, [draftCompleted, dueHabitsForSelected, selected]);

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Calendar</div>
            <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Track progress any day — past, present, or future.
            </div>
          </div>
          <Badge>{monthLabel}</Badge>
        </div>

        <div className="mt-3 flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setCursor((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
          >
            Prev
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setCursor((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
          >
            Next
          </Button>
          <div className="flex-1" />
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setCursor(new Date(today.getFullYear(), today.getMonth(), 1))}
            title="Jump to current month"
          >
            Today
          </Button>
        </div>
      </Card>

      <Card className="p-4">
        <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="mt-2 grid grid-cols-7 gap-2">
          {grid.cells.map((c) => {
            const iso = toISODate(c.date);
            const isToday = iso === toISODate(today);
            const inMonth = c.inMonth;

            const { dueCount, completedCount } = inMonth ? dayCounts(c.date) : { dueCount: 0, completedCount: 0 };
            const allDone = dueCount > 0 && completedCount >= dueCount;
            const hasSome = completedCount > 0 && !allDone;

            return (
              <button
                key={iso}
                type="button"
                onClick={() => openDay(c.date)}
                className={[
                  "relative flex aspect-square items-center justify-center rounded-2xl border text-sm font-semibold transition",
                  inMonth
                    ? "border-zinc-200/70 bg-white/80 text-zinc-900 hover:bg-white dark:border-zinc-800/70 dark:bg-zinc-950/40 dark:text-zinc-100 dark:hover:bg-zinc-950"
                    : "border-transparent bg-transparent text-zinc-400 dark:text-zinc-600",
                  isToday ? "ring-4 ring-zinc-900/10 dark:ring-white/10" : "",
                ].join(" ")}
                aria-label={`Open day ${iso}`}
              >
                {c.date.getDate()}

                {inMonth && dueCount > 0 ? (
                  <span className="absolute bottom-1 left-1 right-1 flex items-center justify-center gap-1">
                    {allDone ? (
                      <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300" aria-hidden>
                        ✓
                      </span>
                    ) : hasSome ? (
                      <>
                        <span className="h-1.5 w-1.5 rounded-full bg-zinc-900 dark:bg-white" aria-hidden />
                        <span className="h-1.5 w-1.5 rounded-full bg-zinc-300 dark:bg-zinc-700" aria-hidden />
                        <span className="h-1.5 w-1.5 rounded-full bg-zinc-300 dark:bg-zinc-700" aria-hidden />
                      </>
                    ) : (
                      <span className="h-1.5 w-10 rounded-full bg-zinc-200 dark:bg-zinc-800" aria-hidden />
                    )}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
          Tap any day to mark progress or add a reflection note.
        </div>
      </Card>

      <Modal
        open={!!selected}
        title={selected ? `Day details • ${selectedLabel}` : "Day details"}
        onClose={() => setSelected(null)}
        footer={
          <div className="flex gap-2">
            <Button className="flex-1" variant="secondary" onClick={() => setSelected(null)}>
              Close
            </Button>
            <Button className="flex-1" variant="primary" onClick={saveDay}>
              Save
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <Card className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Progress for this day
                </div>
                <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Mark what you did — late entries are welcome.
                </div>
              </div>
              <Badge tone={selectedCounts.dueCount > 0 && selectedCounts.completedCount === selectedCounts.dueCount ? "good" : "neutral"}>
                {selectedCounts.completedCount}/{selectedCounts.dueCount} done
              </Badge>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={markAllDue} disabled={dueHabitsForSelected.length === 0}>
                Mark all
              </Button>
              <Button size="sm" variant="ghost" onClick={clearProgress} disabled={draftCompleted.length === 0}>
                Clear
              </Button>
            </div>

            <div className="mt-4 space-y-2">
              {dueHabitsForSelected.length === 0 ? (
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  No habits scheduled for this day.
                </div>
              ) : (
                dueHabitsForSelected.map((h) => {
                  const done = draftCompleted.includes(h.id);
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => toggleHabitComplete(h.id)}
                      className={[
                        "flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-3 text-left shadow-sm transition",
                        done
                          ? "border-emerald-200/70 bg-emerald-50 dark:border-emerald-900/60 dark:bg-emerald-950/35"
                          : "border-zinc-200/70 bg-white/70 hover:bg-white dark:border-zinc-800/70 dark:bg-zinc-950/50 dark:hover:bg-zinc-950",
                      ].join(" ")}
                      aria-pressed={done}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {h.name}
                        </div>
                        <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                          {done ? "Nice — logged as progress." : "Tap to log progress."}
                        </div>
                      </div>
                      <span
                        className={[
                          "inline-flex h-7 items-center rounded-full px-2 text-[11px] font-semibold",
                          done
                            ? "bg-emerald-600 text-white dark:bg-emerald-500"
                            : "bg-zinc-100 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-200",
                        ].join(" ")}
                        aria-hidden
                      >
                        {done ? "Done" : "Not yet"}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </Card>

          <Card className="p-4">
            <Field label="Reflection note" hint="Optional">
              <Textarea
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder="A short note about how the day felt…"
              />
            </Field>
          </Card>
        </div>
      </Modal>
    </div>
  );
}
