const express = require('express');
const Chat = require('../models/Chat');
const Message = require('../models/Message');
const { auth } = require('../middleware/auth');
const sanitizeUser = require('../utils/sanitizeUser');

const router = express.Router();

const isParticipant = (chat, userId) =>
  chat.participants.some((p) => p.toString() === userId.toString());

router.get('/', auth, async (req, res) => {
  try {
    const chats = await Chat.find({ participants: req.user._id })
      .sort({ updatedAt: -1 })
      .populate('participants');

    const formatted = chats.map((chat) => {
      const other = chat.participants.find(
        (p) => p._id.toString() !== req.user._id.toString()
      );
      return {
        _id: chat._id,
        lastMessage: chat.lastMessage,
        updatedAt: chat.updatedAt,
        otherUser: sanitizeUser(other)
      };
    });

    return res.json({ chats: formatted });
  } catch (err) {
    return res.status(500).json({ message: 'Could not load chats' });
  }
});

router.get('/:id/messages', auth, async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.id);
    if (!chat || !isParticipant(chat, req.user._id)) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    const messages = await Message.find({ chatId: chat._id }).sort({ createdAt: 1 });

    return res.json({ messages });
  } catch (err) {
    return res.status(500).json({ message: 'Could not load messages' });
  }
});

router.post('/:id/messages', auth, async (req, res) => {
  try {
    const { body, to } = req.body;
    if (!body || !to) {
      return res.status(400).json({ message: 'Body and recipient are required' });
    }

    const chat = await Chat.findById(req.params.id);
    if (!chat || !isParticipant(chat, req.user._id)) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    const message = await Message.create({
      chatId: chat._id,
      from: req.user._id,
      to,
      body
    });

    chat.lastMessage = body;
    await chat.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`chat:${chat._id}`).emit('chat:new', message);
    }

    return res.status(201).json({ message });
  } catch (err) {
    return res.status(500).json({ message: 'Send failed' });
  }
});

module.exports = router;
