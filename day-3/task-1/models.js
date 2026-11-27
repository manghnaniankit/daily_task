const mongoose = require('mongoose');

const riderSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true, trim: true },
  isAvailable: { type: Boolean, default: true }
});

const orderItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    qty: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 }
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ['placed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'],
      required: true
    },
    at: { type: Date, default: Date.now }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema({
  customerName: { type: String, required: true, trim: true },
  items: {
    type: [orderItemSchema],
    validate: {
      validator: (arr) => Array.isArray(arr) && arr.length >= 1,
      message: 'Order must have at least 1 item'
    }
  },
  totalAmount: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: ['placed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'],
    default: 'placed'
  },
  riderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Rider',
    default: null
  },
  etaMinutes: { type: Number, min: 0, max: 180 },
  etaUpdatedAt: { type: Date },
  statusHistory: { type: [statusHistorySchema], default: [] },
  createdAt: { type: Date, default: Date.now }
});

// Dashboard query: orders of a given status, newest first
orderSchema.index({ status: 1, createdAt: -1 });

// Rider query: active orders of one rider
orderSchema.index({ riderId: 1, status: 1 });

const Rider = mongoose.model('Rider', riderSchema);
const Order = mongoose.model('Order', orderSchema);

module.exports = { Rider, Order };
