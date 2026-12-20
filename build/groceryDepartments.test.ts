import { describe, expect, it } from 'vitest'
import {
  buildDepartmentKeywords,
  CATEGORY_DEPARTMENTS,
  keywordsFrom,
  parseCsv,
  type UsdaFood,
} from './groceryDepartments.ts'

describe('parseCsv', () => {
  it('reads quoted fields with commas and escaped quotes into header-keyed rows', () => {
    const csv = '"id","description"\n"1","Cabbage, napa"\n"2","Say ""cheese"""\n'

    expect(parseCsv(csv)).toEqual([
      { id: '1', description: 'Cabbage, napa' },
      { id: '2', description: 'Say "cheese"' },
    ])
  })
})

describe('keywordsFrom', () => {
  it.each([
    ['Cabbage, napa, cooked', ['cabbage']],
    ['Mushrooms, shiitake, raw', ['mushroom']],
    ['Potatoes, baked, flesh and skin', ['potato']],
    ['Berries, mixed', ['berry']],
    ['Spices, pepper, black', ['pepper']],
    ['Nuts, almonds', ['almond']],
    ['Fish, anchovy, european, raw', ['anchovy']],
    ['Alcoholic beverage, wine, table, red', ['wine']],
    ['Oil, olive, salad or cooking', ['olive oil', 'oil']],
    ['Sauce, hoisin, ready-to-serve', ['hoisin sauce', 'sauce']],
    ['Cheese, cottage, creamed', ['cottage cheese', 'cottage', 'cheese']],
    ['Cheese, feta', ['feta cheese', 'feta', 'cheese']],
    ['Beans, kidney, all types, mature seeds, raw', ['kidney bean', 'bean']],
    ['Peppers, sweet, red, raw', ['sweet pepper', 'pepper']],
    ['Tofu yogurt', ['tofu yogurt']],
    ['Asparagus, raw', ['asparagus']],
  ])('%s -> %j', (description, keywords) => {
    expect(keywordsFrom(description)).toEqual(keywords)
  })

  it.each([
    ['Pillsbury Golden Layer Buttermilk Biscuits, Artificial Flavor, refrigerated dough', []],
    ['Soy sauce made from soy (tamari)', []],
    ['Onions, spring or scallions', ['onion']],
    ['Oil, corn or canola', ['oil']],
    ['Spices, raw', []],
    ["Candies, MARS SNACKFOOD US, M&M's Peanut Chocolate Candies", []],
  ])('keeps only plain ingredient names from %s', (description, keywords) => {
    expect(keywordsFrom(description)).toEqual(keywords)
  })
})

describe('buildDepartmentKeywords', () => {
  const VEGETABLES = '11'
  const SPICES = '2'
  const LEGUMES = '16'
  const FAST_FOODS = '21'
  const FRUITS = '9'

  const food = (description: string, categoryId: string): UsdaFood => ({ description, categoryId })

  it('maps USDA food groups to store departments and skips prepared-food groups', () => {
    expect(CATEGORY_DEPARTMENTS[VEGETABLES]).toBe('produce')
    expect(CATEGORY_DEPARTMENTS[SPICES]).toBe('spices')
    expect(CATEGORY_DEPARTMENTS[FAST_FOODS]).toBeNull()
  })

  it('puts each keyword in the department it appears in most', () => {
    const result = buildDepartmentKeywords(
      [
        food('Peppers, sweet, red, raw', VEGETABLES),
        food('Peppers, hot chili, green, raw', VEGETABLES),
        food('Spices, pepper, black', SPICES),
        food('Fast foods, cabbage roll', FAST_FOODS),
      ],
      {},
    )

    expect(result.produce).toEqual(['hot chili pepper', 'pepper', 'sweet pepper'])
    expect(result.spices).toBeUndefined()
    expect(Object.values(result).flat()).not.toContain('fast food')
  })

  it('files juices under beverages', () => {
    expect(buildDepartmentKeywords([food('Orange juice, raw', FRUITS)], {})).toEqual({
      beverages: ['orange juice'],
    })
  })

  it('lets overrides win, keeps override-only keywords, and lists departments in store order', () => {
    const result = buildDepartmentKeywords(
      [food('Tofu, raw, firm', LEGUMES), food('Spices, pepper, black', SPICES)],
      { produce: ['tofu'], 'oils-sauces': ['doubanjiang'] },
    )

    expect(result).toEqual({
      produce: ['tofu'],
      'oils-sauces': ['doubanjiang'],
      spices: ['pepper'],
    })
    expect(Object.keys(result)).toEqual(['produce', 'oils-sauces', 'spices'])
  })
})
