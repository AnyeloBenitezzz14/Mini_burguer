import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import AppDialogHost from './shared/components/AppDialog'
import './index.css'
import { claimTab } from './shared/utils/storage'

// A duplicated tab drops the copied session before the app reads it
claimTab()
  .catch(() => {})
  .finally(() =>
    ReactDOM.createRoot(document.getElementById('root')!).render(
      <React.StrictMode>
        <App />
        {/* The app's own alert / confirm dialogs (instead of the browser's) */}
        <AppDialogHost />
      </React.StrictMode>,
    ),
  )
