import * as Notifications from 'expo-notifications';
import { storage } from './storage';
import { type Habit } from '../components/types';

// Storage key for tracking scheduled notification IDs
const NOTIFICATION_IDS_KEY = 'gentle-notification-ids:v1';

// Configure how notifications are handled when app is in foreground
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
    }),
});

type NotificationIdMap = Record<string, string>; // habitId -> notificationId

/**
 * Request notification permissions from the user
 */
export async function requestPermissions(): Promise<boolean> {
    try {
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }

        if (finalStatus !== 'granted') {
            console.warn('Notification permissions not granted');
            return false;
        }

        return true;
    } catch (error) {
        console.error('Error requesting notification permissions:', error);
        return false;
    }
}

/**
 * Schedule a daily notification for a habit
 */
export async function scheduleHabitReminder(habit: Habit): Promise<void> {
    if (!habit.reminderTime) return;

    try {
        // Request permissions first
        const hasPermission = await requestPermissions();
        if (!hasPermission) {
            console.warn('Cannot schedule notification without permissions');
            return;
        }

        // Parse the reminder time (HH:MM format)
        const [hours, minutes] = habit.reminderTime.split(':').map(Number);

        // Cancel existing notification for this habit if any
        await cancelHabitReminder(habit.id);

        // Schedule the notification
        const notificationId = await Notifications.scheduleNotificationAsync({
            content: {
                title: '🌱 Habit Reminder',
                body: `Time to: ${habit.name}`,
                data: { habitId: habit.id },
                sound: true,
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DAILY,
                hour: hours ?? 9,
                minute: minutes ?? 0,
            },
        });

        // Store the notification ID so we can cancel it later
        const notificationIds = await storage.getItem<NotificationIdMap>(NOTIFICATION_IDS_KEY) || {};
        notificationIds[habit.id] = notificationId;
        await storage.setItem(NOTIFICATION_IDS_KEY, notificationIds);

        console.log(`Scheduled notification for habit ${habit.name} at ${habit.reminderTime}`);
    } catch (error) {
        console.error('Error scheduling notification:', error);
    }
}

/**
 * Cancel notification for a specific habit
 */
export async function cancelHabitReminder(habitId: string): Promise<void> {
    try {
        const notificationIds = await storage.getItem<NotificationIdMap>(NOTIFICATION_IDS_KEY) || {};
        const notificationId = notificationIds[habitId];

        if (notificationId) {
            await Notifications.cancelScheduledNotificationAsync(notificationId);
            delete notificationIds[habitId];
            await storage.setItem(NOTIFICATION_IDS_KEY, notificationIds);
            console.log(`Canceled notification for habit ${habitId}`);
        }
    } catch (error) {
        console.error('Error canceling notification:', error);
    }
}

/**
 * Cancel all scheduled notifications
 */
export async function cancelAllReminders(): Promise<void> {
    try {
        await Notifications.cancelAllScheduledNotificationsAsync();
        await storage.removeItem(NOTIFICATION_IDS_KEY);
        console.log('Canceled all notifications');
    } catch (error) {
        console.error('Error canceling all notifications:', error);
    }
}

/**
 * Reschedule all habit reminders (useful on app startup)
 */
export async function rescheduleAllHabits(habits: Habit[]): Promise<void> {
    try {
        // Cancel all existing notifications first
        await cancelAllReminders();

        // Schedule new notifications for habits with reminder times
        for (const habit of habits) {
            if (habit.reminderTime) {
                await scheduleHabitReminder(habit);
            }
        }

        console.log('Rescheduled all habit notifications');
    } catch (error) {
        console.error('Error rescheduling notifications:', error);
    }
}

// Export the notification handler for use in App.tsx
export const notificationHandler = Notifications.setNotificationHandler;
