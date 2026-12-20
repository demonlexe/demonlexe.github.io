import { describe, expect, it } from 'vitest'
import { departmentOf, sortByDepartment } from './departments.ts'
import type { Ingredient } from './ingredients.ts'

describe('departmentOf', () => {
  it.each([
    ['bok choy', 'produce'],
    ['Baby Bok Choy', 'produce'],
    ['garlic chives', 'produce'],
    ['garlic', 'produce'],
    ['bell peppers', 'produce'],
    ['tomatoes', 'produce'],
    ['silken tofu', 'produce'],
    ['ground pork', 'meat-seafood'],
    ['shrimp', 'meat-seafood'],
    ['milk', 'dairy-refrigerated'],
    ['Eggs', 'dairy-refrigerated'],
    ['dumpling wrappers', 'dairy-refrigerated'],
    ['bread', 'bakery'],
    ['flour', 'pantry'],
    ['jasmine rice', 'pantry'],
    ['coconut milk', 'canned-jarred'],
    ['chicken broth', 'canned-jarred'],
    ['peanut butter', 'canned-jarred'],
    ['soy sauce', 'oils-sauces'],
    ['sesame oil', 'oils-sauces'],
    ['doubanjiang', 'oils-sauces'],
    ['Salt', 'spices'],
    ['black pepper', 'spices'],
    ['garlic powder', 'spices'],
    ['red pepper flakes', 'spices'],
    ['frozen peas', 'frozen'],
    ['frozen chicken thighs', 'frozen'],
    ['beef stock', 'canned-jarred'],
    ['eggplant', 'produce'],
    ['green onions', 'produce'],
    ['blueberries', 'produce'],
    ['anchovies', 'meat-seafood'],
    ['wood ear mushrooms', 'produce'],
    ['mung bean noodles', 'pantry'],
    ['shredded cabbage', 'produce'],
    ['Japanese sweet potato', 'produce'],
    ['kohlrabi', 'produce'],
    ['cottage cheese', 'dairy-refrigerated'],
    ['feta', 'dairy-refrigerated'],
    ['ricotta', 'dairy-refrigerated'],
    ['lemon juice', 'produce'],
    ['lime juice', 'produce'],
    ['quinoa', 'pantry'],
    ['chicken bouillon', 'spices'],
    ['Salt & pepper to taste', 'spices'],
    ['Egg roll wrappers', 'dairy-refrigerated'],
    ['shaoxing wine', 'oils-sauces'],
    ['orange juice', 'beverages'],
  ])('puts %s in %s', (name, department) => {
    expect(departmentOf(name)).toBe(department)
  })

  it.each(['water', 'unicorn tears', ''])('returns null for unrecognized %j', (name) => {
    expect(departmentOf(name)).toBeNull()
  })
})

describe('sortByDepartment', () => {
  const item = (name: string): Ingredient => ({ name, amounts: [] })

  it('groups by store department, keeping first-seen order within a department', () => {
    const ingredients = ['soy sauce', 'ground pork', 'garlic', 'sesame oil', 'scallions', 'beef'].map(
      item,
    )

    expect(sortByDepartment(ingredients).map((ingredient) => ingredient.name)).toEqual([
      'garlic',
      'scallions',
      'ground pork',
      'beef',
      'soy sauce',
      'sesame oil',
    ])
  })

  it('puts unrecognized items at the end in their original order', () => {
    const ingredients = ['mystery mix', 'salt', 'water', 'onion'].map(item)

    expect(sortByDepartment(ingredients).map((ingredient) => ingredient.name)).toEqual([
      'onion',
      'salt',
      'mystery mix',
      'water',
    ])
  })

  it('does not mutate the input', () => {
    const ingredients = ['salt', 'onion'].map(item)

    sortByDepartment(ingredients)

    expect(ingredients.map((ingredient) => ingredient.name)).toEqual(['salt', 'onion'])
  })
})
