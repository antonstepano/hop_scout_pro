// Centralized configuration for the application
// Change WEBHOOK_BASE_URL when migrating to a new server

// The URL of this web application — used as the base for webhook callbacks.
// By default it auto-detects from the browser, but can be overridden here.
export const WEBHOOK_BASE_URL = typeof window !== "undefined"
  ? window.location.origin
  : "";

// The HOP API base URL (proxied through the backend function)
export const HOP_API_BASE = "http://176.193.70.176:8089";