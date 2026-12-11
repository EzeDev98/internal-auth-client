// Client entry point that mounts the app with its providers.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import './index.css'
import './shared/tokens.css'
import './shared/motion.css'
import './shared/lib/installPrompt.js'
import App from './app/App.jsx'
import { AuthProvider } from './shared/lib/authContext.jsx'
import { ToastProvider } from './shared/lib/toastContext.jsx'
import UpdatePrompt from './shared/components/UpdatePrompt.jsx'
import WakeOverlay from './shared/components/WakeOverlay.jsx'
import { apiStatus } from './shared/lib/wakeStatus.js'
import { detectInstalledApp } from './shared/lib/isPWAInstalled.js'

const queryClient = new QueryClient()

// Start waking the BFF and Internal Auth as soon as the app opens.
apiStatus.start()

// Ask the browser whether the console is already installed before the first screen is chosen.
detectInstalledApp().finally(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
      <UpdatePrompt />
      <WakeOverlay />
    </StrictMode>,
  )
})
