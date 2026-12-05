// An in-memory stand-in for the Worker's TRENDING KV namespace.
import type { Env } from '../../worker/types/trending.types.ts';

export function fakeKV(initial: Record<string, unknown> = {}) {
  const store = new Map(Object.entries(initial).map(([key, value]) => [key, JSON.stringify(value)]));
  const kv = {
    async get(key: string) {
      const value = store.get(key);
      return value === undefined ? null : JSON.parse(value);
    },
    async put(key: string, value: string) {
      store.set(key, value);
    },
  };
  return {
    env: { TRENDING: kv } as unknown as Env,
    /** what's stored under a key, parsed */
    read: (key: string) => (store.has(key) ? JSON.parse(store.get(key) as string) : undefined),
  };
}
