# Build stage
FROM node:20-alpine AS builder

WORKDIR /usr/src/app

# Copy dependency files
COPY backend/package*.json ./backend/
COPY frontend/package*.json ./frontend/

# Install dependencies
RUN cd backend && npm ci
RUN cd frontend && npm ci

# Copy source code
COPY backend ./backend
COPY frontend ./frontend

# Build frontend to produce dist folder
RUN cd frontend && npm run build

# Final release stage
FROM node:20-alpine

WORKDIR /usr/src/app

ENV NODE_ENV=production

COPY backend/package*.json ./

RUN npm ci --only=production

COPY --from=builder /usr/src/app/backend/src ./src
COPY --from=builder /usr/src/app/frontend/dist ./frontend/dist

EXPOSE 5050

CMD ["node", "src/server.js"]
