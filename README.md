# 🎮 Sprite Dex — Fortnite Sprite Tracker

A Pokédex-style web app for you and your squad to track every **Fortnite Sprite** you've
collected and mastered. Log in, click through your collection, and race your friends to
100% Mastered. Built to be lean, self-hosted, and dead-simple to run with Docker.

---

## 1. What is Sprite Dex?

Sprite Dex is a personal collection tracker for Fortnite Sprites (Chapter 7 · Season 3).
Each user gets their own account and progress. For every Sprite (and every released
variant — Gold, Gummy, Galaxy, Holofoil, Cube) you can set your level with a single click:

> **Unowned → 1 → 2 → 3 → 4 → ★ Mastered**

The app auto-saves every change, shows live **Owned** and **Mastered** counters, and gives
each Sprite a details card with its ability and full level-progression table. There's also
an **Admin Portal** for managing users and resetting passwords, plus a fun **Mastery Monday**
event banner.

---

## 2. Quick Start (Docker)

```bash
docker compose up -d
```

Then open **http://localhost:3000** in your browser. That's it.

The SQLite database is stored in a persistent Docker volume (`sprite-db`), so your progress
survives restarts and rebuilds.

---

## 3. Default Admin Credentials

On first launch (empty database), a default admin account is created automatically:

| Username | Password |
|----------|----------|
| `admin`  | `admin`  |

> ⚠️ **Reset this immediately.** Log in, open the **Admin Portal**, and use
> **Reset Password** on the `admin` account (or create your own admin and delete the default).

---

## 4. Admin Portal

Log in as an admin and click the **⚙ Admin** button in the header, or go directly to
**http://localhost:3000/admin.html**.

From the Admin Portal you can:

- **View all users** with their Owned / Mastered counts and join date.
- **Create users** (with an optional admin flag).
- **Reset any user's password** — handy when a friend forgets theirs.
- **Toggle admin** rights on any account.
- **Delete users** (you can't delete your own account).
- See **aggregate stats** across everyone.

Non-admin users never see the admin button and are redirected away from the admin page.

---

## 5. Adding New Sprites

Sprites live in **`data/sprites.json`** — that file is the single source of truth.

1. Edit `data/sprites.json` and add your new sprite entries (give each a unique `id`).
2. Rebuild the image: `docker compose build`
3. Restart: `docker compose up -d`

On every startup the app runs `INSERT OR IGNORE` for each sprite, so **existing user
progress is never lost** — only genuinely new sprites are added.

---

## 6. Sprite Artwork & Custom Images

Every Sprite is shown with its **real artwork** — the app ships with the full set of sprite
PNGs (bundled in `sprite-images/`, sourced from `fortnite.gg`). No setup
needed; the pictures just show up.

### How an image is chosen (in order)

1. **Your custom override** — a matching PNG in the mounted overrides folder (`/data/images`).
2. **Bundled artwork** — the image that ships with the app in `sprite-images/`.
3. **Emoji fallback** — if neither exists, the Sprite's emoji icon is shown.

### Dropping in your own images

The Docker setup mounts a host folder **`./custom-sprites`** into the container at
`/data/images`. Any PNG you drop there will override the bundled art (great for new Sprites
released before the bundled set is updated, or if you just want a different look).

**Filename = the Sprite's slug**, which is the lowercase name with spaces/symbols turned into
hyphens, plus the variant (if any):

| Sprite            | Filename                    |
|-------------------|-----------------------------|
| Batman            | `batman.png`                |
| Batman (Gold)     | `batman-gold.png`           |
| Batman (Holofoil) | `batman-holofoil.png`       |
| Zero Point        | `zero-point.png`            |
| Vini Jr.          | `vini-jr.png`               |

So to override Batman's Gold variant, save your file as `custom-sprites/batman-gold.png`.
`.png`, `.webp`, `.jpg`, and `.gif` are all accepted. No rebuild or restart needed — the
override is picked up on the next page load.

> New Sprites drop roughly every two weeks. When you add them to `data/sprites.json`, just
> drop matching PNGs into `./custom-sprites` (or update the bundled `sprite-images/` folder)
> and they'll appear automatically.

---

## 7. Publishing to GitHub

```bash
git init
git add .
git commit -m "Initial commit: Sprite Dex"
git branch -M main
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/fortnite-sprite-dex.git
git push -u origin main
```

---

## 8. Pushing to GitHub Container Registry (GHCR)

1. Create a GitHub Personal Access Token (classic) with the `write:packages` scope.
2. Log in to GHCR:
   ```bash
   echo YOUR_TOKEN | docker login ghcr.io -u YOUR_GITHUB_USERNAME --password-stdin
   ```
3. Build and tag the image (lowercase username required by GHCR):
   ```bash
   docker build -t ghcr.io/YOUR_GITHUB_USERNAME/fortnite-sprite-dex:latest .
   ```
4. Push it:
   ```bash
   docker push ghcr.io/YOUR_GITHUB_USERNAME/fortnite-sprite-dex:latest
   ```
5. Update the `image:` line in **`docker-compose.ghcr.yml`** with your username.
6. (Optional) On GitHub, open the package settings and set its visibility to **Public**
   if you want anyone to be able to pull it.

---

## 9. Deploying from GHCR

On any machine with Docker (no source code needed — just `docker-compose.ghcr.yml`):

```bash
docker compose -f docker-compose.ghcr.yml up -d
```

This pulls the prebuilt image from GHCR and starts the app on port 3000 with its own
persistent volume.

---

## 10. Cloudflare Tunnel

To expose your local instance on a public URL without opening ports:

```bash
cloudflared tunnel --url http://localhost:3000
```

Or point your existing Cloudflare Tunnel config at **port 3000**.

---

## 11. Environment Variables

| Variable         | Default                        | Description                                             |
|------------------|--------------------------------|---------------------------------------------------------|
| `SESSION_SECRET` | `sprite-dex-secret-change-me`  | Secret used to sign session cookies. **Change this.**   |
| `PORT`           | `3000`                         | Port the server listens on.                             |
| `DB_PATH`        | `/data/db/sprites.db`          | Path to the SQLite database file (persist this volume). |
| `IMAGES_DIR`     | `/data/images`                 | Folder scanned for custom sprite PNG overrides.         |

---

Made for Fortnite fans. Happy grinding! ⚡
