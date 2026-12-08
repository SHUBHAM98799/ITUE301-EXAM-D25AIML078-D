const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address.'],
  },
  password: { type: String, required: true, select: false },
  phone: { type: String, required: true, match: [/^\d{10}$/, 'Phone must contain 10 digits.'] },
  role: { type: String, enum: ['patient', 'doctor', 'admin'], default: 'patient' },
}, { collection: 'User', timestamps: true })

module.exports = mongoose.model('User', userSchema)
