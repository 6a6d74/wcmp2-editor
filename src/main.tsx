import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ErrorBoundary } from './components/ErrorBoundary'
import { loadRuntimeConfig } from './utils/runtimeConfig'
import { applyTheme, readThemeChoice, resolveTheme } from './utils/theme'

// Apply the saved theme before the first paint, so the page doesn't flash the wrong one.
applyTheme(resolveTheme(readThemeChoice()))

// Load ./config.json (if present) before rendering so validation endpoints are known.
loadRuntimeConfig().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  )
})
