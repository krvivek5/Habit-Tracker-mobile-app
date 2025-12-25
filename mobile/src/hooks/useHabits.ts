import { useEffect, useState, useCallback, useRef } from "react";
import { type Habit } from "../components/types";
import { storage } from "../lib/storage";
import { scheduleHabitReminder, cancelHabitReminder, rescheduleAllHabits } from "../lib/notifications";

const HABITS_STORAGE_KEY = "gentle-habits:v1";

const DEFAULT_HABITS: Habit[] = [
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
];

export function useHabits() {
    const [habits, setHabits] = useState<Habit[]>(DEFAULT_HABITS);
    const [isLoading, setIsLoading] = useState(true);
    const didHydrate = useRef(false);

    // Load from storage on mount
    useEffect(() => {
        async function load() {
            const stored = await storage.getItem<Habit[]>(HABITS_STORAGE_KEY);
            if (stored && Array.isArray(stored)) {
                setHabits(stored);
                // Reschedule all notifications on app startup
                rescheduleAllHabits(stored);
            }
            setIsLoading(false);
            didHydrate.current = true;
        }
        load();
    }, []);

    // Save to storage whenever habits change
    useEffect(() => {
        if (!didHydrate.current) return;
        storage.setItem(HABITS_STORAGE_KEY, habits);
    }, [habits]);

    const addHabit = useCallback((habit: Habit) => {
        setHabits((prev) => [...prev, habit]);
        // Schedule notification if reminder time is set
        if (habit.reminderTime) {
            scheduleHabitReminder(habit);
        }
    }, []);

    const updateHabit = useCallback((id: string, updates: Partial<Habit>) => {
        setHabits((prev) =>
            prev.map((h) => {
                if (h.id === id) {
                    const updated = { ...h, ...updates, updatedAt: Date.now() };
                    // Handle notification scheduling
                    if (updated.reminderTime) {
                        // Schedule or reschedule notification
                        scheduleHabitReminder(updated);
                    } else {
                        // Cancel notification if reminder was cleared
                        cancelHabitReminder(id);
                    }
                    return updated;
                }
                return h;
            })
        );
    }, []);

    const deleteHabit = useCallback((id: string) => {
        setHabits((prev) => prev.filter((h) => h.id !== id));
        // Cancel notification when habit is deleted
        cancelHabitReminder(id);
    }, []);

    return {
        habits,
        isLoading,
        addHabit,
        updateHabit,
        deleteHabit,
        setHabits, // Exposed for reordering if needed, or edge cases
    };
}
