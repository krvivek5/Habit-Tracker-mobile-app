import React, { useMemo } from 'react';
import { View, ScrollView, Text, StyleSheet } from 'react-native';
import { Card } from '../ui';
import { type Habit, type DayProgress, type HabitSession } from '../types';

function toISODate(d: Date) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function formatShort(seconds: number) {
    const m = Math.floor(seconds / 60);
    const h = Math.floor(m / 60);
    const mm = m % 60;
    if (h <= 0) return `${mm}m`;
    return `${h}h ${String(mm).padStart(2, "0")}m`;
}

function getDaysBetween(date1: Date, date2: Date): number {
    const oneDay = 24 * 60 * 60 * 1000;
    return Math.round((date1.getTime() - date2.getTime()) / oneDay);
}

export default function InsightsScreen(props: {
    habits: Habit[];
    progressByDate: Record<string, DayProgress>;
    sessions: HabitSession[];
}) {
    const today = useMemo(() => new Date(), []);

    // Get set of current habit IDs for filtering
    const currentHabitIds = useMemo(() => new Set(props.habits.map(h => h.id)), [props.habits]);

    // Calculate streaks (only for current habits)
    const streaks = useMemo(() => {
        let currentStreak = 0;
        let bestStreak = 0;
        let tempStreak = 0;

        const sortedDates = Object.keys(props.progressByDate).sort().reverse();
        let expectedDate = new Date();

        for (const dateKey of sortedDates) {
            const progress = props.progressByDate[dateKey];
            if (!progress) continue;

            // Filter to only count current habits
            const activeCompletions = progress.completedHabitIds.filter(id => currentHabitIds.has(id));
            if (activeCompletions.length === 0) continue;

            const checkDate = new Date(dateKey);
            const dayDiff = getDaysBetween(expectedDate, checkDate);

            if (dayDiff === 0) {
                tempStreak++;
                if (currentStreak === 0) currentStreak = tempStreak;
            } else if (dayDiff === 1) {
                tempStreak++;
                if (currentStreak === 0) currentStreak = tempStreak;
            } else {
                tempStreak = 1;
            }

            bestStreak = Math.max(bestStreak, tempStreak);
            expectedDate = new Date(checkDate);
            expectedDate.setDate(expectedDate.getDate() - 1);
        }

        return { current: currentStreak, best: bestStreak };
    }, [props.progressByDate, currentHabitIds]);

    // Calculate 7-day trend (only for current habits)
    const weekTrend = useMemo(() => {
        const trend: number[] = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const key = toISODate(d);
            const progress = props.progressByDate[key];
            const count = progress
                ? progress.completedHabitIds.filter(id => currentHabitIds.has(id)).length
                : 0;
            trend.push(count);
        }
        return trend;
    }, [props.progressByDate, today, currentHabitIds]);

    // Calculate completion rate for this week (only for current habits)
    const weekStats = useMemo(() => {
        const totalHabits = props.habits.length;
        const daysInWeek = 7;
        const expectedCompletions = totalHabits * daysInWeek;

        let actualCompletions = 0;
        for (let i = 0; i < 7; i++) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const key = toISODate(d);
            const progress = props.progressByDate[key];
            if (progress) {
                actualCompletions += progress.completedHabitIds.filter(id => currentHabitIds.has(id)).length;
            }
        }

        const rate = expectedCompletions > 0 ? Math.round((actualCompletions / expectedCompletions) * 100) : 0;
        return { actualCompletions, expectedCompletions, rate };
    }, [props.habits, props.progressByDate, today, currentHabitIds]);

    // Per-habit statistics
    const habitStats = useMemo(() => {
        return props.habits.map(habit => {
            const createdDate = new Date(habit.createdAt);
            const daysSinceCreation = getDaysBetween(today, createdDate) + 1;

            let completionCount = 0;
            let currentStreak = 0;

            // Get all dates from creation to today
            const allDates: string[] = [];
            for (let i = 0; i < daysSinceCreation; i++) {
                const d = new Date(createdDate);
                d.setDate(d.getDate() + i);
                allDates.push(toISODate(d));
            }

            // Count completions
            for (const dateKey of allDates) {
                const progress = props.progressByDate[dateKey];
                const isCompleted = progress?.completedHabitIds.includes(habit.id) ?? false;
                if (isCompleted) {
                    completionCount++;
                }
            }

            // Calculate current streak (working backwards from today)
            const todayKey = toISODate(today);
            const todayProgress = props.progressByDate[todayKey];
            const completedToday = todayProgress?.completedHabitIds.includes(habit.id) ?? false;

            if (completedToday) {
                currentStreak = 1;
                // Check backwards from yesterday
                for (let i = 1; i < daysSinceCreation; i++) {
                    const d = new Date(today);
                    d.setDate(d.getDate() - i);
                    if (d < createdDate) break;

                    const dateKey = toISODate(d);
                    const progress = props.progressByDate[dateKey];
                    const isCompleted = progress?.completedHabitIds.includes(habit.id) ?? false;

                    if (isCompleted) {
                        currentStreak++;
                    } else {
                        break; // Streak broken
                    }
                }
            }

            const rate = daysSinceCreation > 0 ? Math.round((completionCount / daysSinceCreation) * 100) : 0;

            return {
                habit,
                completionCount,
                currentStreak,
                completionRate: rate,
            };
        });
    }, [props.habits, props.progressByDate, today]);

    // Time metrics (only for current habits)
    const timeMetrics = useMemo(() => {
        const now = Date.now();
        const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
        const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6).getTime();

        let todaySeconds = 0;
        let weekSeconds = 0;
        const byHabit: Record<string, number> = {};

        for (const s of props.sessions) {
            // Only count sessions from current habits
            if (!currentHabitIds.has(s.habitId)) continue;

            if (s.endedAt >= todayStart) todaySeconds += s.durationSeconds;
            if (s.endedAt >= weekStart) {
                weekSeconds += s.durationSeconds;
                byHabit[s.habitId] = (byHabit[s.habitId] ?? 0) + s.durationSeconds;
            }
        }

        const top = Object.entries(byHabit)
            .map(([id, sec]) => ({ id, sec }))
            .sort((a, b) => b.sec - a.sec)
            .slice(0, 3);

        const avgDaily = weekSeconds > 0 ? Math.round(weekSeconds / 7) : 0;

        return { todaySeconds, weekSeconds, avgDaily, top };
    }, [props.sessions, today, currentHabitIds]);

    // Motivational message
    const message = useMemo(() => {
        if (props.habits.length === 0) return "Create your first habit to get started! 🌱";
        if (weekStats.actualCompletions === 0) return "Time to start building those habits! 💪";
        if (streaks.current >= 7) return `Amazing! You're on a ${streaks.current}-day streak! 🔥`;
        if (weekStats.rate >= 80) return "You're crushing it this week! Keep going! 🎯";
        if (weekStats.rate >= 50) return "Great progress! You're building momentum! 🚀";
        if (streaks.current > 0) return `Nice! ${streaks.current} day streak. Don't break it! ⭐`;
        return "Every day is a new opportunity! Start today! 🌟";
    }, [props.habits.length, weekStats, streaks.current]);

    // Render mini bar chart
    const renderTrendChart = (data: number[]) => {
        const max = Math.max(...data, 1);
        return (
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 60, marginTop: 12 }}>
                {data.map((value, i) => {
                    const heightPercent = (value / max) * 100;
                    return (
                        <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
                            <View
                                style={{
                                    width: '100%',
                                    height: `${heightPercent}%`,
                                    backgroundColor: value > 0 ? '#10b981' : '#e5e7eb',
                                    borderRadius: 4,
                                    minHeight: 4,
                                }}
                            />
                            <Text style={{ fontSize: 10, color: '#71717a', marginTop: 4 }}>
                                {['S', 'M', 'T', 'W', 'T', 'F', 'S'][i]}
                            </Text>
                        </View>
                    );
                })}
            </View>
        );
    };

    // Render progress bar
    const renderProgressBar = (percent: number) => {
        return (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1, height: 8, backgroundColor: '#f4f4f5', borderRadius: 4, overflow: 'hidden' }}>
                    <View
                        style={{
                            width: `${percent}%`,
                            height: '100%',
                            backgroundColor: percent >= 70 ? '#10b981' : percent >= 40 ? '#f59e0b' : '#ef4444',
                            borderRadius: 4,
                        }}
                    />
                </View>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#18181b', width: 40 }}>{percent}%</Text>
            </View>
        );
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
            {/* Motivational Banner */}
            <Card style={{ marginBottom: 16, backgroundColor: '#f0fdf4', borderColor: '#86efac', borderWidth: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#166534', textAlign: 'center' }}>
                    {message}
                </Text>
            </Card>

            {/* Streaks */}
            <Card style={{ marginBottom: 16 }}>
                <Text style={styles.title}>🔥 Streak Tracker</Text>
                <View style={{ flexDirection: 'row', marginTop: 16, gap: 16 }}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.value}>{streaks.current}</Text>
                        <Text style={styles.label}>Current Streak</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.value}>{streaks.best}</Text>
                        <Text style={styles.label}>Best Streak</Text>
                    </View>
                </View>
            </Card>

            {/* This Week */}
            <Card style={{ marginBottom: 16 }}>
                <Text style={styles.title}>📊 This Week</Text>
                <View style={{ marginTop: 12 }}>
                    {renderProgressBar(weekStats.rate)}
                    <Text style={[styles.label, { marginTop: 4 }]}>
                        {weekStats.actualCompletions} of {weekStats.expectedCompletions} completions
                    </Text>
                </View>
                {renderTrendChart(weekTrend)}
            </Card>

            {/* Time Invested */}
            <Card style={{ marginBottom: 16 }}>
                <Text style={styles.title}>⏱️ Time Invested</Text>
                <View style={{ flexDirection: 'row', marginTop: 16, gap: 16 }}>
                    <View>
                        <Text style={styles.value}>{formatShort(timeMetrics.todaySeconds)}</Text>
                        <Text style={styles.label}>Today</Text>
                    </View>
                    <View>
                        <Text style={styles.value}>{formatShort(timeMetrics.weekSeconds)}</Text>
                        <Text style={styles.label}>This Week</Text>
                    </View>
                    <View>
                        <Text style={styles.value}>{formatShort(timeMetrics.avgDaily)}</Text>
                        <Text style={styles.label}>Daily Avg</Text>
                    </View>
                </View>

                {timeMetrics.top.length > 0 && (
                    <View style={{ marginTop: 24 }}>
                        <Text style={styles.subtitle}>Top Habits (7d)</Text>
                        {timeMetrics.top.map((item, i) => {
                            const h = props.habits.find(x => x.id === item.id);
                            return (
                                <View
                                    key={item.id}
                                    style={{
                                        flexDirection: 'row',
                                        justifyContent: 'space-between',
                                        paddingVertical: 8,
                                        borderBottomWidth: i < timeMetrics.top.length - 1 ? 1 : 0,
                                        borderColor: '#f4f4f5',
                                    }}
                                >
                                    <Text style={{ fontSize: 14 }}>{h?.name ?? "Unknown"}</Text>
                                    <Text style={{ fontWeight: '600' }}>{formatShort(item.sec)}</Text>
                                </View>
                            );
                        })}
                    </View>
                )}
            </Card>

            {/* Per-Habit Stats */}
            {habitStats.length > 0 && (
                <Card>
                    <Text style={styles.title}>🎯 Habit Performance</Text>
                    <View style={{ marginTop: 16, gap: 20 }}>
                        {habitStats.map(stat => (
                            <View key={stat.habit.id}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                                    <Text style={{ fontSize: 16, fontWeight: '600' }}>{stat.habit.name}</Text>
                                    {stat.currentStreak > 0 && (
                                        <Text style={{ fontSize: 14, color: '#ef4444' }}>
                                            🔥 {stat.currentStreak} day{stat.currentStreak > 1 ? 's' : ''}
                                        </Text>
                                    )}
                                </View>
                                {renderProgressBar(stat.completionRate)}
                                <Text style={[styles.label, { marginTop: 4 }]}>
                                    {stat.completionCount} total completion{stat.completionCount !== 1 ? 's' : ''}
                                </Text>
                            </View>
                        ))}
                    </View>
                </Card>
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { padding: 16 },
    title: { fontSize: 20, fontWeight: '700' },
    subtitle: { fontSize: 16, fontWeight: '600', marginBottom: 8 },
    value: { fontSize: 32, fontWeight: '700', color: '#18181b' },
    label: { fontSize: 12, color: '#71717a' },
});
