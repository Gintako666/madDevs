import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './app/styles/index.css'
import { App } from './app/App'
import { QueryProvider } from './app/providers/QueryProvider'
import { configureApi } from './shared/api'
import { API_BASE_URL, USE_MOCK_API } from './shared/config'

async function bootstrap() {
  configureApi({ baseUrl: API_BASE_URL })

  if (USE_MOCK_API) {
    // Loaded lazily so the mock server stays out of a build that uses a real API.
    const { mockFetch } = await import('./shared/mocks')
    configureApi({ fetch: mockFetch })
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <QueryProvider>
        <App />
      </QueryProvider>
    </StrictMode>,
  )
}

void bootstrap()
