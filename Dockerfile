FROM node:24-alpine
WORKDIR /app
COPY package.json server.mjs ./
COPY web ./web
ENV PORT=8000
EXPOSE 8000
CMD ["node", "server.mjs"]
