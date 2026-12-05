// State types - What state.js's functions take.
import type { Settings } from '@/page/types/settings.types.ts';

/** change: a setting's key, and its new value, or null for the default */
export type Change = <K extends keyof Settings>(key: K, value: Settings[K] | null) => void;
