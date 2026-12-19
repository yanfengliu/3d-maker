import { makeCompactPackMeta } from '../legacy-meta-helpers.ts';
import type { ExpansionMetaItem, PackTaxonomyHint } from '../types.ts';

export const packTaxonomy: PackTaxonomyHint = {
  "themeId": "airport",
  "themeLabel": "Airport & Travel",
  "collectionId": "airport-staff",
  "collectionLabel": "Airport Staff"
};

export const airportPeopleMeta: readonly ExpansionMetaItem[] = makeCompactPackMeta(
  {"pack":"airport-people","prefix":"AP","category":"Character","browseCategory":"character","theme":"airport","collection":"airport-staff","baseTags":["airport","humanoid","human"]},
  [
    ["airport-janitor",1,"#1f6b75","#e3b33d","staff janitor custodian cleaning terminal maintenance","Terminal custodian in a teal work shirt, dark bib work apron, utility belt with spray pouch, detachable work cap, and sweeping custodial floor mop."],
    ["flight-attendant",2,"#1f355c","#cf3c4f","staff flight-attendant cabin-crew airline steward uniform","Airline cabin crew member in a tailored navy blazer with lapel wings badge, fluttering crimson neck scarf, manifest folio, and detachable pillbox service cap."],
    ["tsa-security-officer",3,"#234473","#d9b44a","staff tsa security checkpoint officer screening","Checkpoint security officer in a navy uniform shirt with shoulder epaulettes, shield and sleeve badges, tactical duty belt, pivoting shoulder radio mic, and detachable hip radio.","TSA Security Officer"],
    ["gate-check-in-agent",4,"#2c3d59","#2ca3b5","staff gate-agent check-in boarding counter airline","Boarding gate desk agent wearing a tailored airline waistcoat, swiveling single-ear headset mic boom, boarding tablet, and detachable gate ID badge lanyard.","Gate Check-In Agent"],
    ["ramp-baggage-handler",5,"#2c3847","#cfe32b","staff ramp baggage-handler ground-crew hi-vis tarmac","Ground ramp baggage handler in a hi-vis reflective vest, heavy work gloves, molded protective knee pads, tilting barcode tag scanner, and detachable aviation ear-defender muffs."],
    ["aircraft-marshaller",6,"#2b3b4e","#ff7315","staff marshaller tarmac ground-crew batons hi-vis","Tarmac aircraft marshaller in a hi-vis striped jacket, safety belt, reflective signal baton cuffs, waving illuminated marshalling wands, and detachable protective aviation headset."],
    ["customs-border-officer",7,"#1b2b44","#d6ae42","staff customs border immigration inspector officer","Border and customs inspector in a dark navy belted tunic with gold shield badge, shoulder epaulettes, tilting side-holstered radio, and detachable peaked service cap.","Customs & Border Officer"],
    ["air-traffic-controller",8,"#2c5878","#e08b36","staff atc air-traffic-controller tower comms radar","Control tower air traffic controller in a collared knit polo with spectacles, flight-strip clipboard, swiveling boom comms headset, and detachable tower badge lanyard."],
    ["airport-paramedic",9,"#1f4e78","#d93838","staff paramedic emt medical responder emergency","Terminal EMT paramedic in a medical response polo with red cross emblem, hi-vis shoulder stripes, swaying draped stethoscope, duty belt, and detachable trauma belt pouch."],
    ["duty-free-clerk",10,"#4a253d","#dfb55c","staff duty-free clerk retail boutique concourse","Terminal duty-free boutique associate in a tailored vest with bow tie, gold nametag, swinging ribboned gift tote bag, and detachable diagonal boutique sash.","Duty-Free Clerk"],
    ["business-flyer",11,"#2c3542","#b83b4a","traveler business executive passenger suit frequent-flyer","Executive business traveler in a crisp tailored suit coat with silk tie, spectacles, metallic wristwatch, tilting leather boarding folder, and detachable conference lanyard.",null,null,"airport-travelers"],
    ["backpacker-traveller",12,"#4e6346","#d6782d","traveler backpacker adventure hiking passenger daypack","Adventure traveler in an olive field jacket and cuffed knit beanie carrying a tilting stainless travel canteen and a detachable chest-strapped expedition daypack.",null,null,"airport-travelers"],
    ["vacation-tourist",13,"#2d939e","#e8b948","traveler tourist vacation resort passenger camera","Resort vacation traveler in a patterned collared shirt with sunglasses, tilting chest-slung travel camera, and detachable wide-brimmed straw sun hat.",null,null,"airport-travelers"],
    ["winter-ski-traveller",14,"#b8373d","#e2dcd0","traveler winter ski parka passenger cold-weather","Cold-weather ski traveler in a quilted alpine parka and draped winter scarf with hinged forehead ski goggles and a detachable pom knit toque.",null,null,"airport-travelers"],
    ["commuter-student",15,"#3c5782","#e06338","traveler student commuter hoodie headphones passenger","Young student flyer in a layered hooded sweatshirt and baseball cap wearing swiveling over-ear headphones and a detachable diagonal campus sling pack.",null,null,"airport-travelers"],
    ["senior-traveller",16,"#5d6b58","#c99c57","traveler senior retired passenger cardigan comfort","Retired traveler in a cozy knit cardigan vest with round spectacles, rolled travel guide, adjustable plush neck travel pillow, and detachable tweed flat cap.",null,null,"airport-travelers"],
    ["family-parent-traveller",17,"#6f4e68","#3e8c84","traveler family parent passenger sling neck-pillow","Family traveler in a layered travel cardigan with a crossbody diaper organizer sling featuring a hinged top flap and a detachable cushioned neck travel pillow.",null,null,"airport-travelers"],
    ["luxury-first-class-guest",18,"#3d3632","#c9a04c","traveler luxury first-class lounge passenger overcoat","First-class lounge guest in a tailored belted overcoat with designer silk scarf, gold-framed sunglasses, tilting leather travel clutch, and detachable chic fedora.","Luxury First-Class Guest",null,"airport-travelers"],
    ["athlete-team-traveller",19,"#1f497d","#e8c435","traveler athlete sports team tracksuit passenger","Team-sport traveler in a striped warm-up tracksuit jacket with team shoulder duffel sling, tilting squeeze sports bottle, and detachable athletic visor cap.",null,null,"airport-travelers"],
    ["photographer-traveller",20,"#6b5e49","#c95332","traveler photographer press camera dslr passenger","Press photographer traveler in a multi-pocket utility vest with spare lens hip pouch, tilting chest-strapped dual-lens DSLR camera, and detachable peaked press cap.",null,null,"airport-travelers"],
  ],
);
