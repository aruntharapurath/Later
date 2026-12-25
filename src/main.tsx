import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { StoreProvider } from './data/store'
import { TogetherProvider } from './data/together'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Page changes apply at once, so PageLink can animate from the old page to the new one. */}
    <BrowserRouter useTransitions={false}>
      <StoreProvider>
        <TogetherProvider>
          <App />
        </TogetherProvider>
      </StoreProvider>
    </BrowserRouter>
  </StrictMode>,
)
