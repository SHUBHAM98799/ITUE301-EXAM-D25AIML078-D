import { useEffect, useState } from 'react'
import AppointmentCard from '../components/AppointmentCard'
import { useAuth } from '../context/AuthContext'

const apiUrl = import.meta.env.VITE_API_URL
const statusOptions = ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled']
const loadError = 'Unable to load your appointments. Please try again.'

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [visitTypeFilter, setVisitTypeFilter] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [cancelError, setCancelError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')

    async function loadAppointments() {
      try {
        const response = await fetch(`${apiUrl}/api/v1/appointments/my`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        })
        if (controller.signal.aborted) return
        if (response.status === 401) {
          // Clearing the session makes ProtectedRoute redirect to sign-in.
          logout()
          return
        }
        const result = await response.json()
        if (!response.ok || !result.success) throw new Error(loadError)
        setAppointments(result.data)
      } catch {
        if (!controller.signal.aborted) setError(loadError)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadAppointments()
    return () => controller.abort()
  }, [token, logout])

  async function cancelAppointment(appointmentNo) {
    const appointment = appointments.find((item) => item.appointmentNo === appointmentNo)
    if (!appointment || cancelling) return

    setCancelling(true)
    setCancelError('')
    const fallback = 'Unable to cancel this appointment. Please try again.'

    try {
      const response = await fetch(`${apiUrl}/api/v1/appointments/${appointment._id}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (response.status === 401) {
        logout()
        return
      }
      const result = await response.json()
      if (!response.ok || !result.success) {
        setCancelError(result.message || fallback)
        return
      }
      const updated = result.data
      setAppointments((current) => current.map((item) => {
        if (item._id !== appointment._id) return item
        // Keep the populated doctor if the cancellation response only supplies an ID.
        return { ...item, ...updated, doctorId: updated.doctorId?.name ? updated.doctorId : item.doctorId }
      }))
    } catch {
      setCancelError(fallback)
    } finally {
      setCancelling(false)
    }
  }

  const visibleAppointments = appointments.filter((appointment) =>
    (!statusFilter || appointment.status === statusFilter) &&
    (!visitTypeFilter || appointment.visitType === visitTypeFilter),
  )

  return (
    <>
      <header className="page-heading"><h1>My appointments</h1></header>
      <div className="panel form-row appointment-filters">
        <label>
          Status
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="">All</option>
            {statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </label>
        <label>
          Visit type
          <select value={visitTypeFilter} onChange={(event) => setVisitTypeFilter(event.target.value)}>
            <option value="">All</option>
            <option value="in-person">in-person</option>
            <option value="video">video</option>
          </select>
        </label>
      </div>
      {loading && <p className="panel empty-state" role="status">Loading appointments...</p>}
      {error && <p className="panel form-error" role="alert">{error}</p>}
      {cancelError && <p className="panel form-error appointment-feedback" role="alert">{cancelError}</p>}
      {cancelling && <p className="appointment-feedback" role="status">Cancelling appointment…</p>}
      {!loading && !error && visibleAppointments.length === 0 && (
        <p className="panel empty-state">
          {appointments.length === 0 ? 'No appointments to display.' : 'No appointments match these filters.'}
        </p>
      )}
      {!loading && !error && visibleAppointments.length > 0 && (
        <div className="appointment-grid">
          {visibleAppointments.map((appointment) => (
            <AppointmentCard
              key={appointment.appointmentNo}
              appointmentNo={appointment.appointmentNo}
              doctorName={appointment.doctorId?.name || 'Doctor unavailable'}
              date={appointment.date}
              timeSlot={appointment.timeSlot}
              visitType={appointment.visitType}
              status={appointment.status}
              fee={appointment.fee}
              onCancel={cancelAppointment}
            />
          ))}
        </div>
      )}
    </>
  )
}
