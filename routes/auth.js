// backend/routes/auth.js
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const IdPool = require('../models/IdPool');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const auth = require('../middleware/auth');

function sign(u) {
  return jwt.sign({ id: u._id }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });
}

// REGISTER
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, entityId } = req.body;

    if (!name || !email || !password || !role || !entityId)
      return res.status(400).json({ msg: "Missing fields" });

    // check email unique
    if (await User.findOne({ email }))
      return res.status(400).json({ msg: "Email already used" });

    // check entityId from IdPool
    const pool = await IdPool.findOne({ id: entityId, type: role });
    if (!pool) return res.status(400).json({ msg: "Invalid ID for this role" });
    if (pool.assignedTo) return res.status(400).json({ msg: "This ID is already assigned" });

    if (await User.findOne({ entityId }))
      return res.status(400).json({ msg: "This ID is already used" });

    const hash = await bcrypt.hash(password, 10);

    const user = new User({ name, email, password: hash, role, entityId });
    await user.save();

    // mark ID assigned
    pool.assignedTo = user._id;
    await pool.save();

    const token = sign(user);
    res.json({
      token,
      user: { id: user._id, email, name, role, entityId }
    });

  } catch (e) {
    res.status(500).json({ msg: e.message });
  }
});

// LOGIN
router.post('/login', async (req, res) => {
  try {
    const { email, password, role, entityId } = req.body;

    if (!email || !password || !role || !entityId)
      return res.status(400).json({ msg: "Missing fields" });

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ msg: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ msg: "Invalid credentials" });

    if (user.role !== role)
      return res.status(400).json({ msg: "Role mismatch" });

    if (user.entityId !== entityId)
      return res.status(400).json({ msg: "ID does not match this user" });

    const token = sign(user);

    res.json({
      token,
      user: { id: user._id, email, name: user.name, role, entityId }
    });

  } catch (e) {
    res.status(500).json({ msg: e.message });
  }
});

// GET LOGGED IN USER
router.get('/me', auth, async (req, res) => {
  res.json(req.user);
});

module.exports = router;
