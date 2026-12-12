/**
 * Centralized Polling Service
 * 
 * Prevents duplicate API calls and coordinates all real-time updates across the application.
 * Uses request deduplication, coalescing, and smart burst modes to minimize browser and server load.
 * 
 * Key Features:
 * - Single source of truth for polling intervals
 * - Request deduplication (prevents duplicate calls within 5 seconds)
 * - Request coalescing (multiple subscribers share same API call)
 * - Smart burst mode (6 requests over 30 seconds max)
 * - Automatic cleanup when no subscribers remain
 * - Visibility-aware polling (pauses when tab hidden)
 */

import { fetchWithAuth } from '@/app/lib/api';
import { logger } from '@/app/lib/logger';

// Types for different data streams
export type DataType = 'connections' | 'notifications' | 'connectionCount';

interface CacheEntry {
  data: any;
  timestamp: Date;
}

interface PollingConfig {
  interval: number;
  minRequestInterval: number;
}

// Callback type for subscribers
type SubscriberCallback = (data: any) => void;

class CentralizedPollingService {
  private static instance: CentralizedPollingService;
  
  // Polling intervals for each data type (in milliseconds)
  private readonly POLLING_CONFIGS: Record<DataType, PollingConfig> = {
    connections: {
      interval: 120000,          // 120 seconds - reduce backend load
      minRequestInterval: 15000  // 15 seconds minimum between requests
    },
    notifications: {
      interval: 90000,           // 90 seconds - reduce backend load
      minRequestInterval: 15000  // 15 seconds minimum between requests
    },
    connectionCount: {
      interval: 120000,          // 120 seconds - derived from connections cache
      minRequestInterval: 15000  // 15 seconds minimum between requests
    }
  };

  // Active polling timers
  private pollingIntervals: Map<string, NodeJS.Timeout> = new Map();
  
  // Track last fetch time for deduplication
  private lastFetchTimes: Map<DataType, Date> = new Map();
  
  // In-flight request tracking for coalescing
  private inFlightRequests: Map<DataType, Promise<any>> = new Map();
  
  // Subscriber management
  private subscribers: Map<DataType, Set<SubscriberCallback>> = new Map();
  
  // Cache for recent data
  private cache: Map<DataType, CacheEntry> = new Map();
  
  // Error tracking for circuit breaker pattern
  private failureCount: Map<DataType, number> = new Map();
  private pausedPolling: Set<DataType> = new Set();
  
  // Burst mode tracking to prevent concurrent bursts
  private activeBursts: Set<DataType> = new Set();
  
  // Track pause timers for cleanup
  private pauseTimers: Map<DataType, NodeJS.Timeout> = new Map();
  
  // Track authentication state to prevent polling when unauthenticated
  private isAuthenticated: boolean = false;

  private constructor() {
    // Private constructor for singleton
    // Auth status will be set by AuthContext via setAuthStatus()
    
    // Setup visibility change handler with cleanup and refresh
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          // Clean up burst timers when tab is hidden to prevent memory leaks
          this.activeBursts.forEach(dataType => {
            const burstKey = `burst:${dataType}`;
            const burstTimer = this.pollingIntervals.get(burstKey);
            if (burstTimer) {
              clearInterval(burstTimer);
              this.pollingIntervals.delete(burstKey);
            }
          });
          this.activeBursts.clear();
          logger.debug('💤 Tab hidden: Cleaned up burst timers');
        } else {
          // Immediate refresh for all active data types when tab becomes visible
          this.subscribers.forEach((_, dataType) => {
            this.fetchData(dataType, true);
          });
        }
      });
    }
    
    // Setup event listeners to integrate with existing event system
    this.setupEventListeners();
  }
  
  /**
   * Update authentication status (call this when auth state changes)
   */
  setAuthStatus(isAuth: boolean): void {
    const wasAuthenticated = this.isAuthenticated;
    this.isAuthenticated = isAuth;
    
    if (!isAuth) {
      // User logged out - stop all polling
      logger.debug('🔒 User logged out, stopping all polling');
      this.cleanup();
    } else if (isAuth && !wasAuthenticated) {
      // User just logged in - resume polling for active subscribers.
      // Delay the first fetch by 4 seconds so the page (e.g. job categories,
      // featured jobs) can complete their own requests before polling adds load.
      logger.debug('🔓 User logged in, resuming polling for active subscribers (4s startup delay)');
      this.failureCount.clear();
      this.pausedPolling.clear();

      setTimeout(() => {
        if (!this.isAuthenticated) return; // User may have logged out during delay
        this.subscribers.forEach((_, dataType) => {
          if (!this.pollingIntervals.has(dataType)) {
            logger.debug(`🔄 Restarting polling for ${dataType}`);
            this.startPolling(dataType);
            this.fetchData(dataType, true);
          }
        });
      }, 4000);
    }
  }
  
  /**
   * Setup event listeners to integrate polling with existing event system
   */
  private setupEventListeners(): void {
    if (typeof window === 'undefined') return;
    
    // Connection-related events
    window.addEventListener('connectionStatusChanged', () => {
      this.startBurstMode('connections', 'connection status changed');
    });
    
    window.addEventListener('connectionRequestAccepted', () => {
      this.startBurstMode('connections', 'connection accepted');
    });
    
    window.addEventListener('connectionRequestSent', () => {
      this.startBurstMode('connections', 'connection request sent');
    });
    
    // Notification-related events
    window.addEventListener('notificationsUpdate', () => {
      this.startBurstMode('notifications', 'notifications updated');
    });
    
    window.addEventListener('refresh-notifications', () => {
      this.startBurstMode('notifications', 'manual notification refresh');
    });
    
    // Message events that might affect connection counts
    window.addEventListener('messageRead', () => {
      this.refresh('connections', false);
    });
    
    window.addEventListener('messageSent', () => {
      this.refresh('connections', false);
    });
  }

  static getInstance(): CentralizedPollingService {
    if (!CentralizedPollingService.instance) {
      CentralizedPollingService.instance = new CentralizedPollingService();
    }
    return CentralizedPollingService.instance;
  }

  /**
   * Subscribe to a data stream
   * Returns unsubscribe function
   */
  subscribe(dataType: DataType, callback: SubscriberCallback): () => void {
    // Initialize subscribers set if needed
    if (!this.subscribers.has(dataType)) {
      this.subscribers.set(dataType, new Set());
    }
    
    // Add callback to subscribers
    this.subscribers.get(dataType)!.add(callback);
    
    // Only start polling if authenticated
    if (this.isAuthenticated && !this.pollingIntervals.has(dataType)) {
      logger.debug(`✅ Starting polling for ${dataType} (authenticated)`);
      this.startPolling(dataType);
    } else if (!this.isAuthenticated) {
      logger.debug(`⏸️ Deferring polling for ${dataType} (not authenticated)`);
    }
    
    // Immediately fetch data if authenticated
    if (this.isAuthenticated) {
      this.fetchData(dataType, false);
    } else {
      logger.debug(`🔒 Skipping initial fetch for ${dataType} - not authenticated`);
    }
    
    // Return unsubscribe function
    return () => {
      const subs = this.subscribers.get(dataType);
      if (subs) {
        subs.delete(callback);
        
        // Stop polling if no more subscribers
        if (subs.size === 0) {
          this.stopPolling(dataType);
          this.subscribers.delete(dataType);
          this.cache.delete(dataType);
        }
      }
    };
  }

  /**
   * Manually trigger a data refresh (with deduplication)
   */
  async refresh(dataType: DataType, force: boolean = false): Promise<void> {
    return this.fetchData(dataType, force);
  }

  /**
   * Start burst polling for high-priority updates
   * Makes 6 requests over 30 seconds, then returns to normal
   * Prevents concurrent burst activation with mutex
   */
  startBurstMode(dataType: DataType, reason: string): void {
    // Prevent concurrent burst activation
    if (this.activeBursts.has(dataType)) {
      logger.debug(`⏭️ Burst mode already active for ${dataType}, skipping`);
      return;
    }
    
    // Use consistent key format (not timestamp-based) to prevent memory leaks
    const burstKey = `burst:${dataType}`;
    
    // Clear existing burst interval if any
    if (this.pollingIntervals.has(burstKey)) {
      clearInterval(this.pollingIntervals.get(burstKey)!);
      this.pollingIntervals.delete(burstKey);
    }
    
    this.activeBursts.add(dataType);
    
    let burstCount = 0;
    const maxBursts = 3;         // Reduced from 6 — 3 refreshes is enough after a connection event
    const burstInterval = 10000; // 10 seconds between burst requests (was 5s)
    
    logger.debug(`🚀 Burst mode started for ${dataType}: ${reason}`);
    
    // Immediate first burst
    this.fetchData(dataType, true);
    burstCount++;
    
    // Schedule remaining bursts with proper cleanup
    const burstTimer = setInterval(() => {
      if (burstCount >= maxBursts) {
        clearInterval(burstTimer);
        this.pollingIntervals.delete(burstKey);
        this.activeBursts.delete(dataType);
        logger.debug(`✅ Burst mode completed for ${dataType}`);
        return;
      }
      
      // Skip burst if previous request still in-flight
      if (this.inFlightRequests.has(dataType)) {
        logger.debug(`⏳ Skipping burst for ${dataType} - request in flight`);
        return;
      }
      
      burstCount++;
      this.fetchData(dataType, true);
    }, burstInterval);
    
    this.pollingIntervals.set(burstKey, burstTimer);
    logger.debug(`🚀 Burst mode started for ${dataType} - ${maxBursts} requests over ${(maxBursts * burstInterval) / 1000}s`);
  }

  /**
   * Fetch data with deduplication and request coalescing
   */
  private async fetchData(dataType: DataType, force: boolean = false): Promise<void> {
    // Check authentication state (set by AuthContext via setAuthStatus)
    if (!this.isAuthenticated) {
      logger.debug(`🔒 Skipping ${dataType} fetch - user not authenticated`);
      return;
    }

    // Skip background polling on the resume builder — it needs the backend
    // bandwidth for the studio's session/preview requests.
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/resume-builder')) {
      return;
    }

    // Check if polling is paused for this data type (circuit breaker)
    if (this.pausedPolling.has(dataType)) {
      return;
    }
    
    const now = new Date();
    const config = this.POLLING_CONFIGS[dataType];
    const lastFetch = this.lastFetchTimes.get(dataType);
    
    // Deduplication: Don't fetch if recently fetched (unless forced)
    if (!force && lastFetch) {
      const timeSinceLastFetch = now.getTime() - lastFetch.getTime();
      if (timeSinceLastFetch < config.minRequestInterval) {
        // Return cached data to subscribers if available
        const cached = this.cache.get(dataType);
        if (cached) {
          this.notifySubscribers(dataType, cached.data);
        }
        return;
      }
    }
    
    // Request coalescing: If request is in-flight, wait for it
    if (this.inFlightRequests.has(dataType)) {
      try {
        await this.inFlightRequests.get(dataType)!;
      } catch (error) {
        logger.error(`Error in coalesced request for ${dataType}:`, error);
      }
      return;
    }
    
    // Create and track the request
    const requestPromise = this.executeDataFetch(dataType);
    this.inFlightRequests.set(dataType, requestPromise);
    this.lastFetchTimes.set(dataType, now);
    
    try {
      const data = await requestPromise;
      
      // Reset failure count on success
      this.failureCount.set(dataType, 0);
      
      // Cache the result
      this.cache.set(dataType, { data, timestamp: now });
      
      // Notify all subscribers
      this.notifySubscribers(dataType, data);
    } catch (error: any) {
      // Quietly log timeouts/backend-slow issues instead of spamming the
      // console — they're expected while the API is under load.
      const isTimeout = error?.message?.includes('timed out') || error?.name === 'AbortError';
      if (isTimeout) {
        logger.warn(`⚠️ Polling ${dataType} timed out (backend busy)`);
      } else {
        logger.error(`❌ Error fetching ${dataType}:`, error);
      }
      
      // Check if error is authentication-related (401)
      const isAuthError = error?.response?.status === 401 || 
                          error?.status === 401 ||
                          (error?.message && error.message.includes('401'));
      
      if (isAuthError) {
        logger.error(`🔒 Authentication error detected, stopping ALL polling`);
        
        // Update auth state FIRST
        this.isAuthenticated = false;
        
        // Stop ALL active polling intervals (not just current dataType)
        logger.debug('🛑 Stopping all polling intervals due to auth failure');
        this.pollingIntervals.forEach((timer, key) => {
          clearInterval(timer);
          logger.debug(`  ↳ Cleared interval: ${key}`);
        });
        this.pollingIntervals.clear();
        
        // Clear burst timers
        this.pauseTimers.forEach(timer => clearTimeout(timer));
        this.pauseTimers.clear();
        this.activeBursts.clear();
        
        // Mark all data types as paused
        this.subscribers.forEach((_, dt) => {
          this.pausedPolling.add(dt);
        });
        
        // Trigger global auth check in AuthContext
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('check-auth'));
        }
        
        return; // Don't retry on auth errors
      }
      
      // Increment failure count for non-auth errors
      const failures = (this.failureCount.get(dataType) || 0) + 1;
      this.failureCount.set(dataType, failures);
      
      // Circuit breaker: Pause after 2 consecutive failures (slow backend)
      if (failures >= 2) {
        logger.warn(`⏸️ Polling ${dataType} paused (${failures} failures)`);
        this.pausedPolling.add(dataType);
        
        // Trigger event for components to fall back to direct polling
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('centralized-polling-failed', { 
            detail: { type: dataType, failures } 
          }));
        }
        
        // Clear existing pause timer if any
        const existingTimer = this.pauseTimers.get(dataType);
        if (existingTimer) {
          clearTimeout(existingTimer);
        }
        
        // Auto-resume after 5 minutes
        const pauseTimer = setTimeout(() => {
          logger.debug(`🔄 Auto-resuming polling for ${dataType} after cooldown`);
          this.pausedPolling.delete(dataType);
          this.failureCount.set(dataType, 0);
          this.pauseTimers.delete(dataType);
        }, 5 * 60 * 1000); // 5 minutes
        
        this.pauseTimers.set(dataType, pauseTimer);
      }
      
      // Return cached data on error if available
      const cached = this.cache.get(dataType);
      if (cached) {
        this.notifySubscribers(dataType, cached.data);
      }
    } finally {
      this.inFlightRequests.delete(dataType);
    }
  }

  /**
   * Execute the actual API call based on data type
   * OPTIMIZED: Single comprehensive endpoint call with derived data
   */
  private async executeDataFetch(dataType: DataType): Promise<any> {
    switch (dataType) {
      case 'connections': {
        // Single endpoint replaces 3 parallel calls (sent + received + accepted)
        const response = await fetchWithAuth('/connections/summary');

        // Check for 401 specifically
        if (response.status === 401) {
          const error: any = new Error('Unauthorized');
          error.status = 401;
          throw error;
        }

        if (!response.ok) {
          throw new Error('Failed to fetch connections');
        }

        const result = await response.json();
        const payload = (result as any).data || result || {};

        const sent     = payload.sent     || [];
        const received = payload.received || [];
        const accepted = payload.accepted || [];
        
        // Calculate derived metrics
        const pendingCount = Array.isArray(received) 
          ? received.filter((req: any) => req.status === 'pending').length 
          : 0;
        
        // Build connection status map for quick lookups (eliminates need for per-user API calls)
        const connectionStatusMap = new Map<number, {
          status: 'pending_sent' | 'pending_received' | 'connected';
          connectionId: number;
          connection?: any;
        }>();
        
        // Add sent pending requests to map
        if (Array.isArray(sent)) {
          sent.forEach((req: any) => {
            if (req.status === 'pending') {
              connectionStatusMap.set(req.receiver_id, {
                status: 'pending_sent',
                connectionId: req.id,
                connection: req
              });
            }
          });
        }
        
        // Add received pending requests to map
        if (Array.isArray(received)) {
          received.forEach((req: any) => {
            if (req.status === 'pending') {
              connectionStatusMap.set(req.sender_id, {
                status: 'pending_received',
                connectionId: req.id,
                connection: req
              });
            }
          });
        }
        
        // Add accepted connections to map (for both users)
        if (Array.isArray(accepted)) {
          accepted.forEach((conn: any) => {
            const otherUserId = conn.other_user?.id;
            if (otherUserId) {
              connectionStatusMap.set(otherUserId, {
                status: 'connected',
                connectionId: conn.id,
                connection: conn
              });
            }
          });
        }
        
        return {
          sent: sent,
          received: received,
          accepted: accepted,
          pendingReceivedCount: pendingCount,
          connectionStatusMap: connectionStatusMap, // NEW: Quick lookup map
          timestamp: new Date().toISOString()
        };
      }
      
      case 'notifications': {
        // Check user role to determine the correct endpoint
        const userRole = typeof window !== 'undefined' 
          ? localStorage.getItem('userRole') 
          : null;
        
        // Use appropriate endpoint based on role
        const endpoint = userRole === 'company' 
          ? '/company/notifications?page=1&per_page=20'
          : '/notifications?page=1&per_page=20';
        
        const response = await fetchWithAuth(endpoint);
        
        // Check for 401 specifically
        if (response.status === 401) {
          const error: any = new Error('Unauthorized');
          error.status = 401;
          throw error;
        }
        
        if (!response.ok) {
          // Don't throw error for candidates without notifications
          if (response.status === 404 || response.status === 403) {
            return { data: [], meta: { total: 0, unread_count: 0 } };
          }
          throw new Error('Failed to fetch notifications');
        }
        
        const data = await response.json();
        return data;
      }
      
      case 'connectionCount': {
        // OPTIMIZED: Reuse connections data instead of separate API call
        const connectionsData = this.cache.get('connections');
        
        if (connectionsData && connectionsData.data) {
          // Use cached data if available (no additional API call needed)
          const pendingCount = connectionsData.data.pendingReceivedCount || 0;
          return {
            count: pendingCount,
            requests: connectionsData.data.received || [],
            timestamp: new Date().toISOString(),
            source: 'cache'
          };
        }
        
        // Fallback: Direct API call if cache not available
        const response = await fetchWithAuth('/connections/received');
        
        // Check for 401 specifically
        if (response.status === 401) {
          const error: any = new Error('Unauthorized');
          error.status = 401;
          throw error;
        }
        
        if (!response.ok) {
          throw new Error('Failed to fetch connection count');
        }
        
        const data = await response.json();
        const requests = (data as any).data || data;
        const pendingCount = Array.isArray(requests) 
          ? requests.filter((req: any) => req.status === 'pending').length 
          : 0;
        
        return {
          count: pendingCount,
          requests: requests,
          timestamp: new Date().toISOString(),
          source: 'api'
        };
      }
      
      default:
        throw new Error(`Unknown data type: ${dataType}`);
    }
  }
  
  /**
   * Get connection status for a specific user (from cached data)
   * Eliminates need for per-user API calls
   */
  getConnectionStatusForUser(targetUserId: number): {
    status: 'not_connected' | 'pending_sent' | 'pending_received' | 'connected';
    connectionId?: number;
    connection?: any;
  } {
    const connectionsCache = this.cache.get('connections');
    
    if (!connectionsCache || !connectionsCache.data || !connectionsCache.data.connectionStatusMap) {
      return { status: 'not_connected' };
    }
    
    const statusMap = connectionsCache.data.connectionStatusMap as Map<number, any>;
    const userStatus = statusMap.get(targetUserId);
    
    if (!userStatus) {
      return { status: 'not_connected' };
    }
    
    return {
      status: userStatus.status,
      connectionId: userStatus.connectionId,
      connection: userStatus.connection
    };
  }

  /**
   * Get accepted connections from cache (for unread message count, etc.)
   * Eliminates need for getConnections() API calls
   */
  getAcceptedConnections(): any[] {
    const connectionsCache = this.cache.get('connections');
    
    if (!connectionsCache || !connectionsCache.data || !connectionsCache.data.accepted) {
      return [];
    }
    
    return connectionsCache.data.accepted;
  }

  /**
   * Notify all subscribers with new data
   */
  private notifySubscribers(dataType: DataType, data: any): void {
    const subscribers = this.subscribers.get(dataType);
    if (!subscribers || subscribers.size === 0) {
      return;
    }
    
    subscribers.forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        logger.error(`Error in ${dataType} subscriber callback:`, error);
      }
    });
  }

  /**
   * Start polling for a specific data type
   */
  private startPolling(dataType: DataType): void {
    const config = this.POLLING_CONFIGS[dataType];
    
    const pollingTimer = setInterval(() => {
      // Skip if request already in-flight (prevents overlapping requests)
      if (this.inFlightRequests.has(dataType)) {
        return;
      }
      
      // Only poll if page is visible
      if (typeof document !== 'undefined' && !document.hidden) {
        this.fetchData(dataType, false);
      }
    }, config.interval);
    
    this.pollingIntervals.set(dataType, pollingTimer);
  }

  /**
   * Stop polling for a specific data type
   */
  private stopPolling(dataType: string): void {
    const timer = this.pollingIntervals.get(dataType);
    if (timer) {
      clearInterval(timer);
      this.pollingIntervals.delete(dataType);
    }
  }

  /**
   * Cleanup all polling and subscriptions
   */
  cleanup(): void {
    // Clear all polling intervals (including burst timers)
    this.pollingIntervals.forEach((timer) => clearInterval(timer));
    this.pollingIntervals.clear();
    
    // Clear all pause timers
    this.pauseTimers.forEach((timer) => clearTimeout(timer));
    this.pauseTimers.clear();
    
    // Clear burst tracking
    this.activeBursts.clear();
    
    // Clear all data
    this.subscribers.clear();
    this.inFlightRequests.clear();
    this.lastFetchTimes.clear();
    this.cache.clear();
    this.failureCount.clear();
    this.pausedPolling.clear();
    
    logger.debug('✅ Centralized polling service cleaned up');
  }

  /**
   * Get current polling statistics (for debugging)
   */
  getStats(): {
    activePolling: string[];
    subscriberCounts: Record<string, number>;
    inFlightRequests: string[];
    lastFetchTimes: Record<string, string>;
  } {
    return {
      activePolling: Array.from(this.pollingIntervals.keys()),
      subscriberCounts: Object.fromEntries(
        Array.from(this.subscribers.entries()).map(([key, subs]) => [key, subs.size])
      ),
      inFlightRequests: Array.from(this.inFlightRequests.keys()),
      lastFetchTimes: Object.fromEntries(
        Array.from(this.lastFetchTimes.entries()).map(([key, time]) => [
          key,
          time.toISOString()
        ])
      )
    };
  }

  /**
   * Get cached data for a data type
   */
  getCachedData(dataType: DataType): any | null {
    const cached = this.cache.get(dataType);
    if (!cached) return null;
    
    const config = this.POLLING_CONFIGS[dataType];
    const age = Date.now() - cached.timestamp.getTime();
    
    // Only return if cache is still fresh
    if (age < config.minRequestInterval) {
      return cached.data;
    }
    
    return null;
  }
}

// Export singleton instance
export const centralizedPollingService = CentralizedPollingService.getInstance();
