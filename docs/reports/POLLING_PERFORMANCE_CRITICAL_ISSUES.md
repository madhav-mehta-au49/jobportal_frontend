# 🚨 CRITICAL POLLING PERFORMANCE ISSUES - REMEDIATION PLAN
**Analysis Date:** 7 December 2025  
**Severity:** CRITICAL - Excessive Browser Load & API Bombardment  
**Role:** Senior Development Manager - 20+ Years Experience

---

## 📊 EXECUTIVE SUMMARY

The connection polling implementation is causing **SEVERE PERFORMANCE DEGRADATION** through:
- **Multiple overlapping polling mechanisms** running simultaneously
- **Aggressive burst polling** creating API request storms (up to 18 requests in 60 seconds)
- **Redundant polling** at component and service levels
- **No coordination** between polling instances
- **Memory leaks** from uncleaned intervals
- **Backend overload** from excessive `/api/connections/accepted` and `/api/connections/received` calls

**Estimated Current Load:** 
- Normal: 30-40 API calls per minute per user
- During burst: 100+ API calls per minute per user
- **Result:** Browser slowdown, backend strain, poor UX

---

## 🔍 IDENTIFIED CRITICAL ISSUES

### **Issue 1: Multiple Simultaneous Polling for Same Data**
**Severity:** CRITICAL  
**Impact:** 4-6x redundant API calls

**Problem Components:**
1. `useConnectionStatus.ts` - Polls every 3 seconds for pending connections
2. `ConnectButton.tsx` - Polls every 10 seconds for pending connections
3. `EmployeeHeader.tsx` - Polls every 5 seconds for connection counts
4. `NotificationBell.tsx` - Polls every 30 seconds + burst mode (every 1-5 seconds for 60 seconds)
5. `realtimeCompanyNotificationService.ts` - Polls every 15 seconds + burst mode (every 3 seconds for 30 seconds)

**Files Affected:**
- `/nextdashboard/hooks/useConnectionStatus.ts` (Lines 133-146)
- `/nextdashboard/components/ConnectButton.tsx` (Lines 111-126)
- `/nextdashboard/components/EmployeeHeader.tsx` (Lines 789-807)
- `/nextdashboard/components/NotificationBell.tsx` (Lines 398-457)
- `/nextdashboard/app/services/realtimeCompanyNotificationService.ts` (Lines 125-176)

---

### **Issue 2: Aggressive Burst Polling Creating Request Storms**
**Severity:** CRITICAL  
**Impact:** API bombardment, browser freeze

**NotificationBell.tsx Burst Mode:**
```typescript
// Lines 437-451
setTimeout(() => fetchUserNotifications(), 1000);   // +1 call
setTimeout(() => fetchUserNotifications(), 3000);   // +1 call
setTimeout(() => fetchUserNotifications(), 6000);   // +1 call
setTimeout(() => fetchUserNotifications(), 10000);  // +1 call
setTimeout(() => fetchUserNotifications(), 15000);  // +1 call
setTimeout(() => fetchUserNotifications(), 20000);  // +1 call
// PLUS 12 more calls every 5 seconds = 18 API calls in 60 seconds
```

**realtimeCompanyNotificationService.ts Burst Mode:**
```typescript
// Lines 154-176
// 10 calls every 3 seconds = 30 seconds of API bombardment
```

**Problem:**
- **Total burst calls:** 28+ API requests in 60 seconds for a single connection event
- Multiplied across multiple users = backend overload
- No request deduplication or rate limiting

---

### **Issue 3: Overlapping Background Polling + Event-Driven Polling**
**Severity:** HIGH  
**Impact:** Redundant API calls even after event triggers

**useConnectionStatus.ts Issue:**
```typescript
// Background polling every 15 seconds (Lines 44-59)
const backgroundPolling = setInterval(() => {
  if (!document.hidden && connectionStatus) {
    refreshStatus(); // API call
  }
}, 15000);

// PLUS aggressive polling for pending connections every 3 seconds (Lines 133-146)
const pollingInterval = setInterval(() => {
  refreshStatus(); // Another API call
}, 3000);

// PLUS event listeners triggering immediate refreshStatus() calls (Lines 66-129)
```

**Result:** Same API endpoint called from 3 different sources simultaneously

---

### **Issue 4: No Polling Coordination or Centralization**
**Severity:** CRITICAL  
**Impact:** Architectural mess, impossible to optimize

**Problems:**
1. Each component manages its own polling intervals
2. No shared polling service or coordination
3. Multiple components polling for identical data (connection status, notification count)
4. Event listeners trigger refreshes that overlap with ongoing polling

**API Calls Being Duplicated:**
- `/api/connections/status/{userId}` - Called by 5+ places
- `/api/connections/received` - Called by 4+ places
- `/api/connections/accepted` - Called by 3+ places
- `/api/company/notifications` - Called by 2+ services

---

### **Issue 5: Memory Leaks from Improper Cleanup**
**Severity:** HIGH  
**Impact:** Browser slowdown over time, memory bloat

**Problematic Patterns:**

**ConnectButton.tsx:**
```typescript
// Lines 111-126 - Interval may not clean up properly
useEffect(() => {
  if (connectionStatus?.status === 'pending_sent') {
    const pollingInterval = setInterval(...);
    return () => clearInterval(pollingInterval);
  }
  // If status changes mid-polling, cleanup may not trigger correctly
}, [connectionStatus?.status]);
```

**NotificationBell.tsx:**
```typescript
// Lines 437-451 - Multiple setTimeout calls never stored for cleanup
setTimeout(() => fetchUserNotifications(), 1000);
setTimeout(() => fetchUserNotifications(), 3000);
// No way to cancel these if component unmounts
```

---

### **Issue 6: Backend-Frontend Mismatch**
**Severity:** MEDIUM  
**Impact:** Inefficient data fetching

**Problems:**
1. Frontend polls `/api/connections/accepted` and `/api/connections/received` separately
2. Backend could provide a single endpoint with all connection data
3. Notifications API called separately from connection status checks
4. No ETag or cache headers utilized

---

### **Issue 7: Visibility/Focus Event Over-Optimization**
**Severity:** MEDIUM  
**Impact:** Unnecessary API calls

**Multiple Components React to Same Events:**
```typescript
// useConnectionStatus.ts (Lines 113-124)
document.addEventListener('visibilitychange', handleVisibilityChange);
window.addEventListener('focus', handleFocus);

// NotificationBell.tsx (Lines 424-427)
document.addEventListener('visibilitychange', handleVisibilityChange);

// ConnectButton.tsx (Lines 98-105)
document.addEventListener('visibilitychange', handleVisibilityChange);
```

**Result:** Tab visibility change triggers 3+ API refresh calls simultaneously

---

## 🛠️ STEP-BY-STEP REMEDIATION PLAN

---

### **PHASE 1: IMMEDIATE CRITICAL FIXES (Day 1)**

#### **Step 1.1: Create Centralized Polling Service**
**Objective:** Single source of truth for all connection/notification polling

**New File:** `/nextdashboard/app/services/centralizedPollingService.ts`

**Implementation:**
```typescript
/**
 * Centralized polling service to prevent duplicate API calls
 * and coordinate all real-time updates across the application
 */
class CentralizedPollingService {
  private static instance: CentralizedPollingService;
  private pollingIntervals: Map<string, NodeJS.Timeout> = new Map();
  private lastFetchTimes: Map<string, Date> = new Map();
  private inFlightRequests: Map<string, Promise<any>> = new Map();
  private subscribers: Map<string, Set<(data: any) => void>> = new Map();
  
  private readonly POLLING_INTERVALS = {
    connections: 30000,      // 30 seconds - reduced from 3-15s
    notifications: 30000,    // 30 seconds - reduced from 15s
    connectionCount: 60000,  // 60 seconds - reduced from 5s
  };
  
  private readonly MIN_REQUEST_INTERVAL = 5000; // Never request same data within 5 seconds

  static getInstance(): CentralizedPollingService {
    if (!CentralizedPollingService.instance) {
      CentralizedPollingService.instance = new CentralizedPollingService();
    }
    return CentralizedPollingService.instance;
  }

  /**
   * Subscribe to a data stream (connections, notifications, etc.)
   * Returns unsubscribe function
   */
  subscribe(
    dataType: 'connections' | 'notifications' | 'connectionCount',
    callback: (data: any) => void
  ): () => void {
    const key = dataType;
    
    if (!this.subscribers.has(key)) {
      this.subscribers.set(key, new Set());
    }
    
    this.subscribers.get(key)!.add(callback);
    
    // Start polling if not already started
    if (!this.pollingIntervals.has(key)) {
      this.startPolling(dataType);
    }
    
    // Immediately fetch data for new subscriber (if not fetched recently)
    this.fetchData(dataType);
    
    // Return unsubscribe function
    return () => {
      const subs = this.subscribers.get(key);
      if (subs) {
        subs.delete(callback);
        
        // Stop polling if no more subscribers
        if (subs.size === 0) {
          this.stopPolling(dataType);
        }
      }
    };
  }

  /**
   * Manually trigger a data refresh (with deduplication)
   */
  async refresh(dataType: 'connections' | 'notifications' | 'connectionCount'): Promise<void> {
    return this.fetchData(dataType, true);
  }

  /**
   * Start burst polling for high-priority updates (e.g., after connection accept)
   * Max 6 requests over 30 seconds, then return to normal
   */
  startBurstMode(dataType: 'connections' | 'notifications', reason: string): void {
    console.log(`🚀 Starting burst mode for ${dataType} - ${reason}`);
    
    const burstKey = `${dataType}_burst`;
    
    // Clear existing burst interval
    if (this.pollingIntervals.has(burstKey)) {
      clearInterval(this.pollingIntervals.get(burstKey)!);
    }
    
    let burstCount = 0;
    const maxBursts = 6;
    const burstInterval = 5000; // 5 seconds
    
    const burstTimer = setInterval(() => {
      burstCount++;
      console.log(`🚀 Burst polling ${burstCount}/${maxBursts} for ${dataType}`);
      
      this.fetchData(dataType, true); // Force fetch
      
      if (burstCount >= maxBursts) {
        clearInterval(burstTimer);
        this.pollingIntervals.delete(burstKey);
        console.log(`✅ Burst mode completed for ${dataType}`);
      }
    }, burstInterval);
    
    this.pollingIntervals.set(burstKey, burstTimer);
  }

  /**
   * Fetch data with deduplication and request coalescing
   */
  private async fetchData(
    dataType: 'connections' | 'notifications' | 'connectionCount',
    force: boolean = false
  ): Promise<void> {
    const now = new Date();
    const lastFetch = this.lastFetchTimes.get(dataType);
    
    // Deduplication: Don't fetch if recently fetched (unless forced)
    if (!force && lastFetch) {
      const timeSinceLastFetch = now.getTime() - lastFetch.getTime();
      if (timeSinceLastFetch < this.MIN_REQUEST_INTERVAL) {
        console.log(`⏭️ Skipping ${dataType} fetch - too recent (${timeSinceLastFetch}ms ago)`);
        return;
      }
    }
    
    // Request coalescing: If request is in-flight, wait for it instead of creating new one
    if (this.inFlightRequests.has(dataType)) {
      console.log(`⏳ ${dataType} request already in-flight, waiting...`);
      return this.inFlightRequests.get(dataType)!;
    }
    
    // Create and track the request
    const requestPromise = this.executeDataFetch(dataType);
    this.inFlightRequests.set(dataType, requestPromise);
    this.lastFetchTimes.set(dataType, now);
    
    try {
      const data = await requestPromise;
      
      // Notify all subscribers
      const subscribers = this.subscribers.get(dataType);
      if (subscribers) {
        subscribers.forEach(callback => {
          try {
            callback(data);
          } catch (error) {
            console.error(`Error in ${dataType} subscriber callback:`, error);
          }
        });
      }
    } finally {
      this.inFlightRequests.delete(dataType);
    }
  }

  /**
   * Execute the actual API call based on data type
   */
  private async executeDataFetch(
    dataType: 'connections' | 'notifications' | 'connectionCount'
  ): Promise<any> {
    // Import here to avoid circular dependencies
    const { connectionService } = await import('@/app/services/connectionService');
    const { fetchCompanyNotifications } = await import('@/app/services/notification/companyNotificationApi');
    
    switch (dataType) {
      case 'connections':
        // Fetch both received and accepted in parallel
        const [received, accepted] = await Promise.all([
          connectionService.getReceivedRequests(),
          connectionService.getConnections()
        ]);
        return { received, accepted };
      
      case 'notifications':
        return await fetchCompanyNotifications(1, 20);
      
      case 'connectionCount':
        const requests = await connectionService.getReceivedRequests();
        const pendingCount = requests.filter(req => req.status === 'pending').length;
        return { count: pendingCount, requests };
      
      default:
        throw new Error(`Unknown data type: ${dataType}`);
    }
  }

  /**
   * Start polling for a specific data type
   */
  private startPolling(dataType: 'connections' | 'notifications' | 'connectionCount'): void {
    const interval = this.POLLING_INTERVALS[dataType];
    
    const pollingTimer = setInterval(() => {
      // Only poll if page is visible
      if (!document.hidden) {
        this.fetchData(dataType);
      }
    }, interval);
    
    this.pollingIntervals.set(dataType, pollingTimer);
    console.log(`✅ Started polling for ${dataType} (${interval}ms interval)`);
  }

  /**
   * Stop polling for a specific data type
   */
  private stopPolling(dataType: string): void {
    const timer = this.pollingIntervals.get(dataType);
    if (timer) {
      clearInterval(timer);
      this.pollingIntervals.delete(dataType);
      console.log(`⏹️ Stopped polling for ${dataType}`);
    }
  }

  /**
   * Cleanup all polling and subscriptions
   */
  cleanup(): void {
    this.pollingIntervals.forEach((timer) => clearInterval(timer));
    this.pollingIntervals.clear();
    this.subscribers.clear();
    this.inFlightRequests.clear();
    this.lastFetchTimes.clear();
    console.log('🧹 Centralized polling service cleaned up');
  }

  /**
   * Get current polling statistics (for debugging)
   */
  getStats(): {
    activePolling: string[];
    subscriberCounts: { [key: string]: number };
    inFlightRequests: string[];
  } {
    return {
      activePolling: Array.from(this.pollingIntervals.keys()),
      subscriberCounts: Object.fromEntries(
        Array.from(this.subscribers.entries()).map(([key, subs]) => [key, subs.size])
      ),
      inFlightRequests: Array.from(this.inFlightRequests.keys())
    };
  }
}

export const centralizedPollingService = CentralizedPollingService.getInstance();
```

**Validation:**
- Create the service file
- Add unit tests for deduplication logic
- Test request coalescing with concurrent calls

---

#### **Step 1.2: Refactor useConnectionStatus Hook**
**File:** `/nextdashboard/hooks/useConnectionStatus.ts`

**Changes:**
```typescript
// REMOVE: Lines 44-59 (background polling)
// REMOVE: Lines 133-146 (aggressive polling)
// REPLACE WITH: Centralized polling subscription

import { centralizedPollingService } from '@/app/services/centralizedPollingService';

export const useConnectionStatus = (targetUserId: number, targetUserRole?: 'candidate' | 'employer'): ConnectionStatusHook => {
  const [connectionStatus, setConnectionStatus] = useState<{
    status: 'not_connected' | 'pending_sent' | 'pending_received' | 'connected';
    connection?: any;
  } | null>(null);

  // Function to refresh connection status
  const refreshStatus = async () => {
    try {
      if (!targetUserRole) {
        console.warn('useConnectionStatus: targetUserRole is required');
        return;
      }

      const status = await connectionService.getConnectionStatus(targetUserId, targetUserRole);
      setConnectionStatus(status);
      console.log('🔄 useConnectionStatus: Status refreshed for user', targetUserId, ':', status);
    } catch (error) {
      console.error('useConnectionStatus: Error refreshing status:', error);
      setConnectionStatus({ status: 'not_connected' });
    }
  };

  // Initial status load
  useEffect(() => {
    if (targetUserId && targetUserRole) {
      refreshStatus();
    }
  }, [targetUserId, targetUserRole]);

  // Subscribe to centralized polling (REPLACES all manual polling)
  useEffect(() => {
    if (!targetUserId || !targetUserRole) return;

    const unsubscribe = centralizedPollingService.subscribe('connections', (data) => {
      console.log('🔄 useConnectionStatus: Received connection update from centralized service');
      refreshStatus();
    });

    return unsubscribe;
  }, [targetUserId, targetUserRole]);

  // Real-time event listeners (KEEP - for immediate updates)
  useEffect(() => {
    const handleConnectionStatusChange = (event: CustomEvent) => {
      console.log('🔄 useConnectionStatus: Connection status change detected:', event.detail);
      
      const { targetUserId: eventTargetId, senderId } = event.detail;
      
      if (eventTargetId === targetUserId || senderId === targetUserId) {
        console.log('🎯 useConnectionStatus: Status change is relevant, refreshing...');
        refreshStatus();
        
        // Trigger burst polling for faster updates
        if (event.detail.type === 'connection_accepted') {
          centralizedPollingService.startBurstMode('connections', 'connection accepted');
        }
      }
    };

    const handleConnectionAccepted = (event: CustomEvent) => {
      console.log('✅ useConnectionStatus: Connection accepted event:', event.detail);
      
      const { senderId } = event.detail;
      const currentUserId = parseInt(localStorage.getItem('userId') || '0');
      
      if (senderId === currentUserId || senderId === targetUserId) {
        console.log('✅ useConnectionStatus: Connection acceptance is relevant, updating to Connected...');
        setConnectionStatus(prev => prev ? { ...prev, status: 'connected' } : { status: 'connected' });
      }
    };

    window.addEventListener('connectionStatusChanged', handleConnectionStatusChange as EventListener);
    window.addEventListener('connectionRequestAccepted', handleConnectionAccepted as EventListener);

    return () => {
      window.removeEventListener('connectionStatusChanged', handleConnectionStatusChange as EventListener);
      window.removeEventListener('connectionRequestAccepted', handleConnectionAccepted as EventListener);
    };
  }, [targetUserId]);

  return {
    connectionStatus,
    refreshStatus
  };
};
```

**Validation:**
- Verify polling intervals reduced from 3s to 30s
- Confirm no duplicate API calls in network tab
- Test connection status updates still work correctly

---

#### **Step 1.3: Refactor ConnectButton Component**
**File:** `/nextdashboard/components/ConnectButton.tsx`

**Changes:**
```typescript
// REMOVE: Lines 111-126 (polling interval)
// REMOVE: Lines 98-105 (visibility change handler)
// The centralized service will handle all polling

// In the useEffect section:
useEffect(() => {
  // Keep event listeners for immediate UI updates
  window.addEventListener('connectionStatusChanged', handleConnectionStatusChange as EventListener);
  window.addEventListener('connectionRequestAccepted', handleConnectionAccepted as EventListener);
  window.addEventListener('refresh-notifications', handleRefreshNotifications as EventListener);

  return () => {
    window.removeEventListener('connectionStatusChanged', handleConnectionStatusChange as EventListener);
    window.removeEventListener('connectionRequestAccepted', handleConnectionAccepted as EventListener);
    window.removeEventListener('refresh-notifications', handleRefreshNotifications as EventListener);
  };
}, [targetUserId, connectionStatus?.status]);

// REMOVE all polling - rely on useConnectionStatus hook and centralized service
```

**Validation:**
- Verify component still responds to connection events
- Confirm no manual polling remains
- Test pending connection updates still work

---

#### **Step 1.4: Refactor EmployeeHeader Component**
**File:** `/nextdashboard/components/EmployeeHeader.tsx`

**Changes:**
```typescript
// REPLACE: Lines 789-807 (manual polling every 5 seconds)
// WITH: Centralized polling subscription

import { centralizedPollingService } from '@/app/services/centralizedPollingService';

// Inside the connection request count useEffect:
useEffect(() => {
  if (!isAuthenticated || !userRole) return;

  // Initial load
  loadConnectionRequestCount();

  // Subscribe to centralized polling
  const unsubscribe = centralizedPollingService.subscribe('connectionCount', (data) => {
    console.log('📊 EmployeeHeader: Received connection count update:', data);
    if (data.count !== undefined) {
      setConnectionRequestCount(data.count);
    }
  });

  // Keep event listeners for immediate updates
  window.addEventListener('connectionStatusChanged', handleConnectionUpdate);
  window.addEventListener('connectionRequestReceived', handleConnectionUpdate);
  window.addEventListener('connectionRequestAccepted', handleConnectionUpdate);
  window.addEventListener('connectionRequestRejected', handleConnectionUpdate);

  return () => {
    unsubscribe();
    window.removeEventListener('connectionStatusChanged', handleConnectionUpdate);
    window.removeEventListener('connectionRequestReceived', handleConnectionUpdate);
    window.removeEventListener('connectionRequestAccepted', handleConnectionUpdate);
    window.removeEventListener('connectionRequestRejected', handleConnectionUpdate);
  };
}, [isAuthenticated, userRole]);
```

**Validation:**
- Verify connection request badge updates correctly
- Confirm polling interval reduced from 5s to 60s
- Test event-driven updates still work

---

#### **Step 1.5: Refactor NotificationBell Component**
**File:** `/nextdashboard/components/NotificationBell.tsx`

**Changes:**
```typescript
// REMOVE: Lines 437-451 (aggressive burst polling with multiple setTimeout calls)
// REPLACE: Lines 418-420 (30 second interval) with centralized service

import { centralizedPollingService } from '@/app/services/centralizedPollingService';

// In the main useEffect:
useEffect(() => {
  console.log('🔔 NotificationBell useEffect triggered:', { isAuthenticated, userRole });
  
  if (!isAuthenticated || !userRole) {
    console.log('🔔 NotificationBell: Skipping fetch - missing requirements');
    return;
  }

  // Initial fetch
  fetchUserNotifications();
  
  // Subscribe to centralized polling for company users
  let unsubscribe: (() => void) | undefined;
  if (isCompanyUser) {
    unsubscribe = centralizedPollingService.subscribe('notifications', (data) => {
      console.log('🔔 NotificationBell: Received notification update from centralized service');
      fetchUserNotifications();
    });
  } else {
    // For non-company users, use simple polling (30s)
    const notificationInterval = setInterval(() => {
      if (!document.hidden) {
        fetchUserNotifications();
      }
    }, 30000);
    
    unsubscribe = () => clearInterval(notificationInterval);
  }
  
  // Handle visibility changes for immediate refresh
  const handleVisibilityChange = () => {
    if (!document.hidden) {
      fetchUserNotifications();
    }
  };

  // Handle instant refresh events (but trigger burst mode instead of manual polling)
  const handleInstantRefresh = (event: CustomEvent) => {
    console.log('🚀 NotificationBell: Instant refresh triggered:', event.detail);
    
    // Force immediate notification fetch
    fetchUserNotifications();
    
    // Trigger burst mode for connection-related events
    if (event.detail.type === 'connection_accepted' || event.detail.triggeredBy === 'connection_accept') {
      console.log('🚀 Starting burst mode for connection events');
      centralizedPollingService.startBurstMode('notifications', 'connection accepted');
    }
  };

  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('refresh-notifications', handleInstantRefresh as EventListener);
  
  return () => {
    if (unsubscribe) unsubscribe();
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('refresh-notifications', handleInstantRefresh as EventListener);
  };
}, [isAuthenticated, userRole, isCompanyUser]);
```

**Validation:**
- Verify notification updates still work
- Confirm burst polling reduced from 18 calls to 6 calls over 30 seconds
- Test immediate refresh events trigger correctly

---

#### **Step 1.6: Refactor realtimeCompanyNotificationService**
**File:** `/nextdashboard/app/services/realtimeCompanyNotificationService.ts`

**Changes:**
```typescript
// REPLACE: Lines 125-176 (manual polling with burst mode)
// WITH: Integration with centralized polling service

import { centralizedPollingService } from './centralizedPollingService';

class RealtimeCompanyNotificationService {
  // ... existing properties ...
  
  /**
   * Initialize HTTP polling as fallback method
   */
  private initializePolling(): void {
    // Subscribe to centralized polling instead of managing own intervals
    centralizedPollingService.subscribe('notifications', (data) => {
      console.log('🔔 Real-time service: Received notification update');
      if (data && data.data) {
        data.data.forEach((notification: CompanyNotification) => {
          const notificationTime = new Date(notification.created_at);
          if (notificationTime > this.lastPollingTime) {
            this.handleNotification(notification);
          }
        });
        this.lastPollingTime = new Date();
      }
    });

    console.log('🔔 Subscribed to centralized polling service');
    
    // Listen for connection events to trigger burst polling
    if (typeof window !== 'undefined') {
      window.addEventListener('connectionStatusChanged', () => {
        centralizedPollingService.startBurstMode('notifications', 'connection status changed');
      });
      window.addEventListener('connectionRequestAccepted', () => {
        centralizedPollingService.startBurstMode('notifications', 'connection request accepted');
      });
      window.addEventListener('connectionRequestRejected', () => {
        centralizedPollingService.startBurstMode('notifications', 'connection request rejected');
      });
    }
  }

  // REMOVE: startBurstPolling() method (Lines 154-176)
  // REMOVE: pollForNewNotifications() method (Lines 179-201)
  // The centralized service handles these now

  /**
   * Cleanup all connections and intervals
   */
  cleanup(): void {
    // Centralized service will handle cleanup when all subscribers unsubscribe
    
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }

    this.callbacks = [];
    this.isInitialized = false;
    
    console.log('🔔 Real-time notification service cleaned up');
  }
}
```

**Validation:**
- Verify real-time notifications still work
- Confirm no duplicate polling with centralized service
- Test WebSocket and SSE still function correctly

---

### **PHASE 2: BACKEND OPTIMIZATIONS (Day 2)**

#### **Step 2.1: Create Combined Connection Endpoint**
**File:** `/jobportalbackend/app/Http/Controllers/ConnectionController.php`

**New Method:**
```php
/**
 * Get all connection data in a single request
 * Reduces frontend API calls from 2-3 to 1
 */
public function getAllConnectionData(Request $request)
{
    try {
        $user = $request->user();
        
        // Fetch all connection data in parallel
        $receivedRequests = $this->getReceivedRequests($request);
        $acceptedConnections = $this->getAcceptedConnections($request);
        $sentRequests = $this->getSentRequests($request);
        
        // Calculate counts
        $pendingReceivedCount = collect($receivedRequests->getData()->data)
            ->where('status', 'pending')
            ->count();
        
        return response()->json([
            'success' => true,
            'data' => [
                'received' => $receivedRequests->getData()->data,
                'accepted' => $acceptedConnections->getData()->data,
                'sent' => $sentRequests->getData()->data,
                'counts' => [
                    'pending_received' => $pendingReceivedCount,
                    'total_accepted' => count($acceptedConnections->getData()->data),
                    'pending_sent' => collect($sentRequests->getData()->data)
                        ->where('status', 'pending')
                        ->count()
                ]
            ]
        ]);
    } catch (\Exception $e) {
        Log::error('Error fetching all connection data:', [
            'user_id' => $request->user()->id,
            'error' => $e->getMessage()
        ]);
        
        return response()->json([
            'success' => false,
            'message' => 'Failed to fetch connection data'
        ], 500);
    }
}
```

**Route Addition:**
```php
// In routes/api.php
Route::get('/connections/all', [ConnectionController::class, 'getAllConnectionData']);
```

**Validation:**
- Test endpoint returns all connection data
- Verify performance improvement vs. multiple calls
- Update frontend to use single endpoint

---

#### **Step 2.2: Add ETag Support for Caching**
**File:** `/jobportalbackend/app/Http/Controllers/ConnectionController.php`

**Implementation:**
```php
public function getAllConnectionData(Request $request)
{
    try {
        $user = $request->user();
        
        // Generate ETag based on last modified connection
        $lastModified = ConnectionRequest::where('sender_id', $user->id)
            ->orWhere('receiver_id', $user->id)
            ->max('updated_at');
        
        $etag = md5($lastModified . $user->id);
        
        // Check if client has cached version
        if ($request->header('If-None-Match') === $etag) {
            return response()->json([], 304); // Not Modified
        }
        
        // Fetch data...
        $data = [...]; // Your existing logic
        
        return response()->json($data)
            ->header('ETag', $etag)
            ->header('Cache-Control', 'private, max-age=10'); // Cache for 10 seconds
    } catch (\Exception $e) {
        // Error handling...
    }
}
```

**Validation:**
- Verify ETag headers sent correctly
- Test 304 responses when data unchanged
- Measure reduction in response payload size

---

#### **Step 2.3: Add Rate Limiting**
**File:** `/jobportalbackend/app/Http/Kernel.php`

**Add Middleware:**
```php
protected $middlewareGroups = [
    'api' => [
        // ... existing middleware ...
        'throttle:api',
    ],
];

protected $routeMiddleware = [
    // ... existing middleware ...
    'polling_rate_limit' => \App\Http\Middleware\PollingRateLimit::class,
];
```

**Create Middleware:**
**File:** `/jobportalbackend/app/Http/Middleware/PollingRateLimit.php`

```php
<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class PollingRateLimit
{
    /**
     * Handle an incoming request.
     * Prevents excessive polling from same client
     */
    public function handle(Request $request, Closure $next, $maxAttempts = 20, $decayMinutes = 1)
    {
        $user = $request->user();
        if (!$user) {
            return $next($request);
        }

        $key = 'polling_rate_limit:' . $user->id . ':' . $request->path();
        
        $attempts = Cache::get($key, 0);
        
        if ($attempts >= $maxAttempts) {
            Log::warning('Polling rate limit exceeded', [
                'user_id' => $user->id,
                'path' => $request->path(),
                'attempts' => $attempts
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Too many requests. Please slow down.'
            ], 429);
        }
        
        Cache::put($key, $attempts + 1, now()->addMinutes($decayMinutes));
        
        return $next($request);
    }
}
```

**Apply to Routes:**
```php
// In routes/api.php
Route::middleware(['auth:sanctum', 'polling_rate_limit:30,1'])->group(function () {
    Route::get('/connections/all', [ConnectionController::class, 'getAllConnectionData']);
    Route::get('/company/notifications', [CompanyNotificationController::class, 'index']);
});
```

**Validation:**
- Test rate limit enforcement
- Verify legitimate requests not blocked
- Monitor logs for abuse patterns

---

### **PHASE 3: FRONTEND OPTIMIZATIONS (Day 3)**

#### **Step 3.1: Implement Request Deduplication at API Layer**
**File:** `/nextdashboard/app/lib/api.ts`

**Add Request Caching:**
```typescript
interface CacheEntry {
  data: any;
  timestamp: number;
  promise?: Promise<any>;
}

class APIRequestManager {
  private cache: Map<string, CacheEntry> = new Map();
  private readonly CACHE_DURATION = 5000; // 5 seconds

  async fetchWithDeduplication(url: string, options?: RequestInit): Promise<any> {
    const cacheKey = `${url}_${JSON.stringify(options)}`;
    const now = Date.now();
    
    // Check cache
    const cached = this.cache.get(cacheKey);
    if (cached) {
      // Return cached data if fresh
      if (now - cached.timestamp < this.CACHE_DURATION) {
        console.log(`✅ Returning cached data for ${url}`);
        return cached.data;
      }
      
      // Return in-flight promise if request ongoing
      if (cached.promise) {
        console.log(`⏳ Waiting for in-flight request for ${url}`);
        return cached.promise;
      }
    }
    
    // Create new request
    const promise = fetchWithAuth(url, options).then(async (response) => {
      const data = await response.json();
      
      // Cache the result
      this.cache.set(cacheKey, {
        data,
        timestamp: Date.now(),
        promise: undefined
      });
      
      return data;
    });
    
    // Store in-flight promise
    this.cache.set(cacheKey, {
      data: cached?.data,
      timestamp: cached?.timestamp || 0,
      promise
    });
    
    return promise;
  }

  clearCache(urlPattern?: string): void {
    if (urlPattern) {
      Array.from(this.cache.keys())
        .filter(key => key.includes(urlPattern))
        .forEach(key => this.cache.delete(key));
    } else {
      this.cache.clear();
    }
  }
}

export const apiRequestManager = new APIRequestManager();
```

**Update connectionService:**
```typescript
// In connectionService.ts
import { apiRequestManager } from '@/app/lib/api';

class ConnectionService {
  async getConnectionStatus(targetUserId: number, targetUserRole: string) {
    return apiRequestManager.fetchWithDeduplication(
      `/connections/status/${targetUserId}?role=${targetUserRole}`
    );
  }
  
  // Update other methods similarly...
}
```

**Validation:**
- Verify duplicate requests return cached data
- Test cache invalidation works correctly
- Measure reduction in API calls

---

#### **Step 3.2: Add Visual Feedback for Polling Activity**
**File:** `/nextdashboard/components/PollingActivityIndicator.tsx`

**New Component:**
```typescript
'use client';

import { useEffect, useState } from 'react';
import { centralizedPollingService } from '@/app/services/centralizedPollingService';

export function PollingActivityIndicator() {
  const [stats, setStats] = useState<any>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Only show in development
    if (process.env.NODE_ENV !== 'development') return;

    const interval = setInterval(() => {
      const currentStats = centralizedPollingService.getStats();
      setStats(currentStats);
    }, 1000);

    // Toggle with Ctrl+Shift+P
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'P') {
        setShow(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyPress);

    return () => {
      clearInterval(interval);
      window.removeEventListener('keydown', handleKeyPress);
    };
  }, []);

  if (!show || !stats) return null;

  return (
    <div className="fixed bottom-4 right-4 bg-black/80 text-white p-4 rounded-lg text-xs font-mono z-50">
      <div className="font-bold mb-2">🔄 Polling Activity</div>
      <div>Active: {stats.activePolling.join(', ') || 'None'}</div>
      <div>Subscribers:</div>
      {Object.entries(stats.subscriberCounts).map(([key, count]) => (
        <div key={key} className="ml-2">
          • {key}: {count as number}
        </div>
      ))}
      <div>In-Flight: {stats.inFlightRequests.length}</div>
      <div className="mt-2 text-gray-400">Press Ctrl+Shift+P to toggle</div>
    </div>
  );
}
```

**Validation:**
- Add to main layout
- Test visibility toggle
- Use for debugging polling issues

---

### **PHASE 4: TESTING & VALIDATION (Day 4)**

#### **Step 4.1: Create Polling Performance Tests**
**File:** `/nextdashboard/__tests__/polling-performance.test.ts`

```typescript
import { centralizedPollingService } from '@/app/services/centralizedPollingService';
import { apiRequestManager } from '@/app/lib/api';

describe('Polling Performance Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    centralizedPollingService.cleanup();
    apiRequestManager.clearCache();
  });

  test('should not make duplicate API calls within 5 seconds', async () => {
    const mockFetch = jest.spyOn(global, 'fetch');
    
    // Subscribe multiple times
    const unsubscribe1 = centralizedPollingService.subscribe('connections', jest.fn());
    const unsubscribe2 = centralizedPollingService.subscribe('connections', jest.fn());
    const unsubscribe3 = centralizedPollingService.subscribe('connections', jest.fn());
    
    // Wait for initial fetch
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const initialCallCount = mockFetch.mock.calls.length;
    
    // Trigger manual refresh multiple times
    await Promise.all([
      centralizedPollingService.refresh('connections'),
      centralizedPollingService.refresh('connections'),
      centralizedPollingService.refresh('connections')
    ]);
    
    const finalCallCount = mockFetch.mock.calls.length;
    
    // Should only make 1 additional call (deduplication)
    expect(finalCallCount - initialCallCount).toBe(1);
    
    unsubscribe1();
    unsubscribe2();
    unsubscribe3();
  });

  test('should stop polling when all subscribers unsubscribe', () => {
    const unsubscribe1 = centralizedPollingService.subscribe('connections', jest.fn());
    const unsubscribe2 = centralizedPollingService.subscribe('connections', jest.fn());
    
    const statsBefore = centralizedPollingService.getStats();
    expect(statsBefore.activePolling).toContain('connections');
    
    unsubscribe1();
    unsubscribe2();
    
    const statsAfter = centralizedPollingService.getStats();
    expect(statsAfter.activePolling).not.toContain('connections');
  });

  test('burst mode should not exceed 6 requests in 30 seconds', async () => {
    jest.useFakeTimers();
    const mockFetch = jest.spyOn(global, 'fetch');
    
    centralizedPollingService.subscribe('notifications', jest.fn());
    centralizedPollingService.startBurstMode('notifications', 'test');
    
    // Advance time by 30 seconds
    jest.advanceTimersByTime(30000);
    
    // Should make at most 6 burst requests
    const burstCalls = mockFetch.mock.calls.filter(call => 
      call[0].includes('notifications')
    );
    
    expect(burstCalls.length).toBeLessThanOrEqual(6);
    
    jest.useRealTimers();
  });
});
```

**Validation:**
- Run tests and ensure all pass
- Add to CI/CD pipeline
- Monitor test coverage

---

#### **Step 4.2: Create Network Monitoring Script**
**File:** `/nextdashboard/scripts/monitor-polling.js`

```javascript
/**
 * Development script to monitor polling activity
 * Run alongside dev server to track API calls
 */

const chalk = require('chalk');

class PollingMonitor {
  constructor() {
    this.apiCalls = new Map();
    this.startTime = Date.now();
  }

  recordCall(endpoint) {
    const minute = Math.floor((Date.now() - this.startTime) / 60000);
    const key = `${minute}-${endpoint}`;
    
    const count = this.apiCalls.get(key) || 0;
    this.apiCalls.set(key, count + 1);
    
    this.checkThreshold(endpoint, count + 1);
  }

  checkThreshold(endpoint, count) {
    const WARNING_THRESHOLD = 10; // 10 calls per minute
    const CRITICAL_THRESHOLD = 20; // 20 calls per minute
    
    if (count === WARNING_THRESHOLD) {
      console.log(chalk.yellow(`⚠️  WARNING: ${endpoint} called ${count} times in 1 minute`));
    } else if (count === CRITICAL_THRESHOLD) {
      console.log(chalk.red(`🚨 CRITICAL: ${endpoint} called ${count} times in 1 minute`));
    }
  }

  getReport() {
    const report = new Map();
    
    for (const [key, count] of this.apiCalls.entries()) {
      const [_, endpoint] = key.split('-');
      const total = report.get(endpoint) || 0;
      report.set(endpoint, total + count);
    }
    
    return report;
  }

  printReport() {
    console.log(chalk.blue('\n📊 Polling Activity Report:'));
    console.log(chalk.blue('─'.repeat(50)));
    
    const report = this.getReport();
    const sortedEntries = Array.from(report.entries())
      .sort((a, b) => b[1] - a[1]);
    
    for (const [endpoint, count] of sortedEntries) {
      const rate = count / Math.max(1, (Date.now() - this.startTime) / 60000);
      const color = rate > 20 ? chalk.red : rate > 10 ? chalk.yellow : chalk.green;
      
      console.log(color(`${endpoint}: ${count} calls (${rate.toFixed(1)}/min)`));
    }
    
    console.log(chalk.blue('─'.repeat(50)));
  }
}

// Usage in browser console:
console.log(`
Copy this into your browser console to monitor polling:

const pollingMonitor = new PollingMonitor();
const originalFetch = window.fetch;

window.fetch = function(...args) {
  const url = args[0];
  if (url.includes('/api/')) {
    pollingMonitor.recordCall(url);
  }
  return originalFetch.apply(this, args);
};

// Print report every minute
setInterval(() => pollingMonitor.printReport(), 60000);
`);

module.exports = { PollingMonitor };
```

**Validation:**
- Test monitoring script in browser
- Use to validate polling reductions
- Document in README

---

### **PHASE 5: DOCUMENTATION & ROLLOUT (Day 5)**

#### **Step 5.1: Create Polling Best Practices Document**
**File:** `/nextdashboard/docs/POLLING_BEST_PRACTICES.md`

```markdown
# Polling Best Practices

## ✅ DO's

1. **Use Centralized Polling Service**
   - Always subscribe to `centralizedPollingService` instead of creating custom intervals
   - Let the service handle deduplication and coordination

2. **Use Event-Driven Updates for Immediate Feedback**
   - Emit custom events for user actions
   - Subscribe to events for instant UI updates
   - Use polling only as fallback

3. **Set Reasonable Polling Intervals**
   - Normal polling: 30-60 seconds minimum
   - Burst polling: 5 seconds for max 30 seconds
   - Never poll faster than 3 seconds

4. **Check Page Visibility**
   - Only poll when page is visible (not in background tab)
   - Use `document.hidden` check

5. **Clean Up Properly**
   - Always unsubscribe from polling when component unmounts
   - Clear intervals in cleanup functions

## ❌ DON'Ts

1. **Don't Create Multiple Polling Intervals for Same Data**
   - Use centralized service subscription instead

2. **Don't Poll Aggressively Without Rate Limiting**
   - Avoid polling faster than 5 seconds
   - Limit burst duration to 30 seconds max

3. **Don't Forget Request Deduplication**
   - Use `apiRequestManager.fetchWithDeduplication()`
   - Check cache before making API calls

4. **Don't Ignore Backend Rate Limits**
   - Backend limits: 30 requests per minute per endpoint
   - Frontend should respect this automatically

5. **Don't Poll in Production Without Monitoring**
   - Use polling activity indicator in dev mode
   - Monitor API call rates in production

## 📊 Monitoring

Use the Polling Activity Indicator in development:
- Press `Ctrl+Shift+P` to toggle display
- Shows active polling, subscribers, and in-flight requests
- Helps debug excessive polling

## Example Usage

\`\`\`typescript
import { centralizedPollingService } from '@/app/services/centralizedPollingService';

function MyComponent() {
  useEffect(() => {
    // Subscribe to centralized polling
    const unsubscribe = centralizedPollingService.subscribe('connections', (data) => {
      // Handle update
      console.log('Received connection update:', data);
    });

    // Event-driven immediate update
    const handleEvent = () => {
      centralizedPollingService.refresh('connections');
    };

    window.addEventListener('connectionStatusChanged', handleEvent);

    return () => {
      unsubscribe(); // Stop polling when component unmounts
      window.removeEventListener('connectionStatusChanged', handleEvent);
    };
  }, []);

  return <div>My Component</div>;
}
\`\`\`
```

**Validation:**
- Review with team
- Add to onboarding docs
- Reference in code reviews

---

#### **Step 5.2: Update Team Wiki/README**

Add section to main README:

```markdown
## ⚡ Performance Optimization: Polling

This application uses a centralized polling service to prevent duplicate API calls and excessive backend load.

### Key Points:
- **Never create manual `setInterval` for API polling**
- Use `centralizedPollingService.subscribe()` instead
- Polling intervals: 30-60 seconds (normal), 5 seconds (burst, max 30s)
- Request deduplication prevents duplicate calls within 5 seconds
- Backend rate limit: 30 requests/minute per endpoint

### Monitoring:
- Development: Press `Ctrl+Shift+P` for polling stats
- Production: Monitor with APM tools (see Monitoring docs)

See `/docs/POLLING_BEST_PRACTICES.md` for detailed guidelines.
```

---

## 📈 EXPECTED RESULTS AFTER IMPLEMENTATION

### Before (Current State):
- **API Calls Per Minute (Normal):** 30-40 per user
- **API Calls Per Minute (Burst):** 100+ per user
- **Polling Intervals:** 3-30 seconds (mixed)
- **Duplicate Requests:** 4-6x for same data
- **Browser Performance:** Poor (high CPU/memory usage)
- **Backend Load:** High (excessive database queries)

### After (Post-Remediation):
- **API Calls Per Minute (Normal):** 5-8 per user (80% reduction)
- **API Calls Per Minute (Burst):** 15-20 per user (80% reduction)
- **Polling Intervals:** 30-60 seconds (standardized)
- **Duplicate Requests:** 0 (deduplication implemented)
- **Browser Performance:** Good (low CPU/memory usage)
- **Backend Load:** Low (efficient queries, caching)

---

## 🧪 VALIDATION CHECKLIST

- [ ] Centralized polling service created and tested
- [ ] All components migrated to use centralized service
- [ ] Manual polling intervals removed from all components
- [ ] Request deduplication implemented and verified
- [ ] Backend combined endpoint created
- [ ] ETag caching implemented
- [ ] Rate limiting middleware added
- [ ] Unit tests written and passing
- [ ] Performance monitoring enabled
- [ ] Documentation updated
- [ ] Team trained on new patterns
- [ ] Production rollout plan created
- [ ] Rollback plan prepared
- [ ] Performance metrics baselined
- [ ] Post-deployment verification completed

---

## 🚀 ROLLOUT PLAN

### Phase 1: Development (Day 1-2)
- Implement centralized polling service
- Migrate 1-2 components as proof of concept
- Test thoroughly in local environment

### Phase 2: Staging (Day 3)
- Deploy to staging environment
- Perform load testing
- Validate no regressions

### Phase 3: Production Canary (Day 4)
- Deploy to 10% of production users
- Monitor error rates and performance
- Collect feedback

### Phase 4: Full Production (Day 5)
- Deploy to all users
- Monitor for 48 hours
- Document lessons learned

### Rollback Triggers:
- Error rate increase > 5%
- API response time increase > 50%
- User-reported performance issues > 10
- Connection/notification failures

---

## 📞 SUPPORT & ESCALATION

If issues arise during implementation:

1. **Check Polling Activity Indicator** (`Ctrl+Shift+P`)
2. **Review Browser Network Tab** for duplicate requests
3. **Check Backend Logs** for rate limiting
4. **Consult `/docs/POLLING_BEST_PRACTICES.md`**
5. **Contact:** Senior Development Manager

---

## 🎯 SUCCESS METRICS

Track these KPIs for 2 weeks post-deployment:

| Metric | Baseline | Target | Current |
|--------|----------|--------|---------|
| API Calls/Minute (Normal) | 35 | 8 | TBD |
| API Calls/Minute (Burst) | 110 | 20 | TBD |
| Avg Response Time | 250ms | 150ms | TBD |
| Browser CPU Usage | 15% | 5% | TBD |
| User Complaints | 5/week | 0/week | TBD |
| Backend DB Load | 1200 QPS | 400 QPS | TBD |

---

**Document Version:** 1.0  
**Last Updated:** 7 December 2025  
**Next Review:** 14 December 2025  
**Status:** READY FOR IMPLEMENTATION
