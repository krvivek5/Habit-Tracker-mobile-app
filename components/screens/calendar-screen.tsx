"use client";

import { useEffect, useMemo, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { DayProgress, Habit } from "@/components/types";
import { Button, Card, Modal, Select, Textarea, cx } from "@/components/ui";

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

export default function CalendarScreen(props: {
  habits: Habit[];
  progressByDate: Record<string, DayProgress>;
  setProgressByDate: Dispatch<SetStateAction<Record<string, DayProgress>>>;
}) {
  const today = useMemo(() => new Date(), []);
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);

  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDayISO, setNoteDayISO] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  useEffect(() => {
    if (selectedHabitId) return;
    if (props.habits.length > 0) setSelectedHabitId(props.habits[0]!.id);
  }, [props.habits, selectedHabitId]);

  const monthLabel = useMemo(
    () => cursor.toLocaleDateString(undefined, { month: "short", year: "numeric" }),
    [cursor]
  );

  const grid = useMemo(() => {
    const start = startOfMonth(cursor);

    // Monday-start grid
    const startDow = (start.getDay() + 6) % 7; // 0=Mon ... 6=Sun
    const firstCell = new Date(start);
    firstCell.setDate(start.getDate() - startDow);

    const cells: Array<{ date: Date; inMonth: boolean; iso: string }> = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(firstCell);
      d.setDate(firstCell.getDate() + i);
      cells.push({ date: d, inMonth: d.getMonth() === cursor.getMonth(), iso: toISODate(d) });
    }
    return cells;
  }, [cursor]);

  const selectedHabit = useMemo(() => {
    if (!selectedHabitId) return null;
    return props.habits.find((h) => h.id === selectedHabitId) ?? null;
  }, [props.habits, selectedHabitId]);

  function isDone(iso: string) {
    if (!selectedHabitId) return false;
    return (props.progressByDate[iso]?.completedHabitIds ?? []).includes(selectedHabitId);
  }

  function toggleDay(iso: string) {
    if (!selectedHabitId) return;

    props.setProgressByDate((prev) => {
      const existing = prev[iso];
      const completed = existing?.completedHabitIds ?? [];
      const has = completed.includes(selectedHabitId);

      const nextCompleted = has
        ? completed.filter((id) => id !== selectedHabitId)
        : [...completed, selectedHabitId];

      const nextEntry: DayProgress = {
        completedHabitIds: nextCompleted,
        note: existing?.note ?? null,
        updatedAt: Date.now(),
      };

      // keep storage light: remove empty entries
      if (nextEntry.completedHabitIds.length === 0 && !nextEntry.note) {
        const next = { ...prev };
        delete next[iso];
        return next;
      }

      return { ...prev, [iso]: nextEntry };
    });
  }

  function openNoteFor(iso: string) {
    setNoteDayISO(iso);
    setNoteDraft(props.progressByDate[iso]?.note ?? "");
    setNoteOpen(true);
  }

  function saveNote() {
    if (!noteDayISO) return;
    const trimmed = noteDraft.trim();
    const nextNote = trimmed ? trimmed : null;

    props.setProgressByDate((prev) => {
      const existing = prev[noteDayISO];
      const completed = existing?.completedHabitIds ?? [];

      if (completed.length === 0 && !nextNote) {
        const next = { ...prev };
        delete next[noteDayISO];
        return next;
      }

      return {
        ...prev,
        [noteDayISO]: {
          completedHabitIds: completed,
          note: nextNote,
          updatedAt: Date.now(),
        },
      };
    });

    setNoteOpen(false);
  }

  return (
    <div className="space-y-3">
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setCursor((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
            title="Previous month"
          >
            {"<"}
          </Button>

          <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {monthLabel}
          </div>

          <Button
            size="sm"
            variant="ghost"
            onClick={() => setCursor((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
            title="Next month"
          >
            {">"}
          </Button>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <Select
            value={selectedHabitId ?? "none"}
            onChange={(e) => setSelectedHabitId(e.target.value === "none" ? null : e.target.value)}
          >
            {props.habits.length === 0 ? (
              <option value="none">No habits yet</option>
            ) : (
              props.habits.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))
            )}
          </Select>

          <Button
            size="sm"
            variant="secondary"
            onClick={() => openNoteFor(toISODate(today))}
            disabled={!selectedHabitId}
            title="Add a short note for today"
          >
            Note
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
          {grid.map((c) => {
            const done = c.inMonth && isDone(c.iso);
            const isToday = c.iso === toISODate(today);

            return (
              <button
                key={c.iso}
                type="button"
                onClick={() => c.inMonth && toggleDay(c.iso)}
                onDoubleClick={() => c.inMonth && openNoteFor(c.iso)}
                className={cx(
                  "relative flex aspect-square items-center justify-center rounded-2xl border transition",
                  c.inMonth
                    ? "border-zinc-200/70 bg-white/80 hover:bg-white dark:border-zinc-800/70 dark:bg-zinc-950/40 dark:hover:bg-zinc-950"
                    : "border-transparent bg-transparent text-zinc-400 dark:text-zinc-600",
                  isToday ? "ring-4 ring-zinc-900/10 dark:ring-white/10" : "",
                  done ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900/60 dark:bg-emerald-950/35" : ""
                )}
                aria-label={`Toggle ${selectedHabit?.name ?? "habit"} on ${c.iso}`}
                disabled={!c.inMonth || !selectedHabitId}
              >
                <span className={cx("text-sm font-semibold", done ? "text-emerald-800 dark:text-emerald-200" : "text-zinc-900 dark:text-zinc-100")}>
                  {c.date.getDate()}
                </span>

                {done ? (
                  <span
                    aria-hidden
                    className="absolute inset-0 flex items-center justify-center text-[26px] font-black text-emerald-700 dark:text-emerald-300"
                  >
                    ✓
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </Card>

      <Modal
        open={noteOpen}
        title="Day note"
        onClose={() => setNoteOpen(false)}
        footer={
          <div className="flex gap-2">
            <Button className="flex-1" variant="secondary" onClick={() => setNoteOpen(false)}>
              Cancel
            </Button>
            <Button className="flex-1" variant="primary" onClick={saveNote}>
              Save
            </Button>
          </div>
        }
      >
        <div className="space-y-2">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">
            Tip: double-tap a date to add a note for that day.
          </div>
          <Textarea
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="A short reflection…"
          />
        </div>
      </Modal>
    </div>
  );
}
