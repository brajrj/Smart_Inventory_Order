const mongoose = require('mongoose');

const foodSchema = new mongoose.Schema({
  name: { type: String, required: true },
  sku: { type: String },
  description: { type: String },
  category: { type: String },
  price: { type: Number, required: true, default: 0 },
  stock: { type: Number, required: true, default: 0 },
  threshold: { type: Number, required: true, default: 5 } // low-stock threshold
}, { timestamps: true });

module.exports = mongoose.model('Food', foodSchema);
