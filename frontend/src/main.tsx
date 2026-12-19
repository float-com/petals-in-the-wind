import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './styles.css'
import './expansion.css'
import './shell-polish.css'
import './mobile-navigation.css'
import './room-polish.css'
import './roomLife.css'
import './lighting.css'
import './nook.css'
import { applyLight, readLighting } from './lighting'

applyLight(readLighting().light)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)

if (import.meta.env.PROD && window.isSecureContext && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // Registration is optional. Private browsing may disallow persistent storage.
    void navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {})
  }, { once: true })
}
