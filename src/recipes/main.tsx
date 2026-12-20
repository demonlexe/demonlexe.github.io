import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { startAnalytics } from '../analytics.ts'
import 'bootstrap/dist/css/bootstrap.min.css'
import '@fontsource/chakra-petch/500.css'
import '@fontsource/chakra-petch/700.css'
import '../index.css'
import './recipes.css'
import RecipesPage from './RecipesPage.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RecipesPage />
  </StrictMode>,
)

startAnalytics('Recipes to Grocery List')
