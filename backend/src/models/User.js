const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema(
  {
    email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    phone: { type: String, unique: true, sparse: true, trim: true },
    passwordHash: { type: String, required: true },
    isAdmin: { type: Boolean, default: false },
    name: { type: String, default: '' },
    surname: { type: String, default: '' },
    age: { type: Number, default: null },
    bio: { type: String, default: '' },
    likes: [{ type: String }],
    dislikes: [{ type: String }],
    hobbies: [{ type: String }],
    campsiteCompany: { type: String, default: '' },
    campsite: { type: String, default: '' },
    profilePicUrl: { type: String, default: '' },
    likedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    dislikedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    friends: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', UserSchema);
