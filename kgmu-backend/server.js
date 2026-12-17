require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

let users = [{ id: 'admin-1', name: 'Super Admin', phone: '7237042741', email: 'admin@kgmu.com', password: 'Admin@123', role: 'Super Admin' }];
let appointments = [];
let reports = [];
let prescriptions = [];
let followups = [];
let queries = [];

// 1. REGISTER USER WITH PHOTO
app.post('/api/auth/signup', (req, res) => {
  const { name, email, contact, kgmuRegId, password, photo } = req.body;
  if (!name || !contact || !kgmuRegId || !password) {
    return res.status(400).json({ error: 'Name, Phone, CR ID, and Password are required.' });
  }

  const existing = users.find(u => u.contact === contact || u.kgmuRegId === kgmuRegId);
  if (existing) {
    return res.status(409).json({ error: 'User with this Phone Number or CR ID already exists.' });
  }

  const newUser = {
    id: 'usr_' + Date.now(),
    name: name.trim(),
    email: (email || '').trim().toLowerCase(),
    contact: contact.trim(),
    kgmuRegId: kgmuRegId.trim().toUpperCase(),
    password: password,
    photo: photo || null
  };

  users.push(newUser);
  console.log(`[USER SAVED] Name: ${newUser.name} | CR: ${newUser.kgmuRegId} | Phone: ${newUser.contact} | HasPhoto: ${!!newUser.photo}`);
  res.status(201).json({ message: 'User registered successfully', user: newUser });
});

// 2. LOGIN USER
app.post('/api/auth/login', (req, res) => {
  const { userIdOrPhone, password } = req.body;
  const target = (userIdOrPhone || '').trim().toUpperCase();

  const user = users.find(u => (u.contact === target || u.kgmuRegId === target) && u.password === password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid Phone/CR ID or Password.' });
  }

  console.log(`[LOGIN SUCCESS] ${user.name} (${user.kgmuRegId})`);
  res.json({ message: 'Login successful', user });
});

// 3. FORGOT PASSWORD (VERIFY PHONE + GMAIL)
app.post('/api/auth/forgot-password', (req, res) => {
  const { phone, email, newPassword } = req.body;
  const targetPhone = (phone || '').trim();
  const targetEmail = (email || '').trim().toLowerCase();

  const user = users.find(u => u.contact === targetPhone && u.email === targetEmail);
  if (!user) {
    return res.status(404).json({ error: 'Phone number and Gmail do not match our records.' });
  }

  user.password = newPassword;
  console.log(`[PASSWORD RESET] For user ${user.name} (${user.contact})`);
  res.json({ message: 'Password updated successfully! Please sign in with your new password.' });
});

// 4. APPOINTMENTS
app.get('/api/appointments', (req, res) => {
  const { regId } = req.query;
  const list = regId ? appointments.filter(a => a.regId === regId) : appointments;
  res.json(list);
});

app.post('/api/appointments', (req, res) => {
  const { dept, date, regId, patientName } = req.body;
  const item = { id: 'apt_' + Date.now(), dept, date, regId, patientName, status: 'Confirmed' };
  appointments.unshift(item);
  res.status(201).json(item);
});

// 5. REPORTS
app.get('/api/reports', (req, res) => {
  const { regId } = req.query;
  const list = regId ? reports.filter(r => r.regId === regId) : reports;
  res.json(list);
});

app.post('/api/reports', (req, res) => {
  const { regId, title, imageBase64, facility } = req.body;
  const rep = {
    id: 'rep_' + Date.now(),
    regId,
    title,
    date: new Date().toISOString().slice(0, 10),
    facility: facility || 'KGMU Oncology Diagnostic Unit',
    imageUrl: imageBase64 || 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800'
  };
  reports.unshift(rep);
  res.status(201).json(rep);
});

// 6. PRESCRIPTIONS
app.get('/api/prescriptions', (req, res) => {
  const { regId } = req.query;
  const list = regId ? prescriptions.filter(p => p.regId === regId) : prescriptions;
  res.json(list);
});

app.post('/api/prescriptions', (req, res) => {
  const { regId, medicines, notes, doctor } = req.body;
  const rx = {
    id: 'rx_' + Date.now(),
    regId,
    doctor: doctor || 'Dr. P.K. Rai (Oncology)',
    date: new Date().toISOString().slice(0, 10),
    medicines,
    notes
  };
  prescriptions.unshift(rx);
  res.status(201).json(rx);
});

// 7. FOLLOW-UPS
app.get('/api/followups', (req, res) => {
  const { regId } = req.query;
  const list = regId ? followups.filter(f => f.regId === regId) : followups;
  res.json(list);
});

app.post('/api/followups', (req, res) => {
  const { regId, nextDate, purpose } = req.body;
  const fw = { id: 'f_' + Date.now(), regId, nextDate, purpose };
  followups.unshift(fw);
  res.status(201).json(fw);
});

// 8. QUERIES
app.get('/api/queries', (req, res) => {
  const { regId } = req.query;
  const list = regId ? queries.filter(q => q.regId === regId) : queries;
  res.json(list);
});

app.post('/api/queries', (req, res) => {
  const { regId, text } = req.body;
  const q = { id: 'q_' + Date.now(), regId, text, reply: '', date: new Date().toISOString().slice(0, 10) };
  queries.unshift(q);
  res.status(201).json(q);
});

app.post('/api/queries/reply', (req, res) => {
  const { queryId, reply } = req.body;
  const target = queries.find(q => q.id === queryId);
  if (target) {
    target.reply = reply;
    return res.json({ success: true, query: target });
  }
  res.status(404).json({ error: 'Query not found' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log('====================================================');
  console.log('>>> KGMU Oncology Backend LIVE on Port: ' + PORT);
  console.log('====================================================');
});
