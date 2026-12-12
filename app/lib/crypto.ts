import { logger } from '@/app/lib/logger';
/**
 * Encryption utilities for secure localStorage
 * Used only when "remember me" is enabled to persist auth state
 */

const STORAGE_KEY = 'enc_auth_state';

/**
 * Simple XOR-based encryption for localStorage
 * Note: This is NOT cryptographically secure, but prevents casual inspection
 * Real security comes from httpOnly cookies on the backend
 */
function xorEncrypt(text: string, key: string): string {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return btoa(result); // Base64 encode
}

function xorDecrypt(encoded: string, key: string): string {
  try {
    const text = atob(encoded); // Base64 decode
    let result = '';
    for (let i = 0; i < text.length; i++) {
      result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return result;
  } catch {
    return '';
  }
}

/**
 * Generate a device-specific encryption key
 */
function getEncryptionKey(): string {
  if (typeof window === 'undefined') return '';
  
  // Use browser fingerprint as encryption key
  const fingerprint = [
    navigator.userAgent,
    navigator.language,
    new Date().getTimezoneOffset(),
    screen.width + 'x' + screen.height,
  ].join('|');
  
  // Simple hash
  let hash = 0;
  for (let i = 0; i < fingerprint.length; i++) {
    hash = ((hash << 5) - hash) + fingerprint.charCodeAt(i);
    hash = hash & hash;
  }
  
  return Math.abs(hash).toString(36);
}

export interface AuthState {
  userId: number;
  userName: string;
  userEmail: string;
  userRole: string;
  expiresAt: number;
}

/**
 * Save encrypted auth state to localStorage (only when remember me is enabled)
 */
export function saveEncryptedAuthState(state: AuthState): void {
  if (typeof window === 'undefined') return;
  
  try {
    const key = getEncryptionKey();
    const json = JSON.stringify(state);
    const encrypted = xorEncrypt(json, key);
    localStorage.setItem(STORAGE_KEY, encrypted);
  } catch (error) {
    logger.error('Failed to save encrypted auth state:', error);
  }
}

/**
 * Load and decrypt auth state from localStorage
 */
export function loadEncryptedAuthState(): AuthState | null {
  if (typeof window === 'undefined') return null;
  
  try {
    const encrypted = localStorage.getItem(STORAGE_KEY);
    if (!encrypted) return null;
    
    const key = getEncryptionKey();
    const json = xorDecrypt(encrypted, key);
    if (!json) return null;
    
    const state = JSON.parse(json) as AuthState;
    
    // Check expiration
    if (state.expiresAt && Date.now() > state.expiresAt) {
      clearEncryptedAuthState();
      return null;
    }
    
    return state;
  } catch (error) {
    logger.error('Failed to load encrypted auth state:', error);
    return null;
  }
}

/**
 * Clear encrypted auth state from localStorage
 */
export function clearEncryptedAuthState(): void {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.removeItem(STORAGE_KEY);
    // Also clear any legacy auth data
    const legacyKeys = [
      'auth_token',
      'userId',
      'userName',
      'userRole',
      'userEmail',
      'isAuthenticated',
      'verifiedEmail'
    ];
    legacyKeys.forEach(key => localStorage.removeItem(key));
  } catch (error) {
    logger.error('Failed to clear encrypted auth state:', error);
  }
}
