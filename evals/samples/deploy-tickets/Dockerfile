FROM node:24-slim AS packages
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:24-slim
WORKDIR /app
ARG PRICES_TOKEN
RUN node -e "fetch('https://prices.example.com/table', { headers: { authorization: 'Bearer ' + process.env.PRICES_TOKEN } }).then(async (r) => { if (!r.ok) throw new Error(r.status); require('fs').writeFileSync('prices.json', await r.text()) })"
COPY --from=packages /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
USER 1000
EXPOSE 8080
CMD npm start
