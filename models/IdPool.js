// backend/models/IdPool.js
const mongoose = require('mongoose');

const IdPoolSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true }, // e.g. EMP001 or MGR01
  type: { type: String, enum: ['employee', 'manager'], required: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
}, { timestamps: true });

module.exports = mongoose.models.IdPool || mongoose.model('IdPool', IdPoolSchema);
