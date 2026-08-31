/**
 * Empty string = requests go to the current origin (the Vite dev proxy in
 * vite.config.ts forwards known backend prefixes to VITE_DEV_PROXY_TARGET
 * in dev; a production build behind one reverse proxy in front of both
 * frontend and backend works the same way). Set VITE_API_BASE_URL to call
 * the backend's origin directly instead.
 */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';
