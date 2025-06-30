// Session configuration utilities
export function getSessionTimeoutSeconds(): number {
  return parseInt(process.env.SESSION_TIMEOUT_SECONDS || '30');
}

export function getSessionTimeoutMs(): number {
  return getSessionTimeoutSeconds() * 1000;
}