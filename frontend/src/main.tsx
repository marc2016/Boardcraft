import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'

import '@fontsource-variable/inter'
import './index.css'
import App from './App.tsx'
import { applyInitialAppearance } from './appearance/appearance'
import { loadInitialLanguage } from './i18n'

// Nothing is on screen yet, so the page never shows the wrong look first.
applyInitialAppearance()

// Nor the wrong language: the texts of the language last shown come first.
void loadInitialLanguage().then(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>,
  ),
)
