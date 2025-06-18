// Session configuration utilities
export function getSessionTimeoutMs(): number {
  return parseInt(process.env.SESSION_TIMEOUT_MS || '30000');
}

export function getSessionTimeoutSeconds(): number {
  return Math.floor(getSessionTimeoutMs() / 1000);
}