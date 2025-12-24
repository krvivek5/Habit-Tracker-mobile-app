"use client";

import { useMemo, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { Habit, HabitFrequency, HabitStatus, Weekday } from "@/components/types";
import { Badge, Button, Card, Field, Input, Modal, Select, Switch, Textarea, cx } from "@/components/ui";

function statusLabel(s: HabitStatus) {
  if (s === "completed") return "Completed";
  if (s === "in_progress") return "In progress";
  return "Not started";
}

function statusTone(s: HabitStatus): "neutral" | "good" | "active" {
  if (s === "completed") return "good";
  if (s === "in_progress") return "active";
  return "neutral";
}

function weekdayLabel(d: Weekday) {
  return (
    { mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun" }[d] ??
    d
  );
}

function frequencyLabel(h: Habit) {
  if (h.frequency.type === "daily") return "Daily";
  return `Custom • ${h.frequency.days.map(weekdayLabel).join(", ")}`;
}

function newId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `h_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

type HabitDraft = {
  name: string;
  frequencyType: "daily" | "custom";
  days: Weekday[];
  enableTimer: boolean;
  timerTargetMinutes: string;
  reminderTime: string;
  category: string;
  notes: string;
};

function toDraft(h?: Habit): HabitDraft {
  return {
    name: h?.name ?? "",
    frequencyType: h?.frequency.type ?? "daily",
    days: h?.frequency.type === "custom" ? h.frequency.days : ["mon", "tue", "wed", "thu", "fri"],
    enableTimer: Boolean(h?.enableTimer),
    timerTargetMinutes:
      h?.timerTargetMinutes == null ? "" : String(h.timerTargetMinutes),
    reminderTime: h?.reminderTime ?? "",
    category: h?.category ?? "",
    notes: h?.notes ?? "",
  };
}

function toFrequency(d: HabitDraft): HabitFrequency {
  if (d.frequencyType === "daily") return { type: "daily" };
  return { type: "custom", days: d.days };
}

export default function HabitsScreen(props: {
  habits: Habit[];
  setHabits: Dispatch<SetStateAction<Habit[]>>;
}) {
  const [openHabitModal, setOpenHabitModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<HabitDraft>(() => toDraft());
  const [error, setError] = useState<string | null>(null);

  const summary = useMemo(() => {
    const total = props.habits.length;
    const completed = props.habits.filter((h) => h.todayStatus === "completed").length;
    const active = props.habits.filter((h) => h.todayStatus === "in_progress").length;
    return { total, completed, active };
  }, [props.habits]);

  function openCreate() {
    setEditingId(null);
    setDraft(toDraft());
    setError(null);
    setOpenHabitModal(true);
  }

  function openEdit(h: Habit) {
    setEditingId(h.id);
    setDraft(toDraft(h));
    setError(null);
    setOpenHabitModal(true);
  }

  function validate(): string | null {
    if (!draft.name.trim()) return "Give your habit a simple name.";
    if (draft.frequencyType === "custom" && draft.days.length === 0)
      return "Choose at least one day (or switch to Daily).";
    return null;
  }

  function onSave() {
    const msg = validate();
    if (msg) {
      setError(msg);
      return;
    }

    const now = Date.now();
    const freq = toFrequency(draft);

    const timerTarget =
      draft.enableTimer && draft.timerTargetMinutes.trim() !== ""
        ? Number(draft.timerTargetMinutes)
        : null;

    const nextBase = {
      name: draft.name.trim(),
      frequency: freq,
      enableTimer: draft.enableTimer,
      timerTargetMinutes: Number.isFinite(timerTarget as number) ? (timerTarget as number) : null,
      reminderTime: draft.reminderTime.trim() ? draft.reminderTime.trim() : null,
      category: draft.category.trim() ? draft.category.trim() : null,
      notes: draft.notes.trim() ? draft.notes.trim() : null,
      updatedAt: now,
    };

    if (editingId) {
      props.setHabits((hs) =>
        hs.map((h) =>
          h.id === editingId
            ? {
                ...h,
                ...nextBase,
              }
            : h
        )
      );
    } else {
      const newHabit: Habit = {
        id: newId(),
        todayStatus: "not_started",
        createdAt: now,
        ...nextBase,
      };
      props.setHabits((hs) => [newHabit, ...hs]);
    }

    setOpenHabitModal(false);
  }

  function onDelete(id: string) {
    const h = props.habits.find((x) => x.id === id);
    const ok = window.confirm(`Delete "${h?.name ?? "this habit"}"? This can't be undone.`);
    if (!ok) return;
    props.setHabits((hs) => hs.filter((x) => x.id !== id));
  }

  function toggleDay(day: Weekday) {
    setDraft((d) => {
      const exists = d.days.includes(day);
      const nextDays = exists ? d.days.filter((x) => x !== day) : [...d.days, day];
      const ordered: Weekday[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
      nextDays.sort((a, b) => ordered.indexOf(a) - ordered.indexOf(b));
      return { ...d, days: nextDays };
    });
  }

  const modalTitle = editingId ? "Edit habit" : "Create a habit";

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Today's progress
            </div>
            <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Gentle momentum beats perfection.
            </div>
          </div>

          <Button variant="primary" onClick={openCreate}>
            New habit
          </Button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <Badge tone="good">{summary.completed} completed</Badge>
          <Badge tone="active">{summary.active} active</Badge>
          <Badge>{summary.total} total</Badge>
        </div>
      </Card>

      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Your habits</h2>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          Create, edit, or delete — stored on this device
        </span>
      </div>

      <div className="space-y-3">
        {props.habits.map((h) => (
          <Card
            key={h.id}
            className={cx(
              "p-4 transition",
              "hover:border-zinc-300/70 dark:hover:border-zinc-700/70"
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {h.name}
                </div>
                <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  {frequencyLabel(h)}
                </div>
              </div>
              <Badge tone={statusTone(h.todayStatus)}>{statusLabel(h.todayStatus)}</Badge>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <Button size="sm" variant="ghost" onClick={() => openEdit(h)}>
                Edit
              </Button>
              <div className="flex-1" />
              <Button size="sm" variant="danger" onClick={() => onDelete(h.id)}>
                Delete
              </Button>
            </div>
          </Card>
        ))}

        {props.habits.length === 0 ? (
          <Card className="p-6 text-center">
            <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              No habits yet
            </div>
            <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Add one small habit to start building momentum.
            </div>
            <div className="mt-4">
              <Button variant="primary" onClick={openCreate}>
                Create your first habit
              </Button>
            </div>
          </Card>
        ) : null}
      </div>

      <Modal
        open={openHabitModal}
        title={modalTitle}
        onClose={() => setOpenHabitModal(false)}
        footer={
          <div className="flex gap-2">
            <Button className="flex-1" variant="secondary" onClick={() => setOpenHabitModal(false)}>
              Cancel
            </Button>
            <Button className="flex-1" variant="primary" onClick={onSave}>
              Save
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
              {error}
            </div>
          ) : null}

          <Card className="p-4">
            <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Required</div>
            <div className="mt-3 space-y-3">
              <Field label="Habit name">
                <Input
                  value={draft.name}
                  onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                  placeholder="e.g., 10-minute walk"
                />
              </Field>

              <Field label="Frequency">
                <Select
                  value={draft.frequencyType}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, frequencyType: e.target.value as "daily" | "custom" }))
                  }
                >
                  <option value="daily">Daily</option>
                  <option value="custom">Custom days</option>
                </Select>
              </Field>

              {draft.frequencyType === "custom" ? (
                <div className="rounded-xl border border-zinc-200/70 bg-white/70 p-3 shadow-sm dark:border-zinc-800/70 dark:bg-zinc-950/50">
                  <div className="text-xs font-medium text-zinc-700 dark:text-zinc-200">
                    Days
                  </div>
                  <div className="mt-2 grid grid-cols-7 gap-1">
                    {(["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as Weekday[]).map((day) => {
                      const active = draft.days.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleDay(day)}
                          className={[
                            "rounded-xl px-2 py-2 text-[11px] font-semibold transition",
                            active
                              ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                              : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800",
                          ].join(" ")}
                          aria-pressed={active}
                        >
                          {weekdayLabel(day)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          </Card>

          <details className="group">
            <summary className="cursor-pointer select-none rounded-xl border border-zinc-200/70 bg-white/70 px-3 py-3 text-sm font-medium text-zinc-800 shadow-sm transition hover:bg-white dark:border-zinc-800/70 dark:bg-zinc-950/50 dark:text-zinc-100 dark:hover:bg-zinc-950">
              Optional
              <span className="ml-2 text-xs font-normal text-zinc-500 dark:text-zinc-400">
                (timer, reminder, category, notes)
              </span>
            </summary>

            <div className="mt-3 space-y-3">
              <Switch
                checked={draft.enableTimer}
                onChange={(checked) => setDraft((d) => ({ ...d, enableTimer: checked }))}
                label="Enable timer"
                description="Only if time tracking helps you — totally optional."
              />

              <Card className="p-4">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Target minutes" hint="Optional">
                    <Input
                      inputMode="numeric"
                      type="number"
                      min={0}
                      value={draft.timerTargetMinutes}
                      onChange={(e) => setDraft((d) => ({ ...d, timerTargetMinutes: e.target.value }))}
                      placeholder="15"
                      disabled={!draft.enableTimer}
                    />
                  </Field>
                  <Field label="Reminder time" hint="Optional">
                    <Input
                      type="time"
                      value={draft.reminderTime}
                      onChange={(e) => setDraft((d) => ({ ...d, reminderTime: e.target.value }))}
                    />
                  </Field>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <Field label="Category" hint="Optional">
                    <Input
                      value={draft.category}
                      onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))}
                      placeholder="Health"
                    />
                  </Field>
                  <Field label="Notes" hint="Optional">
                    <Input
                      value={draft.notes ? "Saved below" : ""}
                      readOnly
                      className="hidden"
                    />
                  </Field>
                </div>

                <div className="mt-3">
                  <Field label="Notes" hint="Optional">
                    <Textarea
                      value={draft.notes}
                      onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
                      placeholder="A gentle intention for this habit…"
                    />
                  </Field>
                </div>
              </Card>
            </div>
          </details>

          <div className="rounded-2xl border border-zinc-200/70 bg-zinc-50 px-3 py-3 text-xs text-zinc-600 dark:border-zinc-800/70 dark:bg-zinc-900/30 dark:text-zinc-300">
            Saved automatically to this device (local storage). No account needed for MVP.
          </div>
        </div>
      </Modal>
    </div>
  );
}
