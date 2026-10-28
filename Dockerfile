# ---------- Build stage ----------
FROM node:24-alpine AS build
WORKDIR /app
 
COPY package.json package-lock.json* ./
RUN npm ci
 
# .env is excluded via .dockerignore
COPY . .
 
# Mount .env as a BuildKit secret only for the build step
RUN --mount=type=secret,id=vite_env,target=/app/.env npm run build
 
# ---------- Runtime stage ----------
FROM node:24-alpine AS runtime
WORKDIR /app
 
RUN npm install -g serve@14.2.4
COPY --from=build /app/dist ./dist
 
USER node
EXPOSE 3000
 
# -s = SPA mode (falls back to index.html for client-side routes)
CMD ["serve", "-s", "dist", "-l", "3000"]
 