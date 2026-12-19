import { makeObjectPackMeta } from '../legacy-meta-helpers.ts';
import type { ExpansionMetaItem, PackTaxonomyHint } from '../types.ts';

export const packTaxonomy: PackTaxonomyHint = {
  themeId: 'garden',
  themeLabel: 'Garden & Outdoor',
  collectionId: 'peninsula-yard-play',
  collectionLabel: 'Backyard Play & Poolside',
};

export const peninsulaYardPlayMeta: readonly ExpansionMetaItem[] = makeObjectPackMeta(
  'peninsula-yard-play',
  'PY',
  'prop',
  [
    ['backyard-trampoline', 1, '#28649c', '#d94f3a', 'backyard trampoline play lawn net', 'Circular trampoline with W-legs, spring pad, net poles, and ladder.'],
    ['wooden-swing-set', 2, '#9a6840', '#2f8a57', 'backyard swing slide playset cedar', 'Cedar A-frame swing set with play fort, ladder, and green slide.', 'Wooden A-Frame Swing Set'],
    ['inflatable-kiddie-pool', 3, '#3498cf', '#f2c938', 'backyard pool inflatable duck summer', 'Three-ring inflatable wading pool with rubber duck and beach ball.', 'Inflatable Kiddie Splash Pool'],
    ['pool-float-ring-set', 4, '#e86a88', '#f2b632', 'backyard pool floatie beach-ball', 'Flamingo-coral inflatable swim ring with beach ball and foam noodle.', 'Poolside Float Ring & Beach Ball'],
    ['backyard-bbq-grill-station', 5, '#363d44', '#c83c32', 'backyard bbq grill patio cooler', 'Hooded stainless gas BBQ grill with side shelves and red cooler.', 'Backyard BBQ Grill & Cooler'],
    ['kids-wooden-sandbox', 6, '#9d6d44', '#d94a38', 'backyard sandbox sandcastle toys', 'Cedar corner-benched sandbox with sandcastle, bucket, and shovel.', 'Cedar Kids Sandbox'],
    ['backyard-doghouse', 7, '#9e5a3b', '#eae5d8', 'backyard doghouse pet redwood', 'Pitched shingled redwood doghouse with bone sign and water bowl.', 'Redwood Shingled Doghouse'],
    ['backyard-soccer-goal', 8, '#ebeae4', '#274f7d', 'backyard soccer goal sports lawn', 'Tubular backyard soccer goal with angled stanchions, net, and ball.'],
    ['kids-ride-on-toy-car', 9, '#d63c32', '#f0c436', 'backyard toy car coupe kids', 'Red-and-yellow kids ride-on coupe with chunky wheels and headlights.', 'Kids Ride-On Coupe Toy Car'],
  ],
);
