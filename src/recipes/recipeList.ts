export interface Recipe {
  id: number
  name: string
  text: string
  /** Multiplier applied to every quantity, e.g. 0.5 for half a batch. */
  scale: number
}

export const SCALES: readonly { value: number; label: string }[] = [
  { value: 0.25, label: '1/4x' },
  { value: 1 / 3, label: '1/3x' },
  { value: 0.5, label: '1/2x' },
  { value: 0.75, label: '3/4x' },
  { value: 1, label: '1x' },
  { value: 1.5, label: '1.5x' },
  { value: 2, label: '2x' },
  { value: 3, label: '3x' },
  { value: 4, label: '4x' },
]

const SEPARATOR = '\n\n'

let nextId = 0

export function createRecipe(index: number, text = ''): Recipe {
  return { id: nextId++, name: `Recipe ${index + 1}`, text, scale: 1 }
}

/** The combined "All recipes" text: one recipe after another, separated by a blank line. */
export function joinRecipes(recipes: readonly Recipe[]): string {
  return recipes.map((recipe) => recipe.text).join(SEPARATOR)
}

/**
 * Inverse of joinRecipes. Recipes keep their name, scale, and id by position, so editing the
 * combined text doesn't reset them.
 */
export function splitRecipes(text: string, previous: readonly Recipe[]): Recipe[] {
  return text
    .split(SEPARATOR)
    .map((block, index) =>
      index < previous.length ? { ...previous[index], text: block } : createRecipe(index, block),
    )
}
