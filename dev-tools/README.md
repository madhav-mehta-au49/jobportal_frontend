# Development Tools - Next Dashboard

This directory contains various development and testing utilities.

## Directory Structure

### 🧪 `/dev-tools/test-scripts/`
Testing and validation scripts:
- `test-api.js` - API testing script
- `check_oauth_credentials.php` - OAuth credential verification
- `check_oauth_redirect_uris.js` - OAuth redirect URI validation
- `nuclear-logout.js` - Logout testing utility
- `update_token.js` - Token update script
- `update-login-redirect.js` - Login redirect updater

### 🛠️ `/dev-tools/setup-scripts/`
Setup and deployment scripts:
- `initialize.sh` - Project initialization
- `apply_auth_fixes.ps1` - PowerShell auth fixes

### ⚙️ `/dev-tools/utility-scripts/`
Utility and helper scripts:
- `report-bundle-size.js` - Bundle size analysis
- Cookie files (`.txt`)
- HTML test files

## Usage Guidelines

1. **Test scripts** should be run in development/staging environments only
2. **Setup scripts** are for initial project setup and configuration
3. **Utility scripts** are for analysis and one-off tasks
4. **Cookie files** contain session data - never commit to version control

## Security Note

⚠️ Ensure sensitive files (tokens, cookies, credentials) are included in `.gitignore`.
