import { makeObjectPackMeta } from '../legacy-meta-helpers.ts';
import type { ExpansionMetaItem, PackTaxonomyHint } from '../types.ts';

export const packTaxonomy: PackTaxonomyHint = {
  themeId: 'architecture',
  themeLabel: 'Architecture & Buildings',
  collectionId: 'peninsula-houses',
  collectionLabel: 'California Peninsula Houses',
};

export const peninsulaHousesMeta: readonly ExpansionMetaItem[] = makeObjectPackMeta(
  'peninsula-houses',
  'PH',
  'building',
  [
    ['peninsula-california-ranch', 1, '#e4d8c5', '#4c6654', 'house ranch stucco garage california', 'Single-story California Ranch with hipped roof, porch, and garage.', 'California Ranch House'],
    ['peninsula-craftsman-bungalow', 2, '#ccd4ca', '#6e3d2f', 'house craftsman bungalow porch gable', 'Bay Area Craftsman bungalow with stone piers, eaves, and chimney.', 'Bay Area Craftsman Bungalow'],
    ['peninsula-spanish-mission', 3, '#ede2cf', '#a6583d', 'house spanish mission terracotta stucco', 'Spanish Mission stucco home with terracotta roof and mission parapet.', 'Spanish Mission Stucco Home'],
    ['peninsula-midcentury-eichler', 4, '#c8b9a3', '#d46a34', 'house midcentury eichler modern', 'Peninsula Mid-Century Eichler with clerestory roof and exposed beams.', 'Mid-Century Modern Eichler'],
    ['peninsula-two-story-bay', 5, '#d6dce0', '#39546e', 'house two-story bay-window suburban', 'Two-story Peninsula home with upper bay window over garage and porch.', 'Two-Story Peninsula Bay Home'],
  ],
);
