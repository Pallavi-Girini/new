// backend/models/User.js
const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['employee', 'manager'], required: true },
  entityId: { type: String, required: true, unique: true },
  leaveBalance: {
    sickLeave: { type: Number, default: 10 },
    casualLeave: { type: Number, default: 5 },
    vacation: { type: Number, default: 5 }
  }
}, { timestamps: true });

// Prevent OverwriteModelError in watch mode (nodemon)
module.exports = mongoose.models.User || mongoose.model('User', UserSchema);
