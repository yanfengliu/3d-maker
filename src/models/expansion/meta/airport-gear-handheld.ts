import { makeCompactPackMeta } from '../legacy-meta-helpers.ts';
import type { ExpansionMetaItem, PackTaxonomyHint } from '../types.ts';

export const packTaxonomy: PackTaxonomyHint = {
  "themeId": "airport",
  "themeLabel": "Airport & Travel",
  "collectionId": "airport-staff-gear",
  "collectionLabel": "Staff & Travel Handhelds"
};

export const airportGearHandheldMeta: readonly ExpansionMetaItem[] = makeCompactPackMeta(
  {"pack":"airport-gear-handheld","prefix":"AG","category":"Object","browseCategory":"ultra","theme":"airport","collection":"airport-staff-gear","baseTags":["airport"]},
  [
    ["security-metal-wand",1,"#2f3d4c","#e09b28","security tsa wand metal-detector checkpoint handheld","Checkpoint handheld metal-detector wand seated in a desktop dock cradle with paddle sensor blade, alert LED bar, and toggling power switch."],
    ["boarding-pass-scanner",2,"#2d5678","#e68c2e","gate boarding scanner barcode qr handheld","Ergonomic gate handheld barcode and QR ticket scanner in a charging dock with protective bumper snout, optical window, and pivoting scan trigger."],
    ["marshalling-signal-wands",3,"#eb6524","#283644","tarmac ramp marshalling wands signal ground-crew","Matched pair of glowing orange-cone tarmac aircraft marshalling light wands in a twin holster base with wrist lanyards and pivoting left wand."],
    ["janitor-spray-caddy",4,"#36688d","#df8c26","janitor custodial cleaning caddy spray-bottle handheld","Divided molded custodial cleaning carry caddy loaded with trigger spray bottles, rolled microfiber cloths, detachable scrub brush, and pivoting trigger."],
    ["lobby-broom-dustpan",5,"#2d6a6b","#d9982b","janitor lobby broom dustpan sweeper custodial","Upright long-handle airport lobby sweeper broom clipped cleanly to a self-standing flip-lid dustpan with pivoting scoop bucket.","Lobby Broom & Dustpan"],
    ["extendable-window-squeegee",6,"#3a6c94","#e0a229","janitor window squeegee telescoping terminal cleaning","Telescoping aluminum terminal glass-washer pole in a floor stand with sliding inner shaft, twin rubber squeegee blade, and microfiber scrubber bar."],
    ["ramp-two-way-radio",7,"#35424e","#e89624","ramp ground-ops radio walkie-talkie comms handheld","Heavy-duty airport ground-ops walkie-talkie seated in a desktop charger with rotary channel knob, detachable speaker mic, and sliding whip antenna.","Ramp Two-Way Radio"],
    ["flight-crew-clipboard",8,"#7d8c96","#284a70","pilot flight-crew clipboard manifest dispatch handheld","Brushed-aluminum airline storage clipboard angled on an ops stand with flight manifest sheets, detachable crew pen, storage tray, and pivoting clip."],
    ["baggage-scale-handheld",9,"#2f5d7c","#e0892a","traveler luggage baggage-scale weighing digital handheld","Compact traveler digital luggage hanging scale suspended on a display stand with ergonomic T-grip, backlit LCD readout, nylon strap, and pivoting hook."],
    ["customs-passport-reader",10,"#3b4856","#2c6e8f","customs immigration passport reader scanner biometric","Desktop biometric passport and e-ID optical swipe scanner with recessed glass platen, detachable e-passport booklet, status bar, and hinged scan cover."],
    ["portable-label-printer",11,"#34414d","#e87f24","baggage label-printer thermal barcode tag handheld","Rugged belt-clip thermal baggage-tag handheld printer in a desk cradle with emerging barcode ticket strip, internal roll, and hinged paper bay lid."],
    ["airport-cafe-coffee-tray",12,"#9e7d58","#2c5a4a","cafe coffee tray carrier traveler concourse","Molded 4-cup concourse takeaway coffee carrier loaded with sleeved lidded travel cups, wooden stirrers, detachable pastry bag, and pivoting cup lid."],
    ["duty-free-shopping-bag",13,"#1f446b","#d6a43c","duty-free shopping tote bag retail traveler","Crisp tamper-evident duty-free boutique carry tote with braided cord handles, security ribbon seal, detachable gift box, and pivoting front handle.","Duty-Free Shopping Bag"],
    ["travel-neck-pillow-kit",14,"#3b5875","#d97a38","traveler neck-pillow sleep-mask comfort flight cabin","Contoured U-shaped memory-foam flight neck pillow on a display collar with detachable sleep mask, earplug pod, and pivoting front snap clasp."],
    ["hi-vis-ramp-safety-vest",15,"#c4d82e","#e86824","ramp safety-vest hi-vis reflective wearable ground-crew","High-visibility lime and orange tarmac reflective safety vest on a torso stand with twin silver chest stripes, detachable radio clip, and hinged zip flap.","Hi-Vis Ramp Safety Vest","attachment","airport-wearables"],
    ["aviation-headset-rig",16,"#2c5e56","#e0a232","pilot aviation headset earcups comms wearable","Noise-canceling pilot and ground-crew dual-earcup aviation headset on a flight stand with padded arch, detachable coiled cable, and pivoting mic boom.",null,"attachment","airport-wearables"],
    ["airline-captain-cap",17,"#1f2e47","#d9aa38","pilot captain cap uniform hat wearable","Classic peaked airline pilot uniform officer cap on a display block with braided gold visor band, laurel bill trim, and pivoting winged crest badge.",null,"attachment","airport-wearables"],
    ["janitor-utility-belt",18,"#3d4c5c","#e09a28","janitor custodial utility-belt holster key-reel wearable","Heavy canvas custodial waist tool belt on a display form with bottle holster, glove clip, detachable key reel, and hinged center supply pouch.",null,"attachment","airport-wearables"],
    ["travel-sling-crossbody",19,"#355466","#d67335","traveler sling crossbody rfid passport-bag wearable","Compact anti-theft RFID passport crossbody travel sling bag on a display stand with quick-release buckle, detachable tag pod, and hinged front flap.",null,"attachment","airport-wearables"],
    ["security-badge-lanyard-rig",20,"#234c78","#e04238","security sida badge lanyard credential wearable","Airport SIDA clear ID credential sleeve on a collar display stand with retractable reel lanyard, detachable access card, and pivoting badge reel.",null,"attachment","airport-wearables"],
  ],
);
