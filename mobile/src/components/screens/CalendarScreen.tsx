import React, { useState, useMemo, useEffect } from 'react';
import { View, ScrollView, Text, TouchableOpacity, Alert, StyleSheet, Dimensions, FlatList } from 'react-native';
import { Card, Button, Badge, Modal, Input } from '../ui';
import { type Habit, type DayProgress } from '../types';

function startOfMonth(d: Date) {
    return new Date(d.getFullYear(), d.getMonth(), 1);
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
    toggleHabitForDate: (date: string, habitId: string) => void;
    saveDayNote: (date: string, note: string | null) => void;
}) {
    const { width: screenWidth } = Dimensions.get('window');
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
        props.toggleHabitForDate(iso, selectedHabitId);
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
        props.saveDayNote(noteDayISO, nextNote);
        setNoteOpen(false);
    }

    return (
        <View style={styles.container}>
            {props.habits.length === 0 ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
                    <Text style={{ fontSize: 16, color: '#71717a' }}>No habits defined yet.</Text>
                </View>
            ) : (
                <FlatList
                    data={props.habits}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    snapToInterval={screenWidth}
                    snapToAlignment="start"
                    decelerationRate="fast"
                    onMomentumScrollEnd={(e) => {
                        const index = Math.round(e.nativeEvent.contentOffset.x / screenWidth);
                        const habit = props.habits[index];
                        if (habit) setSelectedHabitId(habit.id);
                    }}
                    keyExtractor={(item) => item.id}
                    getItemLayout={(data, index) => ({
                        length: screenWidth,
                        offset: screenWidth * index,
                        index,
                    })}
                    renderItem={({ item: habit }) => {
                        const habitGrid = grid;
                        const habitIsDone = (iso: string) => (props.progressByDate[iso]?.completedHabitIds ?? []).includes(habit.id);
                        const habitToggleDay = (iso: string) => props.toggleHabitForDate(iso, habit.id);

                        return (
                            <View style={{ width: screenWidth }}>
                                {/* Habit Name Header */}
                                <View style={{ alignItems: 'center', marginVertical: 16 }}>
                                    <Text style={{ fontSize: 20, fontWeight: '700', color: '#18181b' }}>{habit.name}</Text>
                                    <View style={{ flexDirection: 'row', gap: 4, marginTop: 4 }}>
                                        {props.habits.map((h, i) => (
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

                                <Card style={{ marginHorizontal: 16 }}>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                                        <Button size="sm" variant="ghost" onPress={() => setCursor(d => new Date(d.getFullYear(), d.getMonth() - 1, 1))}>{"<"}</Button>
                                        <Text style={styles.monthLabel}>{monthLabel}</Text>
                                        <Button size="sm" variant="ghost" onPress={() => setCursor(d => new Date(d.getFullYear(), d.getMonth() + 1, 1))}>{">"}</Button>
                                    </View>

                                    <View style={styles.gridHeader}>
                                        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                                            <Text key={d} style={styles.dayLabel}>{d}</Text>
                                        ))}
                                    </View>

                                    <View style={styles.grid}>
                                        {habitGrid.map((c) => {
                                            const done = c.inMonth && habitIsDone(c.iso);
                                            const isToday = c.iso === toISODate(today);
                                            return (
                                                <TouchableOpacity
                                                    key={c.iso}
                                                    onPress={() => c.inMonth && habitToggleDay(c.iso)}
                                                    onLongPress={() => c.inMonth && openNoteFor(c.iso)}
                                                    disabled={!c.inMonth}
                                                    style={[
                                                        styles.cell,
                                                        !c.inMonth && { opacity: 0 },
                                                        isToday && styles.cellToday,
                                                        done && styles.cellDone
                                                    ]}
                                                >
                                                    <Text style={[
                                                        styles.cellText,
                                                        done && styles.cellTextDone
                                                    ]}>{c.date.getDate()}</Text>
                                                    {done && (
                                                        <View style={{
                                                            position: 'absolute',
                                                            top: 0,
                                                            right: 0,
                                                            backgroundColor: '#10b981',
                                                            borderRadius: 999,
                                                            width: 16,
                                                            height: 16,
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                        }}>
                                                            <Text style={{ color: 'white', fontSize: 10, fontWeight: 'bold' }}>✓</Text>
                                                        </View>
                                                    )}
                                                </TouchableOpacity>
                                            );
                                        })}
                                    </View>

                                    <View style={{ marginTop: 16, alignItems: 'center' }}>
                                        <Button size="sm" variant="secondary" onPress={() => openNoteFor(toISODate(today))}>Add Note for Today</Button>
                                    </View>
                                </Card>
                            </View>
                        );
                    }}
                />
            )}

            <Modal
                open={noteOpen}
                title="Day Note"
                onClose={() => setNoteOpen(false)}
                footer={
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                        <View style={{ flex: 1 }}><Button variant="secondary" onPress={() => setNoteOpen(false)}>Cancel</Button></View>
                        <View style={{ flex: 1 }}><Button variant="primary" onPress={saveNote}>Save</Button></View>
                    </View>
                }
            >
                <Input
                    multiline
                    numberOfLines={4}
                    style={{ height: 100, textAlignVertical: 'top' }}
                    value={noteDraft}
                    onChangeText={setNoteDraft}
                    placeholder="A short reflection..."
                />
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    chip: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 999,
        borderWidth: 1,
    },
    chipActive: {
        backgroundColor: '#18181b', // zinc-900
        borderColor: '#18181b',
    },
    chipInactive: {
        backgroundColor: '#ffffff',
        borderColor: '#e4e4e7',
    },
    chipTextActive: { color: 'white', fontWeight: '600' },
    chipTextInactive: { color: '#3f3f46', fontWeight: '500' },

    monthLabel: { fontSize: 16, fontWeight: '700' },

    gridHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    dayLabel: {
        width: '13.5%', // approx 100/7
        textAlign: 'center',
        fontSize: 11,
        color: '#71717a',
        fontWeight: '600',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        rowGap: 8,
    },
    cell: {
        width: '13.5%',
        aspectRatio: 1,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 8,
        backgroundColor: 'transparent',
    },
    cellToday: {
        borderWidth: 2,
        borderColor: '#18181b', // zinc-900
    },
    cellDone: {
        backgroundColor: '#ecfdf5', // emerald-50
        borderColor: '#a7f3d0',
        borderWidth: 1,
    },
    cellText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#18181b',
    },
    cellTextDone: {
        color: '#047857', // emerald-700
    },
});
