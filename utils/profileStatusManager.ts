// Profile Status Manager - Global utility for managing candidate profile state
// Add this to a utility file or include inline

class ProfileStatusManager {
  private static instance: ProfileStatusManager;
  private profileExists: boolean = false;
  private profileData: any = null;
  private listeners: Array<(status: boolean, data: any) => void> = [];

  static getInstance(): ProfileStatusManager {
    if (!ProfileStatusManager.instance) {
      ProfileStatusManager.instance = new ProfileStatusManager();
    }
    return ProfileStatusManager.instance;
  }

  // Initialize from localStorage
  init() {
    const savedExists = localStorage.getItem('candidateProfileExists') === 'true';
    const savedData = localStorage.getItem('candidateProfileData');
    
    this.profileExists = savedExists;
    if (savedData) {
      try {
        this.profileData = JSON.parse(savedData);
      } catch (error) {
        console.error('Error parsing saved profile data:', error);
        this.profileData = null;
      }
    }
    
    console.log('📊 ProfileStatusManager initialized:', { exists: this.profileExists, hasData: !!this.profileData });
  }

  // Update profile status
  updateProfileStatus(exists: boolean, data: any = null) {
    this.profileExists = exists;
    this.profileData = data;
    
    // Update localStorage
    localStorage.setItem('candidateProfileExists', exists.toString());
    if (data) {
      localStorage.setItem('candidateProfileData', JSON.stringify(data));
    } else {
      localStorage.removeItem('candidateProfileData');
    }
    
    // Notify all listeners
    this.listeners.forEach(listener => listener(exists, data));
    
    console.log('🔄 Profile status updated:', { exists, hasData: !!data });
  }

  // Subscribe to profile status changes
  subscribe(callback: (exists: boolean, data: any) => void) {
    this.listeners.push(callback);
    
    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(callback);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  // Get current status
  getStatus() {
    return {
      exists: this.profileExists,
      data: this.profileData
    };
  }

  // Force refresh from API
  async refreshFromAPI() {
    try {
      // Import the API function dynamically
      const { getCurrentUserCandidateProfile } = await import('@/app/services/candidate/candidateApi');
      const response = await getCurrentUserCandidateProfile();
      
      if (response && response.candidate) {
        this.updateProfileStatus(true, response.candidate);
      } else {
        this.updateProfileStatus(false, null);
      }
    } catch (error) {
      console.error('Error refreshing profile from API:', error);
      this.updateProfileStatus(false, null);
    }
  }
}

// Export singleton instance
export const profileStatusManager = ProfileStatusManager.getInstance();

// Initialize on import
if (typeof window !== 'undefined') {
  profileStatusManager.init();
}

// Add to window for debugging
if (typeof window !== 'undefined') {
  (window as any).profileStatusManager = profileStatusManager;
}
