// Token Expiry Management Service
// Handles both JWT and Laravel Sanctum token expiry checking

interface TokenPayload {
  exp: number;
  iat: number;
  [key: string]: any;
}

/**
 * Checks if a token looks like a JWT (has 3 parts separated by dots)
 */
export const isJWTToken = (token: string): boolean => {
  return token.split('.').length === 3;
};

/**
 * Checks if a token looks like a Laravel Sanctum token
 */
export const isSanctumToken = (token: string): boolean => {
  // Sanctum tokens are typically longer strings without dots
  // They usually start with a number (token ID) followed by |
  return token.includes('|') && !token.includes('.');
};

/**
 * Decodes a JWT token to extract its payload without verifying signature
 * (since verification should be done server-side)
 */
export const decodeJWTPayload = (token: string): TokenPayload | null => {
  try {
    // JWT structure: header.payload.signature
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }

    // Decode the payload (second part)
    const payload = parts[1];
    if (!payload) {
      return null;
    }
    
    const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decoded) as TokenPayload;
  } catch (error) {
    console.error('Failed to decode JWT token:', error);
    return null;
  }
};

/**
 * Checks if a JWT token is expired
 */
export const isJWTExpired = (token: string): boolean => {
  const payload = decodeJWTPayload(token);
  if (!payload || !payload.exp) {
    return true; // Treat invalid tokens as expired
  }

  // JWT exp is in seconds, Date.now() is in milliseconds
  const currentTime = Math.floor(Date.now() / 1000);
  return payload.exp <= currentTime;
};

/**
 * For Sanctum tokens, we need to check expiry via API call
 * This is a simplified version - in reality you'd call your API
 */
export const checkSanctumTokenExpiry = async (token: string): Promise<boolean> => {
  try {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
    const response = await fetch(`${API_URL}/user`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      },
    });
    
    // If we get a 401, the token is expired or invalid
    return response.status === 401;
  } catch (error) {
    console.error('Error checking Sanctum token:', error);
    // On error, assume token is expired for security
    return true;
  }
};

/**
 * Universal token expiry check that works for both JWT and Sanctum tokens
 */
export const isTokenExpired = async (token: string): Promise<boolean> => {
  if (!token) {
    return true;
  }

  if (isJWTToken(token)) {
    // Handle JWT tokens
    return isJWTExpired(token);
  } else if (isSanctumToken(token)) {
    // Handle Sanctum tokens - check via API
    return await checkSanctumTokenExpiry(token);
  } else {
    // Unknown token format, treat as expired
    console.warn('Unknown token format, treating as expired:', token.substring(0, 20) + '...');
    return true;
  }
};

/**
 * Gets the token expiry time in milliseconds
 */
export const getTokenExpiryTime = (token: string): number | null => {
  const payload = decodeJWTPayload(token);
  if (!payload || !payload.exp) {
    return null;
  }

  // Convert from seconds to milliseconds
  return payload.exp * 1000;
};

/**
 * Gets the time remaining until token expires (in milliseconds)
 */
export const getTokenTimeRemaining = (token: string): number => {
  const expiryTime = getTokenExpiryTime(token);
  if (!expiryTime) {
    return 0;
  }

  const timeRemaining = expiryTime - Date.now();
  return Math.max(0, timeRemaining);
};

/**
 * Checks if token expires within the given time (in milliseconds)
 */
export const isTokenExpiringWithin = (token: string, timeInMs: number): boolean => {
  const timeRemaining = getTokenTimeRemaining(token);
  return timeRemaining <= timeInMs && timeRemaining > 0;
};

/**
 * Gets a human-readable time remaining string
 */
export const getTokenTimeRemainingString = (token: string): string => {
  const timeRemaining = getTokenTimeRemaining(token);
  
  if (timeRemaining <= 0) {
    return 'Expired';
  }

  const minutes = Math.floor(timeRemaining / (1000 * 60));
  const hours = Math.floor(minutes / 60);
  
  if (hours > 0) {
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
  } else {
    return `${minutes}m`;
  }
};
