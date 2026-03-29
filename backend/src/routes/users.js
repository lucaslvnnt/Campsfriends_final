const express = require('express');
const path = require('path');
const fs = require('fs/promises');
const sharp = require('sharp');
const multer = require('multer');
const User = require('../models/User');
const FriendRequest = require('../models/FriendRequest');
const Chat = require('../models/Chat');
const Report = require('../models/Report');
const { auth } = require('../middleware/auth');
const sanitizeUser = require('../utils/sanitizeUser');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', '..', 'uploads'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const safeName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, safeName);
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, WebP or HEIC images are allowed'));
    }
  }
});

// Accept comma-separated strings or arrays from the frontend
const normalizeArray = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

const hasId = (list, id) => list.some((item) => item.toString() === id.toString());

router.get('/me', auth, async (req, res) => {
  return res.json({ user: sanitizeUser(req.user) });
});

router.put('/me', auth, async (req, res) => {
  try {
    const { name, surname, age, bio, likes, dislikes, hobbies, campsiteCompany, campsite } =
      req.body;

    if (name !== undefined) req.user.name = name;
    if (surname !== undefined) req.user.surname = surname;
    if (age !== undefined) req.user.age = Number(age) || null;
    if (bio !== undefined) req.user.bio = bio;
    if (likes !== undefined) req.user.likes = normalizeArray(likes);
    if (dislikes !== undefined) req.user.dislikes = normalizeArray(dislikes);
    if (hobbies !== undefined) req.user.hobbies = normalizeArray(hobbies);
    if (campsiteCompany !== undefined) req.user.campsiteCompany = campsiteCompany;
    if (campsite !== undefined) req.user.campsite = campsite;

    await req.user.save();

    return res.json({ user: sanitizeUser(req.user) });
  } catch (err) {
    return res.status(500).json({ message: 'Profile update failed' });
  }
});

router.post('/upload', auth, upload.single('profilePic'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
    const ext = path.extname(req.file.filename).toLowerCase();
    const isHeic =
      req.file.mimetype === 'image/heic' ||
      req.file.mimetype === 'image/heif' ||
      ext === '.heic' ||
      ext === '.heif';

    let finalName = req.file.filename;

    if (isHeic) {
      const base = path.basename(req.file.filename, ext);
      const convertedName = `${base}.jpg`;
      const inputPath = path.join(uploadsDir, req.file.filename);
      const outputPath = path.join(uploadsDir, convertedName);

      try {
        await sharp(inputPath).jpeg({ quality: 85 }).toFile(outputPath);
        await fs.unlink(inputPath);
        finalName = convertedName;
      } catch (err) {
        return res.status(400).json({
          message:
            'HEIC conversion failed on the server. Please export your photo as JPG or PNG.'
        });
      }
    }

    req.user.profilePicUrl = `/uploads/${finalName}`;
    await req.user.save();

    return res.json({ user: sanitizeUser(req.user) });
  } catch (err) {
    return res.status(500).json({ message: 'Upload failed' });
  }
});

router.get('/swipe-feed', auth, async (req, res) => {
  try {
    const excludeIds = [
      req.user._id,
      ...req.user.likedUsers,
      ...req.user.dislikedUsers,
      ...req.user.blockedUsers,
      ...req.user.friends
    ];

    const blockedBy = await User.find({ blockedUsers: req.user._id }).select('_id');
    const blockedByIds = blockedBy.map((u) => u._id);

    const users = await User.find({
      _id: { $nin: [...excludeIds, ...blockedByIds] }
    })
      .limit(30)
      .sort({ createdAt: -1 });

    return res.json({ users: users.map(sanitizeUser) });
  } catch (err) {
    return res.status(500).json({ message: 'Could not load swipe feed' });
  }
});

router.post('/:id/like', auth, async (req, res) => {
  try {
    const targetId = req.params.id;
    if (targetId === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot like yourself' });
    }

    const target = await User.findById(targetId);
    if (!target) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!hasId(req.user.likedUsers, targetId)) {
      req.user.likedUsers.push(targetId);
      await req.user.save();
    }

    let request = await FriendRequest.findOne({ from: req.user._id, to: targetId });
    if (!request) {
      request = await FriendRequest.create({ from: req.user._id, to: targetId });
    }

    let matched = false;
    let chatId = null;

    if (hasId(target.likedUsers, req.user._id)) {
      matched = true;
      request.status = 'accepted';
      await request.save();

      await FriendRequest.updateOne(
        { from: targetId, to: req.user._id },
        { status: 'accepted' }
      );

      if (!hasId(req.user.friends, targetId)) req.user.friends.push(targetId);
      if (!hasId(target.friends, req.user._id)) target.friends.push(req.user._id);

      await req.user.save();
      await target.save();

      let chat = await Chat.findOne({ participants: { $all: [req.user._id, targetId] } });
      if (!chat) {
        chat = await Chat.create({ participants: [req.user._id, targetId] });
      }
      chatId = chat._id;

      const io = req.app.get('io');
      if (io) {
        io.to(`user:${targetId}`).emit('friend:matched', {
          user: sanitizeUser(req.user),
          chatId
        });
        io.to(`user:${req.user._id}`).emit('friend:matched', {
          user: sanitizeUser(target),
          chatId
        });
      }
    } else {
      const io = req.app.get('io');
      if (io) {
        io.to(`user:${targetId}`).emit('friend:request', { from: sanitizeUser(req.user) });
      }
    }

    return res.json({ matched, requestId: request._id, chatId });
  } catch (err) {
    return res.status(500).json({ message: 'Like failed' });
  }
});

router.post('/:id/dislike', auth, async (req, res) => {
  try {
    const targetId = req.params.id;
    if (!hasId(req.user.dislikedUsers, targetId)) {
      req.user.dislikedUsers.push(targetId);
      await req.user.save();
    }
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ message: 'Dislike failed' });
  }
});

router.post('/:id/block', auth, async (req, res) => {
  try {
    const targetId = req.params.id;
    if (!hasId(req.user.blockedUsers, targetId)) {
      req.user.blockedUsers.push(targetId);
    }
    req.user.friends = req.user.friends.filter((id) => id.toString() !== targetId);
    await req.user.save();

    await FriendRequest.updateMany(
      { $or: [{ from: req.user._id, to: targetId }, { from: targetId, to: req.user._id }] },
      { status: 'refused' }
    );

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ message: 'Block failed' });
  }
});

router.post('/:id/report', auth, async (req, res) => {
  try {
    const targetId = req.params.id;
    const { reason } = req.body;

    await Report.create({ reporter: req.user._id, reported: targetId, reason: reason || '' });

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ message: 'Report failed' });
  }
});

module.exports = router;
