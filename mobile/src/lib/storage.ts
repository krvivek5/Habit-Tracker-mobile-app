import AsyncStorage from '@react-native-async-storage/async-storage';

export const storage = {
    getItem: async <T>(key: string): Promise<T | null> => {
        try {
            const item = await AsyncStorage.getItem(key);
            if (!item) return null;
            return JSON.parse(item) as T;
        } catch (e) {
            console.warn(`Error reading ${key} from storage:`, e);
            return null;
        }
    },

    setItem: async <T>(key: string, value: T): Promise<void> => {
        try {
            const stringified = JSON.stringify(value);
            await AsyncStorage.setItem(key, stringified);
        } catch (e) {
            console.warn(`Error writing ${key} to storage:`, e);
        }
    },

    removeItem: async (key: string): Promise<void> => {
        try {
            await AsyncStorage.removeItem(key);
        } catch (e) {
            console.warn(`Error removing ${key} from storage:`, e);
        }
    },
};
