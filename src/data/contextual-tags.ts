import type { BrowseCategory } from './browse.ts';

// These words have distinct senses in model descriptions. Match the surrounding phrase
// so that a control bar, a conveyor bed and a ship's helm keep their own meanings.
const phrases: ReadonlyArray<readonly [string, RegExp]> = [
  ['bed', /\b(?:bunk|canopy|double|examination|guest|hospital|king|queen|single|sofa|twin) beds?\b/],
  ['bar', /\b(?:espresso|coffee|cocktail|condiment|fountain|wine) bar\b|\bbar (?:apron|cart|counter|stool|trolley)\b/],
  ['bell', /\b(?:alarm|boiler|call|church|fog|harvest|ringing(?: brass)?|school|service|summit|swinging|temple) bells?\b|\bbell tower\b/],
  ['magic-staff', /\b(?:arcane|lantern|magic|mage|runic|totem|wizard) staff\b/],
  ['suitcase', /\b(?:cabin|checked|hardshell|luggage|steamer|travel) trunks?\b/],
  ['elevator', /\b(?:elevator|lift) (?:cab|car|door|lobby|pod|portal|shaft|surround)\b|\b(?:freight|passenger|service) (?:elevator|lift)\b/],
  ['stove', /\b(?:burner|cooking|electric|gas|kitchen|wok) range\b(?! hood)|\brange (?:stove|burner)\b/],
  ['plant', /\b(?:coconut|date|entry|kentia|potted|tropical) palms?\b|\bpalm (?:fronds?|grove|leaves|planter|trees?)\b/],
  ['tree', /(?<!\bcoat )\btrees?\b/],
  ['hat', /\bhats?\b(?! (?:roof|shaped|steeple)\b)/],
  ['hat', /\b(?:aviator|baseball|captain|flat|gnome|mortarboard|officer|peaked|pillbox|pointed|press|service|visor|work) cap\b/],
  ['helmet', /\b(?:crown|great|knight|plumed|winged) helm\b/],
  ['counter', /\b(?:bakery|bar|buffet|chafing|check in|checkout|conveyor|fountain|kiosk|kitchen|reception|retail|security|serving|shop|sushi|work) counter\b|\bcounter (?:bar stool|glass|shutter|stool|vitrine)\b/],
  ['hotel', /(?<!\b(?:bee|bug|insect|pollinator) )\bhotels?\b/],
  ['dining', /\b(?:food|service|serving|silver) cloche\b/],
  ['sun-hat', /\bsun hats?\b/],
  ['bathtub', /\b(?:bath|bathing|clawfoot|hot|soaking|whirlpool) tub\b/],
  ['glass', /\bglazed (?:(?:cedar|french|menu|oven|porthole|showcase|upper|viewing) )?(?:bay|cab|cabinet|casements?|cold frame|doors?|mullions?|sashes|windows?|wings?)\b|\bglazed bus stop shelter\b/],
  ['fountain', /\bfountains?\b(?! (?:grass|pen)s?\b)/],
];

export function addContextualTags(name: string, description: string, category: BrowseCategory, add: (tag: string) => void): void {
  const title = name.toLowerCase().replace(/-/g, ' ');
  const text = `${title}. ${description.toLowerCase().replace(/-/g, ' ')}`;
  for (const [tag, phrase] of phrases) if (phrase.test(text)) add(tag);
  if (/\b(?:clothes|commercial|front load|laundry|top load) washer\b/.test(text)) {
    add('washer');
    add('laundry');
  }
  if (['bed', 'bar', 'bell', 'counter', 'elevator'].includes(title)) add(title);

  if (['character', 'attachment'].includes(category) && /\baprons?\b/.test(text)) add('apron');
  if (category === 'character') {
    if (/\b(?:staff member|(?:airport|hotel|kitchen|medical|service|support) staff)\b/.test(text)) add('staff');
    if (/\b(?:wearing|wears|and) (?:a )?(?:\w+ )?cap\b/.test(text)) add('hat');
    if (/\bcrested (?:\w+ )?helm\b/.test(text)) add('helmet');
  }
  if (/\brolling (?:\w+ ){0,2}(?:axles|wheels|casters)\b|\bon (?:\w+ ){0,2}casters\b/.test(text)
    || /\brolling (?:[a-z]+ ){0,4}(?:bucket|cabinet|caddy|cart|duffel|hamper|lounger|podium|seat|suitcase|tote|trolley)\b/.test(text)
    || (/\brolling\b/.test(title) && /\b(?:cabinet|rack|stand)\b/.test(title))) add('wheeled');
}
