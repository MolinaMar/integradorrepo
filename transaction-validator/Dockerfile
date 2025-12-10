FROM node:20-alpine
WORKDIR /app
COPY transaction-validator/package.json ./package.json
RUN npm install --omit=dev
COPY transaction-validator/src ./src
ENV NODE_ENV=production
EXPOSE 8080
CMD ["node", "src/server.js"]
