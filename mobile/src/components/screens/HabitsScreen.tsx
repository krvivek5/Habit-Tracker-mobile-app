import React, { useState, useMemo } from 'react';
import { View, ScrollView, Text, Alert, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Card, Button, Badge, Modal, Field, Input, Switch } from '../ui';
import { type Habit, type HabitFrequency, type HabitStatus, type Weekday, type DayProgress } from '../types';

function statusLabel(s: HabitStatus) {
    if (s === "completed") return "Completed";
    if (s === "in_progress") return "In progress";
    return "Not started";
}

function statusTone(s: HabitStatus) {
    if (s === "completed") return "good";
    if (s === "in_progress") return "active";
    return "neutral";
}

function weekdayLabel(d: Weekday) {
    return (
        { mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun" }[d] ?? d
    );
}

function frequencyLabel(h: Habit) {
    if (h.frequency.type === "daily") return "Daily";
    return `Custom • ${h.frequency.days.map(weekdayLabel).join(", ")}`;
}

function newId() {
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
        timerTargetMinutes: h?.timerTargetMinutes == null ? "" : String(h.timerTargetMinutes),
        reminderTime: h?.reminderTime ?? "",
        category: h?.category ?? "",
        notes: h?.notes ?? "",
    };
}

function toFrequency(d: HabitDraft): HabitFrequency {
    if (d.frequencyType === "daily") return { type: "daily" };
    return { type: "custom", days: d.days };
}

function toTodayKey() {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}

export default function HabitsScreen(props: {
    habits: Habit[];
    addHabit: (h: Habit) => void;
    updateHabit: (id: string, updates: Partial<Habit>) => void;
    deleteHabit: (id: string) => void;
    toggleHabitForDate: (dateKey: string, habitId: string) => void;
    progressByDate: Record<string, DayProgress>;
}) {
    const [openHabitModal, setOpenHabitModal] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [draft, setDraft] = useState<HabitDraft>(() => toDraft());
    const [error, setError] = useState<string | null>(null);
    const [showTimePicker, setShowTimePicker] = useState(false);

    const summary = useMemo(() => {
        const total = props.habits.length;
        const todayKey = toTodayKey();
        const completedToday = props.progressByDate[todayKey]?.completedHabitIds ?? [];
        const completed = props.habits.filter(h => completedToday.includes(h.id)).length;
        const active = total - completed; // Not completed means in progress or not started
        return { total, completed, active };
    }, [props.habits, props.progressByDate]);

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
            props.updateHabit(editingId, nextBase);
        } else {
            const newHabit: Habit = {
                id: newId(),
                todayStatus: "not_started",
                createdAt: now,
                ...nextBase,
            };
            props.addHabit(newHabit);
        }

        setOpenHabitModal(false);
    }

    function onDelete(id: string) {
        const h = props.habits.find((x) => x.id === id);
        Alert.alert(
            "Delete Habit",
            `Delete "${h?.name ?? "this habit"}"? This can't be undone.`,
            [
                { text: "Cancel", style: "cancel" },
                { text: "Delete", style: "destructive", onPress: () => props.deleteHabit(id) },
            ]
        );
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

    function markAsDone(habitId: string) {
        const today = new Date();
        const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

        props.toggleHabitForDate(dateKey, habitId);
    }

    const modalTitle = editingId ? "Edit habit" : "Create a habit";

    return (
        <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
            {/* Summary Card */}
            <Card style={{ marginBottom: 16 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View>
                        <Text style={styles.subtitle}>Today's progress</Text>
                        <Text style={styles.caption}>Gentle momentum beats perfection.</Text>
                    </View>
                    <Button size="sm" variant="primary" onPress={openCreate}>New habit</Button>
                </View>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                    <Badge tone="good">{summary.completed} completed</Badge>
                    <Badge tone="active">{summary.active} active</Badge>
                    <Badge>{summary.total} total</Badge>
                </View>
            </Card>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
                <Text style={styles.sectionTitle}>Your habits</Text>
                <Text style={styles.caption}>Stored on this device</Text>
            </View>

            <View style={{ gap: 12 }}>
                {props.habits.map((h) => {
                    const todayKey = toTodayKey();
                    const isCompleted = (props.progressByDate[todayKey]?.completedHabitIds ?? []).includes(h.id);

                    return (
                        <Card key={h.id}>
                            <TouchableOpacity
                                onPress={() => markAsDone(h.id)}
                                activeOpacity={0.7}
                            >
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <View style={{ flex: 1, marginRight: 12 }}>
                                        <Text style={styles.habitName} numberOfLines={1}>{h.name}</Text>
                                        <Text style={styles.caption}>
                                            {frequencyLabel(h)}
                                            {h.reminderTime ? (() => {
                                                const [h2, m] = h.reminderTime.split(':').map(Number);
                                                const ampm = (h2 ?? 0) >= 12 ? 'PM' : 'AM';
                                                const h12 = (h2 ?? 0) % 12 || 12;
                                                return ` • 🔔 ${h12}:${String(m).padStart(2, '0')} ${ampm}`;
                                            })() : ""}
                                        </Text>
                                    </View>

                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                        <Badge tone={isCompleted ? 'good' : 'neutral'}>
                                            {isCompleted ? 'Completed' : 'Not started'}
                                        </Badge>

                                        {/* Checkbox Toggle */}
                                        <View style={{
                                            width: 28,
                                            height: 28,
                                            borderRadius: 14,
                                            borderWidth: 2,
                                            borderColor: isCompleted ? '#10b981' : '#d4d4d8',
                                            backgroundColor: isCompleted ? '#10b981' : 'transparent',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                        }}>
                                            {isCompleted && (
                                                <Text style={{ color: 'white', fontSize: 16, fontWeight: 'bold' }}>✓</Text>
                                            )}
                                        </View>
                                    </View>
                                </View>
                            </TouchableOpacity>

                            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                                <Button size="sm" variant="secondary" onPress={() => openEdit(h)}>Edit</Button>
                                <View style={{ flex: 1 }} />
                                <Button size="sm" variant="danger" onPress={() => onDelete(h.id)}>Delete</Button>
                            </View>
                        </Card>
                    );
                })}
                {props.habits.length === 0 && (
                    <Card style={{ padding: 24, alignItems: 'center' }}>
                        <Text style={styles.habitName}>No habits yet</Text>
                        <Text style={[styles.caption, { textAlign: 'center', marginTop: 4 }]}>Add one small habit to start.</Text>
                        <View style={{ marginTop: 16 }}>
                            <Button variant="primary" onPress={openCreate}>Create first habit</Button>
                        </View>
                    </Card>
                )}
            </View>

            <Modal
                open={openHabitModal}
                title={modalTitle}
                onClose={() => setOpenHabitModal(false)}
                footer={
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                        <View style={{ flex: 1 }}><Button variant="secondary" onPress={() => setOpenHabitModal(false)}>Cancel</Button></View>
                        <View style={{ flex: 1 }}><Button variant="primary" onPress={onSave}>Save</Button></View>
                    </View>
                }
            >
                <View style={{ gap: 16 }}>
                    {error && (
                        <View style={[styles.errorBox]}>
                            <Text style={{ color: '#9f1239' }}>{error}</Text>
                        </View>
                    )}

                    <Card>
                        <Field label="Habit Name">
                            <Input value={draft.name} onChangeText={(t: string) => setDraft(d => ({ ...d, name: t }))} placeholder="e.g., 10-minute walk" />
                        </Field>

                        <Field label="Frequency">
                            {/* Simple toggle for MVP instead of Select */}
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                                <Button
                                    variant={draft.frequencyType === 'daily' ? 'primary' : 'secondary'}
                                    onPress={() => setDraft(d => ({ ...d, frequencyType: 'daily' }))}
                                    size="sm"
                                >Daily</Button>
                                <Button
                                    variant={draft.frequencyType === 'custom' ? 'primary' : 'secondary'}
                                    onPress={() => setDraft(d => ({ ...d, frequencyType: 'custom' }))}
                                    size="sm"
                                >Custom</Button>
                            </View>
                        </Field>

                        {draft.frequencyType === 'custom' && (
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
                                {(["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as Weekday[]).map(day => {
                                    const active = draft.days.includes(day);
                                    return (
                                        <View key={day} style={{ width: 44 }}>
                                            <Button
                                                variant={active ? 'primary' : 'secondary'}
                                                size="sm"
                                                onPress={() => toggleDay(day)}
                                                style={{ paddingHorizontal: 0 }}
                                            >{weekdayLabel(day).slice(0, 3)}</Button>
                                        </View>
                                    );
                                })}
                            </View>
                        )}
                    </Card>

                    <Switch
                        label="Enable Timer"
                        checked={draft.enableTimer}
                        onChange={(v: boolean) => setDraft(d => ({ ...d, enableTimer: v }))}
                    />

                    {draft.enableTimer && (
                        <Card>
                            <Field label="Target Minutes">
                                <Input
                                    keyboardType="numeric"
                                    value={draft.timerTargetMinutes}
                                    onChangeText={(t: string) => setDraft(d => ({ ...d, timerTargetMinutes: t }))}
                                    placeholder="15"
                                />
                            </Field>
                        </Card>
                    )}

                    <Card>
                        <Field label="Reminder Time (Optional)" hint="Tap to set time">
                            <TouchableOpacity
                                onPress={() => setShowTimePicker(true)}
                                style={{
                                    height: 48,
                                    borderWidth: 1,
                                    borderColor: '#e4e4e7',
                                    borderRadius: 12,
                                    paddingHorizontal: 16,
                                    backgroundColor: '#fff',
                                    justifyContent: 'center'
                                }}
                            >
                                <Text style={{ fontSize: 16, color: draft.reminderTime ? '#18181b' : '#a1a1aa' }}>
                                    {draft.reminderTime ? (() => {
                                        const [h, m] = draft.reminderTime.split(':').map(Number);
                                        const ampm = (h ?? 0) >= 12 ? 'PM' : 'AM';
                                        const h12 = (h ?? 0) % 12 || 12;
                                        return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
                                    })() : "Set time"}
                                </Text>
                            </TouchableOpacity>

                            {(showTimePicker || (Platform.OS === 'ios' && false)) && (
                                <DateTimePicker
                                    value={((): Date => {
                                        if (draft.reminderTime) {
                                            const [h, m] = draft.reminderTime.split(':').map(Number);
                                            const d = new Date();
                                            d.setHours(h ?? 9);
                                            d.setMinutes(m ?? 0);
                                            return d;
                                        }
                                        const d = new Date();
                                        d.setHours(9, 0, 0, 0); // default 9 AM
                                        return d;
                                    })()}
                                    mode="time"
                                    is24Hour={false}
                                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                    onChange={(event, selectedDate) => {
                                        setShowTimePicker(false);
                                        if (selectedDate) {
                                            const h = String(selectedDate.getHours()).padStart(2, '0');
                                            const m = String(selectedDate.getMinutes()).padStart(2, '0');
                                            setDraft(d => ({ ...d, reminderTime: `${h}:${m}` }));
                                        }
                                    }}
                                />
                            )}

                            {draft.reminderTime !== "" && (
                                <View style={{ marginTop: 8, alignItems: 'center' }}>
                                    <Button size="sm" variant="ghost" onPress={() => setDraft(d => ({ ...d, reminderTime: "" }))}>Clear Reminder</Button>
                                </View>
                            )}
                        </Field>
                    </Card>
                </View>
            </Modal>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 16,
    },
    subtitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#18181b',
    },
    caption: {
        fontSize: 12,
        color: '#71717a',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#18181b',
    },
    habitName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#18181b',
    },
    errorBox: {
        backgroundColor: '#fff1f2',
        borderColor: '#fecdd3',
        borderWidth: 1,
        padding: 12,
        borderRadius: 12,
    }
});
