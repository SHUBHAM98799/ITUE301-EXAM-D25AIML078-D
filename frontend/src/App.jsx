import React, { Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import NavBar from './components/NavBar'
import ProtectedRoute from './components/ProtectedRoute'
import BookAppointmentPage from './pages/BookAppointmentPage'
import LoginPage from './pages/LoginPage'
import MyAppointmentsPage from './pages/MyAppointmentsPage'

const DoctorPanel = React.lazy(() => import('./pages/DoctorPanel'))

function App() {
  return (
    <>
      <NavBar />
      <main className="page">
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/book" element={<BookAppointmentPage />} />
            <Route path="/my-appointments" element={<MyAppointmentsPage />} />
          </Route>
          <Route element={<ProtectedRoute requiredRole="doctor" />}>
            <Route path="/doctor" element={
              <Suspense fallback={<p role="status">Loading doctor tools...</p>}>
                <DoctorPanel />
              </Suspense>
            } />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  )
}

export default App
