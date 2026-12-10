import { Route, Routes } from 'react-router'

import NotFoundPage from '@/pages/NotFoundPage'
import StartPage from '@/pages/StartPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<StartPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
