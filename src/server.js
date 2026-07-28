const express = require('express');
const session = require('express-session');
const path = require('path');

const { bootstrap } = require('./db');

const authRoutes = require('./routes/auth');
const spriteRoutes = require('./routes/sprites');
const adminRoutes = require('./routes/admin');
const imageRoutes = require('./routes/images');

const PORT = process.env.PORT || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || 'sprite-dex-secret-change-me';

// Initialise DB, seed sprites, create default admin
bootstrap();

const app = express();

app.use(express.json());
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 24 * 30 // 30 days
  }
}));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/sprites', spriteRoutes);
app.use('/api/admin', adminRoutes);

// Sprite images (user overrides + bundled fortnite.gg art, falls back to emoji client-side)
app.use('/sprite-image', imageRoutes);

// Static frontend
app.use(express.static(path.join(__dirname, '..', 'public')));

app.listen(PORT, () => {
  console.log(`Sprite Dex running on http://localhost:${PORT}`);
});
