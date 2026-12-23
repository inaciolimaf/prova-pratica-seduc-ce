/**
 * localStorage with a version and a check on read. A value that is not JSON, has another version or fails
 * `parse` is treated as absent: the caller gets its fresh state, and nothing throws (private mode, quota).
 */

export interface VersionedStorage {
  read<T>(key: string, version: number, parse: (raw: unknown) => T | null): T | null;
  write(key: string, version: number, data: unknown): void;
  remove(key: string): void;
  /**
   * Moves the raw value of `from` to `to`, when `to` is empty, and removes `from` either way: the old copy is
   * adopted once, by the first owner who asks for it.
   */
  adopt(from: string, to: string): void;
}

interface Envelope {
  version: number;
  data: unknown;
}

function isEnvelope(raw: unknown): raw is Envelope {
  return typeof raw === "object" && raw !== null && "version" in raw && "data" in raw;
}

/** The browser's localStorage; `null` when the storage itself is not available. */
function browserStore(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

export function createStorage(store: () => Storage | null = browserStore): VersionedStorage {
  return {
    read<T>(key: string, version: number, parse: (raw: unknown) => T | null): T | null {
      const target = store();
      if (!target) return null;
      try {
        const raw: unknown = JSON.parse(target.getItem(key) ?? "null");
        if (!isEnvelope(raw) || raw.version !== version) return null;
        return parse(raw.data);
      } catch {
        return null;
      }
    },
    write(key: string, version: number, data: unknown): void {
      try {
        store()?.setItem(key, JSON.stringify({ version, data } satisfies Envelope));
      } catch {
        /* quota or private mode: the screen keeps working for this visit */
      }
    },
    remove(key: string): void {
      try {
        store()?.removeItem(key);
      } catch {
        /* nothing to remove */
      }
    },
    adopt(from: string, to: string): void {
      try {
        const target = store();
        if (!target) return;
        const value = target.getItem(from);
        if (value === null) return;
        if (target.getItem(to) === null) target.setItem(to, value);
        target.removeItem(from);
      } catch {
        /* storage not available: nothing to adopt */
      }
    },
  };
}

export const storage = createStorage();
