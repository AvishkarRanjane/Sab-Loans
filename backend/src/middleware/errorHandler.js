function notFoundApiHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, _next) {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON payload.',
    });
  }
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: 'Uploaded file exceeds the 5 MB size limit.',
    });
  }
  if (err && err.name === 'MulterError') {
    return res.status(400).json({
      success: false,
      message: err.message || 'File upload failed.',
    });
  }

  const status = err.statusCode || err.status || 500;
  const message =
    status >= 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message || 'Internal server error';

  if (status >= 500) {
    console.error('[ServerError]', err);
  }

  return res.status(status).json({
    success: false,
    message,
  });
}

module.exports = {
  notFoundApiHandler,
  errorHandler,
};
