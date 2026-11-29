import { variationReplacements } from './model-replacements.ts';

/** Build the starter recipe schema including compatible historical template IDs. */
export function buildAgentSchema(entries: readonly { readonly id: string }[]) {
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: 'Form Foundry starter recipe',
    type: 'object',
    additionalProperties: false,
    required: ['version', 'template', 'name', 'primary', 'accent', 'scale', 'proportion', 'detail'],
    properties: {
      version: { const: 1 },
      template: {
        enum: [...new Set([...entries.map(entry => entry.id), ...Object.keys(variationReplacements).map(key => key.slice(0, key.indexOf('@')))])],
      },
      name: {
        type: 'string',
        minLength: 1,
        maxLength: 80,
        pattern: '\\S',
      },
      variation: {
        type: 'string',
        minLength: 1,
        maxLength: 80,
        description:
          'Optional registered variation ID for the chosen template (for example "winter-frost" or "cargo-lifter"). Omit or pass "default" for the base version.',
      },
      primary: {
        type: 'string',
        pattern: '^#[a-fA-F0-9]{6}$',
        description: 'Main body color in sRGB.',
      },
      accent: {
        type: 'string',
        pattern: '^#[a-fA-F0-9]{6}$',
        description: 'Secondary trim color in sRGB.',
      },
      scale: {
        type: 'number',
        minimum: 0.65,
        maximum: 1.5,
        description: 'Uniform size multiplier. The default is 1.',
      },
      proportion: {
        type: 'number',
        minimum: 0.65,
        maximum: 1.5,
        description: 'Shape multiplier applied by the selected template. The default is 1.',
      },
      detail: {
        type: 'boolean',
        description: 'Enable optional secondary geometry.',
      },
      quality: {
        enum: ['standard', 'hd'],
        default: 'standard',
        description: 'Choose the authored geometry level. Older recipes use standard when this field is absent.',
      },
      params: {
        type: 'object',
        maxProperties: 24,
        additionalProperties: {
          oneOf: [
            { type: 'number' },
            { type: 'boolean' },
            { type: 'string', minLength: 1, maxLength: 60 },
          ],
        },
        description:
          "Optional model-specific structural knobs declared in the model's capabilities.params manifest (for example bays, roofPitch, awning, colorway, or tone).",
      },
    },
  };
}
