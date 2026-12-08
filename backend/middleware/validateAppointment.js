const mongoose = require('mongoose')
const { timeSlots, visitTypes } = require('../appointmentOptions')

function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body || {}

  if (typeof doctorId !== 'string' || !mongoose.isObjectIdOrHexString(doctorId)) {
    return res.status(400).json({ success: false, message: 'A valid doctorId is required.' })
  }

  // Accept dates from a date input and ISO timestamps with a timezone.
  const isoDate = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2}))?$/
  if (typeof date !== 'string' || !isoDate.test(date)) {
    return res.status(400).json({ success: false, message: 'Enter a valid appointment date.' })
  }

  // JavaScript rolls dates such as February 30 into March. Catch that before saving.
  const calendarDate = date.slice(0, 10)
  const calendarDay = new Date(`${calendarDate}T00:00:00.000Z`)
  const appointmentDate = new Date(date)
  if (!Number.isFinite(appointmentDate.getTime()) ||
      !Number.isFinite(calendarDay.getTime()) ||
      calendarDay.toISOString().slice(0, 10) !== calendarDate) {
    return res.status(400).json({ success: false, message: 'Enter a valid appointment date.' })
  }

  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  appointmentDate.setUTCHours(0, 0, 0, 0)
  if (appointmentDate < today) {
    return res.status(400).json({ success: false, message: 'Appointment date cannot be in the past.' })
  }

  if (!timeSlots.includes(timeSlot)) {
    return res.status(400).json({ success: false, message: 'Choose a valid appointment time slot.' })
  }
  if (!visitTypes.includes(visitType)) {
    return res.status(400).json({ success: false, message: 'Visit type must be in-person or video.' })
  }

  req.appointmentInput = { doctorId, date: appointmentDate, timeSlot, visitType }
  next()
}

module.exports = validateAppointment
