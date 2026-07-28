const express = require('express');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// User-supplied override images (mounted as a Docker volume).
// Drop PNGs named like: batman.png, batman-gold.png, zero-point-holofoil.png, etc.
const OVERRIDE_DIR = process.env.IMAGES_DIR || '/data/images';

// Images bundled with the app (scraped from fortnite.gg at build time).
const BUNDLED_DIR = path.join(__dirname, '..', '..', 'sprite-images');

// Accepted image extensions, checked in this order.
const EXTS = ['.png', '.webp', '.jpg', '.jpeg', '.gif'];

// GET /sprite-image/:slug
// Resolution order: user override dir -> bundled dir -> 404 (frontend then falls back to emoji).
router.get('/:slug', (req, res) => {
  const slug = String(req.params.slug || '').toLowerCase();

  // Only allow safe slug characters (prevents path traversal).
  if (!/^[a-z0-9-]+$/.test(slug)) {
    return res.status(400).end();
  }

  for (const dir of [OVERRIDE_DIR, BUNDLED_DIR]) {
    for (const ext of EXTS) {
      const filePath = path.join(dir, slug + ext);
      if (fs.existsSync(filePath)) {
        res.set('Cache-Control', 'public, max-age=86400');
        return res.sendFile(filePath);
      }
    }
  }

  return res.status(404).end();
});

module.exports = router;
