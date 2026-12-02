// Only equivalent words can substitute for a tag in a query. A narrower term can
// contribute its broader facet when indexing without making the converse true.
const EQUIVALENTS = {
  human: 'humans person persons people', humanoid: 'humanoids', robot: 'robots bot bots automaton automata',
  chair: 'chairs', stool: 'stools', bench: 'benches', sofa: 'sofas couch', table: 'tables',
  desk: 'desks', cabinet: 'cabinets cupboard', wardrobe: 'armoire', shelf: 'shelves', rack: 'racks',
  stand: 'stands', counter: 'counters', mirror: 'mirrors', lamp: 'lamps', clock: 'clocks',
  door: 'doors', gate: 'gates', window: 'windows', cart: 'carts trolley trolleys',
  suitcase: 'suitcases valise', backpack: 'rucksack', bag: 'bags', fridge: 'refrigerator',
  towel: 'towels', 'hot-tub': 'jacuzzi hottub', umbrella: 'umbrellas', planter: 'planters',
  plant: 'plants', sign: 'signs', tv: 'television', hat: 'hats', key: 'keys', tram: 'tramcar',
  bellhop: 'bellman', guest: 'guests', corridor: 'hallway', bartender: 'mixologist',
  exterior: 'outdoor outdoors', interior: 'indoor indoors', wood: 'wooden timber', tool: 'tools',
};

const BROADER_TAGS = {
  chair: 'armchair', stool: 'barstool barstools', sofa: 'loveseat banquette', ottoman: 'footstool',
  bed: 'bunk daybed crib cot', cabinet: 'credenza sideboard hutch', podium: 'lectern',
  lamp: 'lantern lanterns sconce chandelier', cart: 'wagon', bag: 'duffel tote briefcase',
  coffee: 'espresso', tea: 'teapot', wine: 'champagne', bar: 'cocktail', buffet: 'chafing',
  lounger: 'chaise', sign: 'signpost', tv: 'flatscreen', laundry: 'hamper',
  fitness: 'dumbbell treadmill barbell', hat: 'sun-hat', robe: 'bathrobe', bus: 'minibus',
  boat: 'sailboat tugboat ferry', aircraft: 'biplane seaplane helicopter starfighter',
  housekeeping: 'maid', restaurant: 'bistro', conference: 'boardroom', pool: 'poolside',
  exterior: 'curbside', spa: 'massage', patio: 'terrace',
  wood: 'walnut oak teak cedar maple mahogany', metal: 'steel stainless iron chrome brass bronze copper',
  stone: 'marble travertine', upholstered: 'boucle',
};

const WORDS = (
  'chair stool bench sofa ottoman table desk console cabinet wardrobe closet bookcase shelf rack stand podium '
  + 'vanity dresser mirror lamp clock piano door gate window cart luggage suitcase baggage '
  + 'backpack bag safe minibar fridge oven stove grill fryer mixer coffee kettle tea wine buffet bathtub shower '
  + 'toilet sink towel sauna umbrella lounger cabana planter plant tree sign kiosk booth stall tv projector laundry '
  + 'ironing hat helmet robe keycard key shuttle bus van truck train boat ship drone rover motel '
  + 'bungalow villa cabin house bakery library lighthouse windmill tower bridge canopy pavilion hospitality resort '
  + 'lobby reception concierge bellhop doorman valet housekeeping suite bedroom bathroom kitchen dining '
  + 'restaurant cafe banquet ballroom conference office spa pool beach patio balcony garden courtyard corridor entryway '
  + 'airport travel commercial residential waiter bartender chef barista pilot therapist lifeguard manager engineer '
  + 'porter receptionist attendant greeter technician executive apron tailcoat greatcoat waistcoat mansard veranda '
  + 'rollaway evening summer gold brass bronze copper marble stone wood bamboo rattan velvet leather linen '
  + 'upholstered glass ceramic brick vintage retro modern victorian luxury boutique folding wheeled sliding portable '
  + 'wellness vacation tourist vault entry human humanoid robot'
).split(' ');

function indexGroups(groups: Readonly<Record<string, string>>): Map<string, string> {
  const index = new Map<string, string>();
  for (const [tag, words] of Object.entries(groups)) {
    for (const word of words.split(' ')) index.set(word, tag);
  }
  return index;
}

const equivalents = indexGroups(EQUIVALENTS);
const broader = indexGroups(BROADER_TAGS);
const keywords = new Set(WORDS);

export function canonicalTag(tag: string): string {
  return equivalents.get(tag) ?? tag;
}

export function addWordTags(word: string, add: (tag: string) => void): void {
  const tag = canonicalTag(word);
  const parent = broader.get(tag);
  if (keywords.has(tag) || tag !== word || parent) add(tag);
  if (parent) add(parent);
}
