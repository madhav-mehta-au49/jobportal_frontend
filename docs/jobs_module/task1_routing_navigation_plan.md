# Task 1: Fix Routing & Navigation Issues

## Scope
Ensure all links and buttons correctly navigate to their respective pages.

## Identified Issues
1. **Apply Now button on job card** → leads to 404.
2. **View Job in Featured Jobs section** → leads to 404.
3. **Learn More in Upcoming Events** → hardcoded, not redirecting.
4. **Read Article in Career Resources** → hardcoded, not redirecting.

## Plan

### Admin Panel
- The admin panel already exists in the `/app/admin` folder.
- We need to extend it to manage upcoming events and career resources.

### Validation
- Verify the routes and endpoints for each navigation action.
- Check if the corresponding pages exist and are accessible.

### Fix Apply Now button
- **Frontend**:
  - Update the `router.push` method to use the correct route format: `/user/jobs/{jobId}/{jobSlug}`.
  - Ensure the `jobSlug` is generated using a utility function for SEO-friendly URLs.
- **Backend**:
  - Verify the route `/jobs/{jobId}/{jobSlug}` exists in `routes/web.php` and points to the correct controller method.
  - Ensure backend migrations align with frontend requirements for fields like `jobSlug`.

### Fix View Job in Featured Jobs section
- **Frontend**:
  - Locate the `SideCards.tsx` component in `/app/user/components/jobs/SideCards.tsx`.
  - Update the Link component to point to `/user/jobs/{jobId}/{jobSlug}`.
- **Backend**:
  - Ensure the `/jobs/{jobId}/{jobSlug}` endpoint in `routes/api.php` returns the correct job details.
  - Verify that hooks and services are correctly integrated into components responsible for navigation actions.

### Fix Learn More in Upcoming Events
- **Frontend**:
  - Locate the `SideCards.tsx` component in `/app/user/components/jobs/SideCards.tsx`.
  - Replace hardcoded links with dynamic routes based on event data.
  - Use a utility function to generate the route dynamically.
- **Backend**:
  - Add interface to the existing admin panel (found in `/app/admin`) to manage upcoming events.
  - Ensure the corresponding API endpoint exists and returns event details.
  - Implement CRUD operations for events management.

### Fix Read Article in Career Resources
- **Frontend**:
  - Locate the Career Resources section in the `SideCards.tsx` component.
  - Replace hardcoded links with dynamic routes based on article data.
  - Ensure the route format is `/resources/articles/{articleId}/{articleSlug}`.
- **Backend**:
  - Add interface to the existing admin panel (found in `/app/admin`) to manage career resources.
  - Implement CRUD operations for career resources management.
  - Verify the `/resources/articles/{articleId}/{articleSlug}` endpoint exists and returns article details.

### Testing
- Test all navigation actions to ensure they lead to the correct pages.
- Validate that no 404 errors occur.
- Use Playwright or Cypress for automated testing of navigation flows.

### Best Practices
- Use constants or utility functions for route definitions to avoid hardcoding.
- Ensure routes are SEO-friendly and descriptive.
- Add error handling for cases where the route or data is unavailable.

### Backend Models and Migrations
- **Migrations**:
  - `/backend/database/migrations/2025_06_03_073555_update_job_listings_table_with_missing_fields.php`: Updates job listings table to include fields like `is_remote_friendly`, `job_type`, `currency`, `location_type`, `required_skills`, and `preferred_skills`. Ensure these fields are utilized in routing logic.

### Frontend Hooks
- **Hooks**:
  - `/hooks/useJobs.ts`: Provides `useJobSearch` hook for fetching job listings and managing search filters. Ensure this hook is used for dynamic job navigation.

### Frontend Services
- **Services**:
  - `/app/services/jobs/jobService.ts`: Contains methods like `getJobs` and `searchJobs` for interacting with job-related APIs. Validate that these methods are used for fetching job details dynamically.
