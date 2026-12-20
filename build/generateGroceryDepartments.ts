import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildDepartmentKeywords, parseCsv, type DepartmentKeywords } from './groceryDepartments.ts'

const OVERRIDES_PATH = 'build/grocery-department-overrides.json'
const OUTPUT_PATH = 'src/recipes/grocery-departments.json'

const dataDir = process.argv[2]
if (!dataDir) {
  console.error(
    'Usage: npm run generate:grocery-departments -- <unzipped USDA SR Legacy CSV folder>\n' +
      'Download "SR Legacy (CSV)" from https://fdc.nal.usda.gov/download-datasets',
  )
  process.exit(1)
}

const foods = parseCsv(readFileSync(join(dataDir, 'food.csv'), 'utf8')).map((row) => ({
  description: row.description,
  categoryId: row.food_category_id,
}))
const overrides = JSON.parse(readFileSync(OVERRIDES_PATH, 'utf8')) as DepartmentKeywords

const keywords = buildDepartmentKeywords(foods, overrides)
writeFileSync(OUTPUT_PATH, `${JSON.stringify(keywords, null, 2)}\n`)

const total = Object.values(keywords).flat().length
console.log(`Wrote ${total} keywords from ${foods.length} USDA foods to ${OUTPUT_PATH}`)
