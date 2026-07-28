FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
# build deps for better-sqlite3 native module (removed after install to keep image lean)
RUN apk add --no-cache --virtual .build-deps python3 make g++ \
  && npm install --omit=dev \
  && apk del .build-deps
COPY . .
RUN mkdir -p /data/db /data/images
EXPOSE 3000
ENV NODE_ENV=production
ENV PORT=3000
ENV SESSION_SECRET=change-me-in-production
ENV DB_PATH=/data/db/sprites.db
# Optional folder for user-supplied sprite PNG overrides (mount a host dir here)
ENV IMAGES_DIR=/data/images
CMD ["node", "src/server.js"]
