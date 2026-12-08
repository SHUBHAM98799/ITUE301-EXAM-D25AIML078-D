require('dotenv').config({ quiet: true })

const express = require('express')
const mongoose = require('mongoose')
const cors = require('cors')
const User = require('./models/User')
const Doctor = require('./models/Doctor')
const Appointment = require('./models/Appointment')
const requestLogger = require('./middleware/requestLogger')
const notFound = require('./middleware/notFound')
const errorHandler = require('./middleware/errorHandler')
const authRoutes = require('./routes/auth')
const doctorRoutes = require('./routes/doctors')
const appointmentRoutes = require('./routes/appointments')
const appointmentEvents = require('./events/appointmentEvents')
const sendReminder = require('./listeners/reminderListener')

const app = express()
const port = process.env.PORT || 5000

app.use(requestLogger)
app.use(cors())
app.use(express.json())
app.use('/api/v1/auth', authRoutes)
app.use('/api/v1/doctors', doctorRoutes)
app.use('/api/v1/appointments', appointmentRoutes)
app.use(notFound)
app.use(errorHandler)

async function startServer() {
  if (!process.env.JWT_SECRET?.trim() || process.env.JWT_SECRET === 'replace-with-a-random-secret') {
    console.error('Set a private JWT_SECRET before starting the backend.')
    process.exitCode = 1
    return
  }

  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 })
    // Wait for the unique email and appointment slot indexes before accepting requests.
    await Promise.all([User.init(), Doctor.init(), Appointment.init()])
    appointmentEvents.on('appointment-booked', sendReminder)
    app.listen(port, (error) => {
      if (error) {
        console.error(`Unable to start the MediSlot backend (${error.code}). Check PORT.`)
        process.exitCode = 1
        void mongoose.disconnect()
        return
      }
      console.log(`MediSlot backend listening on http://localhost:${port}`)
    })
  } catch (error) {
    console.error(`MongoDB startup failed (${error.name}). Check the connection and indexes.`)
    process.exitCode = 1
    await mongoose.disconnect()
  }
}

startServer()
