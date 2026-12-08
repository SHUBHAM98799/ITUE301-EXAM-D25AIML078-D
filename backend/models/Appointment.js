const mongoose = require('mongoose')
const { timeSlots, visitTypes, activeStatuses } = require('../appointmentOptions')

const appointmentSchema = new mongoose.Schema({
  appointmentNo: { type: String, required: true, unique: true },
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
  date: { type: Date, required: true },
  timeSlot: { type: String, required: true, enum: timeSlots },
  visitType: { type: String, enum: visitTypes, default: 'in-person' },
  fee: { type: Number, min: 0, required: true },
  status: { type: String, enum: [...activeStatuses, 'cancelled'], default: 'booked' },
}, { collection: 'Appointment', timestamps: true })

appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 })
appointmentSchema.index({ patientId: 1, date: -1 })

// Enforce one non-cancelled booking per slot, even when two requests arrive together.
appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 }, {
  name: 'unique_active_slot',
  unique: true,
  partialFilterExpression: { status: { $in: activeStatuses } },
})

module.exports = mongoose.model('Appointment', appointmentSchema)
