import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'

import '@fontsource-variable/inter'
import './index.css'
import App from './App.tsx'
import { applyInitialAppearance } from './appearance/appearance'

// Nothing is on screen yet, so the page never shows the wrong look first.
applyInitialAppearance()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
