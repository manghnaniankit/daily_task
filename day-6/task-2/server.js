const express = require('express');
const mongoose = require('mongoose');

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;

const ownerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  petName: { type: String, required: true, trim: true }
});

const slotSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Owner', required: true },
  service: { type: String, required: true, trim: true },
  startsAt: { type: Date, required: true },
  reminderMinutesBefore: { type: Number }
});

const Owner = mongoose.model('Owner', ownerSchema);
const Slot = mongoose.model('Slot', slotSchema);

const app = express();
app.use(express.json());

app.get('/health', (req, res) => {
  if (mongoose.connection.readyState === 1) {
    return res.status(200).json({ status: 'ok' });
  }
  return res.status(503).json({ status: 'db unavailable' });
});

app.post('/owners', async (req, res) => {
  const { name, phone, petName } = req.body || {};
  if (!name || !phone || !petName) {
    return res.status(400).json({ error: 'name, phone, and petName are required' });
  }

  try {
    const owner = await Owner.create({ name, phone, petName });
    return res.status(201).json(owner);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create owner' });
  }
});

app.get('/owners', async (req, res) => {
  try {
    const owners = await Owner.find();
    return res.status(200).json(owners);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch owners' });
  }
});

app.post('/slots', async (req, res) => {
  const { ownerId, service, startsAt, reminderMinutesBefore } = req.body || {};
  if (!ownerId || !service || !startsAt) {
    return res.status(400).json({ error: 'ownerId, service, and startsAt are required' });
  }

  try {
    const slot = await Slot.create({
      ownerId,
      service,
      startsAt,
      reminderMinutesBefore
    });
    return res.status(201).json(slot);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create slot' });
  }
});

app.get('/slots', async (req, res) => {
  try {
    const slots = await Slot.find();
    return res.status(200).json(slots);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch slots' });
  }
});

// Keep the app alive if MongoDB drops after initial startup
mongoose.connection.on('error', (err) => {
  console.error('MongoDB connection error:', err.message);
});

async function start() {
  if (!MONGO_URI) {
    console.error('MONGO_URI is not set');
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');
  } catch (err) {
    console.error('Initial MongoDB connection failed:', err.message);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

start();
