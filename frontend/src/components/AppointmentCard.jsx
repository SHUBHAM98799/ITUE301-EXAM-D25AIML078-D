const statusColors = {
  booked: 'blue',
  'checked-in': 'teal',
  'in-consultation': 'orange',
  completed: 'green',
  cancelled: 'grey',
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC',
})

export default function AppointmentCard({
  appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel,
}) {
  return (
    <article className="panel appointment-card">
      <div className="appointment-heading">
        <div>
          <h2>{doctorName}</h2>
          <p>{appointmentNo}</p>
        </div>
        <span className={`badge badge-${statusColors[status]}`}>{status}</span>
      </div>
      <dl className="appointment-details">
        <div><dt>Date</dt><dd>{dateFormat.format(new Date(date))}</dd></div>
        <div><dt>Time slot</dt><dd>{timeSlot}</dd></div>
        <div>
          <dt>Visit type</dt>
          <dd>{visitType === 'video' ? <span className="badge badge-teal">VIDEO</span> : 'In-person'}</dd>
        </div>
        <div><dt>Fee</dt><dd>₹{fee.toLocaleString('en-IN')}</dd></div>
      </dl>
      {status === 'booked' && (
        <button className="button-secondary" type="button" onClick={() => onCancel(appointmentNo)}>Cancel</button>
      )}
    </article>
  )
}
