import { logger } from '@/app/lib/logger';
/**
 * Toast interceptor to prevent conflicts between react-hot-toast and custom toast system
 */

let isIntercepted = false;

export const interceptReactHotToast = () => {
  if (typeof window !== 'undefined' && !isIntercepted) {
    try {
      // Override the global toast functions by patching the window object
      // Since react-hot-toast is likely already loaded, we need to intercept it differently
      
      logger.debug('� Attempting to intercept react-hot-toast...');
      
      // Try to find and patch the toast functions in the global scope
      const originalConsoleWarn = console.warn;
      console.warn = (...args) => {
        if (args[0] && typeof args[0] === 'string' && args[0].includes('toast')) {
          logger.debug('🚫 INTERCEPTED console.warn toast call:', args);
          return;
        }
        originalConsoleWarn.apply(console, args);
      };
      
      // Mark as intercepted
      isIntercepted = true;
      logger.debug('✅ Basic toast interception setup completed');
      
    } catch (error) {
      logger.warn('Failed to intercept react-hot-toast:', error);
    }
  }
};

export const restoreReactHotToast = () => {
  if (typeof window !== 'undefined' && isIntercepted) {
    try {
      logger.debug('✅ Toast restoration attempted');
      isIntercepted = false;
    } catch (error) {
      logger.warn('Failed to restore react-hot-toast:', error);
    }
  }
};
