const express = require('express')
const NodeCache = require('node-cache')
const Doctor = require('../models/Doctor')
const authGuard = require('../middleware/authGuard')
const authorize = require('../middleware/authorize')

const router = express.Router()
const cache = new NodeCache({ stdTTL: 60 })
const cacheKey = 'doctors:all'
let cacheVersion = 0

router.get('/', async (req, res) => {
  const cachedDoctors = cache.get(cacheKey)
  if (cachedDoctors !== undefined) {
    res.set('X-Cache', 'HIT')
    return res.json({ success: true, data: cachedDoctors })
  }

  const version = cacheVersion
  const records = await Doctor.find().sort({ name: 1 })
  const doctors = records.map((doctor) => doctor.toJSON())
  // A read that started before an update must not repopulate the cache after it.
  if (version === cacheVersion) cache.set(cacheKey, doctors)
  res.set('X-Cache', 'MISS')
  res.json({ success: true, data: doctors })
})

router.patch('/:id', authGuard, authorize('doctor'), async (req, res) => {
  const doctor = await Doctor.findById(req.params.id)
  if (!doctor) {
    return res.status(404).json({ success: false, message: 'Doctor not found.' })
  }

  doctor.isAvailable = !doctor.isAvailable
  await doctor.save()
  cacheVersion += 1
  cache.del(cacheKey)
  res.json({ success: true, data: doctor })
})

module.exports = router
