import React, { useMemo, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, FlatList, ScrollView } from 'react-native';
import { Card, Button, Badge } from '../ui';
import { type Habit, type HabitSession, type TrackingState } from '../types';

function formatTime(totalSeconds: number) {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return h > 0
        ? `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
        : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatShort(seconds: number) {
    const m = Math.floor(seconds / 60);
    const h = Math.floor(m / 60);
    const mm = m % 60;
    if (h <= 0) return `${mm}m`;
    return `${h}h ${String(mm).padStart(2, "0")}m`;
}

function startOfLocalDayMs(d: Date) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export default function TrackingScreen(props: {
    habits: Habit[];
    tracking: TrackingState;
    sessions: HabitSession[];
    totalSeconds: number;
    selectHabitToTrack: (id: string | null) => void;
    startTimer: () => void;
    pauseTimer: () => void;
    stopAndSaveTimer: () => void;
    resumeLastTimer: () => void;
    toggleHabitForDate: (dateKey: string, habitId: string) => void;
}) {
    const { width: screenWidth } = Dimensions.get('window');
    const [autoCompleted, setAutoCompleted] = useState<Set<string>>(new Set());

    const timerHabits = useMemo(() => props.habits.filter((h) => !!h.enableTimer), [props.habits]);

    const selectedHabit = useMemo(() => {
        if (!props.tracking.selectedHabitId) return null;
        return props.habits.find((h) => h.id === props.tracking.selectedHabitId) ?? null;
    }, [props.habits, props.tracking.selectedHabitId]);

    // Auto-complete when target time is reached (but keep timer running)
    useEffect(() => {
        if (!selectedHabit || !selectedHabit.timerTargetMinutes || !props.tracking.running) return;
        if (autoCompleted.has(selectedHabit.id)) return; // Already auto-completed

        const targetSeconds = selectedHabit.timerTargetMinutes * 60;

        if (props.totalSeconds >= targetSeconds) {
            const today = new Date();
            const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
            props.toggleHabitForDate(dateKey, selectedHabit.id);
            setAutoCompleted(prev => new Set(prev).add(selectedHabit.id));
        }
    }, [props.totalSeconds, selectedHabit, props.tracking.running, autoCompleted]);

    // Calculate per-habit stats
    const getHabitStats = (habitId: string) => {
        const now = new Date();
        const todayStart = startOfLocalDayMs(now);
        const weekStart = startOfLocalDayMs(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6));

        let todaySeconds = 0;
        let weekSeconds = 0;
        let allSeconds = 0;

        for (const s of props.sessions) {
            if (s.habitId !== habitId) continue;
            allSeconds += s.durationSeconds;
            if (s.endedAt >= todayStart) todaySeconds += s.durationSeconds;
            if (s.endedAt >= weekStart) weekSeconds += s.durationSeconds;
        }

        // Get all today's sessions (sorted most recent first)
        const todaySessions = props.sessions
            .filter(s => s.habitId === habitId && s.endedAt >= todayStart)
            .sort((a, b) => b.endedAt - a.endedAt);

        return { todaySeconds, weekSeconds, allSeconds, todaySessions };
    };

    const renderHabitTimer = ({ item: habit }: { item: Habit }) => {
        const isActive = habit.id === props.tracking.selectedHabitId;
        const stats = getHabitStats(habit.id);
        const hasTarget = !!habit.timerTargetMinutes;
        const targetSeconds = hasTarget ? habit.timerTargetMinutes! * 60 : 0;
        const isTargetReached = hasTarget && isActive && props.totalSeconds >= targetSeconds;
        const progress = hasTarget && isActive ? Math.min((props.totalSeconds / targetSeconds) * 100, 100) : 0;

        return (
            <View style={{ width: screenWidth }}>
                <ScrollView
                    showsVerticalScrollIndicator={true}
                    contentContainerStyle={{ paddingBottom: 40 }}
                >
                    {/* Habit Header */}
                    <View style={{ alignItems: 'center', marginVertical: 20, paddingHorizontal: 16 }}>
                        <Text style={styles.habitName}>{habit.name}</Text>
                        <View style={{ flexDirection: 'row', gap: 4, marginTop: 8 }}>
                            {timerHabits.map((h) => (
                                <View
                                    key={h.id}
                                    style={{
                                        width: 6,
                                        height: 6,
                                        borderRadius: 3,
                                        backgroundColor: h.id === habit.id ? '#18181b' : '#d4d4d8',
                                    }}
                                />
                            ))}
                        </View>
                    </View>

                    {/* Timer Display Card */}
                    <Card style={{ marginHorizontal: 16, marginBottom: 16 }}>
                        <View style={{ alignItems: 'center', paddingVertical: 20 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                                <Badge tone={isActive && props.tracking.running ? "active" : "neutral"}>
                                    {isActive && props.tracking.running ? "Running" : isActive ? "Paused" : "Ready"}
                                </Badge>
                                {isTargetReached && (
                                    <Badge tone="good">✓ Target Reached!</Badge>
                                )}
                            </View>

                            <Text style={styles.timerDisplay}>
                                {isActive ? formatTime(props.totalSeconds) : "00:00"}
                            </Text>

                            {hasTarget && (
                                <View style={{ width: '100%', marginTop: 16 }}>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                                        <Text style={styles.caption}>Progress to target</Text>
                                        <Text style={styles.caption}>{habit.timerTargetMinutes}min goal</Text>
                                    </View>
                                    <View style={{ height: 8, backgroundColor: '#f4f4f5', borderRadius: 4, overflow: 'hidden' }}>
                                        <View
                                            style={{
                                                width: isActive ? `${progress}%` : '0%',
                                                height: '100%',
                                                backgroundColor: isTargetReached ? '#10b981' : '#3b82f6',
                                            }}
                                        />
                                    </View>
                                </View>
                            )}
                        </View>

                        {/* Timer Controls */}
                        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                            <View style={{ flex: 1 }}>
                                <TouchableOpacity
                                    onPress={() => {
                                        if (!isActive) props.selectHabitToTrack(habit.id);
                                        props.startTimer();
                                    }}
                                    disabled={isActive && props.tracking.running}
                                    style={[
                                        styles.startButton,
                                        (isActive && props.tracking.running) && styles.startButtonDisabled
                                    ]}
                                >
                                    <Text style={styles.startButtonText}>
                                        {isActive && props.tracking.running ? "Running..." : "▶ Start"}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                            <View style={{ flex: 1 }}>
                                <Button
                                    variant="secondary"
                                    onPress={props.pauseTimer}
                                    disabled={!isActive || !props.tracking.running}
                                >
                                    Pause
                                </Button>
                            </View>
                            <View style={{ flex: 1 }}>
                                <Button
                                    variant="ghost"
                                    onPress={props.stopAndSaveTimer}
                                    disabled={!isActive}
                                >
                                    Stop
                                </Button>
                            </View>
                        </View>
                    </Card>

                    {/* Stats Card */}
                    <Card style={{ marginHorizontal: 16, marginBottom: 16 }}>
                        <Text style={styles.subtitle}>Time Stats</Text>
                        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                            <View style={styles.statBox}>
                                <Text style={styles.statLabel}>Today</Text>
                                <Text style={styles.statValue}>{formatShort(stats.todaySeconds)}</Text>
                            </View>
                            <View style={styles.statBox}>
                                <Text style={styles.statLabel}>7 Days</Text>
                                <Text style={styles.statValue}>{formatShort(stats.weekSeconds)}</Text>
                            </View>
                            <View style={styles.statBox}>
                                <Text style={styles.statLabel}>All Time</Text>
                                <Text style={styles.statValue}>{formatShort(stats.allSeconds)}</Text>
                            </View>
                        </View>
                    </Card>

                    {/* Today's Sessions */}
                    <Card style={{ marginHorizontal: 16 }}>
                        <Text style={styles.subtitle}>Today's Sessions</Text>
                        <ScrollView
                            style={{ marginTop: 12, maxHeight: 200 }}
                            showsVerticalScrollIndicator={true}
                        >
                            {stats.todaySessions.length === 0 ? (
                                <Text style={styles.caption}>No sessions today. Start tracking!</Text>
                            ) : (
                                <View style={{ gap: 8 }}>
                                    {stats.todaySessions.map(s => (
                                        <View key={s.id} style={styles.sessionRow}>
                                            <Text style={styles.caption}>
                                                {new Date(s.endedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </Text>
                                            <Text style={{ fontWeight: '600', color: '#18181b' }}>{formatShort(s.durationSeconds)}</Text>
                                        </View>
                                    ))}
                                </View>
                            )}
                        </ScrollView>
                    </Card>
                </ScrollView>
            </View>
        );
    };

    if (timerHabits.length === 0) {
        return (
            <View style={[styles.container, { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }]}>
                <Text style={{ fontSize: 18, fontWeight: '600', color: '#18181b', marginBottom: 8 }}>
                    No Timer-Enabled Habits
                </Text>
                <Text style={[styles.caption, { textAlign: 'center' }]}>
                    Go to Habits tab and enable "Timer" on a habit to track time here.
                </Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <FlatList
                data={timerHabits}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                snapToInterval={screenWidth}
                snapToAlignment="start"
                decelerationRate="fast"
                onMomentumScrollEnd={(e) => {
                    const index = Math.round(e.nativeEvent.contentOffset.x / screenWidth);
                    const habit = timerHabits[index];
                    if (habit && !props.tracking.running) {
                        props.selectHabitToTrack(habit.id);
                    }
                }}
                keyExtractor={(item) => item.id}
                getItemLayout={(data, index) => ({
                    length: screenWidth,
                    offset: screenWidth * index,
                    index,
                })}
                renderItem={renderHabitTimer}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    habitName: { fontSize: 24, fontWeight: '700', color: '#18181b' },
    subtitle: { fontSize: 16, fontWeight: '600', color: '#18181b' },
    caption: { fontSize: 12, color: '#71717a' },
    timerDisplay: {
        fontSize: 56,
        fontWeight: '700',
        color: '#18181b',
        fontVariant: ['tabular-nums'],
        letterSpacing: 2,
    },
    statBox: {
        flex: 1,
        backgroundColor: '#f4f4f5',
        padding: 12,
        borderRadius: 12,
        alignItems: 'center',
    },
    statLabel: { fontSize: 11, color: '#71717a', fontWeight: '500' },
    statValue: { fontSize: 18, fontWeight: '700', color: '#18181b', marginTop: 4 },
    sessionRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: 12,
        backgroundColor: '#f9fafb',
        borderRadius: 8,
        borderLeftWidth: 3,
        borderLeftColor: '#10b981',
    },
    startButton: {
        backgroundColor: '#10b981',
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    startButtonDisabled: {
        backgroundColor: '#9ca3af',
        opacity: 0.6,
    },
    startButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    },
});
