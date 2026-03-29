const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const sanitizeUser = require('../utils/sanitizeUser');

const router = express.Router();

const getAdminEmails = () =>
  (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

const isAdminEmail = (email) => {
  if (!email) return false;
  return getAdminEmails().includes(email.toLowerCase());
};

// Short-lived JWT for session auth
const makeToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });

router.post('/signup', async (req, res) => {
  try {
    const { email, phone, password, name, surname } = req.body;

    if (!email && !phone) {
      return res.status(400).json({ message: 'Email or phone is required' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    if (email) {
      const existingEmail = await User.findOne({ email: email.toLowerCase() });
      if (existingEmail) {
        return res.status(409).json({ message: 'Email already in use' });
      }
    }
    if (phone) {
      const existingPhone = await User.findOne({ phone });
      if (existingPhone) {
        return res.status(409).json({ message: 'Phone already in use' });
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      email: email ? email.toLowerCase() : undefined,
      phone: phone || undefined,
      passwordHash,
      name: name || '',
      surname: surname || '',
      isAdmin: isAdminEmail(email)
    });

    const token = makeToken(user._id);

    return res.status(201).json({
      token,
      user: sanitizeUser(user)
    });
  } catch (err) {
    return res.status(500).json({ message: 'Signup failed' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, phone, identifier, password } = req.body;

    if (!password) {
      return res.status(400).json({ message: 'Password is required' });
    }

    let query = null;
    if (identifier) {
      query = identifier.includes('@')
        ? { email: identifier.toLowerCase() }
        : { phone: identifier };
    } else if (email) {
      query = { email: email.toLowerCase() };
    } else if (phone) {
      query = { phone };
    }

    if (!query) {
      return res.status(400).json({ message: 'Email or phone is required' });
    }

    const user = await User.findOne(query);
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const shouldBeAdmin = isAdminEmail(user.email);
    if (shouldBeAdmin !== user.isAdmin) {
      user.isAdmin = shouldBeAdmin;
      await user.save();
    }

    const token = makeToken(user._id);

    return res.json({
      token,
      user: sanitizeUser(user)
    });
  } catch (err) {
    return res.status(500).json({ message: 'Login failed' });
  }
});

router.get('/me', auth, async (req, res) => {
  return res.json({ user: sanitizeUser(req.user) });
});

module.exports = router;
