import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './styles/instagram-modal.css'
import './styles/shopping-list.css'
import './styles/whatsapp-order.css'
import './styles/admin-orders.css'
import './styles/track-order.css'
import './styles/responsive.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
