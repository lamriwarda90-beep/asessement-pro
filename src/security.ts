// ASSESSMENT PRO
// LOCAL STORAGE WITHOUT PASSWORD

export function secureGetItem(key: string): string | null {
  return localStorage.getItem(key);
}

export async function secureSetItem(key: string, value: string): Promise<void> {
  localStorage.setItem(key, value);
}

export async function secureRemoveItem(key: string): Promise<void> {
  localStorage.removeItem(key);
}

export function secureKeys(): string[] {
  return Object.keys(localStorage)
    .filter(
      (key) =>
        key === "assessment-pro-v1" ||
        key === "assessment-pro-settings-v1" ||
        key === "assessment-pro-academic-v1" ||
        key === "assessment-pro-diagnostic-v1" ||
        key.startsWith("assessment-pro-seating-")
    )
    .sort();
}

export function isVaultEnabled(): boolean {
  return false;
}

export function isVaultUnlocked(): boolean {
  return false;
}

export async function flushSecureStorage(): Promise<void> {
  // No pending encrypted writes.
}
