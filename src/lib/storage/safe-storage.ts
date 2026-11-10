/**
 * Safe LocalStorage abstraction with in-memory fallback.
 * Prevents Tracking Prevention warnings and SecurityError crashes
 * when browser privacy settings block storage access.
 */

const memoryStorage = new Map<string, string>();

export const safeLocalStorage = {
  getItem: (key: string): string | null => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {
      // Silently fall back to in-memory map
    }
    return memoryStorage.get(key) ?? null;
  },

  setItem: (key: string, value: string): void => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(key, value);
        return;
      }
    } catch {
      // Silently fall back to in-memory map
    }
    memoryStorage.set(key, value);
  },

  removeItem: (key: string): void => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.removeItem(key);
        return;
      }
    } catch {
      // Silently fall back to in-memory map
    }
    memoryStorage.delete(key);
  },

  clear: (): void => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.clear();
        return;
      }
    } catch {
      // Silently fall back to in-memory map
    }
    memoryStorage.clear();
  },
};

export type SupportedLanguage = "typescript" | "javascript" | "cpp";
export type StoredLanguageCode = Partial<Record<SupportedLanguage, string>>;

export function getProblemStorageKey(problemId: string): string {
  return `codeprism_code_${problemId}`;
}

export function loadProblemCode(problemId: string): StoredLanguageCode {
  try {
    const raw = safeLocalStorage.getItem(getProblemStorageKey(problemId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed === "object" && parsed !== null) {
        return parsed as StoredLanguageCode;
      }
    }
  } catch {
    // Safe fallback on parse error
  }
  return {};
}

export function saveProblemCode(
  problemId: string,
  language: SupportedLanguage,
  code: string,
): void {
  try {
    const existing = loadProblemCode(problemId);
    existing[language] = code;
    safeLocalStorage.setItem(
      getProblemStorageKey(problemId),
      JSON.stringify(existing),
    );
  } catch {
    // Safe fallback
  }
}

export function resetProblemCode(
  problemId: string,
  language: SupportedLanguage,
): void {
  try {
    const existing = loadProblemCode(problemId);
    delete existing[language];
    if (Object.keys(existing).length === 0) {
      safeLocalStorage.removeItem(getProblemStorageKey(problemId));
    } else {
      safeLocalStorage.setItem(
        getProblemStorageKey(problemId),
        JSON.stringify(existing),
      );
    }
  } catch {
    // Safe fallback
  }
}
