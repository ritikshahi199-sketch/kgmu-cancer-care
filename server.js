require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ limit: '25mb', extended: true }));

// Dynamic In-Memory Database (No hardcoded demo names)
let users = [];
let appointments = [];
let reports = [];
let prescriptions = [];
let followups = [];
let queries = [];

// 1. Signup / Register New Patient Account
app.post('/api/auth/signup', (req, res) => {
  const { name, contact, kgmuRegId, password } = req.body;
  if (!name || !contact || !kgmuRegId || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const userExists = users.find(u => u.contact === contact || u.kgmuRegId === kgmuRegId);
  if (userExists) {
    return res.status(409).json({ error: 'Account with this Phone or CR ID already exists' });
  }

  const newUser = { id: Date.now().toString(), name, contact, kgmuRegId, password };
  users.push(newUser);
  console.log(`[USER REGISTERED] Name: ${name} | CR: ${kgmuRegId} | Phone: ${contact}`);
  res.status(201).json({ message: 'Account created successfully', user: newUser });
});

// 2. Login with Password
app.post('/api/auth/login', (req, res) => {
  const { userIdOrPhone, password } = req.body;
  const user = users.find(u => (u.contact === userIdOrPhone || u.kgmuRegId === userIdOrPhone) && u.password === password);

  if (!user) {
    return res.status(401).json({ error: 'Invalid Phone/CR ID or Password' });
  }

  console.log(`[USER LOGGED IN] ${user.name} (${user.kgmuRegId})`);
  res.json({ message: 'Login successful', user });
});

// 3. Appointments (Filtered by CR ID)
app.get('/api/appointments', (req, res) => {
  const { regId } = req.query;
  const data = regId ? appointments.filter(a => a.regId === regId) : appointments;
  res.json(data);
});

app.post('/api/appointments', (req, res) => {
  const { dept, date, regId, patientName } = req.body;
  const newAppt = { id: 'apt_' + Date.now(), dept, date, regId, patientName, status: 'Confirmed' };
  appointments.unshift(newAppt);
  res.status(201).json({ appointment: newAppt });
});

// 4. Reports (Filtered by CR ID)
app.get('/api/reports', (req, res) => {
  const { regId } = req.query;
  const data = regId ? reports.filter(r => r.regId === regId) : reports;
  res.json(data);
});

app.post('/api/reports', (req, res) => {
  const { regId, title, imageBase64, facility } = req.body;
  const newReport = {
    id: 'rep_' + Date.now(),
    regId,
    title,
    date: new Date().toISOString().slice(0, 10),
    facility: facility || 'KGMU Oncology Diagnostic Unit',
    imageUrl: imageBase64 || 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800'
  };
  reports.unshift(newReport);
  console.log(`[REPORT SAVED] CR: ${regId} | Title: ${title}`);
  res.status(201).json({ report: newReport });
});

// 5. Prescriptions (Doctor writes, Filtered by CR ID)
app.get('/api/prescriptions', (req, res) => {
  const { regId } = req.query;
  const data = regId ? prescriptions.filter(p => p.regId === regId) : prescriptions;
  res.json(data);
});

app.post('/api/prescriptions', (req, res) => {
  const { regId, medicines, notes, doctor } = req.body;
  const newRx = {
    id: 'rx_' + Date.now(),
    regId,
    doctor: doctor || 'Dr. P.K. Rai (Oncology)',
    date: new Date().toISOString().slice(0, 10),
    medicines,
    notes
  };
  prescriptions.unshift(newRx);
  res.status(201).json({ prescription: newRx });
});

// 6. Follow-ups
app.get('/api/followups', (req, res) => {
  const { regId } = req.query;
  const data = regId ? followups.filter(f => f.regId === regId) : followups;
  res.json(data);
});

app.post('/api/followups', (req, res) => {
  const { regId, nextDate, purpose } = req.body;
  const newF = { id: 'f_' + Date.now(), regId, nextDate, purpose };
  followups.unshift(newF);
  res.status(201).json({ followup: newF });
});

// 7. Queries (Patient <-> Doctor)
app.get('/api/queries', (req, res) => {
  const { regId } = req.query;
  const data = regId ? queries.filter(q => q.regId === regId) : queries;
  res.json(data);
});

app.post('/api/queries', (req, res) => {
  const { regId, text } = req.body;
  const newQ = { id: 'q_' + Date.now(), regId, text, reply: '', date: new Date().toISOString().slice(0, 10) };
  queries.unshift(newQ);
  res.status(201).json({ query: newQ });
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

app.listen(PORT, () => {
  console.log('====================================================');
  console.log('>>> KGMU Oncology Backend LIVE on Port: ' + PORT);
  console.log('====================================================');
});
