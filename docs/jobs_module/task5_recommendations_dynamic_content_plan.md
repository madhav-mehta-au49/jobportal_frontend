# Task 5: Improve Recommendations & Dynamic Content

## Scope
Replace mock data with live, contextual content.

## Identified Issues
1. **Similar Jobs**: Displays random jobs instead of matching description/skills.
   - **Bug Location**: `app/user/jobs/[jobId]/[jobSlug]/page.tsx` (at the end of the job detail page)
2. **Trending Skills**: Displays mock data.
   - **Bug Location**: `app/user/components/jobs/sideCards.tsx` (component used in `app/user/jobs/page.tsx`)

## Plan

### Validation
- Verify backend routes and controllers for fetching dynamic content.
- Check database migrations for tables related to recommendations and dynamic content.
- Ensure frontend components handle API responses correctly.

### Fix Dynamic Content
- **Frontend**:
  - Locate components responsible for rendering Similar Jobs and Trending Skills.
    - Similar Jobs: `app/user/jobs/[jobId]/[jobSlug]/page.tsx`
    - Trending Skills: `app/user/components/jobs/sideCards.tsx`
  - Replace mock data with API calls to fetch live data.
  - Use the `JobService` class or create new services for fetching dynamic content.

- **Backend**:
  - Verify or create controller methods for fetching recommendations and dynamic content.
  - Ensure routes in `api.php` return relevant data.
  - Create migrations for any missing tables (e.g., `similar_jobs`, `skills`).

### Trending Skills Requirements
- **Admin Panel Management**:
  - Trending Skills should be manageable from the admin panel.
  - Add a boolean `status` column (active/inactive) in the `skills` table.
  - Only **active** skills should be returned to users.
- **Location & Design Evaluation**:
  - Check if the current location of the trending skills component (`sideCards.tsx`) is **eye-catching** and easily noticeable.
  - If **not easily visible to candidates**, consider moving it to a more prominent location on the page.
  - If needed, **redesign** the Trending Skills section to improve visibility and engagement (e.g., larger font, card-style layout, animations, icons, or positioning at the top/middle of the page).

### Testing
- Test the functionality of all dynamic content sections.
- Validate database entries for recommendations and dynamic content.
- Use Playwright or Cypress for automated testing.

### Suggestions
- Add caching mechanisms to reduce API load for frequently accessed data.
- Provide user feedback (e.g., loading indicators) while fetching data.

### Backend Implementation Suggestions
- **Controller Methods**:
  - Add methods in `JobListingController.php` for fetching Similar Jobs and Trending Skills.
  - Trending Skills controller should filter out inactive skills.

- **Routes**:
  - Add the following routes in `api.php`:
    - `/similar-jobs` → Fetch jobs matching description/skills.
    - `/trending-skills` → Fetch only active skills trending in the industry.

- **Database Migrations**:
  - `similar_jobs` → Store job recommendations.
  - `skills` → Add `status` column (boolean) to mark skills as active or inactive.

### Needed Files
#### Frontend
- **Components**:
  - Create or update components for rendering Similar Jobs and Trending Skills.
  - Ensure components handle API responses and display data dynamically.
  - **File Paths**:
    - Similar Jobs: `app/user/jobs/[jobId]/[jobSlug]/page.tsx`
    - Trending Skills: `app/user/components/jobs/sideCards.tsx` (used in `app/user/jobs/page.tsx`)

- **Services**:
  - Extend `JobService.ts` or create new services for fetching dynamic content.

#### Backend
- **Controllers**:
  - Add methods in `JobListingController.php` for recommendations.
  - Ensure filtering logic for active trending skills.

- **Routes**:
  - Add endpoints in `api.php` for fetching dynamic content.

### Detailed Suggestions
- **Caching**:
  - Implement caching mechanisms (e.g., Redis) to reduce API load for frequently accessed data.

- **Error Handling**:
  - Add proper error handling in both frontend and backend to manage API failures gracefully.

- **Testing**:
  - Use Playwright or Cypress for automated testing of dynamic content.
  - Validate database entries for recommendations and dynamic content.

- **User Feedback**:
  - Provide loading indicators while fetching data.
  - Display error messages if data fetching fails.
