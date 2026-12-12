# Job Alerts Feature - Manual Testing Instructions

## Overview
This document provides comprehensive manual testing instructions for the Job Alerts feature implementation. Follow these steps to validate the complete functionality from frontend to backend.

## Prerequisites

### 1. Environment Setup
- Ensure both backend (Laravel) and frontend (Next.js) servers are running
- Backend: `php artisan serve` (typically http://localhost:8000)
- Frontend: `npm run dev` (typically http://localhost:3000)
- MySQL database is running with job_alerts and job_listings tables created
- SMTP configuration is properly set up in backend `.env` file

### 2. Database Verification
Before testing, verify the database tables exist:

```sql
-- Connect to your MySQL database and run:
DESCRIBE job_alerts;
DESCRIBE job_listings;

-- Should show the table structures
-- Ensure there are some job listings for testing
SELECT COUNT(*) FROM job_listings;
```

### 3. Test Data Setup
Ensure you have at least 2-3 job listings in the database for testing.

### 4. Email Configuration Diagnosis (IMPORTANT)
**If emails are not being delivered**, check the following:

#### A. Check Laravel Logs
```bash
cd /path/to/jobportalbackend
tail -50 storage/logs/laravel.log | grep -i "mail\|email\|job alert"
```

#### B. Common Email Issues:
1. **SMTP Server Unreachable**: Look for "Connection could not be established" errors
   - **Solution**: Verify SMTP host/port in `.env` file
   - **Test connectivity**: `nc -zv your-smtp-host.com 465`

2. **Missing job_alerts Table**: Look for "Table 'job_alerts' doesn't exist" errors
   - **Solution**: Run the migration: `php artisan migrate`

3. **Authentication Failures**: Look for SMTP auth errors
   - **Solution**: Verify MAIL_USERNAME and MAIL_PASSWORD in `.env`

#### C. Email Testing Solutions:
**For Development/Testing:**
```bash
# Use log driver for email testing (emails logged to laravel.log)
MAIL_MAILER=log
```

**For Production:**
- Use a reliable SMTP service (Gmail, SendGrid, Mailgun, SES)
- Ensure firewall allows outbound connections on ports 465/587
- Test SMTP connectivity before deploying

## How to Find and Test Job Alerts

### Important: Where to Find Job Alert Functionality

The job alerts feature is **NOT** activated by the "Browse Jobs & Create Alerts" button in the sidebar. Instead:

1. **Go to**: `http://localhost:3000/user/jobs` 
2. **Look for job cards** (white rectangular cards showing job listings)
3. **Find the bell icon (🔔)** on the bottom-left of each job card (next to thumbs up, bookmark, and share icons)
4. **Click the bell icon** - this will show/hide the Job Alert Widget below the card

### Quick Test:
1. Navigate to `http://localhost:3000/user/jobs`
2. Find any job card
3. Click the bell icon (🔔) at the bottom left of the card
4. Enter your email in the form that appears
5. Click "Create Alert"
6. You should see success message and email confirmation
7. **Note**: The form should NOT redirect you to the job detail page when creating alerts

### Alternative: Using the Sidebar Button
The "Browse Jobs & Create Alerts" button in the right sidebar will:
1. Scroll to the first job card
2. Show a helpful tooltip indicating where to find the bell icons
3. This helps users discover the job alert functionality

---

## Manual Test Cases

### Test Case 1: Basic Job Alert Creation (Happy Path)

#### Steps:
1. **Navigate to Jobs Page**
   - Go to `http://localhost:3000/user/jobs`
   - Verify job listings are displayed

2. **Access Job Alert Widget from Job Card**
   - Find any job card on the jobs page
   - Look for the bell icon (🔔) on the bottom-left of the job card (next to like, bookmark, and share buttons)
   - Click the bell icon
   - **Expected:** Job alert form should appear below the job card

3. **Fill Out Job Alert Form**
   - Enter a valid email address (e.g., `test@example.com`)
   - **Expected:** Form accepts the input without validation errors

4. **Submit Job Alert**
   - Click "Create Alert" button
   - **Expected:** 
     - Loading state appears ("Creating alert...")
     - Success message appears via toast notification
     - Success state shows "Job Alert Created!"
     - "Create Another Alert" button appears

5. **Verify Email Notification**
   - Check the email inbox for the provided email address
   - **Expected:** Confirmation email should be received

6. **Test "Create Another Alert"**
   - Click "Create Another Alert" button
   - **Expected:** Form resets and becomes available again

#### Expected Results:
- ✅ Form appears when button is clicked
- ✅ Form accepts valid email input
- ✅ Loading state shows during submission
- ✅ Success message appears
- ✅ Email confirmation is sent
- ✅ Form can be reset for additional alerts

---

### Test Case 2: Job Alert Creation from Job Detail Page

#### Steps:
1. **Navigate to Specific Job**
   - Go to `http://localhost:3000/user/jobs`
   - Click on any job title to go to job detail page
   - URL should be like: `/user/jobs/[jobId]/[jobSlug]`

2. **Find Job Alert Widget**
   - Scroll to find the Job Alert Widget on the job detail page
   - **Expected:** Widget should be visible with job-specific context

3. **Create Job Alert**
   - Enter email address: `jobdetail@example.com`
   - Click "Create Alert"
   - **Expected:** Same success flow as Test Case 1

#### Expected Results:
- ✅ Widget appears on job detail page
- ✅ Alert creation works from job detail context
- ✅ Job ID is correctly passed to the API

---

### Test Case 3: Form Validation Testing

#### Steps:
1. **Test Empty Email Submission**
   - Navigate to any job alert widget
   - Leave email field empty
   - Click "Create Alert"
   - **Expected:** Validation error "Email is required" appears

2. **Test Invalid Email Format**
   - Enter invalid email: `invalid-email`
   - Click "Create Alert"
   - **Expected:** Validation error "Please enter a valid email address" appears

3. **Test Very Long Email**
   - Enter email longer than 255 characters
   - Click "Create Alert"
   - **Expected:** Validation error appears

4. **Test Valid Email After Error**
   - After seeing validation error, enter valid email
   - **Expected:** Validation error disappears
   - Submit the form
   - **Expected:** Normal success flow

#### Expected Results:
- ✅ Empty email shows required error
- ✅ Invalid format shows format error
- ✅ Long email shows length error
- ✅ Errors clear when valid input is entered
- ✅ Form submits successfully after correction

---

### Test Case 4: Error Handling Testing

#### Steps:
1. **Test Backend Down Scenario**
   - Stop the Laravel backend server
   - Try to create a job alert
   - **Expected:** Error toast appears with network error message

2. **Test Invalid Job ID**
   - Manually navigate to a job detail page with non-existent job ID
   - Try to create job alert
   - **Expected:** Appropriate error handling

3. **Test Duplicate Email (if implemented)**
   - Create a job alert with `duplicate@example.com`
   - Try to create another alert with the same email for the same job
   - **Expected:** Error message about duplicate alert

#### Expected Results:
- ✅ Network errors show appropriate error messages
- ✅ Invalid requests are handled gracefully
- ✅ User is informed of issues clearly

---

### Test Case 5: Mobile Responsiveness Testing

#### Steps:
1. **Test on Mobile Viewport**
   - Open browser developer tools
   - Set viewport to mobile size (375px width)
   - Navigate to job alert widget

2. **Verify Mobile Layout**
   - **Expected:** 
     - Widget adapts to mobile width
     - Button becomes full width
     - Text remains readable
     - Touch targets are appropriately sized

3. **Test Touch Interactions**
   - Use touch simulation in dev tools
   - Test all interactive elements
   - **Expected:** All elements respond to touch

#### Expected Results:
- ✅ Layout adapts to mobile screens
- ✅ All elements remain accessible
- ✅ Touch interactions work properly

---

### Test Case 6: Accessibility Testing

#### Steps:
1. **Test Keyboard Navigation**
   - Use only Tab, Shift+Tab, Enter, and Space keys
   - Navigate through the entire job alert flow
   - **Expected:** All elements are reachable and usable

2. **Test Screen Reader Compatibility**
   - Use browser's built-in screen reader or accessibility inspector
   - **Expected:** 
     - Form has proper labels
     - Buttons have descriptive text
     - Error messages are announced
     - Success states are announced

3. **Test Focus Management**
   - Submit form and observe focus movement
   - **Expected:** Focus moves logically through the interface

#### Expected Results:
- ✅ All elements are keyboard accessible
- ✅ Screen readers can interpret the interface
- ✅ Focus management is logical and clear

---

### Test Case 7: Backend API Testing

#### Steps:
1. **Direct API Testing**
   - Use Postman or curl to test API endpoints directly
   - Test endpoint: `POST /api/job-alerts`

2. **Valid Request Test**
   ```bash
   curl -X POST http://localhost:8000/api/job-alerts \
     -H "Content-Type: application/json" \
     -d '{"email": "api@example.com", "job_listing_id": 1}'
   ```
   - **Expected:** Success response with created alert data

3. **Invalid Request Test**
   ```bash
   curl -X POST http://localhost:8000/api/job-alerts \
     -H "Content-Type: application/json" \
     -d '{"email": "invalid", "job_listing_id": 999}'
   ```
   - **Expected:** Validation error response

#### Expected Results:
- ✅ Valid requests return success response
- ✅ Invalid requests return appropriate error responses
- ✅ Response format matches expected structure

---

### Test Case 8: Email Notification Testing

#### Steps:
1. **Verify SMTP Configuration**
   - Check backend `.env` file has correct SMTP settings
   - Test email sending capability

2. **Test Job Alert Creation Email**
   - Create a job alert with your real email
   - Check email inbox
   - **Expected:** 
     - Email arrives within reasonable time
     - Email content is properly formatted
     - Job details are included in email

3. **Test Email Content**
   - Verify email includes:
     - Job title
     - Job ID/reference
     - Confirmation message
     - Professional formatting

#### Expected Results:
- ✅ Emails are sent successfully
- ✅ Email content is accurate and well-formatted
- ✅ Email delivery is timely

---

## Common Issues and Troubleshooting

### Issue 1: Widget Not Appearing
**Symptoms:** Job Alert Widget doesn't show on job pages
**Check:**
- Verify JobAlertWidget is imported in job components
- Check console for JavaScript errors
- Ensure job ID is being passed correctly

### Issue 2: API Calls Failing
**Symptoms:** Error messages when submitting forms
**Check:**
- Backend server is running on correct port
- API routes are properly defined
- CORS settings allow frontend requests
- Database connection is working

### Issue 3: Emails Not Sending
**Symptoms:** Job alerts create successfully but no emails
**Check:**
- SMTP configuration in `.env` file
- Email credentials are correct
- Check Laravel logs for email errors
- Verify email templates exist

### Issue 4: Validation Not Working
**Symptoms:** Form submits with invalid data
**Check:**
- Frontend validation logic in JobAlertWidget
- Backend validation in JobAlertController
- Error messages are being displayed

### Issue 5: Mobile Layout Issues
**Symptoms:** Widget doesn't look right on mobile
**Check:**
- Tailwind CSS classes are correct
- Responsive breakpoints are working
- Viewport meta tag is set correctly

## Testing Checklist

Use this checklist to ensure comprehensive testing:

### Frontend Testing
- [ ] Widget appears on job cards
- [ ] Widget appears on job detail pages
- [ ] Form validation works for all input types
- [ ] Success states display correctly
- [ ] Error states display correctly
- [ ] Loading states work properly
- [ ] Mobile layout is responsive
- [ ] Accessibility features work
- [ ] Keyboard navigation functions
- [ ] Toast notifications appear

### Backend Testing
- [ ] API endpoints respond correctly
- [ ] Database records are created
- [ ] Input validation works
- [ ] Error responses are appropriate
- [ ] Email notifications are sent
- [ ] Email content is correct

### Integration Testing
- [ ] Frontend and backend communicate properly
- [ ] Error handling works end-to-end
- [ ] Success flow works completely
- [ ] Edge cases are handled

### Cross-Browser Testing
- [ ] Chrome
- [ ] Firefox
- [ ] Safari
- [ ] Edge
- [ ] Mobile browsers

## Test Data Cleanup

After testing, clean up test data:

```sql
-- Remove test job alerts
DELETE FROM job_alerts WHERE email LIKE '%@example.com';

-- Or keep for further testing
-- UPDATE job_alerts SET is_active = 0 WHERE email LIKE '%@example.com';
```

## Conclusion

This manual testing ensures the Job Alerts feature works correctly across all user scenarios, devices, and edge cases. Complete all test cases and verify the checklist items before considering the feature ready for production deployment.

For any issues found during testing, refer to the troubleshooting section or check the implementation files for debugging.
