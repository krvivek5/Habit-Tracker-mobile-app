export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export type HabitFrequency =
    | { type: "daily" }
    | { type: "custom"; days: Weekday[] };

export type HabitStatus = "not_started" | "in_progress" | "completed";

export type Habit = {
    id: string;
    name: string;
    frequency: HabitFrequency;

    // Optional fields
    enableTimer?: boolean;
    timerTargetMinutes?: number | null;
    reminderTime?: string | null; // "HH:MM"
    category?: string | null;
    notes?: string | null;

    // MVP: today's status stored on habit
    todayStatus: HabitStatus;

    createdAt: number;
    updatedAt: number;
};

export type DayProgress = {
    completedHabitIds: string[];
    note?: string | null;
    updatedAt: number;
};

export type TrackingState = {
    selectedHabitId: string | null;
    lastHabitId: string | null;
    running: boolean;
    startedAt: number | null; // ms timestamp
    accumulatedSeconds: number; // seconds accumulated across pauses
    updatedAt: number;
};

export type HabitSession = {
    id: string;
    habitId: string;
    startedAt: number; // ms
    endedAt: number; // ms
    durationSeconds: number;
};
