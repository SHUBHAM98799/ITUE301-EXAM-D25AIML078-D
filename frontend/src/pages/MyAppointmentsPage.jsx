import AppointmentCard from '../components/AppointmentCard'

export default function MyAppointmentsPage({ appointments = [], onCancel }) {
  return (
    <>
      <header className="page-heading"><h1>My appointments</h1></header>
      {appointments.length === 0 ? (
        <p className="panel empty-state">No appointments to display.</p>
      ) : (
        <div className="appointment-grid">
          {appointments.map((appointment) => (
            <AppointmentCard
              key={appointment.appointmentNo}
              appointmentNo={appointment.appointmentNo}
              doctorName={appointment.doctorId?.name}
              date={appointment.date}
              timeSlot={appointment.timeSlot}
              visitType={appointment.visitType}
              status={appointment.status}
              fee={appointment.fee}
              onCancel={onCancel}
            />
          ))}
        </div>
      )}
    </>
  )
}
