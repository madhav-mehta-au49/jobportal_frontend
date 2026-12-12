/**
 * Employer Message Generator Utility
 * Generates personalized connection request messages for employers/companies connecting to candidates
 */

interface CompanyProfile {
  company?: {
    id?: number;
    name?: string;
    description?: string;
    industry?: string;
    size?: string;
    headquarters?: string;
    founded?: string | number;
    website?: string;
  };
  user?: {
    name?: string;
  };
}

interface EmployerProfile {
  name?: string;
  job_title?: string;
  department?: string;
  company?: {
    name?: string;
    industry?: string;
  };
  bio?: string;
  experience_years?: number;
}

/**
 * Fetch current user's company profile from the API
 */
async function getCurrentUserCompany(): Promise<CompanyProfile> {
  try {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
    const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
    
    if (!isAuthenticated) {
      throw new Error('User not authenticated');
    }
    
    const response = await fetch(`${API_URL}/companies/me`, {
      credentials: 'include',
      headers: { 
        'Accept': 'application/json'
      }
    });
    
    if (!response.ok) {
      throw new Error(`Failed to fetch company profile: ${response.status}`);
    }
    
    const data = await response.json();
    console.log('Company profile data:', data);
    
    if (data.status !== 'success' || !data.data) {
      throw new Error('No company profile found');
    }
    
    return data.data;
  } catch (error) {
    console.error('Error fetching company profile:', error);
    throw error;
  }
}

/**
 * Generate a personalized connection message for an employer/company reaching out to a candidate
 */
export async function generateEmployerProfileBasedMessage(): Promise<string> {
  try {
    const profileData = await getCurrentUserCompany();
    
    console.log('Employer profile data:', profileData);
    
    // Extract company and user information with fallbacks
    const company = profileData.company;
    const userName = profileData.user?.name || 'Hiring Manager';
    const companyName = company?.name || 'Our Company';
    const industry = company?.industry || '';
    const companySize = company?.size || '';
    const website = company?.website || '';
    
    console.log('Extracted data:', { userName, companyName, industry, companySize });

    // Generate the professional HR-style message with placeholders
    let message = `Hello,
This is [${userName}] from [${companyName}]. We're currently looking for [skilled Java Developers] to join our team. Are you looking for a new opportunity or considering a job change? I'd love to discuss how your expertise could fit with our organization.
Regards,
[${userName}]`;

    console.log('Generated employer message:', message);

    return message;
  } catch (error) {
    console.error('Error generating employer profile-based message:', error);
    
    // Fallback message if company data is unavailable
    return `Hello,
This is [HR Team] from [Our Company]. We're currently looking for [skilled Java Developers] to join our team. Are you looking for a new opportunity or considering a job change? I'd love to discuss how your expertise could fit with our organization.
Regards,
[HR Team]`;
  }
}
