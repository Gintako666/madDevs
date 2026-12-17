import { BrowserRouter, Route, Routes } from 'react-router'
import { BookingsPage } from '@/pages/bookings'
import { NotFoundPage } from '@/pages/not-found'
import { Toaster } from '@/shared/ui/sonner'

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route index element={<BookingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Toaster richColors />
    </BrowserRouter>
  )
}
