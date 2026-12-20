import { useMemo, useState } from 'react'
import Button from 'react-bootstrap/Button'
import Col from 'react-bootstrap/Col'
import Container from 'react-bootstrap/Container'
import Form from 'react-bootstrap/Form'
import OverlayTrigger from 'react-bootstrap/OverlayTrigger'
import Row from 'react-bootstrap/Row'
import Tooltip from 'react-bootstrap/Tooltip'
import { trackEvent } from '../analytics.ts'
import Footer from '../components/Footer.tsx'
import SiteHeader, { type SiteHeaderLink } from '../components/SiteHeader.tsx'
import { sortByDepartment } from './departments.ts'
import { buildAiPrompt, combineIngredients, formatIngredient } from './ingredients.ts'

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
  const [recipe, setRecipe] = useState(SAMPLE_RECIPE)
  const [copyStatus, setCopyStatus] = useState<CopyStatus>('idle')
  const [totalsCopyStatus, setTotalsCopyStatus] = useState<CopyStatus>('idle')

  const ingredients = useMemo(() => sortByDepartment(combineIngredients(recipe)), [recipe])
  const prompt = useMemo(() => buildAiPrompt(ingredients), [ingredients])

  async function copyToClipboard(text: string): Promise<CopyStatus> {
    try {
      await navigator.clipboard.writeText(text)
      return 'copied'
    } catch {
      return 'failed'
    }
  }

  function updateRecipe(text: string) {
    setRecipe(text)
    setCopyStatus('idle')
    setTotalsCopyStatus('idle')
  }

  function clearRecipe() {
    if (window.confirm('Clear all recipes? This removes everything in the box.')) updateRecipe('')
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
        brand="Recipes to Grocery List Calculator"
        brandHref="#intro"
        brandClassName="fs-4"
        links={HEADER_LINKS}
      />

      <main className="flex-grow-1">
        <section id="intro" aria-labelledby="intro-heading" className="py-5">
          <Container className="recipes-intro">
            <h1 id="intro-heading" className="mb-3">
              Turn a pile of recipes into one grocery list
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
                <Form.Group controlId="recipe-input">
                  <div className="d-flex align-items-center gap-1 mb-2">
                    <Form.Label className="h5 fw-bold mb-0">All recipes</Form.Label>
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
                      disabled={recipe === ''}
                      onClick={clearRecipe}
                    >
                      Clear
                    </Button>
                  </div>
                  <Form.Control
                    as="textarea"
                    className="recipes-input recipes-textbox"
                    rows={16}
                    value={recipe}
                    onChange={(event) => updateRecipe(event.target.value)}
                    spellCheck={false}
                  />
                </Form.Group>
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

      <Footer title="Recipes to Grocery List" />
    </div>
  )
}

export default RecipesPage
