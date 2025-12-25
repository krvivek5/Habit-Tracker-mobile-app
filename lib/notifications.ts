/**
 * Notifications Service abstraction.
 * 
 * On Web: Uses Notification API (if available) or just logs.
 * On Mobile (Future): Will use Expo Notifications.
 */

export const notifications = {
    requestPermissions: async (): Promise<boolean> => {
        if (typeof window === "undefined" || !("Notification" in window)) {
            return false;
        }
        const result = await window.Notification.requestPermission();
        return result === "granted";
    },

    scheduleNotification: async (title: string, body: string, triggerSeconds: number) => {
        if (typeof window === "undefined" || !("Notification" in window)) {
            console.log("[Mock Notification]", title, body, `in ${triggerSeconds}s`);
            return;
        }

        // Web Notification API doesn't support "scheduling" natively in the same way as Expo.
        // We would need a service worker or a timeout. 
        // For MVP Web, we'll just log or set a timeout if the app is open.
        setTimeout(() => {
            new window.Notification(title, { body });
        }, triggerSeconds * 1000);
    },

    cancelAll: async () => {
        // Web API doesn't easily support canceling specific future timeouts without IDs.
        // In a real Native impl, this would call cancelAllScheduledNotificationsAsync()
    }
};
