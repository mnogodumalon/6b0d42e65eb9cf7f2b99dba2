import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Kunden {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    strasse?: string;
    hausnummer?: string;
    plz?: string;
    ort?: string;
    notizen?: string;
    kundentyp?: LookupValue;
    vorname?: string;
    nachname?: string;
    firmenname?: string;
    telefon?: string;
    email?: string;
  };
}

export interface Mitarbeiter {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    rolle?: LookupValue;
    stundensatz?: number;
    status?: LookupValue;
    email?: string;
  };
}

export interface Teilebestand {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    artikelnummer?: string;
    bezeichnung?: string;
    hersteller?: string;
    einkaufspreis?: number;
    verkaufspreis?: number;
    bestand?: number;
    mindestbestand?: number;
    lagerplatz?: string;
  };
}

export interface Fahrzeuge {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    kennzeichen?: string;
    marke?: string;
    modell?: string;
    erstzulassung?: string; // Format: YYYY-MM-DD oder ISO String
    kilometerstand?: number;
    fahrgestellnummer?: string;
    hu_faellig?: string; // Format: YYYY-MM-DD oder ISO String
    halter?: RecordUrl; // applookup -> URL zu 'Kunden' Record
  };
}

export interface Auftraege {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    auftragsnummer?: string;
    fahrzeug?: RecordUrl; // applookup -> URL zu 'Fahrzeuge' Record
    annahmedatum?: string; // Format: YYYY-MM-DD oder ISO String
    fertigstellungstermin?: string; // Format: YYYY-MM-DD oder ISO String
    kundenwunsch?: string;
    status?: LookupValue;
    mechaniker?: RecordUrl; // applookup -> URL zu 'Mitarbeiter' Record
    kilometerstand_annahme?: number;
    notizen?: string;
  };
}

export interface Positionen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    auftrag?: RecordUrl; // applookup -> URL zu 'Auftraege' Record
    positionstyp?: LookupValue;
    bezeichnung?: string;
    menge?: number;
    einzelpreis?: number;
    gesamtpreis?: number;
    mechaniker?: RecordUrl; // applookup -> URL zu 'Mitarbeiter' Record
    dauer_stunden?: number;
    teil?: RecordUrl; // applookup -> URL zu 'Teilebestand' Record
  };
}

export interface Rechnungen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    rechnungsnummer?: string;
    auftrag?: RecordUrl; // applookup -> URL zu 'Auftraege' Record
    kunde?: RecordUrl; // applookup -> URL zu 'Kunden' Record
    rechnungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    faelligkeit?: string; // Format: YYYY-MM-DD oder ISO String
    nettobetrag?: number;
    mwst?: number;
    bruttobetrag?: number;
    status?: LookupValue;
    zahlungseingang?: string; // Format: YYYY-MM-DD oder ISO String
    pdf?: string;
  };
}

export const APP_IDS = {
  KUNDEN: '6b0d42c0968a88d003cd2888',
  MITARBEITER: '6b0d42c529bdbdeba9ce48a5',
  TEILEBESTAND: '6b0d42c644b77177495ae405',
  FAHRZEUGE: '6b0d42c67fd1b3e2f9da1736',
  AUFTRAEGE: '6b0d42c7485bc0f64f1dd8c1',
  POSITIONEN: '6b0d42c8138dc90030e67861',
  RECHNUNGEN: '6b0d42c984223174497c799f',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'kunden': {
    kundentyp: [{ key: "privat", get label() { return lookupLabel('kunden', 'kundentyp', "privat") ?? "Privat"; } }, { key: "gewerbe", get label() { return lookupLabel('kunden', 'kundentyp', "gewerbe") ?? "Gewerbe"; } }],
  },
  'mitarbeiter': {
    rolle: [{ key: "annahme", get label() { return lookupLabel('mitarbeiter', 'rolle', "annahme") ?? "Annahme"; } }, { key: "mechaniker", get label() { return lookupLabel('mitarbeiter', 'rolle', "mechaniker") ?? "Mechaniker"; } }, { key: "chef", get label() { return lookupLabel('mitarbeiter', 'rolle', "chef") ?? "Chef"; } }],
    status: [{ key: "aktiv", get label() { return lookupLabel('mitarbeiter', 'status', "aktiv") ?? "Aktiv"; } }, { key: "krank", get label() { return lookupLabel('mitarbeiter', 'status', "krank") ?? "Krank"; } }, { key: "urlaub", get label() { return lookupLabel('mitarbeiter', 'status', "urlaub") ?? "Urlaub"; } }],
  },
  'auftraege': {
    status: [{ key: "angenommen", get label() { return lookupLabel('auftraege', 'status', "angenommen") ?? "Angenommen"; } }, { key: "in_arbeit", get label() { return lookupLabel('auftraege', 'status', "in_arbeit") ?? "In Arbeit"; } }, { key: "fertig", get label() { return lookupLabel('auftraege', 'status', "fertig") ?? "Fertig"; } }, { key: "abgerechnet", get label() { return lookupLabel('auftraege', 'status', "abgerechnet") ?? "Abgerechnet"; } }, { key: "abgeholt", get label() { return lookupLabel('auftraege', 'status', "abgeholt") ?? "Abgeholt"; } }],
  },
  'positionen': {
    positionstyp: [{ key: "arbeit", get label() { return lookupLabel('positionen', 'positionstyp', "arbeit") ?? "Arbeit"; } }, { key: "teil", get label() { return lookupLabel('positionen', 'positionstyp', "teil") ?? "Teil"; } }],
  },
  'rechnungen': {
    status: [{ key: "offen", get label() { return lookupLabel('rechnungen', 'status', "offen") ?? "Offen"; } }, { key: "bezahlt", get label() { return lookupLabel('rechnungen', 'status', "bezahlt") ?? "Bezahlt"; } }, { key: "storniert", get label() { return lookupLabel('rechnungen', 'status', "storniert") ?? "Storniert"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'kunden': {
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'plz': 'string/text',
    'ort': 'string/text',
    'notizen': 'string/textarea',
    'kundentyp': 'lookup/radio',
    'vorname': 'string/text',
    'nachname': 'string/text',
    'firmenname': 'string/text',
    'telefon': 'string/tel',
    'email': 'string/email',
  },
  'mitarbeiter': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'rolle': 'lookup/select',
    'stundensatz': 'number',
    'status': 'lookup/select',
    'email': 'string/email',
  },
  'teilebestand': {
    'artikelnummer': 'string/text',
    'bezeichnung': 'string/text',
    'hersteller': 'string/text',
    'einkaufspreis': 'number',
    'verkaufspreis': 'number',
    'bestand': 'number',
    'mindestbestand': 'number',
    'lagerplatz': 'string/text',
  },
  'fahrzeuge': {
    'kennzeichen': 'string/text',
    'marke': 'string/text',
    'modell': 'string/text',
    'erstzulassung': 'date/date',
    'kilometerstand': 'number',
    'fahrgestellnummer': 'string/text',
    'hu_faellig': 'date/date',
    'halter': 'applookup/select',
  },
  'auftraege': {
    'auftragsnummer': 'string/text',
    'fahrzeug': 'applookup/select',
    'annahmedatum': 'date/date',
    'fertigstellungstermin': 'date/date',
    'kundenwunsch': 'string/textarea',
    'status': 'lookup/select',
    'mechaniker': 'applookup/select',
    'kilometerstand_annahme': 'number',
    'notizen': 'string/textarea',
  },
  'positionen': {
    'auftrag': 'applookup/select',
    'positionstyp': 'lookup/radio',
    'bezeichnung': 'string/text',
    'menge': 'number',
    'einzelpreis': 'number',
    'gesamtpreis': 'number',
    'mechaniker': 'applookup/select',
    'dauer_stunden': 'number',
    'teil': 'applookup/select',
  },
  'rechnungen': {
    'rechnungsnummer': 'string/text',
    'auftrag': 'applookup/select',
    'kunde': 'applookup/select',
    'rechnungsdatum': 'date/date',
    'faelligkeit': 'date/date',
    'nettobetrag': 'number',
    'mwst': 'number',
    'bruttobetrag': 'number',
    'status': 'lookup/select',
    'zahlungseingang': 'date/date',
    'pdf': 'file',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateKunden = StripLookup<Kunden['fields']>;
export type CreateMitarbeiter = StripLookup<Mitarbeiter['fields']>;
export type CreateTeilebestand = StripLookup<Teilebestand['fields']>;
export type CreateFahrzeuge = StripLookup<Fahrzeuge['fields']>;
export type CreateAuftraege = StripLookup<Auftraege['fields']>;
export type CreatePositionen = StripLookup<Positionen['fields']>;
export type CreateRechnungen = StripLookup<Rechnungen['fields']>;