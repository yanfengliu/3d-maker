import { makeCompactPackMeta } from '../legacy-meta-helpers.ts';
import type { ExpansionMetaItem, PackTaxonomyHint } from '../types.ts';

export const packTaxonomy: PackTaxonomyHint = {
  "themeId": "airport",
  "themeLabel": "Airport & Travel",
  "collectionId": "airport-janitor",
  "collectionLabel": "Janitor & Custodial"
};

export const airportJanitorOpsMeta: readonly ExpansionMetaItem[] = makeCompactPackMeta(
  {"pack":"airport-janitor-ops","prefix":"AJ","category":"Object","browseCategory":"prop","theme":"airport","collection":"airport-janitor","baseTags":["airport"]},
  [
    ["janitor-housekeeping-cart",1,"#355c82","#e2ad28","janitor custodial housekeeping cart cleaning trolley","Classic 3-shelf rolling custodial cart with front mop platform, vinyl zippered refuse bag, side broom clips, spray bottles, and hinged bag lid."],
    ["mop-wringer-bucket",2,"#e6b422","#304352","janitor custodial mop bucket wringer cleaning","Iconic yellow rolling industrial mop bucket on 4 casters with side-press wringer housing, cotton mop handle, and pivoting wringer lever."],
    ["wet-floor-a-frame-sign",3,"#f0bd1f","#283038","janitor custodial wet-floor caution sign safety","Fold-out yellow caution A-frame floor warning sign with slip icon panel, carry handle slot, top flasher clip, and hinged back leg.","Wet Floor A-Frame Sign"],
    ["ride-on-floor-scrubber",4,"#2c6c94","#e89d22","janitor custodial scrubber floor-machine concourse cleaning","Compact airport concourse ride-on auto-scrubber machine with twin rotary deck brushes, squeegee tail, steering wheel, roof beacon, and spinning scrub brush.","Ride-On Floor Scrubber"],
    ["walk-behind-floor-buffer",5,"#465866","#d9483b","janitor custodial buffer polisher terrazzo cleaning","Commercial rotary terrazzo floor polisher with wide circular skirt housing, twin transport wheels, ergonomic T-handle, and spinning buff pad.","Walk-Behind Floor Buffer"],
    ["commercial-backpack-vac-dock",6,"#2f5d6b","#e07a24","janitor custodial vacuum backpack-vac charging-dock cleaning commercial","Janitor closet charging stand holding a canister backpack vacuum with padded harness, coiled suction hose, floor shoe, and pivoting vacuum wand.","Backpack Vacuum Dock"],
    ["terminal-trash-recycling-bin",7,"#7f8c94","#2872a8","janitor custodial trash recycling waste-bin concourse","Three-stream airport concourse stainless and painted waste, recycling, and compost station with color-coded drop hoods and hinged service door.","Terminal Recycling Station"],
    ["restroom-supply-trolley",8,"#4a6274","#3ca391","janitor custodial restroom trolley supplies replenishment","Restroom replenishment rolling caddy stocked with jumbo paper-towel rolls, soap jugs, tissue packs, chemical lockbox, and hinged top lid."],
    ["spill-response-caddy",9,"#e8b31a","#c9382b","janitor custodial spill-kit hazmat drum-cart safety","Bright hazard mobile liquid and bio spill response drum cart with absorbent pads, scoop shovel clip, warning cones, and hinged drum lid."],
    ["window-cleaning-lift-cart",10,"#2d6a8e","#e6a825","janitor custodial window-cleaning squeegee water-fed-pole cart","Compact concourse glass-maintenance rolling cart with pure-water tank, hose reel, squeegee tray, and telescopic sliding water-fed pole.","Window Cleaning Cart"],
    ["baggage-sizer-frame",11,"#2b4a70","#e09d24","terminal-ops gate baggage-sizer carry-on airline","Airline gate carry-on tubular steel and placard bag-size checker cage with integrated weight base and pivoting sizer gauge flap.",null,null,"airport-terminal-ops"],
    ["retractable-stanchion-pair",12,"#8a969e","#23588f","terminal-ops stanchion queue barrier belt crowd-control","Twin weighted brushed-steel airport queue posts linked by a taut retractable belt barrier with queue sign frame and swiveling belt reel.",null,null,"airport-terminal-ops"],
    ["gate-boarding-podium",13,"#35506e","#d89b2b","terminal-ops gate boarding podium desk scanner","Airline gate agent stand-up desk with dual monitor privacy hood, boarding-pass optical scanner slot, PA handset, and hinged desk drawer.",null,null,"airport-terminal-ops"],
    ["airport-wheelchair-assist",14,"#2c5a84","#e0a224","terminal-ops wheelchair accessibility passenger-assist mobility","Terminal passenger-assistance transport wheelchair with brake push handles, rear luggage basket, folding armrests, and pivoting foot plate.","Airport Assist Wheelchair",null,"airport-terminal-ops"],
    ["security-bin-return-rack",15,"#7e8a92","#3e6285","terminal-ops security tsa bins checkpoint roller-rack","Checkpoint stainless return-roller dolly stacked with molded grey screening trays, upright return sign mast, and sliding top tray.",null,null,"airport-terminal-ops"],
    ["baggage-scale-conveyor",16,"#859199","#28648c","terminal-ops check-in baggage-scale conveyor luggage","Check-in counter stainless baggage weigh deck with digital weight display pillar, short textured belt bed, and rotating conveyor roller.",null,null,"airport-terminal-ops"],
    ["lost-and-found-locker-bank",17,"#46586b","#e09a26","terminal-ops lockers lost-and-found baggage-storage kiosk","Modular smart airport baggage storage locker bank with central touchscreen keypad kiosk, numbered doors, and hinged locker door.","Smart Locker Bank",null,"airport-terminal-ops"],
    ["terminal-aed-wall-kiosk",18,"#c9332b","#f0ece1","terminal-ops aed defibrillator emergency medical safety","High-visibility concourse defibrillator emergency cabinet on weighted pedestal stand with top alarm strobe, interior AED pack, and hinged cabinet door.","Terminal AED Kiosk",null,"airport-terminal-ops"],
    ["airport-courtesy-cart",19,"#d8e0e6","#276599","terminal-ops courtesy-cart shuttle electric-cart concourse","Multi-seat electric concourse passenger shuttle cart with weather canopy, amber roof beacon, cushioned bench seats, and turning steering wheel.",null,"vehicle","airport-terminal-ops"],
    ["ground-crew-chock-cone-rack",20,"#3d4c59","#e8a81e","terminal-ops tarmac wheel-chocks safety-cones ground-crew","Tarmac safety storage cart holding yellow rubber aircraft wheel chocks, orange safety cones, side towbar, and hinged rack latch.","Ground Crew Chock Rack",null,"airport-terminal-ops"],
  ],
);
