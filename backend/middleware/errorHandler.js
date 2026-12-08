function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)

  if (error.name === 'ValidationError') {
    const message = Object.values(error.errors).map((item) => item.message).join(' ')
    return res.status(400).json({ success: false, message })
  }

  if (error.name === 'CastError') {
    return res.status(400).json({ success: false, message: `Invalid ${error.path}.` })
  }

  if (error.code === 11000) {
    let message = 'A record with this value already exists.'
    if (error.keyPattern?.email) message = 'Email is already registered.'
    if (error.keyPattern?.timeSlot) message = 'This doctor is already booked for that time slot.'
    return res.status(409).json({ success: false, message })
  }

  if (error.name === 'VersionError') {
    return res.status(409).json({ success: false, message: 'This record changed. Please try again.' })
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Request body must be valid JSON.' })
  }

  if (error.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request body is too large.' })
  }

  console.error(`[ERROR] [${req.method}] [${req.path}] [${error.name}]`)
  return res.status(500).json({ success: false, message: 'Internal server error.' })
}

module.exports = errorHandler
