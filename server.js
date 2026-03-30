import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;
const DB_FILE = path.join(__dirname, 'bookings.json');
const MAINTENANCE_FILE = path.join(__dirname, 'maintenance.json');

app.use(cors());
app.use(express.json());

const ADMIN_PASSWORD = 'Pentum@001#';
const ADMIN_TOKEN = 'eq-sec-token-9f8d7b6a-2026';

// Init DBs
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify([]));
}
if (!fs.existsSync(MAINTENANCE_FILE)) {
  fs.writeFileSync(MAINTENANCE_FILE, JSON.stringify({}));
}

// Middleware for Admin verification
const verifyAdmin = (req, res, next) => {
  const token = req.headers.authorization;
  if (token !== `Bearer ${ADMIN_TOKEN}`) {
    return res.status(401).json({ error: 'Unauthorized: Invalid or missing admin token.' });
  }
  next();
};

// Authentication Logic
app.post('/api/auth/login', (req, res) => {
  const { password } = req.body;
  if (password === ADMIN_PASSWORD) {
    res.json({ success: true, token: ADMIN_TOKEN });
  } else {
    res.status(401).json({ success: false, error: 'Invalid password' });
  }
});

// Maintenance Routes
app.get('/api/maintenance', (req, res) => {
  const data = JSON.parse(fs.readFileSync(MAINTENANCE_FILE, 'utf-8'));
  res.json(data);
});

app.post('/api/maintenance', verifyAdmin, (req, res) => {
  const { equipment, status, remark } = req.body;
  const data = JSON.parse(fs.readFileSync(MAINTENANCE_FILE, 'utf-8'));
  data[equipment] = { status, remark, updatedAt: new Date().toISOString() };
  fs.writeFileSync(MAINTENANCE_FILE, JSON.stringify(data, null, 2));
  res.json({ success: true, maintenance: data });
});

// API Routes
app.get('/api/bookings', (req, res) => {
  const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  res.json(data);
});

app.post('/api/bookings', (req, res) => {
  const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  const newBooking = req.body;

  // Server-side Collision Detection
  const hasConflict = data.some(b => {
    if (b.dateRequired !== newBooking.dateRequired) return false;
    if (b.bookingArea !== newBooking.bookingArea) return false;
    if (newBooking.timePeriodFrom < b.timePeriodTo && newBooking.timePeriodTo > b.timePeriodFrom) {
      return newBooking.equipments.some(eq => (b.equipments || []).includes(eq));
    }
    return false;
  });

  if (hasConflict) {
    return res.status(409).json({ success: false, error: 'Conflict: Equipment is already booked during this time window.' });
  }

  data.push(newBooking);
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  res.json({ success: true, bookings: data });
});

app.put('/api/bookings/:id', verifyAdmin, (req, res) => {
  const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  const idx = data.findIndex(b => b.id === req.params.id);
  if (idx !== -1) {
    data[idx] = req.body;
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  }
  res.json({ success: true, bookings: data });
});

app.delete('/api/bookings/:id', verifyAdmin, (req, res) => {
  let data = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  data = data.filter(b => b.id !== req.params.id);
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  res.json({ success: true, bookings: data });
});

// Serve frontend in production
app.use(express.static(path.join(__dirname, 'dist')));

// Fallback for React Router
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running proudly on port ${PORT}`);
});
