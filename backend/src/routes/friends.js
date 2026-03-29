const express = require('express');
const FriendRequest = require('../models/FriendRequest');
const User = require('../models/User');
const Chat = require('../models/Chat');
const { auth } = require('../middleware/auth');
const sanitizeUser = require('../utils/sanitizeUser');

const router = express.Router();

const hasId = (list, id) => list.some((item) => item.toString() === id.toString());

router.get('/requests', auth, async (req, res) => {
  try {
    const sent = await FriendRequest.find({ from: req.user._id }).populate('to');
    const received = await FriendRequest.find({ to: req.user._id }).populate('from');

    return res.json({
      sent: sent.map((reqItem) => ({
        ...reqItem.toObject(),
        to: sanitizeUser(reqItem.to)
      })),
      received: received.map((reqItem) => ({
        ...reqItem.toObject(),
        from: sanitizeUser(reqItem.from)
      }))
    });
  } catch (err) {
    return res.status(500).json({ message: 'Could not load friend requests' });
  }
});

router.post('/requests/:id/accept', auth, async (req, res) => {
  try {
    const request = await FriendRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }
    if (request.to.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not allowed' });
    }

    request.status = 'accepted';
    await request.save();

    const fromUser = await User.findById(request.from);
    if (fromUser) {
      if (!hasId(req.user.friends, fromUser._id)) req.user.friends.push(fromUser._id);
      if (!hasId(fromUser.friends, req.user._id)) fromUser.friends.push(req.user._id);
      await req.user.save();
      await fromUser.save();
    }

    let chat = await Chat.findOne({ participants: { $all: [req.user._id, request.from] } });
    if (!chat) {
      chat = await Chat.create({ participants: [req.user._id, request.from] });
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${request.from}`).emit('friend:accepted', {
        user: sanitizeUser(req.user),
        chatId: chat._id
      });
      io.to(`user:${req.user._id}`).emit('friend:accepted', {
        user: sanitizeUser(fromUser),
        chatId: chat._id
      });
    }

    return res.json({ success: true, chatId: chat._id });
  } catch (err) {
    return res.status(500).json({ message: 'Accept failed' });
  }
});

router.post('/requests/:id/refuse', auth, async (req, res) => {
  try {
    const request = await FriendRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }
    if (request.to.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not allowed' });
    }

    request.status = 'refused';
    await request.save();

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ message: 'Refuse failed' });
  }
});

router.get('/list', auth, async (req, res) => {
  try {
    const friends = await User.find({ _id: { $in: req.user.friends } });
    return res.json({ friends: friends.map(sanitizeUser) });
  } catch (err) {
    return res.status(500).json({ message: 'Could not load friends' });
  }
});

module.exports = router;
