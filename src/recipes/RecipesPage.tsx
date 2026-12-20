import { useMemo, useState } from 'react'
import Button from 'react-bootstrap/Button'
import Col from 'react-bootstrap/Col'
import Container from 'react-bootstrap/Container'
import Form from 'react-bootstrap/Form'
import Row from 'react-bootstrap/Row'
import { trackEvent } from '../analytics.ts'
import Footer from '../components/Footer.tsx'
import SiteHeader, { type SiteHeaderLink } from '../components/SiteHeader.tsx'
import { buildAiPrompt, combineIngredients, formatIngredient } from './ingredients.ts'

const HEADER_LINKS: readonly SiteHeaderLink[] = [
  { key: 'tool', label: 'Scroll to tool', href: '#tool' },
]

const SAMPLE_RECIPE = `- 500g ground pork
- 1 bunch garlic chives
- 2 tbsp soy sauce
- 1 tbsp sesame oil
- 50 dumpling wrappers
- 400g silken tofu
- 200g ground pork
- 2 tbsp doubanjiang
- 1 tbsp soy sauce
- 3 cloves garlic, minced
- 500g baby bok choy
- 4 cloves garlic, sliced
- 1 tsp sesame oil`

type CopyStatus = 'idle' | 'copied' | 'failed'

function RecipesPage() {
  const [recipe, setRecipe] = useState(SAMPLE_RECIPE)
  const [copyStatus, setCopyStatus] = useState<CopyStatus>('idle')

  const ingredients = useMemo(() => combineIngredients(recipe), [recipe])
  const prompt = useMemo(() => buildAiPrompt(ingredients), [ingredients])

  async function copyPrompt() {
    let result: CopyStatus
    try {
      await navigator.clipboard.writeText(prompt)
      result = 'copied'
    } catch {
      result = 'failed'
    }
    setCopyStatus(result)
    trackEvent('generate_ai_prompt', { item_count: ingredients.length, result })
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
                <strong>Give prompt to AI</strong> copies the combined list along with instructions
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
              I also wanted the list sorted by section of the store, so I added the Give prompt to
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
                  <Form.Label className="h5 fw-bold">Full recipe</Form.Label>
                  <Form.Control
                    as="textarea"
                    className="recipes-input"
                    rows={16}
                    value={recipe}
                    onChange={(event) => {
                      setRecipe(event.target.value)
                      setCopyStatus('idle')
                    }}
                    spellCheck={false}
                  />
                </Form.Group>
              </Col>

              <Col md="auto" className="d-none d-md-block pt-5 fs-3" aria-hidden="true">
                &rarr;
              </Col>

              <Col md>
                <h3 id="totals-heading" className="h5 fw-bold mb-3">
                  Total ingredients
                </h3>
                <ul aria-label="Total ingredients" className="recipes-totals">
                  {ingredients.map((ingredient) => (
                    <li key={ingredient.name.toLowerCase()}>{formatIngredient(ingredient)}</li>
                  ))}
                </ul>

                <Button
                  variant="primary"
                  className="recipes-ai-button"
                  disabled={ingredients.length === 0}
                  onClick={copyPrompt}
                >
                  Give prompt to AI
                </Button>
                <p role="status" className="small mt-2 mb-0">
                  {copyStatus === 'copied' &&
                    'Copied! Paste it into ChatGPT, Claude, Gemini, or your AI assistant of choice.'}
                  {copyStatus === 'failed' &&
                    "Couldn't copy to the clipboard. Copy the prompt below instead."}
                </p>
                {copyStatus === 'failed' && (
                  <Form.Control
                    as="textarea"
                    aria-label="AI prompt"
                    className="mt-2"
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
