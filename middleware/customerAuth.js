const jwt = require('jsonwebtoken');

// Customer tokens are signed with a distinct type so they can never be used
// to access admin routes, even though both use JWT_SECRET.
function requireCustomer(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Please log in to continue.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.type !== 'customer') {
      return res.status(401).json({ message: 'Invalid session.' });
    }
    req.customer = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Session expired. Please log in again.' });
  }
}

// Like requireCustomer, but doesn't fail the request if there's no token —
// used on routes that behave differently for logged-in vs. guest shoppers
// (e.g. checkout, which works for both).
function attachCustomerIfPresent(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (decoded.type === 'customer') req.customer = decoded;
    } catch {
      /* invalid/expired token on an optional route — just proceed as guest */
    }
  }
  next();
}

module.exports = { requireCustomer, attachCustomerIfPresent };
