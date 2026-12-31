FROM node:22-slim

WORKDIR /app

# git is sometimes required by Baileys transitive dependencies during npm install
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm install

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

ENV NODE_ENV=production
ENV PORT=4100
ENV WA_ENGINE=baileys
ENV SESSION_DIR=/data/auth_info

EXPOSE 4100
CMD ["npm", "run", "start"]
