/**
 * Quản lý danh bạ — Express + MongoDB
 */
require('dotenv').config();
const express = require('express');
const { connectDB } = require('./config/db');
const { authRequired } = require('./middleware/auth');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const groupRoutes = require('./routes/groupRoutes');
const contactRoutes = require('./routes/contactRoutes');
const interactionRoutes = require('./routes/interactionRoutes');
const queryRoutes = require('./routes/queryRoutes');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'contact-manager-express' });
});

app.use('/api/auth', authRoutes);

app.use('/api/users', authRequired, userRoutes);
app.use('/api/groups', authRequired, groupRoutes);
app.use('/api/contacts', authRequired, contactRoutes);
app.use('/api/interactions', authRequired, interactionRoutes);
app.use('/api/reports', authRequired, queryRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: err.message || 'Lỗi server.' });
});

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`API: http://localhost:${PORT}`);
    console.log('  POST /api/auth/register | /api/auth/login');
    console.log('  CRUD /api/users | /api/groups | /api/contacts | /api/interactions');
    console.log('  GET  /api/reports/...');
  });
});
