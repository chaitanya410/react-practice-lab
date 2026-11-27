import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App'
import { AppProviders } from './context/AppProviders'
import './index.css'

/*
 * Note on <StrictMode>:
 * It is deliberately NOT wrapped around the whole app. StrictMode double-invokes
 * renders and effects in development, which would double every render counter and
 * effect log in the demos and make them confusing to learn from.
 * The useEffect exercise wraps one demo in <StrictMode> to show that behaviour on purpose.
 */
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <AppProviders>
      <App />
    </AppProviders>
  </BrowserRouter>,
)
