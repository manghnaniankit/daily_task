const express = require('express');

const app = express();
app.use(express.json());

const PORT = 3000;
const MAX_TABLES_PER_SLOT = 5;

const reservations = [];
let nextId = 1;

function sendError(res, status, message, code) {
  return res.status(status).json({ error: message, code });
}

// Parses YYYY-MM-DD and HH:MM into a local Date, or returns null if invalid
function parseDateTime(dateStr, timeStr) {
  if (typeof dateStr !== 'string' || typeof timeStr !== 'string') return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  if (!/^\d{2}:\d{2}$/.test(timeStr)) return null;

  const [year, month, day] = dateStr.split('-').map(Number);
  const [hour, minute] = timeStr.split(':').map(Number);

  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;

  const dt = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (
    dt.getFullYear() !== year ||
    dt.getMonth() !== month - 1 ||
    dt.getDate() !== day
  ) {
    return null;
  }

  return dt;
}

function isValidPartySize(partySize) {
  return Number.isInteger(partySize) && partySize >= 1 && partySize <= 10;
}

function getTablesLeft(date, time) {
  const booked = reservations.filter((r) => r.date === date && r.time === time).length;
  return MAX_TABLES_PER_SLOT - booked;
}

// POST /reservations - create a new reservation
app.post('/reservations', (req, res) => {
  const { name, date, time, partySize } = req.body;

  if (!name || typeof name !== 'string' || !name.trim()) {
    return sendError(res, 400, 'Name is required', 'INVALID_INPUT');
  }

  if (!isValidPartySize(partySize)) {
    return sendError(res, 400, 'partySize must be a whole number from 1 to 10', 'INVALID_PARTY_SIZE');
  }

  const slotDate = parseDateTime(date, time);
  if (!slotDate) {
    return sendError(res, 400, 'date (YYYY-MM-DD) and time (HH:MM) must be valid', 'INVALID_DATETIME');
  }

  if (slotDate.getTime() <= Date.now()) {
    return sendError(res, 400, 'Reservation date and time must be in the future', 'PAST_DATETIME');
  }

  if (getTablesLeft(date, time) <= 0) {
    return sendError(res, 409, 'No tables available for this slot', 'SLOT_FULL');
  }

  const reservation = {
    id: nextId++,
    name: name.trim(),
    date,
    time,
    partySize,
    createdAt: new Date().toISOString()
  };

  reservations.push(reservation);
  return res.status(201).json(reservation);
});

// GET /availability - check free tables for a slot
app.get('/availability', (req, res) => {
  const { date, time } = req.query;
  const partySize = Number(req.query.partySize);

  if (!isValidPartySize(partySize)) {
    return sendError(res, 400, 'partySize must be a whole number from 1 to 10', 'INVALID_PARTY_SIZE');
  }

  const slotDate = parseDateTime(date, time);
  if (!slotDate) {
    return sendError(res, 400, 'date (YYYY-MM-DD) and time (HH:MM) must be valid', 'INVALID_DATETIME');
  }

  if (slotDate.getTime() <= Date.now()) {
    return sendError(res, 400, 'date and time must be in the future', 'PAST_DATETIME');
  }

  const tablesLeft = getTablesLeft(date, time);
  return res.status(200).json({
    date,
    time,
    partySize,
    available: tablesLeft > 0,
    tablesLeft
  });
});

// GET /reservations/:id - get one reservation
app.get('/reservations/:id', (req, res) => {
  const id = Number(req.params.id);
  const reservation = reservations.find((r) => r.id === id);

  if (!reservation) {
    return sendError(res, 404, 'Reservation not found', 'NOT_FOUND');
  }

  return res.status(200).json(reservation);
});

// DELETE /reservations/:id - cancel a reservation (must be > 2 hours away)
app.delete('/reservations/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = reservations.findIndex((r) => r.id === id);

  if (index === -1) {
    return sendError(res, 404, 'Reservation not found', 'NOT_FOUND');
  }

  const reservation = reservations[index];
  const slotDate = parseDateTime(reservation.date, reservation.time);
  const hoursUntilReservation = (slotDate.getTime() - Date.now()) / (1000 * 60 * 60);

  if (hoursUntilReservation <= 2) {
    return sendError(
      res,
      409,
      'Reservations can only be cancelled more than 2 hours in advance',
      'CANCEL_TOO_LATE'
    );
  }

  reservations.splice(index, 1);
  return res.status(200).json({ message: 'Reservation cancelled', id: reservation.id });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
