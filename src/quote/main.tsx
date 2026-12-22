import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { startAnalytics } from '../analytics.ts'
import 'bootstrap/dist/css/bootstrap.min.css'
import '@fontsource/chakra-petch/500.css'
import '@fontsource/chakra-petch/700.css'
import '@fontsource/playfair-display/700.css'
import '@fontsource/dancing-script/700.css'
import '@fontsource/montserrat/600.css'
import '@fontsource/lora/400-italic.css'
import '@fontsource/bebas-neue/400.css'
import '@fontsource/im-fell-great-primer/400.css'
import '../index.css'
import './quote.css'
import QuotePage from './QuotePage.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QuotePage />
  </StrictMode>,
)

startAnalytics('Instagram Quote Generator')
