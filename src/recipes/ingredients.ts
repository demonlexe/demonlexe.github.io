export interface Amount {
  quantity: number
  /** Canonical unit (see UNITS), or '' for a plain count like "2 eggs". */
  unit: string
}

export interface ParsedLine {
  name: string
  amount: Amount | null
}

export interface Ingredient {
  name: string
  /** One entry per unit; empty when no line for this item had a quantity. */
  amounts: Amount[]
}

interface UnitInfo {
  aliases: readonly string[]
  plural?: string
  /** Written straight after the number, e.g. "370g". */
  attached?: boolean
}

const UNITS: Record<string, UnitInfo> = {
  g: { aliases: ['g', 'gr', 'gram', 'grams'], attached: true },
  kg: { aliases: ['kg', 'kgs', 'kilogram', 'kilograms'], attached: true },
  mg: { aliases: ['mg', 'milligram', 'milligrams'], attached: true },
  ml: { aliases: ['ml', 'milliliter', 'milliliters', 'millilitre', 'millilitres'], attached: true },
  l: { aliases: ['l', 'liter', 'liters', 'litre', 'litres'], attached: true },
  tsp: { aliases: ['tsp', 'tsps', 'teaspoon', 'teaspoons'] },
  tbsp: { aliases: ['tbsp', 'tbsps', 'tbs', 'tbl', 'tablespoon', 'tablespoons'] },
  cup: { aliases: ['cup', 'cups'], plural: 'cups' },
  oz: { aliases: ['oz', 'ounce', 'ounces'] },
  lb: { aliases: ['lb', 'lbs', 'pound', 'pounds'] },
  clove: { aliases: ['clove', 'cloves'], plural: 'cloves' },
  can: { aliases: ['can', 'cans'], plural: 'cans' },
  stalk: { aliases: ['stalk', 'stalks'], plural: 'stalks' },
  bunch: { aliases: ['bunch', 'bunches'], plural: 'bunches' },
  pinch: { aliases: ['pinch', 'pinches'], plural: 'pinches' },
  piece: { aliases: ['piece', 'pieces', 'pc', 'pcs'], plural: 'pieces' },
  slice: { aliases: ['slice', 'slices'], plural: 'slices' },
  sprig: { aliases: ['sprig', 'sprigs'], plural: 'sprigs' },
  package: { aliases: ['package', 'packages', 'pkg', 'pack', 'packs'], plural: 'packages' },
}

const UNIT_BY_ALIAS = new Map(
  Object.entries(UNITS).flatMap(([unit, info]) => info.aliases.map((alias) => [alias, unit])),
)

const FRACTIONS: Record<string, number> = {
  '½': 1 / 2, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 1 / 4, '¾': 3 / 4,
  '⅛': 1 / 8, '⅜': 3 / 8, '⅝': 5 / 8, '⅞': 7 / 8,
}
const FRACTION_CHARS = Object.keys(FRACTIONS).join('')

const NUMBER = String.raw`(?:\d+\s+\d+/\d+|\d+/\d+|\d+(?:\.\d+)?(?:\s*[${FRACTION_CHARS}])?|[${FRACTION_CHARS}])`
const QUANTITY_RE = new RegExp(String.raw`^(${NUMBER})(?:\s*(?:-|–|to)\s*(${NUMBER}))?\s*(.*)$`, 'i')
const UNIT_RE = /^([a-z]+)\.?(?:\s+|$)(.*)$/i

// Bullets, dashes, checkboxes, and "1." / "1)" list numbering.
const BULLET_RE = /^\s*(?:[-*+•·‣◦▪▫●○■□–—>☐☑☒✓✔]+|\[\s*[xX✓]?\s*\]|\d+[.)](?=\s))\s*/

const MARKDOWN_LINK_RE = /\[([^\]]*)\]\([^\s)]*\)/g
const URL_RE = /<?(?:https?:\/\/|www\.)[^\s<>()]+>?/gi
const KEYCAP_RE = /[\d#*]\uFE0F?\u20E3/gu
// Anything outside printable ASCII, whitespace, letters, combining marks, numbers (incl. ½),
// and punctuation (incl. • and –): emoji, ▢ and other symbols, zero-width and control characters.
const DISALLOWED_RE = /[^\x20-\x7E\s\p{L}\p{M}\p{N}\p{P}]|[\uFE00-\uFE0F\u20E3]/gu

/**
 * Removes links (keeping a markdown link's text), emoji, symbols like the "▢" checkbox recipe
 * sites add, and invisible characters.
 */
export function sanitizeLine(line: string): string {
  return line
    .replace(MARKDOWN_LINK_RE, '$1')
    .replace(URL_RE, '')
    .replace(KEYCAP_RE, '')
    .replace(DISALLOWED_RE, '')
}

export function stripBullet(line: string): string {
  let text = line
  for (let previous = ''; previous !== text; ) {
    previous = text
    text = text.replace(BULLET_RE, '')
  }
  return text.trim()
}

function parseNumber(text: string): number {
  const [whole, fraction] = text.trim().split(/\s+/)
  if (fraction) return parseNumber(whole) + parseNumber(fraction)
  if (whole.includes('/')) {
    const [numerator, denominator] = whole.split('/').map(Number)
    return numerator / denominator
  }
  const unicode = whole.at(-1) ?? ''
  if (unicode in FRACTIONS) return Number(whole.slice(0, -1) || 0) + FRACTIONS[unicode]
  return Number(whole)
}

/** Removes "of", parenthetical notes, and prep notes after a comma. */
function cleanName(text: string): string {
  return text
    .replace(/^of\s+/i, '')
    .replace(/\([^)]*\)/g, '')
    .split(',')[0]
    .replace(/\s+/g, ' ')
    .trim()
}

/** Reads one recipe line; every non-blank line is an item, with or without a quantity. */
export function parseLine(line: string): ParsedLine | null {
  const text = stripBullet(sanitizeLine(line))
  if (!text) return null

  const match = QUANTITY_RE.exec(text)
  if (!match) return { name: cleanName(text) || text, amount: null }

  const [, low, high, rest] = match
  const quantity = parseNumber(high ?? low)

  let unit = ''
  let nameText = rest
  const unitMatch = UNIT_RE.exec(rest)
  const canonical = unitMatch && UNIT_BY_ALIAS.get(unitMatch[1].toLowerCase())
  if (unitMatch && canonical) {
    unit = canonical
    nameText = unitMatch[2]
  }

  const name = cleanName(nameText)
  if (!name) return { name: cleanName(text) || text, amount: null }
  return { name, amount: { quantity, unit } }
}

export interface ScaledRecipe {
  text: string
  scale: number
}

/**
 * Parses every line of every recipe, multiplies quantities by the recipe's scale, and adds up
 * matching items (same name, same unit) in first-seen order.
 */
export function combineRecipes(recipes: readonly ScaledRecipe[]): Ingredient[] {
  const byKey = new Map<string, Ingredient>()

  for (const { text, scale } of recipes) {
    for (const line of text.split(/\r?\n/)) {
      const parsed = parseLine(line)
      if (!parsed) continue

      const key = parsed.name.toLowerCase()
      let ingredient = byKey.get(key)
      if (!ingredient) {
        ingredient = { name: parsed.name, amounts: [] }
        byKey.set(key, ingredient)
      }

      if (parsed.amount) {
        const quantity = parsed.amount.quantity * scale
        const { unit } = parsed.amount
        const existing = ingredient.amounts.find((amount) => amount.unit === unit)
        if (existing) existing.quantity += quantity
        else ingredient.amounts.push({ quantity, unit })
      }
    }
  }

  return [...byKey.values()]
}

export function combineIngredients(text: string): Ingredient[] {
  return combineRecipes([{ text, scale: 1 }])
}

function formatAmount({ quantity, unit }: Amount): string {
  const number = String(Number(quantity.toFixed(2)))
  if (!unit) return number
  const info = UNITS[unit]
  if (info.attached) return `${number}${unit}`
  return `${number} ${quantity !== 1 && info.plural ? info.plural : unit}`
}

export function formatIngredient({ name, amounts }: Ingredient): string {
  if (amounts.length === 0) return name
  return `${amounts.map(formatAmount).join(' + ')} ${name}`
}

/** Prompt for an AI assistant to turn the combined list into a shopping plan. */
export function buildAiPrompt(ingredients: readonly Ingredient[]): string {
  const list = ingredients.map((ingredient) => `- ${formatIngredient(ingredient)}`).join('\n')

  return [
    "I'm cooking several recipes and combined their ingredients into this list:",
    '',
    list,
    '',
    'Please turn it into a grocery shopping list:',
    '1. Group the items by the section of the grocery store where I would find them ' +
      '(for example produce, meat and seafood, dairy and eggs, dry goods and grains, ' +
      'sauces and condiments, spices, frozen). If an item is usually easier to find at ' +
      'an Asian or other specialty grocery store, say so.',
    '2. For each item, recommend how much to buy based on the package sizes stores ' +
      'usually sell, rounding up so I have enough. Convert amounts like grams or ' +
      'tablespoons into what I would actually pick up, e.g. "1 bottle" or "2 lb pack".',
    '3. Note anything I probably already have at home, like salt, oil, or water, ' +
      'so I can skip it.',
    '4. Format the result as a checklist I can follow in the store.',
  ].join('\n')
}
