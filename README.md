# Next Dashboard Job Portal

A comprehensive job portal application built with Next.js and Laravel, featuring OAuth authentication, job listings, company management, and more. This project is designed for scalability, maintainability, and rapid development.

![Dashboard](https://via.placeholder.com/800x400?text=Next+Dashboard+Job+Portal)

## Table of Contents
- [Features](#features)
- [Project Overview](#project-overview)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Development Tools](#development-tools)
- [Reusable Widget System](#reusable-widget-system)
- [Database Setup](#database-setup)
- [Testing](#testing)
- [Key Dependencies](#key-dependencies)
- [Environment Variables](#environment-variables)
- [License](#license)

---

## Features
- **User Authentication**: OAuth integration with Google and LinkedIn
- **Job Portal**: Complete job listing and application system
- **Company Profiles**: Detailed company profiles with reviews
- **Admin Dashboard**: Comprehensive administrative tools
- **Blog System**: Integrated blog functionality
- **Reusable Widget System**: Modular UI components
- **Modern UI**: Responsive design with Tailwind CSS
- **Full-Stack**: Next.js frontend with Laravel backend API
- **Database**: MySQL with migration management
- **Testing**: Unit, integration, and E2E testing

---

## Project Overview

Next Dashboard is a full-stack application that provides a complete job portal solution with features for employers, job seekers, and administrators. The project is built with:

- **Frontend**: Next.js, React, Tailwind CSS
- **Backend**: Laravel API
- **Database**: MySQL
- **Authentication**: OAuth (Google, LinkedIn)

---

## Getting Started

### Prerequisites
- Node.js >= 16.0.0
- PHP >= 8.1
- MySQL >= 8.0
- Composer

### Automated Setup
We provide an automated setup script that will initialize the project:

```bash
./initialize.sh
```

This will check dependencies, set up the database, run migrations, and start the development servers.

### Manual Setup
If the automated setup doesn't work for you:

#### Backend Setup:
```bash
cd backend
composer install
php artisan key:generate
php artisan migrate
php artisan serve
```

#### Frontend Setup:
```bash
npm install
npm run dev
```

### Production
```bash
npm run build
npm start
```

---

## Project Structure
```
nextdashboard/
├── app/                 # Next.js frontend application
├── backend/             # Laravel backend API
├── components/          # Shared React components
├── config/              # Configuration files
├── docs/                # Documentation
├── e2e/                 # End-to-end tests
├── hooks/               # React hooks
├── public/              # Static assets
├── services/            # API service layer
├── store/               # State management
├── styles/              # Global styles
├── tests/               # Test utilities and unit tests
├── tools/               # Development tools and utilities
└── types/               # TypeScript type definitions
```

---

## Development Tools

### Workspace Manager
We've developed a Python-based workspace manager to help you set up and manage your development environment:

```bash
python3 workspace_manager.py --action initialize
```

Available actions:
- `initialize`: Set up the complete project
- `validate`: Check if your environment has all required dependencies
- `test-db`: Test database connection
- `setup-db`: Set up the database
- `migrate`: Run database migrations

### Database Migration Checker
We've included a tool to check database migrations for integrity and consistency:

```bash
python3 tools/check_migrations.py
```

This tool will check for:
- Missing migrations
- Inconsistencies between schema and migrations
- Potential data loss issues in migrations
- Foreign key constraints validation

---

## Reusable Widget System

The project implements a reusable widget system for building UI components that promotes code reusability and maintainability:

```jsx
import { 
  WidgetProvider, 
  CardWidget, 
  StatsWidget,
  TableWidget
} from '@/app/components/widgets/WidgetSystem';

export default function Dashboard() {
  return (
    <WidgetProvider>
      <CardWidget id="revenue" title="Monthly Revenue">
        <p>$10,234</p>
      </CardWidget>
      
      <StatsWidget 
        id="users" 
        title="New Users" 
        value="1,234" 
        label="This Month"
        trend={5.2}
      />
    </WidgetProvider>
  );
}
```

---

## Database Setup

If you're having issues with the database connection, we've created tools to help you:

### Using the Workspace Manager
```bash
python3 workspace_manager.py --action setup-db
```

### Using MySQL Workbench
1. Open MySQL Workbench
2. Connect to your MySQL server
3. Run the following SQL:

```sql
CREATE DATABASE IF NOT EXISTS job_portal;
CREATE USER IF NOT EXISTS 'jobportal_user'@'localhost' IDENTIFIED BY 'jobportal_password';
GRANT ALL PRIVILEGES ON job_portal.* TO 'jobportal_user'@'localhost';
FLUSH PRIVILEGES;
```

---

## Key Dependencies

### Frontend
- Next.js - React framework
- React - UI library
- Tailwind CSS - Utility-first CSS framework
- NextAuth.js - Authentication
- SWR - Data fetching and caching
- Jest & React Testing Library - Testing

### Backend
- Laravel - PHP framework
- MySQL - Database
- Sanctum - API authentication
- PHPUnit - Testing

---

## Environment Variables

### Backend (.env)

```
APP_NAME=Laravel
APP_ENV=local
APP_KEY=base64:T84qDpafkGBawt1pAt60V6RbXaPqnpzg0CuF8xuHfGs=
APP_DEBUG=true
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:3000

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=job_portal
DB_USERNAME=jobportal_user
DB_PASSWORD=jobportal_password

# OAuth Configuration
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
LINKEDIN_CLIENT_ID=your-linkedin-client-id
LINKEDIN_CLIENT_SECRET=your-linkedin-client-secret
```

### Frontend (.env.local)

```
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXT_PUBLIC_BASE_URL=http://localhost:8000
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key

# OAuth Providers
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
LINKEDIN_CLIENT_ID=your-linkedin-client-id
LINKEDIN_CLIENT_SECRET=your-linkedin-client-secret
```

---

## License

This project is licensed under the MIT License - see the LICENSE file for details.
```

---

## Testing

### Backend Tests
```bash
cd backend
php artisan test
```

### Frontend Tests
```bash
# Unit tests
npm test

# E2E tests
npm run e2e
```

### Widget System Tests
```bash
npm test -- tests/WidgetSystem.test.js
```
  yarn test-storybook
  ```

---

## Key Dependencies
- **Core:** Next.js, React, TypeScript
- **UI:** Chakra UI, Radix UI, Tailwind CSS
- **Testing:** Jest, Playwright, Testing Library
- **State/Data:** @tanstack/react-query, Zod
- **Utilities:** lodash, class-variance-authority, tailwind-merge, use-debounce
- **Monitoring:** @vercel/otel
- **Other:** Storybook, ESLint, Prettier

---

## Requirements
- Node.js >= 20.0.0
- Yarn 1.22.19

---

## Contributing
Pull requests are welcome! For major changes, please open an issue first to discuss what you would like to change.

---

## License
[MIT](LICENSE)
