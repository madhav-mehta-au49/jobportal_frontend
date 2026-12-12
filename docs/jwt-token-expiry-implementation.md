# Laravel Sanctum Token Expiry Management Implementation

## Overview

This document describes the implementation of Laravel Sanctum token expiry management with a 2-hour session timeout. When a user logs in, their Sanctum token is valid for 2 hours. After that time, the user is automatically logged out and redirected to the login page.

**Note:** This implementation uses Laravel Sanctum tokens (database-stored tokens), not JWT tokens. The expiry is enforced server-side through Laravel's token expiration mechanism.

## Implementation Summary

### Backend Changes

1. **Sanctum Configuration** (`/backend/config/sanctum.php`)
   - Updated token expiration from 1440 minutes (24 hours) to 120 minutes (2 hours)
   - Added environment variable support for `SANCTUM_TOKEN_EXPIRATION`

2. **Environment Configuration** (`/backend/.env`)
   - Added `SANCTUM_TOKEN_EXPIRATION=120` to set 2-hour expiry

### Frontend Changes

#### 1. Sanctum Token Expiry Service (`/services/auth/jwt.ts`)
Enhanced token management utilities:
- `isTokenPresent()` - Checks if a token exists in localStorage
- Server-side expiry enforcement through Laravel Sanctum configuration
- Graceful fallback for token validation

#### 2. Sanctum Auth Provider (`/app/components/JWTAuthProvider.tsx`)
Simplified root-level component that:
- Handles cross-tab logout synchronization  
- Monitors localStorage for token removal
- Integrates with the toast notification system

#### 3. Updated API Services
All services enhanced with better error handling for expired tokens:

**Core API Utility** (`/app/lib/api.ts`)
- Enhanced with JWT expiry checking
- Automatic token removal and logout on expiry
- Improved error handling for expired tokens

**Job Services:**
- `/app/services/jobs/jobService.ts`
- `/app/services/jobs/jobApplicationService.ts`
- `/app/services/jobs/interviewService.ts`
- `/app/services/jobs/jobCategoryService.ts`

**Component Services:**
- `/app/user/components/jobs/RequestToFeatureButton.tsx`
- `/app/companies/create/page.tsx`
- `/app/companies/components/dashboard/CompanyJobList.tsx`

Each service now:
- Validates token before making API requests
- Handles token expiry gracefully
- Redirects to login when token is expired
- Logs expiry events for debugging

### Integration Points

1. **Root Layout Integration**
   - `JWTAuthProvider` is included in the main providers
   - Monitors all authenticated routes automatically

2. **Multi-Tab Support**
   - Uses browser storage events to sync logout across tabs
   - When token is removed in one tab, all other tabs refresh

3. **User Experience**
   - Server-side expiry enforcement (2 hours)
   - Automatic logout on 401 responses with informative message
   - Seamless redirect to login page
   - Session data is completely cleared on expiry

## Security Features

### Token Validation
- Client-side token expiry checking before each API request
- Server-side validation continues to be the source of truth
- No sensitive operations rely solely on client-side validation

### Automatic Cleanup
- Expired tokens are automatically removed from localStorage
- User authentication state is cleared completely
- All cached user data is removed on logout

### Cross-Tab Security
- Logout in one tab logs out all tabs
- Storage event synchronization prevents stale sessions

## User Flow

1. **Login**: User receives Sanctum token valid for 2 hours
2. **Active Session**: Token validity enforced server-side
3. **API Requests**: 401 responses handled gracefully for expired tokens
4. **Expiry**: When token expires, user gets 401 response and is logged out
5. **Redirect**: User is redirected to login page with explanation message
6. **Re-authentication**: User must log in again to continue

## Configuration Options

### Backend Configuration
```env
# Set token expiry time in minutes (120 = 2 hours)
SANCTUM_TOKEN_EXPIRATION=120
```

### Frontend Configuration
The `useJWTExpiry` hook accepts options:
```typescript
{
  warningTimeMs: 5 * 60 * 1000,  // Show warning 5 minutes before expiry
  checkIntervalMs: 30 * 1000,    // Check every 30 seconds
  onExpiry: () => void,          // Custom expiry callback
  onWarning: (timeRemaining) => void  // Custom warning callback
}
```

## Benefits

1. **Enhanced Security**: 2-hour session timeout reduces risk of unauthorized access
2. **Better UX**: Users get warning before logout and clear messaging
3. **Consistency**: All API services handle token expiry uniformly
4. **Reliability**: Multi-tab synchronization prevents confusion
5. **Maintainability**: Centralized token management logic

## Testing Recommendations

1. **Token Expiry Testing**:
   - Reduce token expiry to 1-2 minutes for testing
   - Verify warning appears at correct time
   - Confirm automatic logout works

2. **Multi-Tab Testing**:
   - Open multiple tabs
   - Logout in one tab
   - Verify all tabs handle logout correctly

3. **API Error Testing**:
   - Test with expired tokens
   - Verify proper error handling and redirects

## Monitoring and Debugging

- Console logs are added for token expiry events
- Each service logs when it detects expired tokens
- Toast notifications provide user feedback
- Error boundaries should catch any related issues

This implementation provides a robust, secure, and user-friendly JWT token expiry management system that automatically enforces the 2-hour session timeout while maintaining a good user experience.
