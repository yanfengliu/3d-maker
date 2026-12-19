import { makeObjectPackMeta } from '../legacy-meta-helpers.ts';
import type { ExpansionMetaItem, PackTaxonomyHint } from '../types.ts';

export const packTaxonomy: PackTaxonomyHint = {
  themeId: 'garden',
  themeLabel: 'Garden & Outdoor',
  collectionId: 'peninsula-trees',
  collectionLabel: 'California Peninsula Trees & Shrubs',
};

export const peninsulaTreesMeta: readonly ExpansionMetaItem[] = makeObjectPackMeta(
  'peninsula-trees',
  'PT',
  'terrain',
  [
    ['california-coast-live-oak', 1, '#43683b', '#678b4b', 'tree oak shade california canopy', 'Gnarled coast live oak with flared roots, boughs, and matte canopy.'],
    ['peninsula-broadleaf-tree', 2, '#4c7a40', '#79a354', 'tree sycamore street broadleaf', 'Bay Area sycamore street tree with forked limbs and airy leaf pads.', 'Peninsula Sycamore Shade Tree'],
    ['italian-cypress-tree', 3, '#32593a', '#4d7a4c', 'tree cypress conifer columnar', 'California Italian cypress with bark trunk and tufted vertical fronds.', 'Mediterranean Italian Cypress'],
    ['ornamental-flowering-tree', 4, '#4e7b44', '#e39ab4', 'tree blossom cherry magnolia', 'Peninsula flowering street tree with forked limbs and pink blossoms.', 'Flowering Ornamental Tree'],
    ['california-garden-shrub', 5, '#46733f', '#d97b96', 'shrub bush hedge garden yard', 'Multi-stemmed coastal garden shrub with layered leaves and flower buds.', 'California Coastal Garden Shrub'],
  ],
);
