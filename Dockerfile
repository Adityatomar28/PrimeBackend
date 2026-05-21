# Build stage
FROM node:20-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm ci

COPY . .

# Final release stage
FROM node:20-alpine

WORKDIR /usr/src/app

ENV NODE_ENV=production

COPY package*.json ./

RUN npm ci --only=production

COPY --from=builder /usr/src/app/src ./src
COPY --from=builder /usr/src/app/frontend ./frontend

EXPOSE 5050

CMD ["node", "src/server.js"]
