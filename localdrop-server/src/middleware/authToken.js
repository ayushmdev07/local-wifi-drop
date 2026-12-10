export function createAuthTokenMiddleware(expectedToken) {
  return (req, res, next) => {
    const providedToken = req.headers['x-session-token'] || req.query.token;

    if (!providedToken || providedToken !== expectedToken) {
      return res.status(401).json({
        error: 'Unauthorized: Invalid or missing session token',
      });
    }

    next();
  };
}