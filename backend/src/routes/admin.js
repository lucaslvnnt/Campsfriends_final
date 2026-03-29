const express = require('express');
const { Parser } = require('json2csv');
const mongoose = require('mongoose');
const User = require('../models/User');
const FriendRequest = require('../models/FriendRequest');
const Chat = require('../models/Chat');
const Message = require('../models/Message');
const Report = require('../models/Report');
const sanitizeUser = require('../utils/sanitizeUser');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/users/export', requireAdmin, async (req, res) => {
  try {
    const users = await User.find();
    const data = users.map((user) => ({
      id: user._id.toString(),
      email: user.email || '',
      phone: user.phone || '',
      name: user.name || '',
      surname: user.surname || '',
      age: user.age || '',
      campsiteCompany: user.campsiteCompany || '',
      campsite: user.campsite || '',
      createdAt: user.createdAt
    }));

    const parser = new Parser({
      fields: [
        'id',
        'email',
        'phone',
        'name',
        'surname',
        'age',
        'campsiteCompany',
        'campsite',
        'createdAt'
      ]
    });

    const csv = parser.parse(data);

    res.header('Content-Type', 'text/csv');
    res.attachment('users.csv');
    return res.send(csv);
  } catch (err) {
    return res.status(500).json({ message: 'Export failed' });
  }
});

router.get('/users', requireAdmin, async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    const sanitized = users.map((user) => ({
      id: user._id.toString(),
      email: user.email || '',
      phone: user.phone || '',
      name: user.name || '',
      surname: user.surname || '',
      age: user.age || '',
      campsiteCompany: user.campsiteCompany || '',
      campsite: user.campsite || '',
      createdAt: user.createdAt
    }));
    return res.json({ users: sanitized });
  } catch (err) {
    return res.status(500).json({ message: 'Could not load users' });
  }
});

router.get('/reports', requireAdmin, async (req, res) => {
  try {
    const reports = await Report.find()
      .sort({ createdAt: -1 })
      .populate('reporter')
      .populate('reported');

    const formatted = reports.map((report) => ({
      id: report._id.toString(),
      reporter: report.reporter ? sanitizeUser(report.reporter) : null,
      reported: report.reported ? sanitizeUser(report.reported) : null,
      reason: report.reason || '',
      createdAt: report.createdAt
    }));

    return res.json({ reports: formatted });
  } catch (err) {
    return res.status(500).json({ message: 'Could not load reports' });
  }
});

router.delete('/users/:id', requireAdmin, async (req, res) => {
  try {
    const userId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: 'Invalid user id' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await FriendRequest.deleteMany({
      $or: [{ from: userId }, { to: userId }]
    });
    await Report.deleteMany({
      $or: [{ reporter: userId }, { reported: userId }]
    });
    await Message.deleteMany({
      $or: [{ from: userId }, { to: userId }]
    });
    await Chat.deleteMany({ participants: userId });

    await User.updateMany(
      {},
      {
        $pull: {
          likedUsers: userId,
          dislikedUsers: userId,
          friends: userId,
          blockedUsers: userId
        }
      }
    );

    await User.deleteOne({ _id: userId });

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ message: 'Delete failed' });
  }
});

module.exports = router;
