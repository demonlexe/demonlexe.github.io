import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { startAnalytics } from './analytics.ts'
// Bootstrap CSS is imported first so that styles from components
// (and src/index.css) take precedence over the framework defaults.
import 'bootstrap/dist/css/bootstrap.min.css'
import '@fontsource/chakra-petch/500.css'
import '@fontsource/chakra-petch/700.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

startAnalytics('Roblox Portfolio')
