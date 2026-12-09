// Fixed reference data and tuning values. Nothing here changes when prices are refreshed.

/** Cardmarket country id for the United Kingdom. */
export const UK = 13;

/** A booster counts as "under the cap" when some seller lists a pack below this (GBP). */
export const PRICE_CAP = 10;

/** How many of a booster's cheapest sellers count towards the "sellers in the top N" list. */
export const SELLER_TOP_N = 5;
/** Most sellers drawn in the "sellers in the top N" list. */
export const SELLER_LIST_LIMIT = 150;

/** localStorage key for the user's filters. Bump it if the saved shape changes. */
export const STORAGE_KEY = "bf3";

/** Data older than this many days is flagged in the update stamp. */
export const STALE_AFTER_DAYS = 7;

/** Order value bands (EUR) used by Cardmarket's shipping table: index i covers orders up to TIERS[i]. */
export const ORDER_VALUE_BANDS_EUR = [25, 50, 75, 100, 150, 200, 300, 500];

/** Parcel weight band (grams) for n packs. */
export const weightBand = (n) => (n == 1 ? 100 : n <= 5 ? 250 : 500);

/** Cardmarket country ids → names (sellers' home countries). */
export const COUNTRIES = {
  1: "Austria",
  2: "Belgium",
  3: "Bulgaria",
  35: "Croatia",
  5: "Cyprus",
  6: "Czech Republic",
  8: "Denmark",
  9: "Estonia",
  11: "Finland",
  12: "France",
  7: "Germany",
  14: "Greece",
  15: "Hungary",
  16: "Ireland",
  17: "Italy",
  21: "Latvia",
  19: "Lithuania",
  20: "Luxembourg",
  22: "Malta",
  23: "Netherlands",
  25: "Poland",
  26: "Portugal",
  27: "Romania",
  31: "Slovakia",
  30: "Slovenia",
  10: "Spain",
  28: "Sweden",
  13: "United Kingdom",
};

/** Set codes → names, for sets that appear in pack notes and slot labels. */
export const SET_NAMES = {
  ust: "Unstable",
  kld: "Kaladesh",
  dmu: "Dominaria United",
  tle: "Avatar Eternal",
  plst: "The List",
  grn: "Guilds of Ravnica",
  fem: "Fallen Empires",
  mom: "March of the Machine",
  tla: "Avatar",
  msc: "Marvel Super Heroes Eternal",
  ulst: "the Unfinity Un-list",
  akh: "Amonkhet",
  rna: "Ravnica Allegiance",
  hou: "Hour of Devastation",
  ltr: "Lord of the Rings",
  m19: "Core Set 2019",
  rix: "Rivals of Ixalan",
  "10e": "Tenth Edition",
  ogw: "Oath of the Gatewatch",
  war: "War of the Spark",
  aer: "Aether Revolt",
  unf: "Unfinity",
  "8ed": "Eighth Edition",
  dom: "Dominaria",
  m21: "Core Set 2021",
  xln: "Ixalan",
  msh: "Marvel Super Heroes",
  leg: "Legends",
  "7ed": "Seventh Edition",
  bro: "The Brothers' War",
  all: "Alliances",
  bfz: "Battle for Zendikar",
  soi: "Shadows over Innistrad",
  emn: "Eldritch Moon",
  mh2: "Modern Horizons 2",
  one: "Phyrexia: All Will Be One",
  "9ed": "Ninth Edition",
};

/** MTGJSON booster kinds → display names (used in the "approximate data" note). */
export const BOOSTER_KINDS = {
  play: "Play Booster",
  draft: "Draft Booster",
  set: "Set Booster",
  collector: "Collector Booster",
  default: "booster",
  jumpstart: "Jumpstart pack",
};

/** Rarity display order. */
export const RARITY_ORDER = ["mythic", "rare", "uncommon", "common", "special", "bonus"];

/** Rarity weight used to sort "in every pack" slots, rarest first. */
export const RARITY_SCORE = {
  mythic: 0,
  rare: 1,
  special: 1.5,
  bonus: 1.5,
  uncommon: 2,
  common: 3,
};

/** Sheet codes that appear inside MTGJSON sheet names → readable names. */
export const SHEET_CODE_NAMES = {
  frc: "Reality Fracture Commander",
  ecc: "Lorwyn Eclipsed Commander",
  tmc: "TMNT Eternal",
  fic: "Final Fantasy Commander",
  tle: "Avatar Eternal",
  otp: "Breaking News",
  mul: "Multiverse Legends",
  sta: "Mystical Archive",
  brr: "Retro Artifacts",
  sunf: "Sticker Sheet",
};

/**
 * Bonus sheets: set code → [display name, pattern that means the label already mentions it].
 * When a slot's Scryfall query pulls from one of these sets, its name is added to the label.
 */
export const BONUS_SHEETS = {
  spg: ["Special Guests", /guest/i],
  sta: ["Mystical Archive", /mystical/i],
  brr: ["Retro Artifacts", /retro artifact|schematic/i],
  mul: ["Multiverse Legends", /multiverse/i],
  tsb: ["Timeshifted", /timeshift/i],
  rex: ["Jurassic World", /jurassic/i],
  big: ["The Big Score", /big score/i],
  otp: ["Breaking News", /breaking/i],
  exp: ["Zendikar Expeditions", /expedition/i],
  mps: ["Kaladesh Inventions", /invention/i],
  mp2: ["Amonkhet Invocations", /invocation/i],
  wot: ["Enchanting Tales", /enchanting/i],
};

/** Hand-written labels for specific slots, keyed "setcode|mtgjsonSheetName". These win over everything. */
export const SLOT_LABEL_OVERRIDES = {
  "tsp|tsts": "Timeshifted card",
  "tsr|special": "Timeshifted card",
  "ugin|altart": "Alternate-art card",
  "eld|ancillary": "Extra card (not in Draft Boosters)",
  "thb|ancillary": "Extra card (not in Draft Boosters)",
  "cns|draft": "Draft-matters card",
  "cns|draftFoil": "Foil draft-matters card",
  "plc|colorShiftedCommon": "Colour-shifted common",
  "plc|colorShiftedUncommonRare": "Colour-shifted uncommon or rare",
  "cmr|foilUncommonExtendedart": "Foil extended-art uncommon",
  "2xm|foilSecond": "Second foil Rare/mythic",
  "2xm|foilBorderlessSecond": "Second foil borderless card",
  "lci|emblemJurrasicWorld": "Jurassic World emblem",
  "aer|foilOrMasterpiece1In144": "Foil or Kaladesh Invention",
  "kld|foilOrMasterpiece1In144": "Foil or Kaladesh Invention",
  "akh|foilOrMasterpiece1In129": "Foil or Amonkhet Invocation",
  "hou|foilOrMasterpiece1In129": "Foil or Amonkhet Invocation",
  "bfz|foilOrMasterpiece1In144": "Foil or Zendikar Expedition",
  "ogw|foilOrMasterpiece1In144": "Foil or Zendikar Expedition",
  "kld|masterpiece": "Kaladesh Invention or Zendikar Expedition",
  "pip|hailCaesar": "Hail Caesar deck card",
  "pip|mutantMenace": "Mutant Menace deck card",
  "pip|science": "Science! deck card",
  "pip|scrappySurvivors": "Scrappy Survivors deck card",
  "pip|finale": "Finale (showcase Rare/mythic)",
  "who|blast": "Blast from the Past deck card",
  "who|timey": "Timey-Wimey deck card",
  "who|paradox": "Paradox Power deck card",
  "who|master": "Masters of Evil deck card",
  "who|tardis": "TARDIS card",
  "who|doctor": "Doctor card",
  "who|finale": "Finale (TARDIS card)",
  "cmr|special": "The Prismatic Piper",
  "clb|special": "Faceless One",
  "cmm|special": "Special (one card)",
  "rvr|manaSlot": "Mana slot (Signet or land)",
  "mb2|playtest": "Playtest card",
  "mb2|whiteBorder": "White-bordered reprint",
  "mom|showcaseWild": "Showcase Rare/mythic",
  "iko|foilShowcaseAny": "Foil showcase (any rarity)",
  "woe|altFrameFoil": "Foil alt-frame Rare/mythic (incl. Enchanting Tales)",
  "mh2|reprintToModern": "New-to-Modern reprint",
  "bro|doubleRainbowSerialized": "Serialized Retro Artifact",
};

/**
 * Rewrite rules applied in order to a humanised MTGJSON sheet name
 * ("rareMythicWithShowcase" → "Rare Mythic With Showcase" → "Rare/mythic (incl. showcase)").
 */
export const LABEL_RULES = [
  [/^A 30Retro Basic$/, "Retro-frame basic land"],
  [/^A 30Retro$/, "Retro-frame card"],
  [/^A 30Basic$/, "Basic land"],
  [/^A 30(\w+)$/, "$1"],
  [/^Dedicated Foil( Double Masters)?$/, "Foil (any rarity)"],
  [/^Nondraft /, ""],
  [/^Nonconspiracy /, ""],
  [/^Mid /, "Midnight Hunt "],
  [/^Vow /, "Crimson Vow "],
  [/Jurrasic/g, "Jurassic"],
  [/ \(1 in \d+\)/, ""],
  [/\bRare Mythic\b/g, "Rare/mythic"],
  [/\bCommon Uncommon\b/g, "Common/uncommon"],
  [/\bDfc\b/g, "Double-faced"],
  [/\bSfc\b/g, "Single-faced"],
  [/\bCu\b/g, "Common/uncommon"],
  [/\bRm\b/g, "Rare/mythic"],
  [/ With Showcase\b/g, " (incl. showcase)"],
  [/ With Boosterfun\b/g, " (incl. booster fun)"],
  [/^Basictype$/, "Basic-type land"],
  [/^Non Basictype Common$/, "Common"],
  [/^Basic$/, "Basic land"],
  [/\bNonlegendary\b/g, "Non-legendary"],
  [/^Common No Legend$/, "Common (not a legendary Turtle)"],
  [/^Uncommon Fable$/, "Uncommon (incl. Fable frame)"],
  [/^Rare\/mythic Boosterfun$/, "Rare/mythic (incl. booster fun)"],
  [/ Incl The Big Score$/, " (incl. The Big Score)"],
  [/\bBoosterfun\b/g, "Booster Fun"],
  [/\bExtendedart\b/g, "Extended-art"],
  [/\bNon Foil\b/g, "Non-foil"],
  [/\bFullart\b/g, "Full-art"],
  [/^The List$/, "The List"],
  [/1 In (\d+)/, ""],
  [/ And Mul$/, " (incl. Multiverse Legends)"],
  [/^Landmulticolorless$/, "Land, multicolour or colourless"],
  [/\bJp\b/g, "Japanese"],
  [/ Or /g, " or "],
  [/ And /g, " and "],
  [/\bRM\b/g, "Rare/mythic"],
  [/\bU\b/g, "Uncommon"],
  [/\bCU\b/g, "Common/uncommon"],
  [/^Basic Or Gainland$/, "Basic or gain land"],
  [/^Basic Or Common$/, "Basic or common"],
];

/**
 * Jumpstart theme rarity (C/R/M) for sets where MTGJSON weights every theme the same.
 * Source: MTG Wiki. Keys are theme names lower-cased with non-alphanumerics removed.
 */
const tiers = (s) => Object.fromEntries(s.split(",").filter(Boolean).map((x) => x.split("=")));
export const JUMPSTART_THEME_TIERS = {
  MSH: tiers(
    "agentsofshield=C,caretakers=C,counterargument=C,wakanda=C,battalion=R,equipped=R,precise=R,webslinging=R,marvelous=M,squadron=M,analyzed=C,conniving=C,geniuses=C,ironman=C,atlantis=R,blink=R,pymparticles=R,soaring=R,kangdynasty=M,tricksters=M,hydra=C,mastersofevil=C,returned=C,streetlevelvillains=C,armed=R,lethal=R,mayhem=R,thunderbolts=R,doom=M,ultron=M,boosted=C,speedy=C,thor=C,youngavengers=C,fearless=R,heroesforhire=R,spiderverse=R,vehicles=R,runaways=M,scarlet=M,animal=C,rampaging=C,towering=C,wild=C,greatlakesavengers=R,incredible=R,trained=R,uncanny=R,savagelands=M,tenacious=M,fantastic=M",
  ),
  TLA: tiers(
    "aang=M,swordmaster=M,airbending=R,freedomfighters=R,warriors=R,heibai=C,gliding=C,insurgent=C,alliance=C,katara=M,librarian=M,adaptive=R,spirit=R,underwater=R,wise=C,soaring=C,adept=C,lessons=C,azula=M,ozai=M,badadvice=R,nightmares=R,siegeengines=R,bountyhunter=C,hunting=C,reinforced=C,relentless=C,roku=M,zuko=M,firenation=R,iroh=R,musicians=R,firebending=C,powerful=C,rebelling=C,sparkysparky=C,kyoshi=M,toph=M,atthezoo=R,bumi=R,cabbages=R,earthbending=C,earthrumble=C,earthkingdom=C,learning=C,shrines=M",
  ),
};

/**
 * Jumpstart sets with a separate rare/mythic slot drawn by colour: "SET|kind" → theme → colour pool.
 */
export const JUMPSTART_RARE_POOLS = {
  "DMU|jumpstart": {
    arcaneMischief: "Blue",
    beastTerritory: "Green",
    coalitionCorps: "White",
    coalitionLegion: "White",
    monsterTerritory: "Green",
    mysticMischief: "Blue",
    readyToAttack: "Red",
    readyToCharge: "Red",
    totallyMerciless: "Black",
    totallyRuthless: "Black",
  },
  "MOM|jumpstart": {
    brood: "White",
    buff: "Green",
    expendable: "Black",
    overachiever: "Blue",
    reinforcement: "Red",
  },
  "ONE|jumpstart": {
    corruption: "Black",
    miteY: "White",
    progress: "Blue",
    rebellious: "Red",
    toxic: "Green",
  },
  "BRO|jumpstart": {
    infantry: "White",
    powerstones: "Blue",
    titanic: "Green",
    unearthed: "Black",
    welded: "Red",
  },
  "LTR|jumpstart": {
    courageous: "white",
    journey: "green",
    marauders: "red",
    mordor: "black",
    tricksy: "blue",
  },
  "LTR|jumpstart-v2": {
    mortals: "white",
    elven: "green",
    riders: "red",
    orcish: "black",
    cunning: "blue",
  },
};

export const ICONS = {
  pack: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="1.5" width="10" height="13" rx="1.5"/><path d="M3 5h10M3 11h10"/></svg>',
  scryfall:
    '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="7" cy="7" r="5"/><path d="m11 11 3.5 3.5"/></svg>',
};
