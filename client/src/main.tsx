import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import ExpensesPage from './pages/expenses-page.tsx'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ExpensesPage />
  </StrictMode>,
)
