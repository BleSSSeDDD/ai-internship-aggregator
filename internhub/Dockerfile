FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY vite.config.js ./
RUN npm ci
COPY . .
RUN npm run build

FROM caddy:2
COPY --from=build /app/dist /srv
EXPOSE 80
CMD ["caddy", "file-server", "--root", "/srv", "--listen", ":80"]