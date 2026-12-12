# Job Application Form Validation Documentation

## Overview
The job application form (`JobApplicationModal.tsx`) implements comprehensive validation for all user inputs to ensure data quality and improve user experience.

## Validation Library
- **Frontend**: Yup validation schemas with real-time validation
- **Backend**: Laravel FormRequest validation

## Field Validations

### Personal Information (Step 1)

#### First Name & Last Name
- **Required**: Yes
- **Format**: Letters and spaces only
- **Length**: 2-50 characters
- **Real-time**: Yes
- **Error Messages**:
  - "First name is required"
  - "First name must be at least 2 characters"
  - "First name can only contain letters and spaces"

#### Email Address
- **Required**: Yes
- **Format**: Valid email format (user@domain.com)
- **Validation**: RFC compliant email regex
- **Real-time**: Yes
- **Error Messages**:
  - "Email is required"
  - "Please enter a valid email address"

#### Phone Number
- **Required**: Yes
- **Format**: Exactly 10 digits, numeric only
- **Auto-formatting**: Strips non-numeric characters
- **Real-time**: Yes
- **Error Messages**:
  - "Phone number is required"
  - "Phone number must be exactly 10 digits"
  - "Phone number can only contain digits"

#### Current Location
- **Required**: Yes
- **Format**: Letters, spaces, commas, periods, and hyphens only
- **Length**: 2-100 characters
- **Real-time**: Yes
- **Error Messages**:
  - "Current location is required"
  - "Location can only contain letters, spaces, commas, periods, and hyphens"

#### LinkedIn URL (Optional)
- **Required**: No
- **Format**: Valid LinkedIn profile URL
- **Pattern**: `https?://(www\.)?linkedin\.com/in/[\w-]+/?`
- **Real-time**: Yes
- **Error Messages**:
  - "Please enter a valid LinkedIn profile URL"

#### Portfolio URL (Optional)
- **Required**: No
- **Format**: Valid URL format
- **Real-time**: Yes
- **Error Messages**:
  - "Please enter a valid portfolio URL"

### Professional Information (Step 2)

#### Current Salary (Optional)
- **Required**: No
- **Format**: Positive integers only (no decimals, letters, hyphens)
- **Range**: ₹1,000 - ₹100,000,000
- **Type**: Numeric input with strict digit validation
- **Input Restrictions**: onKeyPress prevents non-digits, onChange strips non-digits
- **Real-time**: Yes
- **Error Messages**:
  - "Current salary must be a positive number"
  - "Current salary must be a whole number (no decimals)"
  - "Current salary can only contain digits"
  - "Current salary must be at least ₹1,000"

### Application Details (Step 4)

#### Salary Expectation
- **Required**: Yes
- **Format**: Positive integers only (no decimals, letters, hyphens)
- **Range**: ₹1,000 - ₹100,000,000
- **Type**: Numeric input with strict digit validation
- **Input Restrictions**: onKeyPress prevents non-digits, onChange strips non-digits
- **Real-time**: Yes
- **Error Messages**:
  - "Salary expectation is required"
  - "Salary expectation must be a positive number"
  - "Salary expectation must be a whole number (no decimals)"
  - "Salary expectation can only contain digits"
  - "Salary expectation must be at least ₹1,000"

#### Availability Date
- **Required**: Yes
- **Format**: Date (YYYY-MM-DD)
- **Validation**: Must be today or in the future
- **Real-time**: Yes
- **Error Messages**:
  - "Availability date is required"
  - "Availability date must be today or in the future"

#### Motivation Letter
- **Required**: Yes
- **Length**: 50-1000 characters
- **Real-time**: Yes
- **Error Messages**:
  - "Please tell us why you are interested in this role"
  - "Please provide at least 50 characters"
  - "Motivation letter must be less than 1000 characters"

## Implementation Features

### Real-time Validation
- **Debounce Delay**: 500ms to prevent excessive API calls
- **Visual Feedback**: Instant error messages below fields
- **Form State**: Next button disabled until validation passes

### Error Handling
- **Frontend**: Client-side validation with user-friendly messages
- **Backend**: Server-side validation as final security layer
- **Consistent Styling**: Red text with clear, actionable messages

### User Experience
- **Progressive Enhancement**: Form works without JavaScript
- **Accessibility**: Proper ARIA labels and error associations
- **Mobile Friendly**: Responsive design with touch-friendly inputs

## Technical Implementation

### Validation Schemas
```typescript
// Personal information validation
const personalInfoSchema = yup.object().shape({
  firstName: yup.string().required().min(2).max(50).matches(/^[a-zA-Z\s]+$/),
  lastName: yup.string().required().min(2).max(50).matches(/^[a-zA-Z\s]+$/),
  email: yup.string().required().email(),
  phone: yup.string().required().matches(/^\d{10}$/),
  currentLocation: yup.string().required().min(2).max(100).matches(/^[a-zA-Z\s,.-]+$/),
});
```

### Backend Validation (Laravel)
```php
public function rules(): array
{
    return [
        'first_name' => ['required', 'string', 'min:2', 'max:50', 'regex:/^[a-zA-Z\s]+$/'],
        'last_name' => ['required', 'string', 'min:2', 'max:50', 'regex:/^[a-zA-Z\s]+$/'],
        'email' => ['required', 'email:rfc,dns'],
        'phone' => ['required', 'string', 'regex:/^\d{10}$/'],
        'current_location' => ['required', 'string', 'min:2', 'max:100', 'regex:/^[a-zA-Z\s,.-]+$/'],
        'current_salary' => ['nullable', 'integer', 'min:1000', 'max:100000000', 'regex:/^\d+$/'],
        'salary_expectation' => ['required', 'integer', 'min:1000', 'max:100000000', 'regex:/^\d+$/'],
    ];
}
```

### Input Restrictions (HTML/JavaScript)
```typescript
// Salary input with digit-only restrictions
<input
  type="number"
  value={currentSalary}
  onChange={(e) => handleCurrentSalaryChange(e.target.value)}
  onKeyPress={(e) => {
    // Prevent non-numeric characters from being typed
    if (!/[0-9]/.test(e.key) && e.key !== 'Backspace' && e.key !== 'Delete' && e.key !== 'Tab') {
      e.preventDefault();
    }
  }}
  min="0"
  step="1"
  className="..."
  placeholder="0"
/>

// Handler function strips non-digits
const handleCurrentSalaryChange = useCallback((value: string) => {
  const numericValue = value.replace(/[^0-9]/g, '');
  setCurrentSalary(numericValue);
  validateField('currentSalary', numericValue, salarySchema);
}, [validateField]);
```

## Testing

### Backend Tests
- ✅ Email validation with invalid formats
- ✅ Phone number validation (length, format)
- ✅ Location validation (no numbers/symbols)
- ✅ Salary validation (positive numbers only)
- ✅ Required field validation
- ✅ Name validation (letters and spaces only)

### Frontend Tests
- ✅ Real-time validation behavior
- ✅ Error message display
- ✅ Form navigation controls
- ✅ Input formatting and restrictions

## Maintenance

### Adding New Validations
1. Update Yup schema in frontend component
2. Add corresponding Laravel validation rules
3. Create appropriate error messages
4. Write unit tests for both frontend and backend

### Updating Validation Rules
1. Ensure consistency between frontend and backend
2. Update error messages for clarity
3. Test all validation scenarios
4. Update this documentation

## Browser Support
- Modern browsers with ES6 support
- Graceful degradation for older browsers
- Mobile browsers (iOS Safari, Chrome Mobile)
