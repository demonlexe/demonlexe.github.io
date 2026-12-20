/** Store departments in the order a typical grocery store is walked. */
export const DEPARTMENTS = [
  'produce',
  'meat-seafood',
  'dairy-refrigerated',
  'bakery',
  'pantry',
  'canned-jarred',
  'oils-sauces',
  'spices',
  'frozen',
  'beverages',
] as const

export type Department = (typeof DEPARTMENTS)[number]
export type DepartmentKeywords = Partial<Record<Department, string[]>>

export interface UsdaFood {
  description: string
  categoryId: string
}

/** USDA SR Legacy food_category ids; null groups are prepared foods, not ingredients. */
export const CATEGORY_DEPARTMENTS: Record<string, Department | null> = {
  '1': 'dairy-refrigerated', // Dairy and Egg Products
  '2': 'spices', // Spices and Herbs
  '3': null, // Baby Foods
  '4': 'oils-sauces', // Fats and Oils
  '5': 'meat-seafood', // Poultry Products
  '6': 'canned-jarred', // Soups, Sauces, and Gravies
  '7': 'meat-seafood', // Sausages and Luncheon Meats
  '8': 'pantry', // Breakfast Cereals
  '9': 'produce', // Fruits and Fruit Juices
  '10': 'meat-seafood', // Pork Products
  '11': 'produce', // Vegetables and Vegetable Products
  '12': 'pantry', // Nut and Seed Products
  '13': 'meat-seafood', // Beef Products
  '14': 'beverages', // Beverages
  '15': 'meat-seafood', // Finfish and Shellfish Products
  '16': 'pantry', // Legumes and Legume Products
  '17': 'meat-seafood', // Lamb, Veal, and Game Products
  '18': 'bakery', // Baked Products
  '19': 'pantry', // Sweets
  '20': 'pantry', // Cereal Grains and Pasta
  '21': null, // Fast Foods
  '22': null, // Meals, Entrees, and Side Dishes
  '23': 'pantry', // Snacks
  '24': null, // American Indian/Alaska Native Foods
  '25': null, // Restaurant Foods
  '26': null, // Branded Food Products Database
  '27': null, // Quality Control Materials
  '28': 'beverages', // Alcoholic Beverages
}

/** Group names that come before the real ingredient: "Spices, pepper, black" is pepper. */
const SKIP_HEADS = new Set([
  'alcoholic beverage', 'alcoholic beverages', 'babyfood', 'beverages', 'candies', 'cereals',
  'cereals ready-to-eat', 'crustaceans', 'fast foods', 'fish', 'game meat', 'leavening agents',
  'mollusks', 'nuts', 'seeds', 'snacks', 'spices',
])

/** Heads that need their variety to be useful: "Oil, olive" is olive oil. */
const COMBINE_HEADS = new Set([
  'bean', 'cheese', 'flour', 'noodle', 'oil', 'pepper', 'rice', 'sauce', 'soup', 'syrup', 'vinegar',
])

/** Heads whose variety is also a name on its own: "Cheese, feta" is also just feta. */
const VARIETY_ALONE_HEADS = new Set(['cheese'])

const DESCRIPTORS = new Set([
  'all types', 'baked', 'boiled', 'canned', 'commercial', 'cooked', 'drained', 'dried', 'dry',
  'enriched', 'fresh', 'frozen', 'ground', 'home-prepared', 'immature seeds', 'mature seeds',
  'mixed', 'plain', 'prepared', 'raw', 'ready-to-eat', 'ready-to-serve', 'regular', 'roasted',
  'stored', 'sweetened', 'unenriched', 'unprepared', 'unsweetened', 'whole',
])

/** Things recipes list but nobody shops for, so they stay with the unrecognized items. */
const IGNORED_KEYWORDS = new Set(['ice', 'tap water', 'water'])

const KEEP_FINAL_S = new Set(['molasses'])

export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false

  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"'
        i++
      } else if (char === '"') {
        quoted = false
      } else {
        field += char
      }
    } else if (char === '"') {
      quoted = true
    } else if (char === ',') {
      row.push(field)
      field = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else {
      field += char
    }
  }
  if (field || row.length) rows.push([...row, field])

  const [header, ...body] = rows
  return body.map((cells) => Object.fromEntries(header.map((name, i) => [name, cells[i] ?? ''])))
}

function singularize(word: string): string {
  if (KEEP_FINAL_S.has(word) || /(?:ss|us|is)$/.test(word)) return word
  if (/[^aeiou]ies$/.test(word)) return `${word.slice(0, -3)}y`
  if (/(?:oes|ches|shes|xes|sses)$/.test(word)) return word.slice(0, -2)
  if (word.endsWith('s')) return word.slice(0, -1)
  return word
}

function singularizeLast(phrase: string): string {
  const words = phrase.split(' ')
  words[words.length - 1] = singularize(words[words.length - 1])
  return words.join(' ')
}

/** A lowercased ingredient phrase, or null if the segment is a brand, note, or descriptor. */
function ingredientPhrase(segment: string | undefined): string | null {
  if (!segment) return null
  const text = segment.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim()
  if (/[A-Z]{2}/.test(text) && text === text.toUpperCase()) return null
  if (/[\d®&"']/.test(text) || /\bor\b/i.test(text)) return null
  const words = text.split(' ')
  if (words.length > 3 || text.length < 3) return null
  const phrase = text.toLowerCase()
  return DESCRIPTORS.has(phrase) ? null : phrase
}

/** Ingredient keywords from a USDA description like "Cabbage, napa, cooked". */
export function keywordsFrom(description: string): string[] {
  const [first, second] = description.split(',').map((segment) => segment.trim())
  const head = ingredientPhrase(first)
  if (!head) return []

  if (SKIP_HEADS.has(head)) {
    const variety = ingredientPhrase(second)
    return variety ? [singularizeLast(variety)] : []
  }

  const keyword = singularizeLast(head)
  const variety = COMBINE_HEADS.has(keyword) ? ingredientPhrase(second) : null
  if (variety && `${variety} ${keyword}`.split(' ').length <= 3) {
    const alone = VARIETY_ALONE_HEADS.has(keyword) ? [variety] : []
    return [`${variety} ${keyword}`, ...alone, keyword]
  }
  return [keyword]
}

/**
 * Votes each keyword into the department its USDA foods most often fall in, then applies the
 * hand-picked overrides, which always win.
 */
export function buildDepartmentKeywords(
  foods: readonly UsdaFood[],
  overrides: DepartmentKeywords,
): DepartmentKeywords {
  const votes = new Map<string, Map<Department, number>>()
  for (const { description, categoryId } of foods) {
    const department = CATEGORY_DEPARTMENTS[categoryId]
    if (!department) continue
    for (const keyword of keywordsFrom(description)) {
      if (IGNORED_KEYWORDS.has(keyword)) continue
      const target = keyword.endsWith('juice') ? 'beverages' : department
      const counts = votes.get(keyword) ?? new Map<Department, number>()
      counts.set(target, (counts.get(target) ?? 0) + 1)
      votes.set(keyword, counts)
    }
  }

  const overridden = new Set(Object.values(overrides).flat())
  const byDepartment = new Map<Department, Set<string>>()
  const add = (department: Department, keyword: string) => {
    const keywords = byDepartment.get(department) ?? new Set<string>()
    keywords.add(keyword)
    byDepartment.set(department, keywords)
  }

  for (const [keyword, counts] of votes) {
    if (overridden.has(keyword)) continue
    const [winner] = [...counts].sort(
      ([a, countA], [b, countB]) => countB - countA || DEPARTMENTS.indexOf(a) - DEPARTMENTS.indexOf(b),
    )
    add(winner[0], keyword)
  }
  for (const department of DEPARTMENTS) {
    for (const keyword of overrides[department] ?? []) add(department, keyword)
  }

  return Object.fromEntries(
    DEPARTMENTS.filter((department) => byDepartment.has(department)).map((department) => [
      department,
      [...(byDepartment.get(department) as Set<string>)].sort(),
    ]),
  )
}
