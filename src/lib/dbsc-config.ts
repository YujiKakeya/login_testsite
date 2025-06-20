// DBSC configuration management

export function getDbscTokenTimeoutSeconds(): number {
  const envValue = process.env.DBSC_TOKEN_TIMEOUT_SECONDS;
  if (envValue) {
    const parsed = parseInt(envValue, 10);
    if (!isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return 30; // Default 30 seconds
}

export function getDbscTokenTimeoutMs(): number {
  return getDbscTokenTimeoutSeconds() * 1000;
}