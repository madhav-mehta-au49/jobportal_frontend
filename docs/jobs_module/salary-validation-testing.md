# Manual Testing Guide: Salary Fields Validation

## Test Cases for Current Salary and Salary Expectation Fields

### Test Case 1: Numbers Only Validation
**Expected Behavior**: Fields should only accept digits (0-9)

#### Test Steps:
1. Open the job application form
2. Navigate to Step 2 (Professional Information) for Current Salary
3. Navigate to Step 4 (Application Details) for Salary Expectation
4. Try entering the following in both salary fields:

**Input Attempts**:
- ✅ `50000` → Should be accepted
- ❌ `50000.50` → Should strip to `5000050`
- ❌ `50,000` → Should strip to `50000`
- ❌ `50-000` → Should strip to `50000`
- ❌ `abc123` → Should strip to `123`
- ❌ `$50000` → Should strip to `50000`
- ❌ `-50000` → Should strip to `50000`
- ❌ `fifty` → Should strip to empty string

### Test Case 2: Keyboard Input Prevention
**Expected Behavior**: Non-digit keys should be prevented during typing

#### Test Steps:
1. Focus on salary input field
2. Try typing these keys (should be prevented):
   - Letters: `a`, `b`, `c`
   - Symbols: `-`, `+`, `.`, `,`, `$`
   - Special characters: `@`, `#`, `%`
3. Try typing these keys (should be allowed):
   - Digits: `0`, `1`, `2`, `3`, `4`, `5`, `6`, `7`, `8`, `9`
   - Navigation: `Backspace`, `Delete`, `Tab`

### Test Case 3: Validation Messages
**Expected Behavior**: Appropriate error messages for invalid inputs

#### Test Steps:
1. Enter invalid values and check error messages:
   - Empty field (for required salary expectation): "Salary expectation is required"
   - Value less than 1000: "Salary expectation must be at least ₹1,000"
   - Very large value: "Salary expectation seems unrealistic"

### Test Case 4: Backend Validation
**Expected Behavior**: Server should reject non-integer values

#### Test Data to Submit:
```json
{
  "current_salary": "50000.50",    // Should fail
  "salary_expectation": "abc123",  // Should fail
}
```

**Expected Response**: 422 Validation Error with messages about digits only

### Test Case 5: Copy-Paste Validation
**Expected Behavior**: Pasted content should be filtered to digits only

#### Test Steps:
1. Copy text like "₹50,000.50" to clipboard
2. Paste into salary field
3. Field should show "5000050" (digits only)

## Verification Checklist

- [ ] Current Salary field accepts digits only
- [ ] Salary Expectation field accepts digits only
- [ ] Non-digit characters are stripped on input
- [ ] Keyboard prevents non-digit entry
- [ ] Copy-paste is filtered to digits only
- [ ] Validation messages appear correctly
- [ ] Backend rejects non-integer values
- [ ] Form submission works with valid integer values

## Success Criteria

✅ **PASSED** - All salary fields now strictly enforce integer-only input with no decimals, letters, hyphens, or special characters allowed.
