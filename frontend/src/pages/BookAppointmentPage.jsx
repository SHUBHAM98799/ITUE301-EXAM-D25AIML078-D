import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'

const apiUrl = import.meta.env.VITE_API_URL
const timeSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30']

export default function BookAppointmentPage() {
  const { token, logout } = useAuth()
  const [doctors, setDoctors] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [doctorId, setDoctorId] = useState('')
  const [date, setDate] = useState('')
  const [timeSlot, setTimeSlot] = useState('')
  const [visitType, setVisitType] = useState('in-person')
  const [submitting, setSubmitting] = useState(false)
  const [bookingError, setBookingError] = useState('')
  const [appointmentNo, setAppointmentNo] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadDoctors() {
      try {
        const response = await fetch(`${apiUrl}/api/v1/doctors`, { signal: controller.signal })
        const result = await response.json()
        if (!response.ok || !result.success) throw new Error('Unable to load doctors.')
        setDoctors(result.data)
      } catch {
        if (!controller.signal.aborted) setError('Unable to load doctors. Please try again.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadDoctors()
    return () => controller.abort()
  }, [])

  const selectedDoctor = doctors.find((doctor) => doctor._id === doctorId)
  const consultationFee = selectedDoctor?.consultationFee ?? 0
  // The payable fee follows the selected doctor and visit type on each render.
  const payableFee = visitType === 'video' ? Math.round(consultationFee * 0.8) : consultationFee

  async function bookAppointment(event) {
    event.preventDefault()
    if (submitting) return

    setSubmitting(true)
    setBookingError('')
    setAppointmentNo('')
    const fallback = 'Unable to book the appointment. Please try again.'

    try {
      const response = await fetch(`${apiUrl}/api/v1/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ doctorId, date, timeSlot, visitType }),
      })
      if (response.status === 401) {
        logout()
        return
      }
      const result = await response.json()
      if (!response.ok || !result.success) {
        setBookingError(result.message || fallback)
        return
      }
      setAppointmentNo(result.data.appointmentNo)
    } catch {
      setBookingError(fallback)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <header className="page-heading">
        <h1>Book an appointment</h1>
        <p className="page-description">Choose your doctor, visit date, and time slot.</p>
      </header>
      <div className="booking-layout">
        <form className="panel form-stack booking-form" onSubmit={bookAppointment}>
          <label>
            Doctor
            <select value={doctorId} onChange={(event) => setDoctorId(event.target.value)} disabled={loading || doctors.length === 0} required>
              <option value="">Select a doctor</option>
              {doctors.map((doctor) => (
                <option key={doctor._id} value={doctor._id} disabled={!doctor.isAvailable}>
                  {doctor.name} · {doctor.specialization}{doctor.isAvailable ? '' : ' (Unavailable)'}
                </option>
              ))}
            </select>
          </label>
          {loading && <p role="status">Loading doctors…</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          {!loading && !error && !doctors.some((doctor) => doctor.isAvailable) && <p>No doctors are currently available.</p>}
          <div className="form-row">
            <label>
              Date
              <input type="date" value={date} min={new Date().toISOString().slice(0, 10)} onChange={(event) => setDate(event.target.value)} required />
            </label>
            <label>
              Time slot
              <select value={timeSlot} onChange={(event) => setTimeSlot(event.target.value)} required>
                <option value="">Select a time</option>
                {timeSlots.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
              </select>
            </label>
          </div>
          <label>
            Visit type
            <select value={visitType} onChange={(event) => setVisitType(event.target.value)}>
              <option value="in-person">In-person</option>
              <option value="video">Video</option>
            </select>
          </label>
          <button className="button-primary" type="submit" disabled={submitting || !selectedDoctor?.isAvailable}>
            {submitting ? 'Booking…' : 'Book appointment'}
          </button>
          {bookingError && <p className="form-error" role="alert">{bookingError}</p>}
          {appointmentNo && (
            <p className="form-success" role="status">Appointment booked. Your appointment number is <strong>{appointmentNo}</strong>.</p>
          )}
        </form>
        <aside className="panel fee-panel" aria-live="polite">
          <h2>Payable fee</h2>
          {selectedDoctor ? (
            <>
              <p className="fee-amount">₹{payableFee.toLocaleString('en-IN')}</p>
              <p>{visitType === 'video' ? 'Video consultation' : 'In-person consultation'}</p>
            </>
          ) : (
            <p>Select a doctor to see the fee.</p>
          )}
        </aside>
      </div>
    </>
  )
}
