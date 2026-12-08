require('dotenv').config({ quiet: true })

const { randomBytes } = require('node:crypto')
const mongoose = require('mongoose')
const bcrypt = require('bcrypt')
const Doctor = require('./models/Doctor')
const User = require('./models/User')

const doctors = [
  { name: 'Dr. Anika Patel', specialization: 'General Medicine', consultationFee: 899, isAvailable: true },
  { name: 'Dr. Rohan Shah', specialization: 'Cardiology', consultationFee: 1200, isAvailable: true },
  { name: 'Dr. Maya Desai', specialization: 'Dermatology', consultationFee: 800, isAvailable: false },
]

const accounts = [
  { name: 'Demo Patient', email: 'patient@medislot.test', phone: '9000000001', role: 'patient' },
  { name: 'Demo Doctor', email: 'doctor@medislot.test', phone: '9000000002', role: 'doctor' },
]

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 })
    await Promise.all([Doctor.init(), User.init()])

    for (const doctor of doctors) {
      await Doctor.updateOne(
        { name: doctor.name, specialization: doctor.specialization },
        { $set: doctor },
        { upsert: true, runValidators: true },
      )
    }

    const logins = []
    for (const account of accounts) {
      // Generate local demo passwords so plaintext credentials never live in source.
      const password = randomBytes(12).toString('hex')
      const hash = await bcrypt.hash(password, 10)
      await User.updateOne(
        { email: account.email },
        { $set: { ...account, password: hash } },
        { upsert: true, runValidators: true },
      )
      logins.push({ role: account.role, email: account.email, password })
    }

    console.log('Seeded three doctors and two local demo accounts.')
    console.table(logins)
  } catch (error) {
    console.error(`Seed failed (${error.name}). Check MONGO_URI and MongoDB.`)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}

seed()
