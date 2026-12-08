const express = require('express')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const User = require('../models/User')

const router = express.Router()

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role }
}

router.post('/register', async (req, res) => {
  const { name, email, password, phone } = req.body || {}

  if (typeof name !== 'string' || typeof email !== 'string' || typeof phone !== 'string' ||
      typeof password !== 'string' || password.length === 0 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({
      success: false,
      message: 'Name, email, phone and a password of 1 to 72 bytes are required.',
    })
  }

  // Registration always creates a patient, even if a role is sent in the request.
  const user = await User.create({
    name, email, phone, password: await bcrypt.hash(password, 10), role: 'patient',
  })
  res.status(201).json({ success: true, data: publicUser(user) })
})

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {}

  if (typeof email !== 'string' || !email.trim() ||
      typeof password !== 'string' || password.length === 0 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ success: false, message: 'A valid email and password are required.' })
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password')
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' })
  }

  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' })
  res.json({ success: true, data: { user: publicUser(user), token } })
})

module.exports = router
