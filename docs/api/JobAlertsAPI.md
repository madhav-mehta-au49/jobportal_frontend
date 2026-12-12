# Job Alerts API Documentation

## Overview
The Job Alerts API allows users to subscribe to email notifications for similar job postings. When new jobs are posted that match the criteria of a saved job listing, subscribers receive email notifications.

## Base URL
```
http://localhost:8000/api
```

## Authentication
Most endpoints require authentication via Bearer token in the Authorization header:
```
Authorization: Bearer {your-token}
```

## Endpoints

### 1. Create Job Alert

Creates a new job alert subscription for a specific job listing.

**Endpoint:** `POST /job-alerts`

**Authentication:** Optional

**Request Body:**
```json
{
  "email": "user@example.com",
  "job_listing_id": 123
}
```

**Parameters:**
- `email` (string, required): Valid email address for notifications
- `job_listing_id` (integer, required): ID of the job listing to create alerts for

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "email": "user@example.com",
    "job_listing_id": 123,
    "is_active": true,
    "created_at": "2023-12-01T10:30:00.000000Z",
    "updated_at": "2023-12-01T10:30:00.000000Z"
  },
  "message": "Job alert created successfully"
}
```

**Error Responses:**
```json
// 400 Bad Request - Invalid email
{
  "message": "The email field is invalid.",
  "errors": {
    "email": ["Please enter a valid email address."]
  }
}

// 404 Not Found - Job listing doesn't exist
{
  "message": "Job listing not found.",
  "errors": {
    "job_listing_id": ["The selected job listing is invalid."]
  }
}

// 422 Unprocessable Entity - Duplicate alert
{
  "message": "Alert already exists for this email and job.",
  "errors": {
    "email": ["You already have an alert for this job."]
  }
}
```

### 2. Get Job Alerts

Retrieves job alerts for the authenticated user or filtered by parameters.

**Endpoint:** `GET /job-alerts`

**Authentication:** Optional (returns different data based on auth status)

**Query Parameters:**
- `email` (string, optional): Filter alerts by email address
- `is_active` (boolean, optional): Filter by active status (true/false)
- `job_listing_id` (integer, optional): Filter by specific job listing

**Example Request:**
```
GET /job-alerts?email=user@example.com&is_active=true
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "email": "user@example.com",
      "job_listing_id": 123,
      "is_active": true,
      "created_at": "2023-12-01T10:30:00.000000Z",
      "updated_at": "2023-12-01T10:30:00.000000Z",
      "job_listing": {
        "id": 123,
        "title": "Senior Software Engineer",
        "company": {
          "name": "Tech Corp",
          "logo": "https://example.com/logo.png"
        }
      }
    }
  ],
  "meta": {
    "total": 1,
    "count": 1
  }
}
```

### 3. Update Job Alert

Updates an existing job alert (typically to activate/deactivate).

**Endpoint:** `PUT /job-alerts/{alert_id}`

**Authentication:** Required (users can only update their own alerts)

**Request Body:**
```json
{
  "is_active": false
}
```

**Parameters:**
- `is_active` (boolean, optional): Whether the alert is active

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "email": "user@example.com",
    "job_listing_id": 123,
    "is_active": false,
    "created_at": "2023-12-01T10:30:00.000000Z",
    "updated_at": "2023-12-01T10:35:00.000000Z"
  },
  "message": "Job alert updated successfully"
}
```

**Error Responses:**
```json
// 404 Not Found
{
  "message": "Job alert not found."
}

// 403 Forbidden
{
  "message": "Unauthorized to update this alert."
}
```

### 4. Delete Job Alert

Permanently deletes a job alert.

**Endpoint:** `DELETE /job-alerts/{alert_id}`

**Authentication:** Required (users can only delete their own alerts)

**Response (204 No Content):**
```
(Empty response body)
```

**Error Responses:**
```json
// 404 Not Found
{
  "message": "Job alert not found."
}

// 403 Forbidden
{
  "message": "Unauthorized to delete this alert."
}
```

### 5. Unsubscribe from Job Alert

Unsubscribes from job alerts using a secure token (typically from email links).

**Endpoint:** `GET /job-alerts/unsubscribe/{token}`

**Authentication:** Not required (uses token-based verification)

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Successfully unsubscribed from job alerts."
}
```

**Error Responses:**
```json
// 400 Bad Request - Invalid token
{
  "message": "Invalid unsubscribe token."
}

// 404 Not Found - Token expired or alert not found
{
  "message": "Job alert not found or token expired."
}
```

## Data Models

### JobAlert Model
```typescript
interface JobAlert {
  id: number;
  email: string;
  job_listing_id: number;
  is_active: boolean;
  created_at: string; // ISO 8601 datetime
  updated_at: string; // ISO 8601 datetime
  
  // Optional relationships
  job_listing?: JobListing;
}
```

### JobListing Model (Partial)
```typescript
interface JobListing {
  id: number;
  title: string;
  description: string;
  company: {
    name: string;
    logo?: string;
  };
  location: string;
  salary_range?: string;
  created_at: string;
}
```

## Email Notifications

### Job Alert Created Email
Sent immediately when a job alert is created.

**Template:** `job-alert-created`
**Variables:**
- `email`: Subscriber's email
- `jobTitle`: Title of the job
- `companyName`: Name of the company
- `unsubscribeUrl`: Link to unsubscribe

### Job Alert Notification Email
Sent when matching jobs are found.

**Template:** `job-alert-notification`
**Variables:**
- `email`: Subscriber's email
- `alertJobTitle`: Original job title they subscribed to
- `newJobs`: Array of new matching jobs
- `unsubscribeUrl`: Link to unsubscribe

## Rate Limiting

- **Create Alert:** 10 requests per minute per IP
- **Get Alerts:** 60 requests per minute per user
- **Update/Delete:** 30 requests per minute per user
- **Unsubscribe:** 5 requests per minute per IP

## Error Handling

All endpoints return errors in a consistent format:

```json
{
  "message": "Human-readable error message",
  "errors": {
    "field_name": ["Specific validation error"]
  },
  "code": "ERROR_CODE", // Optional error code
  "debug": "Debug information" // Only in development mode
}
```

### Common HTTP Status Codes
- `200` - Success
- `201` - Created
- `204` - No Content (successful deletion)
- `400` - Bad Request (validation errors)
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `422` - Unprocessable Entity
- `429` - Too Many Requests (rate limited)
- `500` - Internal Server Error

## Examples

### Frontend Integration

#### Using Fetch API
```javascript
// Create job alert
const createJobAlert = async (email, jobId) => {
  const response = await fetch('/api/job-alerts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      job_listing_id: jobId,
    }),
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message);
  }
  
  return await response.json();
};

// Get user's alerts
const getJobAlerts = async () => {
  const response = await fetch('/api/job-alerts', {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });
  
  return await response.json();
};
```

#### Using axios
```javascript
import axios from 'axios';

// Create alert
const alert = await axios.post('/api/job-alerts', {
  email: 'user@example.com',
  job_listing_id: 123
});

// Update alert
const updatedAlert = await axios.put('/api/job-alerts/1', {
  is_active: false
}, {
  headers: { Authorization: `Bearer ${token}` }
});
```

## Testing

### Postman Collection
```json
{
  "info": { "name": "Job Alerts API" },
  "item": [
    {
      "name": "Create Job Alert",
      "request": {
        "method": "POST",
        "url": "{{base_url}}/job-alerts",
        "body": {
          "mode": "raw",
          "raw": "{\"email\":\"test@example.com\",\"job_listing_id\":1}"
        }
      }
    }
  ]
}
```

### cURL Examples
```bash
# Create job alert
curl -X POST http://localhost:8000/api/job-alerts \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","job_listing_id":123}'

# Get alerts
curl -X GET "http://localhost:8000/api/job-alerts?email=user@example.com" \
  -H "Authorization: Bearer your-token"

# Delete alert
curl -X DELETE http://localhost:8000/api/job-alerts/1 \
  -H "Authorization: Bearer your-token"
```

## Security Considerations

### Input Validation
- Email addresses are validated using PHP filter_var
- Job listing IDs are validated to exist in database
- XSS protection through Laravel's built-in sanitization

### CSRF Protection
- API endpoints are protected by Laravel Sanctum
- CSRF tokens required for authenticated requests

### Rate Limiting
- Implemented to prevent spam and abuse
- Different limits for different endpoint types

### Data Privacy
- Email addresses are stored securely
- Unsubscribe tokens are cryptographically secure
- No sensitive data in logs

## Monitoring & Analytics

### Metrics to Track
- Alert creation rate
- Email delivery success rate
- Unsubscribe rate
- API response times
- Error rates by endpoint

### Logging
- All API requests are logged
- Failed email deliveries are tracked
- User actions are audited
