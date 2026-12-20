import DEPARTMENT_KEYWORDS from './grocery-departments.json'
import type { Ingredient } from './ingredients.ts'

export type Department = keyof typeof DEPARTMENT_KEYWORDS

/** Departments in the JSON's key order, which follows how a typical grocery store is walked. */
const DEPARTMENT_ORDER = Object.keys(DEPARTMENT_KEYWORDS) as Department[]

/** Matches the keyword as whole words, plus plurals: "noodle(s)", "tomato(es)", "berry/berries". */
function keywordPattern(keyword: string): RegExp {
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)
  const body = /[^aeiou]y$/.test(keyword)
    ? `${escaped.slice(0, -1)}(?:y|ies)`
    : `${escaped}(?:e?s)?`
  return new RegExp(String.raw`\b${body}\b`, 'i')
}

const MATCHERS = DEPARTMENT_ORDER.flatMap((department) =>
  DEPARTMENT_KEYWORDS[department].map((keyword) => ({
    department,
    pattern: keywordPattern(keyword),
  })),
)

const FROZEN_RE = /\bfrozen\b/i

/**
 * The keyword ending closest to the end of the name wins, since the main noun comes last
 * ("chicken broth" is broth); ties go to the longer keyword ("coconut milk" beats "milk").
 */
export function departmentOf(name: string): Department | null {
  if (FROZEN_RE.test(name)) return 'frozen'

  let best: { department: Department; end: number; length: number } | null = null
  for (const { department, pattern } of MATCHERS) {
    const match = pattern.exec(name)
    if (!match) continue
    const end = match.index + match[0].length
    const length = match[0].length
    if (!best || end > best.end || (end === best.end && length > best.length)) {
      best = { department, end, length }
    }
  }
  return best?.department ?? null
}

/** Stable sort by store department; unrecognized items go last. */
export function sortByDepartment(ingredients: readonly Ingredient[]): Ingredient[] {
  const rank = (ingredient: Ingredient) => {
    const department = departmentOf(ingredient.name)
    return department ? DEPARTMENT_ORDER.indexOf(department) : DEPARTMENT_ORDER.length
  }
  return ingredients
    .map((ingredient) => ({ ingredient, rank: rank(ingredient) }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ ingredient }) => ingredient)
}
