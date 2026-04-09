// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Problemmeldung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    problem_titel?: string;
    problem_beschreibung?: string;
  };
}

export const APP_IDS = {
  PROBLEMMELDUNG: '69d76d91a6f40acc4516984c',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'problemmeldung': {
    'problem_titel': 'string/text',
    'problem_beschreibung': 'string/textarea',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateProblemmeldung = StripLookup<Problemmeldung['fields']>;