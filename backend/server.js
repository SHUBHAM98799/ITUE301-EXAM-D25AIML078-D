require('dotenv').config({ quiet: true })

const express = require('express')
const mongoose = require('mongoose')

const app = express()
const port = process.env.PORT || 5000

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 })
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
    console.error(`MongoDB connection failed (${error.name}). Check MONGO_URI and the local server.`)
    process.exitCode = 1
  }
}

startServer()
