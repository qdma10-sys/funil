FROM node:20-alpine
WORKDIR /app
COPY . .
RUN mkdir -p data && chown -R node:node /app
USER node
EXPOSE 3000
CMD ["node", "server.js"]
