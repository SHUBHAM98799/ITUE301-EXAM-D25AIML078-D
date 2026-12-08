const { setTimeout: delay } = require('node:timers/promises')

async function sendReminder({ appointmentNo, doctorName, date, timeSlot }) {
  try {
    const details = `${appointmentNo} | ${doctorName} | ${date.toISOString().slice(0, 10)} | ${timeSlot}`
    console.log(`${new Date().toISOString()} [REMINDER] start ${details}`)
    await delay(2000)
    console.log(`${new Date().toISOString()} [REMINDER] done ${details}`)
  } catch (error) {
    console.error(`${new Date().toISOString()} [REMINDER] error ${appointmentNo}: ${error.message}`)
  }
}

module.exports = sendReminder
