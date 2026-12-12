/**
 * Candidate ID Fix Utility
 * 
 * This utility ensures that the current user's candidate ID is properly stored
 * in localStorage for use across the application. This is particularly important
 * for features that require candidate-specific operations like saved jobs,
 * job applications, etc.
 */

import { API_BASE, API_ENDPOINTS } from '@/config/api';

/**
 * Fetches the current user's candidate profile and stores the candidate ID
 * in localStorage if it doesn't already exist or needs to be refreshed.
 * 
 * This function is called to ensure the candidate ID is available for
 * candidate-specific API calls throughout the application.
 */
export const setCandidateIdForCurrentUser = async (): Promise<void> => {
  try {
    // Skip if running on server side
    if (typeof window === 'undefined') {
      return;
    }

    // Check if candidate ID is already stored and valid
    const existingCandidateId = localStorage.getItem('candidateId');
    
    // Always try to refresh from API to ensure we have the latest data
    console.log('🔍 Fetching current user candidate profile...');
    
    const response = await fetch(`${API_BASE}${API_ENDPOINTS.CANDIDATES.ME}`, {
      method: 'GET',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });

    if (response.ok) {
      const data: any = await response.json();
      
      // Try different response formats
      let candidateId: string | null = null;
      
      if (data?.candidate?.id) {
        candidateId = data.candidate.id.toString();
      } else if (data?.data?.id) {
        candidateId = data.data.id.toString();
      } else if (data?.id) {
        candidateId = data.id.toString();
      }

      if (candidateId) {
        localStorage.setItem('candidateId', candidateId);
        console.log(`✅ Candidate ID set in localStorage: ${candidateId}`);
      } else {
        console.log('⚠️ No candidate ID found in API response');
      }
    } else if (response.status === 401) {
      console.log('⚠️ Authentication failed for candidate profile - user may need to re-login');
      
      // If we get 401, don't try to keep existing candidate ID as it's likely stale
      // Let the application handle the authentication state properly
    } else {
      console.log(`⚠️ Failed to fetch candidate profile: ${response.status}`);
      
      // If API call fails but we have an existing candidate ID, keep it
      if (existingCandidateId) {
        console.log(`🔄 Keeping existing candidate ID: ${existingCandidateId}`);
      }
    }
  } catch (error) {
    console.error('❌ Error in setCandidateIdForCurrentUser:', error);
    
    // If there's an error but we have an existing candidate ID, keep it
    const existingCandidateId = localStorage.getItem('candidateId');
    if (existingCandidateId) {
      console.log(`🔄 Keeping existing candidate ID due to error: ${existingCandidateId}`);
    }
  }
};

/**
 * Gets the candidate ID from localStorage
 * Falls back to userId if candidateId is not available
 */
export const getCandidateId = (): string | null => {
  if (typeof window === 'undefined') {
    return null;
  }
  
  return localStorage.getItem('candidateId') || localStorage.getItem('userId');
};

/**
 * Clears the candidate ID from localStorage
 * Useful when user logs out or switches roles
 */
export const clearCandidateId = (): void => {
  if (typeof window === 'undefined') {
    return;
  }
  
  localStorage.removeItem('candidateId');
  console.log('🗑️ Candidate ID cleared from localStorage');
};
