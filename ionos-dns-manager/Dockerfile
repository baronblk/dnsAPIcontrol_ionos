# Stage 1: Build
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Serve
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
# Store config as template — IONOS_API_KEY is substituted at container startup
COPY nginx.conf /etc/nginx/nginx.conf.template
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost/health || exit 1
# envsubst replaces only ${IONOS_API_KEY}, leaving all nginx $variables intact
CMD ["/bin/sh", "-c", "mkdir -p /var/lib/app-data && chown nginx:nginx /var/lib/app-data && envsubst '${IONOS_API_KEY}' < /etc/nginx/nginx.conf.template > /etc/nginx/conf.d/default.conf && nginx -g 'daemon off;'"]
