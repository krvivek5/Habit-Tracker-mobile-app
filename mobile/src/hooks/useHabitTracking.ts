import { useEffect, useState, useMemo, useCallback } from "react";
import { type DayProgress, type TrackingState, type HabitSession } from "../components/types";
import { storage } from "../lib/storage";

const PROGRESS_STORAGE_KEY = "gentle-progress:v1";
const TRACKING_STORAGE_KEY = "gentle-tracking:v1";
const SESSIONS_STORAGE_KEY = "gentle-sessions:v1";

function newId() {
    // React Native might not have global crypto.randomUUID.
    // We can use a simple fallback or uuid library. keeping simple fallback for MVP.
    // if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
    return `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function computeTotalSeconds(t: TrackingState, nowMs: number) {
    if (!t.running || !t.startedAt) return Math.max(0, t.accumulatedSeconds);
    const extra = Math.floor((nowMs - t.startedAt) / 1000);
    return Math.max(0, t.accumulatedSeconds + extra);
}

export function useHabitTracking() {
    // --- Daily Progress State ---
    const [progressByDate, setProgressByDate] = useState<Record<string, DayProgress>>({});
    const [didHydrateProgress, setDidHydrateProgress] = useState(false);

    // --- Timer/Session State ---
    const [tracking, setTracking] = useState<TrackingState>({
        selectedHabitId: null,
        lastHabitId: null,
        running: false,
        startedAt: null,
        accumulatedSeconds: 0,
        updatedAt: Date.now(),
    });
    const [sessions, setSessions] = useState<HabitSession[]>([]);
    const [didHydrateTracking, setDidHydrateTracking] = useState(false);
    const [didHydrateSessions, setDidHydrateSessions] = useState(false);

    // Local "now" for timer UI updates
    const [nowMs, setNowMs] = useState(() => Date.now());

    // --- Hydration ---
    useEffect(() => {
        async function load() {
            const p = await storage.getItem<Record<string, DayProgress>>(PROGRESS_STORAGE_KEY);
            if (p) setProgressByDate(p);
            setDidHydrateProgress(true);

            const t = await storage.getItem<TrackingState>(TRACKING_STORAGE_KEY);
            if (t) setTracking(prev => ({ ...prev, ...t }));
            setDidHydrateTracking(true);

            const s = await storage.getItem<HabitSession[]>(SESSIONS_STORAGE_KEY);
            if (s && Array.isArray(s)) setSessions(s);
            setDidHydrateSessions(true);
        }
        load();
    }, []);

    // --- Persistence ---
    useEffect(() => {
        if (didHydrateProgress) storage.setItem(PROGRESS_STORAGE_KEY, progressByDate);
    }, [progressByDate, didHydrateProgress]);

    useEffect(() => {
        if (didHydrateTracking) storage.setItem(TRACKING_STORAGE_KEY, tracking);
    }, [tracking, didHydrateTracking]);

    useEffect(() => {
        if (didHydrateSessions) storage.setItem(SESSIONS_STORAGE_KEY, sessions);
    }, [sessions, didHydrateSessions]);

    // --- Timer Interval ---
    useEffect(() => {
        if (!tracking.running) return;
        const t = setInterval(() => setNowMs(Date.now()), 1000);
        return () => clearInterval(t);
    }, [tracking.running]);

    // --- Accessors & Actions (Progress) ---
    const toggleHabitForDate = useCallback((dateKey: string, habitId: string) => {
        setProgressByDate((prev) => {
            const day = prev[dateKey] || { completedHabitIds: [], updatedAt: Date.now() };
            const exists = day.completedHabitIds.includes(habitId);
            const newIds = exists
                ? day.completedHabitIds.filter((id) => id !== habitId)
                : [...day.completedHabitIds, habitId];

            return {
                ...prev,
                [dateKey]: { ...day, completedHabitIds: newIds, updatedAt: Date.now() },
            };
        });
    }, []);

    const saveDayNote = useCallback((dateKey: string, note: string | null) => {
        setProgressByDate((prev) => {
            const existing = prev[dateKey];
            const completed = existing?.completedHabitIds ?? [];

            // cleanup if empty
            if (completed.length === 0 && !note) {
                const { [dateKey]: _, ...rest } = prev;
                return rest;
            }

            return {
                ...prev,
                [dateKey]: {
                    completedHabitIds: completed,
                    note: note,
                    updatedAt: Date.now(),
                },
            };
        });
    }, []);

    // --- Accessors & Actions (Timer) ---
    const totalSeconds = useMemo(() => computeTotalSeconds(tracking, nowMs), [tracking, nowMs]);

    const selectHabitToTrack = useCallback((id: string | null) => {
        setTracking((t) => ({ ...t, selectedHabitId: id, updatedAt: Date.now() }));
    }, []);

    const startTimer = useCallback(() => {
        setTracking((t) => {
            if (!t.selectedHabitId || t.running) return t;
            return {
                ...t,
                running: true,
                startedAt: Date.now(),
                lastHabitId: t.selectedHabitId,
                updatedAt: Date.now(),
            };
        });
    }, []);

    const pauseTimer = useCallback(() => {
        setTracking((t) => {
            if (!t.running) return t;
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
    }, []);

    const stopAndSaveTimer = useCallback(() => {
        setTracking((t) => {
            if (!t.selectedHabitId) return t;
            const endedAt = Date.now();
            const duration = computeTotalSeconds(t, endedAt);

            if (duration > 0) {
                const next: HabitSession = {
                    id: newId(),
                    habitId: t.selectedHabitId,
                    startedAt: endedAt - duration * 1000,
                    endedAt,
                    durationSeconds: duration,
                };
                setSessions((prev) => [next, ...prev].slice(0, 200));
            }

            return {
                ...t,
                running: false,
                startedAt: null,
                accumulatedSeconds: 0,
                lastHabitId: t.selectedHabitId,
                updatedAt: endedAt,
            };
        });
    }, []);

    const resumeLastTimer = useCallback(() => {
        setTracking((t) => {
            if (!t.lastHabitId) return t;
            return { ...t, selectedHabitId: t.lastHabitId, updatedAt: Date.now() };
        });
    }, []);

    return {
        progressByDate,
        setProgressByDate,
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
    };
}
