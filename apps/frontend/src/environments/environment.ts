export const environment = {
  production: false,
  development: true,
  staging: false,
  appName: "RUTAPULSO",
  version: "0.0.1-dev",
  apiUrl: "http://localhost:3000/api",
  wsUrl: "ws://localhost:3001",
  auth: {
    issuer: "http://localhost:8080/realms/rutapulso",
    clientId: "rutapulso-frontend",
    redirectUri: "http://localhost:4200/auth/callback",
    scope: "openid profile email roles",
    requireHttps: false,
  },
  features: {
    telemetry: true,
    whatsapp: true,
    telegram: true,
    n8n: true,
    pwa: true,
    offline: true,
    darkMode: true,
  },
  maps: {
    provider: "maplibre",
    style: "https://demotiles.maplibre.org/style.json",
    defaultCenter: [-74.0721, 4.711], // Bogotá
    defaultZoom: 10,
  },
  files: {
    maxSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf",
      "text/csv",
    ],
  },
  pagination: {
    defaultPageSize: 20,
    maxPageSize: 100,
  },
  date: {
    locale: "es-CO",
    timezone: "America/Bogota",
    format: "DD/MM/YYYY",
    datetimeFormat: "DD/MM/YYYY HH:mm",
  },
  currency: {
    default: "COP",
    supported: ["COP", "CLP", "MXN", "ARS", "USD"],
    locale: "es-CO",
  },
};
