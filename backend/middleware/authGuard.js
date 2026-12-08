const jwt = require('jsonwebtoken')
const mongoose = require('mongoose')

function authGuard(req, res, next) {
  const authorization = req.get('Authorization') || ''
  const match = /^Bearer\s+(\S+)$/i.exec(authorization)

  if (!match) {
    return res.status(401).json({ success: false, message: 'A Bearer token is required.' })
  }

  try {
    const { id, role } = jwt.verify(match[1], process.env.JWT_SECRET, { algorithms: ['HS256'] })
    if (!mongoose.isObjectIdOrHexString(id) || !['patient', 'doctor', 'admin'].includes(role)) {
      return res.status(401).json({ success: false, message: 'Invalid or expired token.' })
    }
    req.user = { id, role }
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' })
  }

  next()
}

module.exports = authGuard
