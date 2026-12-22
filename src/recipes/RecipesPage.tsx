import { useMemo, useState } from 'react'
import Button from 'react-bootstrap/Button'
import Col from 'react-bootstrap/Col'
import Container from 'react-bootstrap/Container'
import Form from 'react-bootstrap/Form'
import OverlayTrigger from 'react-bootstrap/OverlayTrigger'
import Row from 'react-bootstrap/Row'
import ToggleButton from 'react-bootstrap/ToggleButton'
import ToggleButtonGroup from 'react-bootstrap/ToggleButtonGroup'
import Tooltip from 'react-bootstrap/Tooltip'
import { trackEvent } from '../analytics.ts'
import Footer from '../components/Footer.tsx'
import SiteHeader, { type SiteHeaderLink } from '../components/SiteHeader.tsx'
import { sortByDepartment } from './departments.ts'
import { buildAiPrompt, combineRecipes, formatIngredient } from './ingredients.ts'
import { createRecipe, joinRecipes, type Recipe, SCALES, splitRecipes } from './recipeList.ts'

const HEADER_LINKS: readonly SiteHeaderLink[] = [
  { key: 'tool', label: 'Scroll to tool', href: '#tool' },
]

const SAMPLE_RECIPE = `• 1 lb ground pork (or any protein of choice)
• 2 cups shredded cabbage
• 1 carrot, grated
• ½ onion, finely diced
• 2 cloves garlic, minced
• ½ tbsp chicken bouillon
• 1 tbsp Maggi or soy sauce
• Salt & pepper to taste
• Egg roll wrappers
• ½ cup soaked + chopped wood ear mushrooms
• ½ cup finely diced Japanese sweet potato
• ½ cup soaked mung bean noodles, cut short`

type CopyStatus = 'idle' | 'copied' | 'failed'
type RecipeView = 'all' | 'by-recipe'

function initialRecipes(): Recipe[] {
  return [{ ...createRecipe(0, SAMPLE_RECIPE), name: 'Egg rolls' }]
}

function InfoIcon() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="1em"
      height="1em"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4M12 8h.01" />
    </svg>
  )
}

function CopyIcon({ copied }: { copied: boolean }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="1em"
      height="1em"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {copied ? (
        <path d="M20 6 9 17l-5-5" />
      ) : (
        <>
          <rect x="9" y="9" width="12" height="12" rx="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </>
      )}
    </svg>
  )
}

function RecipesPage() {
  const [recipes, setRecipes] = useState(initialRecipes)
  const [view, setView] = useState<RecipeView>('all')
  const [copyStatus, setCopyStatus] = useState<CopyStatus>('idle')
  const [totalsCopyStatus, setTotalsCopyStatus] = useState<CopyStatus>('idle')

  const allText = joinRecipes(recipes)
  const scaledCount = recipes.filter((recipe) => recipe.scale !== 1).length
  const ingredients = useMemo(() => sortByDepartment(combineRecipes(recipes)), [recipes])
  const prompt = useMemo(() => buildAiPrompt(ingredients), [ingredients])

  async function copyToClipboard(text: string): Promise<CopyStatus> {
    try {
      await navigator.clipboard.writeText(text)
      return 'copied'
    } catch {
      return 'failed'
    }
  }

  function updateRecipes(next: Recipe[]) {
    setRecipes(next)
    setCopyStatus('idle')
    setTotalsCopyStatus('idle')
  }

  function updateRecipe(id: number, changes: Partial<Recipe>) {
    updateRecipes(recipes.map((recipe) => (recipe.id === id ? { ...recipe, ...changes } : recipe)))
  }

  function clearRecipes() {
    if (window.confirm('Clear all recipes? This removes everything in the box.')) {
      updateRecipes([createRecipe(0)])
    }
  }

  async function copyPrompt() {
    const result = await copyToClipboard(prompt)
    setCopyStatus(result)
    trackEvent('generate_ai_prompt', { item_count: ingredients.length, result })
  }

  async function copyTotals() {
    const result = await copyToClipboard(ingredients.map(formatIngredient).join('\n'))
    setTotalsCopyStatus(result)
    trackEvent('copy_ingredients', { item_count: ingredients.length, result })
  }

  return (
    <div className="d-flex flex-column min-vh-100">
      <SiteHeader
        brand="DemonLexe Tools"
        brandHref="#intro"
        brandClassName="fs-4"
        links={HEADER_LINKS}
      />

      <main className="flex-grow-1">
        <section id="intro" aria-labelledby="intro-heading" className="py-5">
          <Container className="recipes-intro">
            <h1 id="intro-heading" className="mb-3">
              Recipes to Grocery List Calculator
            </h1>

            <h2 className="h4 mt-4">How it works</h2>
            <p>
              Paste one or more recipes into the box below. Every line is treated as one item, so
              you can paste ingredient lists straight from a recipe site or your notes.
            </p>
            <ul>
              <li>
                Bullets, dashes, checkboxes, and list numbers at the start of a line are stripped,
                so &ldquo;&bull; 2 tbsp soy sauce&rdquo; and &ldquo;2 tbsp soy sauce&rdquo; are
                the same item.
              </li>
              <li>
                Items with the same name and unit are added together: 55g milk and 280g milk
                become 335g milk. Different units, like tablespoons and teaspoons, are listed side
                by side.
              </li>
              <li>
                Notes after a comma or in parentheses are ignored, so &ldquo;3 cloves garlic,
                minced&rdquo; counts toward garlic.
              </li>
              <li>Lines without a quantity are kept as their own item.</li>
              <li>
                Switch to <strong>By recipe</strong> to name each recipe and scale it, from 1/4x
                to 4x. In <strong>All recipes</strong>, a blank line separates one recipe from the
                next.
              </li>
              <li>
                <strong>Copy prompt for AI</strong> copies the combined list along with instructions
                for an AI assistant to sort it by grocery store section and recommend how much to
                buy, rounding up.
              </li>
            </ul>

            <h2 className="h4 mt-4">Why I built this</h2>
            <p>
              One Christmas, I planned to cook an entire spread of Asian recipes for my family. I
              needed to hand them one concise grocery list so they could go to the Asian store and
              find everything, instead of a stack of recipes with the same ingredients scattered
              across them.
            </p>
            <p>
              I also wanted the list sorted by section of the store, so I added the Copy prompt for
              AI button: it copies the combined list with instructions for an AI to group it by
              section and suggest how much of each item to buy.
            </p>
            <p className="text-secondary small mb-0">
              Based on Dessertisans&apos;{' '}
              <a
                href="https://dessertisans.com/insight/total-ingredient-calculator/"
                target="_blank"
                rel="noreferrer"
              >
                Total Ingredient Calculator
              </a>
              .
            </p>
          </Container>
        </section>

        <section id="tool" aria-labelledby="tool-heading" className="py-5">
          <Container>
            <h2 id="tool-heading" className="visually-hidden">
              Calculator
            </h2>
            <Row className="g-4 align-items-start">
              <Col md>
                <div className="d-flex align-items-center gap-1 mb-2">
                  <ToggleButtonGroup
                    type="radio"
                    name="recipe-view"
                    aria-label="Recipe view"
                    value={view}
                    onChange={(next: RecipeView) => setView(next)}
                  >
                    <ToggleButton
                      id="recipe-view-all"
                      value="all"
                      variant="outline-dark"
                      size="sm"
                      className="recipes-view-toggle"
                    >
                      All recipes
                    </ToggleButton>
                    <ToggleButton
                      id="recipe-view-by-recipe"
                      value="by-recipe"
                      variant="outline-dark"
                      size="sm"
                      className="recipes-view-toggle"
                    >
                      By recipe
                    </ToggleButton>
                  </ToggleButtonGroup>
                  <OverlayTrigger
                    placement="right"
                    overlay={
                      <Tooltip id="recipe-input-tips">
                        Remove instructions from the recipe. Each new line is considered a new
                        ingredient.
                      </Tooltip>
                    }
                  >
                    <Button
                      variant="link"
                      className="recipes-icon-button p-1 lh-1"
                      aria-label="Recipe input tips"
                    >
                      <InfoIcon />
                    </Button>
                  </OverlayTrigger>
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    className="ms-auto"
                    disabled={allText === ''}
                    onClick={clearRecipes}
                  >
                    Clear
                  </Button>
                </div>

                {view === 'all' ? (
                  <>
                    <Form.Control
                      as="textarea"
                      aria-label="All recipes"
                      aria-describedby="all-recipes-help"
                      className="recipes-input recipes-textbox"
                      rows={16}
                      value={allText}
                      onChange={(event) => updateRecipes(splitRecipes(event.target.value, recipes))}
                      spellCheck={false}
                    />
                    <Form.Text id="all-recipes-help" as="p" className="mt-2 mb-0">
                      Leave a blank line between recipes.
                      {scaledCount > 0 &&
                        ` ${scaledCount} ${scaledCount === 1 ? 'recipe is' : 'recipes are'} scaled; switch to By recipe to change it.`}
                    </Form.Text>
                  </>
                ) : (
                  <>
                    {recipes.map((recipe, index) => {
                      const position = index + 1
                      return (
                        <div key={recipe.id} className="recipes-card mb-3">
                          <div className="d-flex align-items-center gap-2 mb-2">
                            <Form.Control
                              aria-label={`Recipe ${position} name`}
                              className="recipes-textbox fw-bold"
                              size="sm"
                              value={recipe.name}
                              onChange={(event) =>
                                updateRecipe(recipe.id, { name: event.target.value })
                              }
                            />
                            <Form.Select
                              aria-label={`Recipe ${position} scale`}
                              className="recipes-textbox recipes-scale"
                              size="sm"
                              value={String(recipe.scale)}
                              onChange={(event) =>
                                updateRecipe(recipe.id, { scale: Number(event.target.value) })
                              }
                            >
                              {SCALES.map((scale) => (
                                <option key={scale.label} value={String(scale.value)}>
                                  {scale.label}
                                </option>
                              ))}
                            </Form.Select>
                            <Button
                              variant="outline-secondary"
                              size="sm"
                              aria-label={`Remove recipe ${position}`}
                              title="Remove recipe"
                              disabled={recipes.length === 1}
                              onClick={() =>
                                updateRecipes(recipes.filter((other) => other.id !== recipe.id))
                              }
                            >
                              &times;
                            </Button>
                          </div>
                          <Form.Control
                            as="textarea"
                            aria-label={`Recipe ${position} ingredients`}
                            className="recipes-input recipes-textbox"
                            rows={6}
                            value={recipe.text}
                            onChange={(event) =>
                              updateRecipe(recipe.id, { text: event.target.value })
                            }
                            spellCheck={false}
                          />
                        </div>
                      )
                    })}
                    <Button
                      variant="outline-dark"
                      size="sm"
                      onClick={() =>
                        updateRecipes([...recipes, createRecipe(recipes.length)])
                      }
                    >
                      <span aria-hidden="true">+ </span>Add recipe
                    </Button>
                  </>
                )}
              </Col>

              <Col md="auto" className="d-none d-md-block pt-5 fs-3" aria-hidden="true">
                &rarr;
              </Col>

              <Col md>
                <h3 id="totals-heading" className="h5 fw-bold mb-3 d-flex align-items-center gap-1">
                  Total ingredients
                  <OverlayTrigger
                    placement="top"
                    overlay={
                      <Tooltip id="totals-sort-tips">
                        Sorted by grocery store department, so items you&apos;ll find together are
                        listed together. Anything unrecognized is at the end.
                      </Tooltip>
                    }
                  >
                    <Button
                      variant="link"
                      className="recipes-icon-button p-1 lh-1"
                      aria-label="How total ingredients are sorted"
                    >
                      <InfoIcon />
                    </Button>
                  </OverlayTrigger>
                  <Button
                    variant="link"
                    className="recipes-icon-button p-1 lh-1"
                    aria-label={
                      totalsCopyStatus === 'copied'
                        ? 'Copied total ingredients'
                        : 'Copy total ingredients'
                    }
                    title={
                      totalsCopyStatus === 'failed'
                        ? "Couldn't copy to the clipboard"
                        : 'Copy total ingredients'
                    }
                    disabled={ingredients.length === 0}
                    onClick={copyTotals}
                  >
                    <CopyIcon copied={totalsCopyStatus === 'copied'} />
                  </Button>
                </h3>
                <ul aria-label="Total ingredients" className="recipes-totals">
                  {ingredients.map((ingredient) => (
                    <li key={ingredient.name.toLowerCase()}>{formatIngredient(ingredient)}</li>
                  ))}
                </ul>

                <div className="d-flex align-items-center gap-3">
                  <Button
                    variant="primary"
                    className="recipes-ai-button flex-shrink-0"
                    disabled={ingredients.length === 0}
                    onClick={copyPrompt}
                    aria-describedby="ai-button-help"
                  >
                    Copy prompt for AI
                  </Button>
                  <p role="status" className="small mb-0">
                    {copyStatus === 'copied' &&
                      'Copied! Paste it into ChatGPT, Claude, Gemini, or your AI assistant of choice.'}
                    {copyStatus === 'failed' &&
                      "Couldn't copy to the clipboard. Copy the prompt below instead."}
                  </p>
                </div>
                <Form.Text id="ai-button-help" as="p" className="mt-2 mb-0">
                  Creates a prompt that asks an agent to categorize by department so shopping is
                  easier.
                </Form.Text>
                {copyStatus === 'failed' && (
                  <Form.Control
                    as="textarea"
                    aria-label="AI prompt"
                    className="mt-2 recipes-textbox"
                    rows={10}
                    value={prompt}
                    readOnly
                  />
                )}
              </Col>
            </Row>
          </Container>
        </section>
      </main>

      <Footer title="Recipes to Grocery List" showReportIssue />
    </div>
  )
}

export default RecipesPage
