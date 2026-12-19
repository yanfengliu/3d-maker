import { makeCompactPackMeta } from '../legacy-meta-helpers.ts';
import type { ExpansionMetaItem, PackTaxonomyHint } from '../types.ts';

export const packTaxonomy: PackTaxonomyHint = {
  "themeId": "airport",
  "themeLabel": "Airport & Travel",
  "collectionId": "airport-store-retail",
  "collectionLabel": "Duty-Free & Retail"
};

export const airportStoreRetailMeta: readonly ExpansionMetaItem[] = makeCompactPackMeta(
  {"pack":"airport-store-retail","prefix":"AS","category":"Object","browseCategory":"prop","theme":"airport","collection":"airport-store-retail","baseTags":["airport","retail"]},
  [
    ["duty-free-perfume-display",1,"#2b384c","#d4a957","duty-free perfume fragrance display turntable boutique","Tiered circular duty-free fragrance island with faceted glass perfume flacons, illuminated boutique header arch, and rotating tester turntable.","Duty-Free Perfume Display"],
    ["airport-book-magazine-rack",2,"#3c5870","#d8763e","newsstand books magazines rack shelving","Slanted terminal newsstand paperback and glossy magazine fixture with tiered rows of colorful publications and hinged bestseller feature display.","Airport Book & Magazine Rack"],
    ["travel-pillow-stand",3,"#3e6d7a","#e09c44","pillow neck-pillow spinner kiosk travel-comfort","Freestanding airport kiosk spinner rack loaded with U-shaped memory-foam neck pillows, hanging sleep eye masks, and rotating carousel column.","Travel Pillow Spinner Stand"],
    ["grab-and-go-cooler",4,"#344758","#4ea078","cooler refrigerator beverages sandwiches market","Open-front refrigerated concourse market cooler stocked with bottled drinks, triangular sandwiches, salad bowls, price rails, and hinged night curtain.","Grab-and-Go Beverage Cooler"],
    ["duty-free-liquor-cabinet",5,"#6b452c","#cfa04a","duty-free liquor spirits cabinet showcase vitrine","Illuminated amber-walnut and brass duty-free spirits display cabinet with sculpted bottles, gold price plaques, and hinged glass showcase door.","Duty-Free Spirits Cabinet"],
    ["souvenir-gift-carousel",6,"#3c5a78","#d95b48","souvenir gifts postcards snowglobe carousel","Rotating four-sided airport souvenir merchandising tower with postcard wire pockets, domed snowglobes, keychain pegs, and crown topper."],
    ["chocolate-confection-gondola",7,"#5c3728","#dfb04c","duty-free chocolate confectionery sweets gondola island","Tiered duty-free island gondola heaped with triangular chocolate bars and ribboned truffle gift boxes beneath an illuminated arch with sliding promo drawer."],
    ["airport-electronics-kiosk",8,"#2c3644","#3b94c4","electronics headphones tech adapters kiosk","Travel-tech retail counter displaying over-ear headphones, power banks, universal travel adapters, backlit totem signage, and pivoting demo tablet."],
    ["sunglasses-display-tower",9,"#30353d","#c89a56","duty-free sunglasses eyewear mirror tower boutique","Tall rotating duty-free eyewear pedestal pairing vertical vanity mirrors with stacked sunglass display rows on a weighted bronze-trimmed plinth."],
    ["airport-pastry-vitrine",10,"#7a5338","#d99b44","cafe bakery pastry vitrine display-case","Glass-fronted concourse cafe bakery counter vitrine displaying croissants, muffins, and glazed tarts on trays with hinged rear service door."],
    ["self-checkout-retail-kiosk",11,"#394c60","#3da388","checkout kiosk pos scanner terminal","Compact airport store self-checkout pedestal with angled touchscreen monitor, flatbed barcode scanner, card reader, bagging shelf, and hinged receipt flap.","Self-Checkout Retail Kiosk"],
    ["airport-coffee-condiment-bar",12,"#523e32","#c87a3e","coffee cafe condiment bar waste-chute","Terminal cafe condiment island equipped with cup-lid towers, napkin dispenser, thermal creamer carafes, and recessed waste bay with hinged chute flap.","Coffee Condiment & Waste Bar"],
    ["plush-toy-gift-bin",13,"#8c623e","#d9584e","plush toys souvenir bin kids","Rounded wood-and-wire airport souvenir dump bin filled with stylized plush teddy bears and chunky jetliners beneath a pivoting overhead sign header."],
    ["luggage-shop-display-riser",14,"#3c4652","#c27b48","luggage suitcase boutique plinth riser","Multi-tier concourse luggage boutique stepped plinth displaying sample hardshell carry-ons beneath a portal frame with rotating hero turntable.","Luggage Boutique Display Riser"],
    ["pharmacy-travel-aisle-rack",15,"#3b7088","#d95448","pharmacy toiletries first-aid endcap shelving","Compact airport travel-essentials pharmacy endcap stocked with toiletry bottles, first-aid kits, snacks, medical cross header, and hinged security lockbox.","Travel Pharmacy Endcap Rack"],
    ["currency-exchange-booth",16,"#2b4866","#d8a642","currency forex exchange booth kiosk","Compact concourse foreign-exchange teller kiosk with security counter glass, intercom disc, illuminated rate-board marquee, and sliding stainless pass tray."],
    ["airport-vending-pharmacy",17,"#2e3b4e","#e0783c","vending automated electronics pharmacy machine","Automated airport travel-gear and electronics vending kiosk with illuminated glass product grid, keypad, contactless reader, and hinged pickup flap.","Travel-Gear Vending Machine"],
    ["shoe-shine-station",18,"#5e3828","#cfa046","shoe-shine chair lounge concourse brass","Classic raised airport concourse shoe-shine throne armchair with tufted upholstery, brass safety rails, polish valet caddy, and pivoting footrest arm.","Concourse Shoe-Shine Station"],
    ["airport-flower-kiosk",19,"#3c6352","#e06c7a","flowers bouquet arrivals kiosk florist","Stepped concourse arrivals bouquet stand holding galvanized flower buckets bursting with wrapped blossoms beneath a pivoting striped awning sign.","Arrivals Concourse Flower Kiosk"],
    ["terminal-charging-bar",20,"#465666","#d99038","charging power usb lounge bar-stool","High-top airport power and USB charging work counter with integrated outlet towers, overhead task-lamp rail, laptop station, and swiveling bar stool.","Terminal Power Charging Bar"],
  ],
);
