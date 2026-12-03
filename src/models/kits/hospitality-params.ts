import type { ChoiceParamSpec, ModelParamSpec } from '../../capabilities/param-schema';

function choice(name: string, label: string, values: [string, ...string[]]): ChoiceParamSpec {
  return { name, label, type: 'choice', default: values[0], options: values.map(value => ({
    value, label: value.charAt(0).toUpperCase() + value.slice(1),
  })) };
}

export const hospitalityParams: readonly ModelParamSpec[] = [
  choice('outfit', 'Outfit', ['reception', 'porter', 'housekeeping', 'maintenance', 'dining', 'bar', 'chef', 'resort', 'evening', 'leisure', 'business', 'travel']),
  choice('complexion', 'Complexion', ['umber', 'sienna', 'peach', 'olive', 'ebony']),
  choice('hair', 'Hairstyle', ['crop', 'bun', 'bob', 'curls', 'silver']),
];

export const hotelCastParams: readonly ModelParamSpec[] = [
  ...hospitalityParams, choice('cut', 'Character cut', ['faceted', 'tailored']),
];
