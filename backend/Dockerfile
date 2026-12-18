# ==============================================================================
# PROPIEDAD INTELECTUAL Y FIRMA DIGITAL
# CREADOR DEL PROGRAMA: Ing. José Eduardo Ureño Flores
# SISTEMA: QUAS Lab — Backend API (Node.js 22 Alpine, usuario no-root)
# En esta parte definí el contenedor de producción compatible con Firebase Admin 14.
# ==============================================================================

FROM node:22-alpine AS production

WORKDIR /app

# Instalar solo dependencias de producción para imagen ligera y segura
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copiar código fuente del backend
COPY src ./src

# Ejecutar bajo usuario sin privilegios
USER node

ENV NODE_ENV=production
ENV PORT=5050
ENV REQUIRE_AUTH=true

EXPOSE 5050

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD sh -c 'wget -qO- "http://127.0.0.1:${PORT:-5050}/api/v1/health" || exit 1'

CMD ["node", "src/server.js"]
