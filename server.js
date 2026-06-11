const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// ── MIDDLEWARE ──
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
app.use('/api/', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Demasiadas solicitudes, intenta en 15 minutos' }
}));

// ── ROUTES ──
app.use('/api/auth',          require('./routes/auth'));
app.use('/api/bots',          require('./routes/bots'));
app.use('/api/flows',         require('./routes/flows'));
app.use('/api/faqs',          require('./routes/faqs'));
app.use('/api/conversations', require('./routes/conversations'));
app.use('/api/analytics',     require('./routes/analytics'));
app.use('/api/clients',       require('./routes/clients'));
app.use('/api/billing',       require('./routes/billing'));
app.use('/webhook',           require('./routes/webhook'));

// ── HEALTH CHECK ──
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── ERROR HANDLER ──
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Error interno del servidor'
  });
});

app.listen(PORT, () => {
  console.log(`✅ BotFlow API corriendo en puerto ${PORT}`);
});

module.exports = app;
