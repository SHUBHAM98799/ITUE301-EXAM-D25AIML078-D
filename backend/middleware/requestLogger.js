const { performance } = require('node:perf_hooks')

function requestLogger(req, res, next) {
  const start = performance.now()
  const path = req.path

  res.on('finish', () => {
    const time = (performance.now() - start).toFixed(2)
    console.log(`[${req.method}] [${path}] [${res.statusCode}] [${time} ms]`)
  })

  next()
}

module.exports = requestLogger
