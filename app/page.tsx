"use client";

import { useMemo, useState } from "react";
import AppShell, { type TabKey } from "@/components/app-shell";
import HabitsScreen from "@/components/screens/habits-screen";
import CalendarScreen from "@/components/screens/calendar-screen";
import TrackingScreen from "@/components/screens/tracking-screen";
import InsightsScreen from "@/components/screens/insights-screen";
import SettingsScreen from "@/components/screens/settings-screen";
import { useHabits } from "@/hooks/useHabits";
import { useHabitTracking } from "@/hooks/useHabitTracking";

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabKey>("habits");

  // Centralized Business Logic
  const { habits, addHabit, updateHabit, deleteHabit } = useHabits();
  const {
    progressByDate,
    toggleHabitForDate,
    saveDayNote,
    tracking,
    sessions,
    totalSeconds,
    selectHabitToTrack,
    startTimer,
    pauseTimer,
    stopAndSaveTimer,
    resumeLastTimer,
  } = useHabitTracking();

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
        <HabitsScreen
          habits={habits}
          addHabit={addHabit}
          updateHabit={updateHabit}
          deleteHabit={deleteHabit}
        />
      )}
      {activeTab === "calendar" && (
        <CalendarScreen
          habits={habits}
          progressByDate={progressByDate}
          toggleHabitForDate={toggleHabitForDate}
          saveDayNote={saveDayNote}
        />
      )}
      {activeTab === "tracking" && (
        <TrackingScreen
          habits={habits}
          tracking={tracking}
          sessions={sessions}
          totalSeconds={totalSeconds}
          selectHabitToTrack={selectHabitToTrack}
          startTimer={startTimer}
          pauseTimer={pauseTimer}
          stopAndSaveTimer={stopAndSaveTimer}
          resumeLastTimer={resumeLastTimer}
        />
      )}
      {activeTab === "insights" && (
        <InsightsScreen
          habits={habits}
          progressByDate={progressByDate}
          sessions={sessions}
        />
      )}
      {activeTab === "settings" && <SettingsScreen />}
    </AppShell>
  );
}
