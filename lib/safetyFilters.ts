import { SafetyCheckResult } from './types'

/**
 * Grimsby Sales Coach — Sensitive Data Filter (UK)
 *
 * Privacy-first by design. The same `checkForSensitiveData` function runs
 *  - client-side as the user types (live blocking warning), and
 *  - server-side in `app/api/coach/route.ts` before any coaching call.
 *
 * No scenario text is logged anywhere — only the matched pattern name
 * (used internally to pick the user-facing message).
 *
 * BLOCKING (returns hasIssue: true):
 *   Customer name      "Peter Jones is not wanting..."           -> bareName
 *                      "Thandi Mokoena asked about finance"      -> bareName
 *                      "Sipho Dlamini says the delivery is late" -> bareName
 *                      "The customer is John Smith..."           -> namedInContext
 *                      "Customer is John Smith"                  -> namedInContext
 *                      "The client is John Smith"                -> namedInContext
 *                      "Customer name is John Smith"             -> namedInContext
 *                      "Customer name: John Smith"               -> namedInContext
 *                      "The customer's name is John Smith"       -> namedInContext
 *                      "His name is John Smith"                  -> namedByPronoun
 *                      "Her name is Jane Smith"                  -> namedByPronoun
 *                      "Mr Smith / Mrs Smith / Ms Smith"         -> namedWithTitle
 *                      "Miss Smith / Dr. Patel"                  -> namedWithTitle
 *
 *   Phone number       "07700 900123" / "+44 1472 123456"       -> ukPhone
 *   Email              "test.customer@example.com"               -> email
 *   NI number          "QQ 12 34 56 C"                           -> ukNiNumber
 *   Postcode           "DN31 2PJ"                                -> ukPostcode
 *   Address            "12 Victoria Street, Grimsby"             -> streetAddress
 *   Bank account       "1234567890"                              -> bankAccount
 *   Personal-finance   "earns £28,000 a year"                    -> personalFinanceAmount
 *   Personal-finance   "customer's salary is £45k"               -> personalFinanceAmount
 *   Credit signal      "credit score 610"                        -> keyword
 *   VIN / chassis      "AHTFR22G206123456"                       -> vin
 *   Registration       "AB12 CDE"                                -> ukRegistration
 *
 * NOT BLOCKED — commercial figures are explicitly allowed (not POPI-sensitive):
 *   "A customer says the trade-in value is too low."
 *   "A customer with a Toyota Corolla is unhappy with the trade-in value."
 *   "A customer says another dealership gave a better offer."
 *   "The customer wants to speak to the manager."
 *   "Another dealership is offering £1,000 less on the same vehicle."
 *   "Customer wants £500 off the deal."
 *   "Competitor offered £300 cash back."
 *   "Cash price is £24,995."
 *
 * The distinction: commercial figures (discounts, competitor prices, deal
 * pricing) are fine; customer-personal finance figures (salary, income,
 * affordability, credit profile, bond, owing) are blocked. The detection
 * checks if a money amount (£, or legacy R) appears within 40 characters of a personal-finance
 * keyword — context decides whether to block.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Regex patterns (each annotated with the trigger it must catch)
// Note: name patterns deliberately do NOT use the /i flag — /i would also
// loosen [A-Z][a-z]+ and cause over-detection on ordinary capitalised words.
// Case-insensitive introducers are written as [Cc] / [Mm] etc. instead.
// ─────────────────────────────────────────────────────────────────────────────

const PATTERNS: Record<string, RegExp> = {
  // Long identifier — 13+ consecutive digits (ID numbers, account references).
  longIdNumber: /\b\d{13,}\b/,

  // UK National Insurance number — e.g. "QQ 12 34 56 C".
  ukNiNumber: /\b[A-Z]{2}\s?\d{2}\s?\d{2}\s?\d{2}\s?[A-D]\b/i,

  // UK phone numbers — mobiles and landlines, 0 or +44 prefix, any spacing.
  //   "07700 900123"  "01472 123456"  "+44 7700 900123"  "+44 (0)1472 123456"
  ukPhone: /(?:\+44\s?(?:\(0\)\s?)?|\b0)(?:\d[\s-]?){9,10}\b/,

  // Email addresses.
  email: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/,

  // VIN / chassis number — 17 chars, no I/O/Q.
  vin: /\b[A-HJ-NPR-Z0-9]{17}\b/i,

  // UK registration, current format (2001 onwards) — "AB12 CDE", "ab12cde".
  // Older prefix plates (A123 BCD) are not pattern-matched because they collide
  // with model and trim codes (X5 AMG, A4 TDI); the "reg" keywords still catch
  // inputs that name a registration.
  ukRegistration: /\b[A-Z]{2}\d{2}\s?[A-Z]{3}\b/i,

  // UK postcode — "DN31 2PJ", "dn312pj", "LN5 9ZB". The inward part excludes
  // drivetrain and body codes (4WD, 2WD, 5DR) so "BMW M3 4WD" is not a postcode.
  ukPostcode: /\b[A-Z]{1,2}\d[A-Z\d]?\s?\d(?!(?:wd|dr|dx)\b)[A-Z]{2}\b/i,

  // Credit / debit card — 16 digits, optionally separated.
  creditCard: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/,

  // Street address — "<number> <Word>(<Word>){0,2} <Suffix>".
  streetAddress:
    /\b\d{1,5}\s+[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,2}\s+(?:Road|Street|Avenue|Ave|Drive|Dr|Lane|Ln|Crescent|Cres|Way|Close|Park|Boulevard|Blvd|St|Rd|Heights|Estate|Hills|Mews|Place|Pl)\b/i,

  // Title-prefixed personal name.
  //
  // Case-insensitive (/i) so "mr pogenpoel", "Mr Pogenpoel" and "MR POGENPOEL"
  // all trigger. Also covers surname particles (van, van der, du, de, le,
  // von, etc.). Negative lookahead
  // rejects common English stop-words right after the title so phrases like
  // "Mr was angry" or "Dr is here" do not false-positive.
  //
  // Triggers:
  //   "Mr Pogenpoel"            "mr pogenpoel"           "Mr. Pogenpoel"
  //   "Mr van der Merwe"        "Mnr Botha"              "Mev du Plessis"
  //   "Mrs O'Brien"             "Dr Smith-Jones"         "Mister Mokoena"
  //
  // Does NOT trigger:
  //   "Mr is angry"             "Dr the customer wants…"
  namedWithTitle:
    /\b(?:Mr|Mrs|Ms|Miss|Mister|Dr|Sir|Madam|Prof|Mnr|Mev|Mej)\.?\s+(?!(?:is|are|was|were|will|would|should|could|has|have|had|did|does|to|the|of|or|and|but|so|in|on|at|by|for|with|from|as|that|this|these|those|her|his|their|him|she|he|they|when|where|why|how|asked|asks|said|says|told|tells|wants|needs|seems)\b)(?:(?:van|von|der|den|de|du|le|la|el|al|bin|ben|ter|op)\s+){0,2}[a-z][a-z'\-]{2,}(?:\s+[a-z][a-z'\-]{2,}){0,2}\b/i,

  // Customer/client/etc + name in context (with optional "the" prefix).
  namedInContext:
    /\b(?:[Tt]he\s+)?(?:[Cc]ustomer|[Cc]lient|[Bb]uyer|[Pp]rospect|[Cc]aller|[Dd]river|[Ss]alesperson|[Cc]olleague|[Tt]echnician|[Aa]dvisor|[Aa]dviser)(?:'s)?\s+(?:[Nn]ame\s+is\s+|[Nn]ame\s*:\s*|[Ii]s\s+called\s+|[Ii]s\s+|[Nn]amed\s+|[Cc]alled\s+)?[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b/,

  // Pronoun + "name is/was" + Capitalised name.
  namedByPronoun:
    /\b(?:[Hh]is|[Hh]er|[Tt]heir)\s+name\s+(?:is\s+|was\s+)?[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?\b/,

  // Bank account — bare 9–12 digit run. Checked LAST in PATTERN_ORDER.
  bankAccount: /\b\d{9,12}\b/,
}

// Order in which patterns are checked. First match wins.
const PATTERN_ORDER: Array<keyof typeof PATTERNS> = [
  'longIdNumber',
  'ukNiNumber',
  'email',
  'vin',
  'ukRegistration',
  'ukPostcode',
  'ukPhone',
  'creditCard',
  'streetAddress',
  'namedWithTitle',
  'namedByPronoun',
  'namedInContext',
  'bankAccount',
]

// Shared blocking message for any name detection.
const NAME_WARNING =
  'This looks like it may include a customer name. Please remove customer names and keep the scenario anonymous before continuing.'

const PATTERN_MESSAGES: Record<string, string> = {
  longIdNumber:
    'This looks like it may include an ID or account number. Please remove all personal identifiers before continuing.',
  ukNiNumber:
    'This looks like it may include a National Insurance number. Please remove all personal identifiers before continuing.',
  ukPhone:
    'This looks like it may include a phone number. Please remove customer contact details before continuing.',
  email:
    'This looks like it may include an email address. Please remove customer contact details before continuing.',
  vin:
    'This looks like it may include a VIN or chassis number. Please remove vehicle identifiers before continuing.',
  ukRegistration:
    'This looks like it may include a vehicle registration. Please remove the registration before continuing.',
  ukPostcode:
    'This looks like it may include a postcode. Please remove address details before continuing.',
  creditCard:
    'This looks like it may include a card or account number. Please remove financial account details before continuing.',
  streetAddress:
    'This looks like it may include a physical address. Please remove address details before continuing.',
  namedWithTitle: NAME_WARNING,
  namedByPronoun: NAME_WARNING,
  namedInContext: NAME_WARNING,
  bankAccount:
    'This looks like it may include a bank account or account number. Please remove financial account details before continuing.',
}

// ─────────────────────────────────────────────────────────────────────────────
// Bare-name detection — any two consecutive capitalised words that look like
// a person's first + last name, unless either token is a known vehicle brand /
// model / common local place, or the preceding word is an article, possessive
// or preposition signalling a thing rather than a person.
//
// Heuristic; will lean toward blocking on rare proper-noun edge cases
// (e.g. "Cape Mokoena" hypothetical — Cape is in places list, would be skipped).
// ─────────────────────────────────────────────────────────────────────────────

const NAME_EXCLUSION_PRECEDERS = new Set<string>([
  // Articles
  'a',
  'an',
  'the',
  // Possessives
  'his',
  'her',
  'my',
  'our',
  'your',
  'their',
  'its',
  // Prepositions
  'with',
  'in',
  'at',
  'on',
  'of',
  'from',
  'for',
  'by',
  'about',
  'into',
  'through',
  'against',
  'near',
  'around',
  'inside',
  'outside',
  'beside',
  'beyond',
  // Ownership / vehicle context verbs (when used as "drove a X Y" etc.)
  'drove',
  'driving',
  'driven',
  'drives',
  'drive',
  'bought',
  'sold',
  'sells',
  'sell',
  'own',
  'owned',
  'owns',
  // Vehicle adjectives
  'new',
  'used',
  'demo',
])

// Lower-cased tokens that, if either side of a candidate matches, signal a
// vehicle brand, model, or well-known local place rather than a person name.
//
// Expanded comprehensively so common dealership inputs like
// "Lotus Elise", "Range Rover Evoque", "Mercedes GLC", "BMW M3",
// "Porsche Cayenne" and so on do not get flagged as customer names.
const VEHICLE_OR_PLACE_TOKEN = new Set<string>([
  // ── Vehicle brands ────────────────────────────────────────────────────────
  'toyota',
  'hyundai',
  'volkswagen',
  'vw',
  'ford',
  'bmw',
  'mercedes',
  'mercedes-benz',
  'benz',
  'audi',
  'honda',
  'nissan',
  'mazda',
  'kia',
  'suzuki',
  'renault',
  'peugeot',
  'chevrolet',
  'mitsubishi',
  'subaru',
  'volvo',
  'rover',
  'mini',
  'opel',
  'fiat',
  'jeep',
  'isuzu',
  'iveco',
  'lexus',
  'porsche',
  'jaguar',
  'land',
  'range',
  'tata',
  'mahindra',
  'haval',
  'gwm',
  'chery',
  // Premium / exotic / niche brands
  'lotus',
  'ferrari',
  'lamborghini',
  'lambo',
  'maserati',
  'aston',
  'martin',
  'bentley',
  'rolls',
  'royce',
  'mclaren',
  'alfa',
  'romeo',
  'citroen',
  'dacia',
  'skoda',
  'seat',
  'smart',
  'daihatsu',
  'ssangyong',
  'chrysler',
  'dodge',
  'gmc',
  'cadillac',
  'lincoln',
  'ram',
  'acura',
  'infiniti',
  'saab',
  'geely',
  'byd',
  'mg',
  'proton',
  'daewoo',
  'tesla',
  'polestar',
  'rivian',
  'lucid',
  'fisker',
  'omoda',
  'jaecoo',
  'foton',
  'jac',
  'maxus',
  'nio',
  'xpeng',
  // ── Common models ─────────────────────────────────────────────────────────
  // Toyota
  'hilux',
  'corolla',
  'camry',
  'yaris',
  'rav',
  'rav4',
  'fortuner',
  'etios',
  'avanza',
  'prado',
  'cruiser',
  'hiace',
  'quantum',
  'prius',
  'supra',
  'starlet',
  'aygo',
  'agya',
  'vios',
  'c-hr',
  'chr',
  'urban',
  'gr',
  'gr86',
  'gr-yaris',
  // Hyundai
  'i10',
  'i20',
  'i30',
  'accent',
  'atos',
  'exter',
  'venue',
  'kona',
  'tucson',
  'palisade',
  'santa',
  'fe',
  'creta',
  'sonata',
  'elantra',
  'getz',
  // Ford
  'ranger',
  'everest',
  'mustang',
  'focus',
  'fiesta',
  'ka',
  'figo',
  'ecosport',
  'escape',
  'raptor',
  'puma',
  'territory',
  'transit',
  'expedition',
  'tourneo',
  'taurus',
  'mondeo',
  'kuga',
  'bronco',
  'edge',
  'explorer',
  // BMW
  'm3',
  'm5',
  'm6',
  'm8',
  'x1',
  'x2',
  'x3',
  'x4',
  'x5',
  'x6',
  'x7',
  'i3',
  'i4',
  'i7',
  'ix',
  'ix3',
  'z3',
  'z4',
  // Mercedes
  'glc',
  'gle',
  'gls',
  'glb',
  'gla',
  'eqa',
  'eqb',
  'eqc',
  'eqe',
  'eqs',
  'amg',
  'sl',
  'slk',
  'slc',
  'cls',
  'cla',
  'sprinter',
  'vito',
  'viano',
  'maybach',
  'a-class',
  'b-class',
  'c-class',
  'e-class',
  's-class',
  // Audi
  'a1',
  'a3',
  'a4',
  'a5',
  'a6',
  'a7',
  'a8',
  'q2',
  'q3',
  'q4',
  'q5',
  'q7',
  'q8',
  'r8',
  'tt',
  'rs',
  's3',
  's4',
  's5',
  'e-tron',
  'etron',
  // Honda
  'civic',
  'jazz',
  'fit',
  'hr-v',
  'hrv',
  'cr-v',
  'crv',
  'br-v',
  'brv',
  'brio',
  'accord',
  'odyssey',
  'pilot',
  'passport',
  'ridgeline',
  'city',
  'mobilio',
  // Nissan
  'almera',
  'sentra',
  'patrol',
  'navara',
  'qashqai',
  'juke',
  'leaf',
  'gt-r',
  'gtr',
  'micra',
  'versa',
  'altima',
  'maxima',
  'frontier',
  'titan',
  'armada',
  'magnite',
  'terra',
  'x-trail',
  'xtrail',
  'sunny',
  'np200',
  // Mazda
  'mazda2',
  'mazda3',
  'mazda6',
  'cx-3',
  'cx-30',
  'cx-5',
  'cx-9',
  'cx3',
  'cx30',
  'cx5',
  'cx9',
  'mx-5',
  'mx5',
  'mx30',
  // Kia
  'cerato',
  'optima',
  'picanto',
  'sportage',
  'sorento',
  'rio',
  'soul',
  'niro',
  'stonic',
  'seltos',
  'ev6',
  'telluride',
  'carnival',
  'sedona',
  'pegas',
  // Suzuki
  'vitara',
  'jimny',
  'swift',
  'baleno',
  'ciaz',
  'fronx',
  'ertiga',
  'brezza',
  'dzire',
  'eeco',
  'alto',
  'celerio',
  'ignis',
  's-presso',
  'spresso',
  'xl6',
  'xl7',
  // Renault
  'megane',
  'clio',
  'captur',
  'duster',
  'kwid',
  'sandero',
  'stepway',
  'koleos',
  'talisman',
  'scenic',
  'espace',
  'twingo',
  'zoe',
  'arkana',
  'triber',
  'kiger',
  // Peugeot
  '208',
  '308',
  '408',
  '508',
  '2008',
  '3008',
  '5008',
  'partner',
  // Chevrolet
  'aveo',
  'trax',
  'captiva',
  'silverado',
  'sonic',
  'spark',
  'cruze',
  'trailblazer',
  'colorado',
  'malibu',
  'impala',
  'camaro',
  'corvette',
  'traverse',
  'tahoe',
  'suburban',
  // Mitsubishi
  'triton',
  'pajero',
  'outlander',
  'lancer',
  'asx',
  'mirage',
  'eclipse',
  'xpander',
  // Subaru
  'forester',
  'outback',
  'impreza',
  'legacy',
  'xv',
  'brz',
  'ascent',
  'crosstrek',
  'tribeca',
  'wrx',
  'sti',
  // Volvo
  'xc40',
  'xc60',
  'xc90',
  's40',
  's60',
  's90',
  'v40',
  'v60',
  'v90',
  'c40',
  // Land Rover / Range Rover
  'discovery',
  'defender',
  'freelander',
  'evoque',
  'velar',
  'vogue',
  'sport',
  // Mini
  'cooper',
  'countryman',
  'clubman',
  'hatch',
  'paceman',
  // Opel
  'astra',
  'corsa',
  'mokka',
  'insignia',
  'vivaro',
  'zafira',
  'combo',
  'antara',
  'frontera',
  'vectra',
  // Fiat
  '500',
  'panda',
  'punto',
  'tipo',
  'doblo',
  'ducato',
  'palio',
  // Jeep
  'wrangler',
  'cherokee',
  'grand',
  'compass',
  'renegade',
  'gladiator',
  'commander',
  'patriot',
  // Isuzu
  'd-max',
  'dmax',
  'mu-x',
  'mux',
  // Lexus / Porsche / Jaguar
  '911',
  'cayenne',
  'panamera',
  'macan',
  'taycan',
  'boxster',
  'cayman',
  '718',
  'xe',
  'xf',
  'xj',
  'f-pace',
  'fpace',
  'e-pace',
  'epace',
  'i-pace',
  'ipace',
  'f-type',
  'ftype',
  // Tata
  'indica',
  'tigor',
  'tiago',
  'nexon',
  'harrier',
  'safari',
  'altroz',
  'punch',
  // Mahindra
  'xuv',
  'xuv300',
  'xuv500',
  'xuv700',
  'scorpio',
  'thar',
  'bolero',
  'kuv',
  'kuv100',
  'pik-up',
  'pickup',
  // Haval / GWM
  'h2',
  'h6',
  'h9',
  'jolion',
  'dargo',
  'f5',
  'f7',
  'steed',
  'p-series',
  'tank',
  'wingle',
  'ora',
  // Chery / Omoda
  'tiggo',
  'exeed',
  // Lotus
  'elise',
  'exige',
  'evora',
  'emira',
  'eletre',
  'emeya',
  'evija',
  // Ferrari
  '488',
  '458',
  'california',
  'portofino',
  'roma',
  'sf90',
  '812',
  'f8',
  'purosangue',
  // Lamborghini
  'huracan',
  'aventador',
  'gallardo',
  'urus',
  'revuelto',
  // Aston Martin / Bentley / Rolls / Maserati / McLaren
  'db11',
  'db9',
  'dbs',
  'dbx',
  'vantage',
  'vanquish',
  'rapide',
  'continental',
  'flying',
  'spur',
  'bentayga',
  'mulsanne',
  'ghost',
  'phantom',
  'wraith',
  'dawn',
  'cullinan',
  'spectre',
  'ghibli',
  'levante',
  'quattroporte',
  'granturismo',
  'mc20',
  'grecale',
  '720s',
  '570s',
  '600lt',
  'gt',
  'p1',
  'senna',
  'artura',
  '750s',
  '765lt',
  // Alfa Romeo / Citroen / Skoda
  'giulia',
  'stelvio',
  'tonale',
  'mito',
  '4c',
  'brera',
  'spider',
  'c3',
  'c4',
  'c5',
  'berlingo',
  'jumpy',
  'jumper',
  'cactus',
  'fabia',
  'octavia',
  'superb',
  'kodiaq',
  'karoq',
  'scala',
  'kamiq',
  'rapid',
  'kushaq',
  'slavia',
  // Tesla
  'model',
  'cybertruck',
  'roadster',
  // Volkswagen
  'polo',
  'vivo',
  'golf',
  'gti',
  'gtd',
  'tiguan',
  'touareg',
  'jetta',
  'passat',
  't-cross',
  'tcross',
  't-roc',
  'troc',
  'amarok',
  'caddy',
  'kombi',
  'transporter',
  'caravelle',
  'beetle',
  'scirocco',
  'sharan',
  'touran',
  'taigo',
  'arteon',
  'virtus',
  'lavida',
  // Common trim / variant words that pair with a model word
  'trendline',
  'comfortline',
  'highline',
  'lounge',
  'r-line',
  'rline',
  'gt-line',
  'gtline',
  's-line',
  'sline',
  'n-line',
  'nline',
  'titanium',
  'executive',
  'elegance',
  'dynamic',
  'pro',
  'max',
  'plus',
  'cross',
  'trend',
  'life',
  'style',
  'comfort',
  'luxury',
  'tsi',
  'tdi',
  'tfsi',
  'crdi',
  'dci',
  // Generic vehicle words that often appear next to brand/model in scenarios
  'sedan',
  'hatch',
  'hatchback',
  'suv',
  'coupe',
  'estate',
  'wagon',
  'crossover',
  'turbo',
  'hybrid',
  'electric',
  'diesel',
  'petrol',
  'auto',
  'manual',
  // ── Grimsby franchise models ──────────────────────────────────────────────
  'fabia', 'scala', 'kamiq', 'karoq', 'kodiaq', 'octavia', 'superb', 'enyaq', 'elroq', 'epiq', 'vrs',
  'ibiza', 'arona', 'ateca', 'tarraco',
  'cupra', 'born', 'formentor', 'terramar', 'tavascan', 'raval',
  'jazz', 'civic', 'hr-v', 'zr-v', 'cr-v', 'e:ny1', 'type',
  'atto', 'dolphin', 'seal', 'sealion', 'ti7',
  // ── Dealership systems, roles and products (UK / D. M. Keith) ────────────
  'keith', 'transaction', 'manager', 'managers', 'dealer', 'principal', 'brand', 'director',
  'sales', 'executive', 'trader', 'pinnacle', 'pinewood', 'dealerweb', 'cognition', 'velocity',
  'wildix', 'stock', 'motability', 'diamondbrite', 'gap', 'connected', 'car',
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
  'january', 'february', 'march', 'july',
  'september', 'october', 'november', 'december', 'christmas', 'easter',
  // ── Local UK places ───────────────────────────────────────────────────────
  'grimsby', 'cleethorpes', 'immingham', 'louth', 'scunthorpe', 'lincoln', 'lincolnshire',
  'hull', 'humberside', 'market', 'rasen', 'york', 'leeds', 'doncaster', 'sheffield',
  'nottingham', 'skegness', 'brigg', 'caistor', 'north', 'south',
  'england', 'kingdom', 'britain',
])

function detectBareName(text: string): boolean {
  const candidatePattern = /\b[A-Z][a-z]{2,}\s+[A-Z][a-z]{2,}\b/g
  let match: RegExpExecArray | null

  while ((match = candidatePattern.exec(text)) !== null) {
    const matched = match[0]
    const [firstLower, secondLower] = matched.toLowerCase().split(/\s+/)

    // Skip if either token is a known vehicle brand, model, or local place.
    if (
      VEHICLE_OR_PLACE_TOKEN.has(firstLower) ||
      VEHICLE_OR_PLACE_TOKEN.has(secondLower)
    ) {
      continue
    }

    // Skip if preceded by an article, possessive, preposition or
    // vehicle-context verb that signals an object rather than a person.
    const before = text.slice(0, match.index).trimEnd()
    const beforeWordMatch = before.match(/(\S+)$/)
    const previousWord = beforeWordMatch
      ? beforeWordMatch[1].toLowerCase().replace(/[^a-z']/g, '')
      : ''

    if (previousWord && NAME_EXCLUSION_PRECEDERS.has(previousWord)) {
      continue
    }

    return true
  }
  return false
}

// ─────────────────────────────────────────────────────────────────────────────
// Personal-finance amount detection.
//
// A bare money amount in commercial discussion (discount, competitor price,
// deal structure, vehicle price) is explicitly allowed — sales executives
// need to be able to describe real commercial situations. Only block when
// a money amount appears alongside personal-finance signals like salary,
// income, credit profile, bond, owing, etc.
//
// Rule: for each money amount in the input, check 40 characters before and
// after for a personal-finance keyword. Match within that window = block.
// ─────────────────────────────────────────────────────────────────────────────

const RAND_AMOUNT_RE =
  /£\s?\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|£\s?\d+(?:\.\d{1,2})?k?\b|\b\d{2,3}k\b/g

// Word-boundary regex covering personal-finance terms whose proximity to a
// money amount indicates the amount is customer-personal rather than commercial.
const PERSONAL_FINANCE_PROXIMITY_RE =
  /\b(?:salar(?:y|ies)|incomes?|earn(?:s|ing|ings|ed)?|wages?|affordab(?:le|ility)|credit\s+(?:score|rating|limit|profile)|bank\s+(?:statement|statements|balance)|bonds?|mortgages?|home\s+loans?|pays?lips?|proof\s+of\s+income|owes?|owed|debts?|in\s+arrears|net\s+pay|take[\s-]home|gross\s+(?:pay|salary)|monthly\s+(?:income|salary|earnings|pay))\b/i

const PERSONAL_FINANCE_AMOUNT_WARNING =
  'This looks like it may include a customer’s personal finance figure (salary, income, affordability, credit, bond or banking). Please remove personal finance details and keep the scenario anonymous before continuing.'

function detectPersonalFinanceAmount(text: string): boolean {
  // Fresh state on every call — RAND_AMOUNT_RE has the /g flag.
  RAND_AMOUNT_RE.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = RAND_AMOUNT_RE.exec(text)) !== null) {
    const start = Math.max(0, match.index - 40)
    const end = Math.min(text.length, match.index + match[0].length + 40)
    const window = text.slice(start, end)
    if (PERSONAL_FINANCE_PROXIMITY_RE.test(window)) {
      return true
    }
  }
  return false
}

// ─────────────────────────────────────────────────────────────────────────────
// Sensitive-data keywords (case-insensitive substring match).
// Caught after pattern + bare-name checks; useful for inputs that name a
// category of data without including the data itself ("credit score 610").
// ─────────────────────────────────────────────────────────────────────────────

const SENSITIVE_KEYWORDS: string[] = [
  // Identity
  'id number',
  'id no',
  'id:',
  'identity number',
  'passport number',
  'national insurance',
  'driving licence number',
  'date of birth',
  'drivers licence number',
  "driver's licence number",
  'drivers license number',
  // Contact
  'phone number',
  'phone:',
  'mobile number',
  'cell number',
  'email address',
  'email:',
  // Address
  'home address',
  'physical address',
  'residential address',
  'street address',
  // Banking / finance
  'bank account',
  'account number',
  'acc number',
  'account no',
  'banking details',
  'sort code',
  'finance details',
  'credit score',
  'credit rating',
  'monthly income',
  'gross salary',
  'net salary',
  'salary is',
  'monthly salary',
  'bank statement',
  'proof of income',
  // Vehicle
  'vin number',
  'vin:',
  'chassis number',
  'chassis no',
  'registration number',
  'reg number',
  'licence plate',
  'license plate',
  'number plate',
  'reg is',
  'reg:',
  // Customer name
  'customer name',
  'client name',
  'their name is',
  'his name is',
  'her name is',
  'first name',
  'last name',
  'surname',
  // Health
  'medical condition',
  'health condition',
]

// ─────────────────────────────────────────────────────────────────────────────
// Internal helpers
// ─────────────────────────────────────────────────────────────────────────────

interface MatchResult {
  matched: boolean
  pattern: string
  message: string
}

function checkPatterns(text: string): MatchResult {
  for (const name of PATTERN_ORDER) {
    if (PATTERNS[name].test(text)) {
      return {
        matched: true,
        pattern: name,
        message: PATTERN_MESSAGES[name],
      }
    }
  }
  return { matched: false, pattern: '', message: '' }
}

function checkKeywords(text: string): MatchResult {
  const lowerText = text.toLowerCase()

  for (const keyword of SENSITIVE_KEYWORDS) {
    if (lowerText.includes(keyword)) {
      return {
        matched: true,
        pattern: keyword,
        message: `This may include sensitive information (detected: "${keyword}"). Please keep scenarios anonymous and remove personal or confidential details before continuing.`,
      }
    }
  }

  return { matched: false, pattern: '', message: '' }
}

// ─────────────────────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────────────────────

export function checkForSensitiveData(text: string): SafetyCheckResult {
  if (!text || text.trim().length < 5) {
    return { hasIssue: false, message: '' }
  }

  // 1. Specific regex patterns (ID, phone, email, addresses, named-with-title etc.)
  const patternResult = checkPatterns(text)
  if (patternResult.matched) {
    return { hasIssue: true, message: patternResult.message }
  }

  // 2. Bare two-word names (e.g. "Peter Jones is angry") — uses brand/place
  //    and preceding-word heuristics to avoid over-detection.
  if (detectBareName(text)) {
    return { hasIssue: true, message: NAME_WARNING }
  }

  // 3. Money amounts in personal-finance context (salary, income, affordability,
  //    bond, credit, owing). Commercial Rand amounts (discounts, competitor
  //    pricing, deal pricing) are explicitly allowed.
  if (detectPersonalFinanceAmount(text)) {
    return { hasIssue: true, message: PERSONAL_FINANCE_AMOUNT_WARNING }
  }

  // 4. Keyword fallback for category-naming inputs.
  const keywordResult = checkKeywords(text)
  if (keywordResult.matched) {
    return { hasIssue: true, message: keywordResult.message }
  }

  return { hasIssue: false, message: '' }
}

export function isManagerTriggerCategory(category: string): boolean {
  const triggers = [
    'pricing_pressure',
    'discount_request',
    'competitor_quote',
    'finance_question',
    'trade_in_concern',
    'delivery_delay',
    'complaint',
    'customer_wants_manager',
    'angry_customer',
  ]
  return triggers.includes(category)
}

export function isUrgentEscalation(category: string): boolean {
  const urgent = [
    'angry_customer',
    'complaint',
    'customer_wants_manager',
    'delivery_delay',
  ]
  return urgent.includes(category)
}

// ─────────────────────────────────────────────────────────────────────────────
// One-click placeholder substitution
//
// Replaces detectable personal data with safe descriptive placeholders so the
// staff member can re-submit without manually editing. Applied per-field so
// non-sensitive parts of the text are preserved.
//
// Substitution order matters: longer/more-specific patterns first so they don't
// get partially consumed by a shorter pattern (e.g. ID before phone).
// ─────────────────────────────────────────────────────────────────────────────

const REDACTION_RULES: Array<{ pattern: RegExp; placeholder: string }> = [
  // Long ID / account numbers (13+ digits) — most specific, run before phone/bank
  { pattern: /\b\d{13,}\b/g, placeholder: '[ID NUMBER]' },

  // UK National Insurance number
  { pattern: /\b[A-Z]{2}\s?\d{2}\s?\d{2}\s?\d{2}\s?[A-D]\b/gi, placeholder: '[NI NUMBER]' },

  // Credit / debit card — 16 digits optionally separated
  { pattern: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, placeholder: '[CARD NUMBER]' },

  // VIN / chassis — 17 chars
  { pattern: /\b[A-HJ-NPR-Z0-9]{17}\b/gi, placeholder: '[VIN]' },

  // UK phone numbers
  { pattern: /(?:\+44\s?(?:\(0\)\s?)?|\b0)(?:\d[\s-]?){9,10}\b/g, placeholder: '[PHONE NUMBER]' },

  // Email addresses
  { pattern: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, placeholder: '[EMAIL ADDRESS]' },

  // UK registration, current format (run after VIN)
  { pattern: /\b[A-Z]{2}\d{2}\s?[A-Z]{3}\b/gi, placeholder: '[REGISTRATION]' },

  // UK postcode
  { pattern: /\b[A-Z]{1,2}\d[A-Z\d]?\s?\d(?!(?:wd|dr|dx)\b)[A-Z]{2}\b/gi, placeholder: '[POSTCODE]' },

  // Street addresses
  {
    pattern:
      /\b\d{1,5}\s+[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,2}\s+(?:Road|Street|Avenue|Ave|Drive|Dr|Lane|Ln|Crescent|Cres|Way|Close|Park|Boulevard|Blvd|St|Rd|Heights|Estate|Hills|Mews|Place|Pl)\b/gi,
    placeholder: '[ADDRESS]',
  },

  // Title-prefixed names (Mr / Mrs / Ms / Dr / Prof / Mnr / Mev etc.)
  {
    pattern:
      /\b(?:Mr\.?|Mrs\.?|Ms\.?|Miss\.?|Dr\.?|Prof\.?|Mnr\.?|Mev\.?|Mej\.?|Mister|Madam)\s+(?:van\s+(?:der\s+)?|du\s+|de\s+|le\s+|von\s+)?[A-Z][a-zA-Z'-]{1,30}(?:\s+[A-Z][a-zA-Z'-]{1,30})?\b/g,
    placeholder: '[CUSTOMER NAME]',
  },

  // Named-in-context ("The customer is John Smith", "His name is Jane Doe")
  {
    pattern:
      /\b(?:customer(?:'s)?\s+(?:name\s+)?(?:is|:)|client(?:'s)?\s+(?:name\s+)?(?:is|:)|[Hh]is\s+name\s+is|[Hh]er\s+name\s+is|[Tt]heir\s+name\s+is)\s+[A-Z][a-z]+(?: [A-Z][a-z]+)?\b/g,
    placeholder: 'the customer',
  },

  // Bare two-word names with capital letters (last resort — may have false positives,
  // but user can review before re-submitting)
  {
    pattern: /\b[A-Z][a-z]{1,20} [A-Z][a-z]{1,20}\b/g,
    placeholder: '[CUSTOMER NAME]',
  },
]

/**
 * Replace detectable personal data in `text` with safe placeholders.
 * Returns the cleaned string. Does not throw.
 */
export function redactText(text: string): string {
  if (!text || text.trim().length === 0) return text
  let result = text
  for (const { pattern, placeholder } of REDACTION_RULES) {
    // Reset lastIndex for global regexes
    pattern.lastIndex = 0
    result = result.replace(pattern, placeholder)
  }
  return result
}
