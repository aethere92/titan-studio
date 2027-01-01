import { startCloud } from './cloud/sync'
import '@fontsource-variable/onest/wght.css'
import './ui/tokens.css'
import { createRoot } from 'react-dom/client'
import { installSession } from './state/session'
import { App } from './ui/App'

// The keyboard and browser bars can resize the visible area without
// resizing the layout viewport. Leave deliberate pinch zoom to the browser.
const viewport = window.visualViewport
if (viewport) {
  const fit = () => {
    if (Math.abs(viewport.scale - 1) < 0.01 && viewport.height > 0) {
      const { style } = document.documentElement
      document.documentElement.toggleAttribute('data-keyboard', innerHeight - viewport.height > 135)
      style.setProperty('--visible-height', viewport.height + 'px')
      style.setProperty('--visible-top', Math.max(0, viewport.offsetTop) + 'px')
    }
  }
  viewport.addEventListener('resize', fit)
  viewport.addEventListener('scroll', fit)
  window.addEventListener('pageshow', fit)
  fit()
}

installSession()
startCloud()
createRoot(document.getElementById('root')!).render(<App />)
