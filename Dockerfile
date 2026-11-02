# Build stage
FROM node:20-slim AS build

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# Production stage
FROM node:20-slim
ENV NODE_ENV=production

WORKDIR /app

COPY package*.json ./
RUN npm install --production

# Install tsx globally to run server.ts
RUN npm install -g tsx

COPY --from=build /app/dist ./dist
COPY --from=build /app/server.ts ./
COPY --from=build /app/.env* ./

EXPOSE 3000

CMD ["npm", "start"]
