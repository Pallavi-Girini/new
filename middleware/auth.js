// backend/middleware/auth.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

module.exports = async function authMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization || req.headers.Authorization;
    if (!header) return res.status(401).json({ msg: 'No token provided' });

    let token;
    if (typeof header === 'string' && header.startsWith('Bearer ')) {
      token = header.split(' ')[1];
    } else {
      token = header;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    const user = await User.findById(decoded.id).select('-password');
    if (!user) return res.status(401).json({ msg: 'User not found' });

    req.user = user;
    next();
  } catch (err) {
    console.error('Auth error:', err && err.message);
    return res.status(401).json({ msg: 'Invalid or expired token' });
  }
};
