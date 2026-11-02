
/**
 * CampusFlow local storage utilities.
 *
 * Prototype storage only. Sensitive documents must use
 * protected backend storage in a production application.
 */

export function readStorage<T>(
  key: string,
  fallback: T,
): T {
  try {
    const value = localStorage.getItem(key);

    if (!value) {
      return fallback;
    }

    return JSON.parse(value) as T;
  } catch (error) {
    console.error(`CampusFlow: Could not read "${key}"`, error);
    return fallback;
  }
}

export function writeStorage<T>(
  key: string,
  value: T,
): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`CampusFlow: Could not save "${key}"`, error);
    return false;
  }
}

export function removeStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error(`CampusFlow: Could not remove "${key}"`, error);
  }
}

export const STORAGE_KEYS = {
  students: "campusflow_students",
  session: "campusflow_session",
  registrations: "campusflow_registrations",
  auditLogs: "campusflow_audit_logs",
} as const;
