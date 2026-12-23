# Build context is the repository root: the server also needs db/migrations.
FROM node:24-alpine
WORKDIR /app/backend
ENV NODE_ENV=production MIGRATIONS_DIR=/app/db/migrations
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev
COPY backend/src ./src
COPY db/migrations /app/db/migrations
USER node
EXPOSE 3000
CMD ["node", "src/index.ts"]
