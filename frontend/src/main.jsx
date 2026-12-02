import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles/tokens.css'
import './styles/fonts.css'
import './styles/globals.css'
import './styles/footer.css'
import './styles/navigation.css'
import './styles/auth.css'
// Os estilos do dashboard demonstrativo usam classes globais. Eles são
// importados por DashboardPage e carregados somente com essa rota.

createRoot(document.getElementById('root')).render(
  <StrictMode><App /></StrictMode>,
)
