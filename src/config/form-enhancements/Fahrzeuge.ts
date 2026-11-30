// Auto-generated. Per-entity form-enhancements config for "Fahrzeuge".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["kennzeichen", {"row": ["marke", "modell"], "cols": "1fr 1fr"}, "halter", {"row": ["erstzulassung", "hu_faellig"], "cols": "1fr 1fr"}, "kilometerstand", "fahrgestellnummer"],
  defaults: {},
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
