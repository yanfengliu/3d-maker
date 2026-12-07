import type { ModelParamSpec } from '../../../capabilities/schema';
import type { BrowseCategory } from '../../../data/browse';
import type { ExpansionMetaItem, ModelScaleClass, PackTaxonomyHint } from '../types.ts';

export const packTaxonomy: PackTaxonomyHint = {
  themeId: 'venice',
  themeLabel: 'Venice & Adriatic',
  collectionId: 'venice-lagoon',
  collectionLabel: 'Venetian Vessels, Street & Canal Craft',
  tags: ['venice', 'lagoon', 'maritime'],
};

const CW = (d: string): ModelParamSpec => ({
  name: 'colorway', label: 'Colorway', type: 'choice', default: d,
  options: [
    { value: 'actv-lagoon', label: 'ACTV Lagoon' },
    { value: 'canaletto-ochre', label: 'Canaletto Ochre' },
    { value: 'istrian-dusk', label: 'Istrian Dusk' },
  ],
});

const TONE: ModelParamSpec = { name: 'tone', label: 'Surface wear', type: 'range', min: 0, max: 1, step: 0.05, default: 0.32 };
const TGL = (name: string, label: string): ModelParamSpec => ({ name, label, type: 'toggle', default: true });

type Row = readonly [string, BrowseCategory, string, string, string, string, string, readonly ModelParamSpec[], ModelScaleClass?];

const GONDOLIER_PARAMS: readonly ModelParamSpec[] = [
  { name: 'stripeStyle', label: 'Maglia stripe', type: 'choice', default: 'classic', options: [{ value: 'classic', label: 'Classic bands' }, { value: 'broad', label: 'Broad regatta' }] },
  { name: 'complexion', label: 'Complexion', type: 'choice', default: 'olive', options: [{ value: 'fair', label: 'Fair' }, { value: 'olive', label: 'Olive' }, { value: 'tan', label: 'Warm tan' }, { value: 'brown', label: 'Deep brown' }] },
  { name: 'hair', label: 'Hairstyle', type: 'choice', default: 'short', options: [{ value: 'short', label: 'Short' }, { value: 'curls', label: 'Curly' }, { value: 'silver', label: 'Silver' }] },
];

const ROWS: readonly Row[] = [
  ['venetian-vaporetto', 'vehicle', 'Venetian ACTV Vaporetto', '#ede8dc', '#d99e26', 'Venetian waterbus with bow boarding well, wheelhouse, glazed salon, and radar.', 'boat waterbus ferry transit maritime vehicle', [CW('actv-lagoon'), TONE, TGL('canopyTrim', 'Deck railings'), TGL('lifebuoys', 'Side lifebuoys')]],
  ['venetian-water-taxi', 'vehicle', 'Venetian Mahogany Water Taxi', '#7a3c22', '#e4d8c0', 'Varnished mahogany motoscafo with flared bow, raked windshield, sunroof, and cockpit.', 'boat taxi mahogany motoscafo maritime vehicle', [CW('canaletto-ochre'), TONE, TGL('sunroofOpen', 'Vent rail trim'), TGL('bowCleats', 'Deck hardware')]],
  ['venetian-refuse-barge', 'vehicle', 'Venetian Municipal Refuse Barge', '#3d605b', '#d48a29', 'Lagoon work barge with twin lidded waste skips, tire fenders, and deck crane.', 'boat barge municipal crane workboat maritime vehicle', [CW('actv-lagoon'), TONE, TGL('skipLids', 'Skip cover hatches'), TGL('fenderTires', 'Hull tire fenders')]],
  ['venetian-handcart-porter', 'prop', 'Venetian Porter Handcart', '#8f643c', '#496173', 'Stair-climbing carrello handcart with alloy frame, spoked wheels, and strapped crates.', 'handcart carrello porter logistics cargo prop', [CW('canaletto-ochre'), TONE, TGL('cargoStack', 'Upper linen parcel'), TGL('lashingStraps', 'Cargo tie straps')], 'real-prop'],
  ['venetian-street-lantern', 'prop', 'Venetian Ferale Street Lantern', '#2f363c', '#e4bc6c', 'Fluted cast-iron ferale lamppost on an Istrian plinth with scrolled glazed cage.', 'lantern lamppost lighting street iron prop', [CW('istrian-dusk'), TONE, TGL('scrollBrackets', 'Wrought scroll arms'), TGL('cupolaFinial', 'Copper spire finial')]],
  ['venetian-gondolier', 'character', 'Venetian Gondolier', '#1f3554', '#b82936', 'Rigged Venetian gondolier in striped maglia jersey, neckerchief, and boater hat.', 'character humanoid gondolier sailor maritime human', GONDOLIER_PARAMS, 'real-prop'],
  ['venetian-wellhead', 'prop', 'Venetian Istrian Wellhead', '#d6cfc1', '#353b40', 'Octagonal Istrian marble vera da pozzo wellhead with plinth, bosses, and dome lid.', 'wellhead campo stone istrian architecture prop', [CW('istrian-dusk'), TONE, TGL('reliefPanels', 'Carved bosses'), TGL('ironDome', 'Riveted cover bands')]],
  ['venetian-bricola', 'prop', 'Venetian Lagoon Bricola', '#6e5641', '#c44234', 'Three-pile lashed oak navigation dolphin with waterline wear, collars, and daymark.', 'bricola piling dolphin navigation channel maritime prop', [CW('canaletto-ochre'), TONE, TGL('daymarkSign', 'Channel daymark'), TGL('ironCollars', 'Forged tie bands')]],
];

export const veniceLagoonMeta: readonly ExpansionMetaItem[] = ROWS.map(([id, browseCategory, name, primary, accent, description, tags, params, scaleClass = 'studio'], idx) => ({
  id,
  code: `VN-${String(idx + 1).padStart(2, '0')}`,
  category: browseCategory === 'character' ? 'Character' : 'Object',
  browseCategory,
  name,
  primary,
  accent,
  description,
  pack: 'venice-lagoon',
  kit: 'venice-lagoon',
  scaleClass,
  theme: 'venice',
  collection: 'venice-lagoon',
  tags: ['venice', 'lagoon', ...tags.split(' ')],
  params,
}));
