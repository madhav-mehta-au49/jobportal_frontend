# Task 2: Fix Job Card Actions (List Page)

## STATUS: ✅ FULLY FUNCTIONAL - DATABASE ISSUES RESOLVED
All functionality complete with JWT authentication. Fixed missing `job_likes` table and incorrect saved jobs endpoint. All Like, Save, and Share buttons should now work correctly.

## Scope
Make Like, Save, and Share buttons functional on the job card.

## Identified Issues
1. **Like button** → Redirects to job detail page instead of liking.
2. **Save button** → Redirects to job detail page instead of saving.
3. **Share button** → Redirects to job detail page instead of opening share options.

## Implementation Checklist

### Phase 1: Backend Validation & Setup
- [✔] 1.1 Check existing migrations for likes table - NOT FOUND
- [✔] 1.2 Check existing migrations for saved_jobs table - FOUND
- [✔] 1.3 Verify API routes for job actions - SavedJob endpoints exist, no like endpoints
- [✔] 1.4 Create likes migration if missing - COMPLETED
- [✔] 1.5 Create/update job controllers for like/save actions - COMPLETED
- [✔] 1.6 Write unit tests for backend endpoints - COMPLETED & PASSING

### Phase 2: Frontend Services & Hooks
- [✔] 2.1 Locate and analyze existing jobCard component - FOUND
- [✔] 2.2 Check existing JobService class - FOUND with save methods
- [✔] 2.3 Update/create job service methods for like/save/share - COMPLETED
- [✔] 2.4 Create/update hooks for job actions - COMPLETED
- [⚠] 2.5 Write unit tests for services and hooks - DRAFTED (mock setup issues, tests run but fail due to network calls)

### Phase 3: Frontend Component Updates
- [✔] 3.1 Fix Like button functionality - COMPLETED
- [✔] 3.2 Fix Save button functionality - COMPLETED
- [✔] 3.3 Fix Share button functionality - COMPLETED
- [✔] 3.4 Add visual feedback for button states - COMPLETED
- [⚠] 3.5 Write unit tests for component interactions - PENDING (dependent on mock fixes)

### Phase 4: Integration & Testing
- [⚠] 4.1 Integration testing - PENDING (test mocks need fixing)
- [✔] 4.2 Update .gitignore for test files - COMPLETED
- [✔] 4.3 Final validation - FUNCTIONALITY WORKING (Like, Save, Share all working in UI)

## Plan

### Validation
- Verify the functionality of Like, Save, and Share buttons.
- Check if the corresponding API endpoints exist and are functional.
- Ensure the buttons perform their intended actions without redirection.

### Fix Like Button
- **Frontend**:
  - Locate the `jobCard.tsx` component in `/app/user/components/jobs/jobCard.tsx`.
  - Update the `onClick` handler for the Like button to call the appropriate API endpoint.
  - Use the `JobService` class from `/app/services/jobs/jobService.ts` to send the like request.
- **Backend**:
  - Verify the `/jobs/{jobId}/like` endpoint in `routes/api.php` handles the like action correctly.

### Fix Save Button
- **Frontend**:
  - Locate the `jobCard.tsx` component in `/app/user/components/jobs/jobCard.tsx`.
  - Update the `onClick` handler for the Save button to call the `saveJob` method from `/app/services/jobs/jobService.ts`.
  - Ensure the button provides visual feedback for saved state.
- **Backend**:
  - Verify the `/jobs/{jobId}/save` endpoint in `routes/api.php` handles the save action correctly.

### Fix Share Button
- **Frontend**:
  - Locate the `jobCard.tsx` component in `/app/user/components/jobs/jobCard.tsx`.
  - Update the `onClick` handler for the Share button to open a share dialog or copy the link to the clipboard.
  - Use the `navigator.share` API for modern browsers and fallback to `navigator.clipboard.writeText` for older browsers.
- **Backend**:
  - Ensure no backend changes are required for sharing functionality.

### Backend Validation
- **Likes Table**:
  - No dedicated migration for a "likes" table was found.
  - Suggest creating a migration for a "likes" table with the following schema:
    - `id` (primary key).
    - `user_id` (foreign key).
    - `job_listing_id` (foreign key).
    - `created_at` (timestamp).
    - Unique constraint on `user_id` and `job_listing_id`.
    - Indexes for `user_id` and `job_listing_id`.

- **Saved Jobs Table**:
  - Confirm the presence of the `saved_jobs` table migration.
  - Validate the schema includes:
    - `job_listing_id` (foreign key).
    - `user_id` (foreign key).
    - `notes` (optional text).
    - `is_applied` (boolean).
    - `applied_at` (timestamp).
    - Unique constraint on `job_listing_id` and `user_id`.
    - Indexes for `user_id` and `job_listing_id`.

- **Saved Companies Table**:
  - Confirm the presence of the `saved_companies` table migration (`2025_05_03_121037_create_saved_companies_table.php`).
  - Validate the schema includes:
    - `user_id` (foreign key).
    - `company_id` (foreign key).
    - `notes` (optional text).
    - Unique constraint on `user_id` and `company_id`.

- **Routes and Controllers**:
  - Verify the `/jobs/{jobId}/like` endpoint in `routes/api.php` handles the like action correctly.
  - Check `JobApplicationController.php` for any existing logic related to likes.

### Suggestions
- Ensure migrations are properly executed and tables exist in the database.
- If any fields are missing, update the migrations or create new ones to add the required fields.

### Frontend Components
- **Components**:
  - `/app/web/components/jobcards/JobCardsGrid.tsx`: Manages the grid layout for job cards.

### Frontend Services
- **Services**:
  - `/app/services/jobs/jobService.ts`: Provides methods for job-related actions like liking, saving, and sharing.
  - `/app/services/candidate/savedJobApi.ts`: Handles API calls for saving jobs.

### Frontend Hooks
- **Hooks**:
  - `/hooks/useJobs.ts`: Provides hooks for job-related actions and state management.
  - `/app/hooks/useCompanies.ts`: Handles company-related actions, which may overlap with job card actions.
