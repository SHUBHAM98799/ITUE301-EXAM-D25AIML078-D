function authorize(...roles) {
  return function checkRole(req, res, next) {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Your role cannot access this route.' })
    }
    next()
  }
}

module.exports = authorize
