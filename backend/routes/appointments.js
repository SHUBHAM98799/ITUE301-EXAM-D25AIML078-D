const express = require('express')
const { randomInt } = require('node:crypto')
const Appointment = require('../models/Appointment')
const Doctor = require('../models/Doctor')
const appointmentEvents = require('../events/appointmentEvents')
const { activeStatuses } = require('../appointmentOptions')
const authGuard = require('../middleware/authGuard')
const authorize = require('../middleware/authorize')
const validateAppointment = require('../middleware/validateAppointment')

const router = express.Router()

router.post('/', authGuard, authorize('patient'), validateAppointment, async (req, res) => {
  const { doctorId, date, timeSlot, visitType } = req.appointmentInput
  const doctor = await Doctor.findById(doctorId)
  if (!doctor || !doctor.isAvailable) {
    return res.status(400).json({ success: false, message: 'Doctor does not exist or is unavailable.' })
  }

  const existing = await Appointment.findOne({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } })
  if (existing) {
    return res.status(409).json({ success: false, message: 'This doctor is already booked for that time slot.' })
  }

  // The fee comes from the doctor record and the selected visit type.
  const fee = visitType === 'video' ? Math.round(doctor.consultationFee * 0.8) : doctor.consultationFee
  const appointment = await Appointment.create({
    appointmentNo: `MS${Date.now()}${randomInt(100000000000, 1000000000000)}`,
    patientId: req.user.id,
    doctorId,
    date,
    timeSlot,
    visitType,
    fee,
  })

  // The reminder runs in the background while the API prepares its response.
  appointmentEvents.emit('appointment-booked', {
    appointmentNo: appointment.appointmentNo,
    doctorName: doctor.name,
    date: appointment.date,
    timeSlot: appointment.timeSlot,
  })

  await appointment.populate('doctorId', 'name specialization')
  res.status(201).json({ success: true, data: appointment })
})

router.get('/my', authGuard, authorize('patient'), async (req, res) => {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .sort({ date: -1, createdAt: -1 })
    .populate('doctorId', 'name specialization')
  res.json({ success: true, data: appointments })
})

router.patch('/:id/cancel', authGuard, authorize('patient'), async (req, res) => {
  const appointment = await Appointment.findById(req.params.id)
  if (!appointment) {
    return res.status(404).json({ success: false, message: 'Appointment not found.' })
  }
  if (appointment.patientId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Only the appointment owner can cancel it.' })
  }

  // Include the expected status in the update so a concurrent check-in cannot be overwritten.
  const cancelled = await Appointment.findOneAndUpdate(
    { _id: appointment.id, status: 'booked' },
    { status: 'cancelled' },
    { returnDocument: 'after', runValidators: true },
  ).populate('doctorId', 'name specialization')

  if (!cancelled) {
    return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled.' })
  }
  res.json({ success: true, data: cancelled })
})

router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res) => {
  const { status } = req.body || {}
  const appointment = await Appointment.findById(req.params.id)
  if (!appointment) {
    return res.status(404).json({ success: false, message: 'Appointment not found.' })
  }

  const currentStep = activeStatuses.indexOf(appointment.status)
  const nextStatus = activeStatuses[currentStep + 1]
  if (currentStep === -1 || !nextStatus || status !== nextStatus) {
    return res.status(400).json({ success: false, message: 'Status must move to the next step.' })
  }

  const updated = await Appointment.findOneAndUpdate(
    { _id: appointment.id, status: appointment.status },
    { status },
    { returnDocument: 'after', runValidators: true },
  ).populate('doctorId', 'name specialization')

  if (!updated) {
    return res.status(400).json({ success: false, message: 'Appointment status changed. Please try again.' })
  }
  res.json({ success: true, data: updated })
})

module.exports = router
