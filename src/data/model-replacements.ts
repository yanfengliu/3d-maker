import registry from './model-replacements.json' with { type: 'json' };

export interface ModelReplacement {
  successor: string;
  improvement: string;
  /** A repository-relative comparison or regression test covering the original uses. */
  evidence: string;
}

export type Replacements = Readonly<Record<string, ModelReplacement>>;
export const variationReplacements: Replacements = registry.variations;
export const siteAssetReplacements: Replacements = registry.siteAssets;

export function currentModelKey(key: string, replacements: Replacements): string {
  const seen = new Set<string>();
  let record = Object.hasOwn(replacements, key) ? replacements[key] : undefined;
  while (record) {
    if (seen.has(key)) throw new Error(`Cyclic model replacement at "${key}".`);
    seen.add(key);
    key = record.successor;
    record = Object.hasOwn(replacements, key) ? replacements[key] : undefined;
  }
  return key;
}

export function currentVariation(template: string, variation = 'default', replacements = variationReplacements) {
  const key = `${template}@${variation}`;
  if (!Object.hasOwn(replacements, key)) return { template, variation };
  const successor = currentModelKey(key, replacements);
  const [nextTemplate, nextVariation] = successor.split('@');
  if (!nextTemplate || !nextVariation) throw new Error(`Invalid successor "${successor}" for "${key}".`);
  return { template: nextTemplate, variation: nextVariation };
}

/** Every omitted version must have a known fingerprint and a live successor. */
export function replacementErrors(
  replacements: Replacements, locked: ReadonlySet<string>, live: ReadonlySet<string>,
): string[] {
  const errors: string[] = [];
  for (const [key, record] of Object.entries(replacements)) {
    if (!locked.has(key) || live.has(key)) errors.push(`Expected retired model "${key}" to be locked and absent from the active catalog.`);
    if (!record.improvement.trim() || !record.evidence.trim()) errors.push(`Missing improvement or comparison evidence for "${key}".`);
    try {
      if (!live.has(currentModelKey(key, replacements))) errors.push(`Retired model "${key}" has no live successor.`);
    } catch (err) {
      errors.push(String(err));
    }
  }
  return errors;
}
