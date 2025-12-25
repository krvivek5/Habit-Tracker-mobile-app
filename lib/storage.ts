/**
 * Storage Service
 * 
 * This service wraps localStorage in an asynchronous interface to mimic 
 * React Native's AsyncStorage. This ensures that when we port to mobile,
 * we only need to swap the implementation of these methods, and the 
 * consuming code (hooks) won't need changes.
 */

const IS_BROWSER = typeof window !== "undefined";

export const storage = {
  /**
   * Get a value from storage.
   * Return type is inferred or can be specified.
   */
  getItem: async <T>(key: string): Promise<T | null> => {
    if (!IS_BROWSER) return null;
    try {
      const item = window.localStorage.getItem(key);
      if (!item) return null;
      return JSON.parse(item) as T;
    } catch (e) {
      console.warn(`Error reading ${key} from storage:`, e);
      return null;
    }
  },

  /**
   * Save a value to storage.
   */
  setItem: async <T>(key: string, value: T): Promise<void> => {
    if (!IS_BROWSER) return;
    try {
      const stringified = JSON.stringify(value);
      window.localStorage.setItem(key, stringified);
    } catch (e) {
      console.warn(`Error writing ${key} to storage:`, e);
    }
  },

  /**
   * Remove a value from storage.
   */
  removeItem: async (key: string): Promise<void> => {
    if (!IS_BROWSER) return;
    try {
      window.localStorage.removeItem(key);
    } catch (e) {
      console.warn(`Error removing ${key} from storage:`, e);
    }
  },
};
