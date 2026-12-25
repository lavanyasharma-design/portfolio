import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { SiteGuard } from './components/PageGuard'
// Vercel Web Analytics: cookieless page views, only reports when served from Vercel
import { Analytics } from '@vercel/analytics/react'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SiteGuard><App /></SiteGuard>
    <Analytics />
  </StrictMode>,
)
