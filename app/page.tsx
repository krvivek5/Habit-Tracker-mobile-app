"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import AppShell, { type TabKey } from "@/components/app-shell";
import HabitsScreen from "@/components/screens/habits-screen";
import CalendarScreen from "@/components/screens/calendar-screen";
import TrackingScreen from "@/components/screens/tracking-screen";
import InsightsScreen from "@/components/screens/insights-screen";
import SettingsScreen from "@/components/screens/settings-screen";
import type { DayProgress, Habit } from "@/components/types";

const HABITS_STORAGE_KEY = "gentle-habits:v1";
const PROGRESS_STORAGE_KEY = "gentle-progress:v1";

function safeParseHabits(value: string | null): Habit[] | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return null;

    // minimal shape check to avoid runtime crashes
    const habits = parsed.filter((h: any) => h && typeof h.id === "string" && typeof h.name === "string");
    return habits as Habit[];
  } catch {
    return null;
  }
}

function safeParseProgress(value: string | null): Record<string, DayProgress> | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed as Record<string, DayProgress>;
  } catch {
    return null;
  }
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabKey>("habits");
  const didHydrate = useRef(false);
  const didHydrateProgress = useRef(false);

  const [habits, setHabits] = useState<Habit[]>(() => [
    // default seed (used if no local data yet)
    {
      id: "h1",
      name: "10-minute walk",
      frequency: { type: "daily" },
      enableTimer: false,
      todayStatus: "not_started",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
    {
      id: "h2",
      name: "Read (5 pages)",
      frequency: { type: "custom", days: ["mon", "tue", "wed", "thu", "fri"] },
      enableTimer: true,
      timerTargetMinutes: 15,
      todayStatus: "in_progress",
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
  ]);

  const [progressByDate, setProgressByDate] = useState<Record<string, DayProgress>>({});

  useEffect(() => {
    const fromStorage = safeParseHabits(localStorage.getItem(HABITS_STORAGE_KEY));
    if (fromStorage && fromStorage.length >= 0) {
      setHabits(fromStorage);
    }
    didHydrate.current = true;
  }, []);

  useEffect(() => {
    const fromStorage = safeParseProgress(localStorage.getItem(PROGRESS_STORAGE_KEY));
    if (fromStorage) setProgressByDate(fromStorage);
    didHydrateProgress.current = true;
  }, []);

  useEffect(() => {
    if (!didHydrate.current) return;
    try {
      localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(habits));
    } catch {
      // ignore quota / privacy mode errors
    }
  }, [habits]);

  useEffect(() => {
    if (!didHydrateProgress.current) return;
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progressByDate));
    } catch {
      // ignore quota / privacy mode errors
    }
  }, [progressByDate]);

  const title = useMemo(() => {
    switch (activeTab) {
      case "habits":
        return "Habits";
      case "calendar":
        return "Calendar";
      case "tracking":
        return "Active Tracking";
      case "insights":
        return "Insights";
      case "settings":
        return "Settings";
      default:
        return "Habits";
    }
  }, [activeTab]);

  return (
    <AppShell activeTab={activeTab} onTabChange={setActiveTab} title={title}>
      {activeTab === "habits" && (
        <HabitsScreen habits={habits} setHabits={setHabits} />
      )}
      {activeTab === "calendar" && (
        <CalendarScreen
          habits={habits}
          progressByDate={progressByDate}
          setProgressByDate={setProgressByDate}
        />
      )}
      {activeTab === "tracking" && <TrackingScreen habits={habits} />}
      {activeTab === "insights" && (
        <InsightsScreen habits={habits} progressByDate={progressByDate} />
      )}
      {activeTab === "settings" && <SettingsScreen />}
    </AppShell>
  );
}
