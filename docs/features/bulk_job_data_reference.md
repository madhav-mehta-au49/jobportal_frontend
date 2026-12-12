# Bulk Job Creation Reference Data

## Job Categories (20 Total)

| ID | Category Name | Slug |
|----|--------------|------|
| 1 | Software Development | software-development |
| 2 | Data Science & Analytics | data-science-analytics |
| 3 | Design & Creative | design-creative |
| 4 | Product Management | product-management |
| 5 | Marketing & Sales | marketing-sales |
| 6 | Operations & Management | operations-management |
| 7 | DevOps & Infrastructure | devops-infrastructure |
| 8 | Quality Assurance | quality-assurance |
| 9 | Customer Success | customer-success |
| 10 | Finance & Accounting | finance-accounting |
| 11 | Human Resources | human-resources |
| 12 | Legal & Compliance | legal-compliance |
| 13 | Custom Software Development | custom-software-development |
| 14 | Cloud Computing | cloud-computing |
| 15 | Sales & Business Development | sales-business-development |
| 16 | Full Stack Development | full-stack-development |
| 17 | Front End Development | front-end-development |
| 18 | Project Management | project-management |
| 19 | IT Project Coordination | it-project-coordination |
| 20 | Business Development Manager | business-development-manager |

## Companies (11 Total)

| ID | Company Name | Industry | Size |
|----|-------------|----------|------|
| 3 | Belltech Infosystem | Technology | 11-50 |
| 4 | Hyluminix Infosystems | Technology | 11-50 |
| 10 | Divyateja IT Consultancy Services Pvt. Ltd. | Technology | 51-200 |
| 11 | EMV Software Pvt Ltd | Technology | 11-50 |
| 12 | Bsquare IT Solution | Technology | 51-200 |
| 13 | Techmicra IT Solution | Technology | 11-50 |
| 15 | Webkik Services | Technology | 11-50 |
| 16 | Exclogy Software Solutions Pvt. Ltd | Technology | 51-200 |
| 17 | Phoenix Consultants | Technology | 51-200 |
| 18 | SmartX Technology | Technology | 201-500 |
| 19 | Globe Consultancy | Technology | 11-50 |

## Common Skills Available

### Programming & Development
- .NET, .NET Core, .NET Framework
- Java, Advanced Java, AWS/Java
- Python
- C#, C++
- JavaScript, TypeScript
- PHP
- Ruby
- Go
- Rust

### Web Development
- React, Angular, AngularJS, Vue.js
- Node.js
- HTML, CSS, SCSS
- ASP.NET
- API Development, REST API
- GraphQL
- Next.js

### Mobile Development
- Android, Android App Development
- iOS Development
- React Native
- Flutter

### Cloud & DevOps
- AWS, AWS Lambda, AWS/Cloud
- Azure, Azure ADF, Azure Databricks
- Google Cloud Platform
- Docker, Kubernetes
- Jenkins, CI/CD
- Terraform, Ansible
- DevOps

### Databases
- SQL, MySQL, PostgreSQL
- MongoDB, NoSQL
- Redis
- Azure Data Factory
- Big Data

### Testing & QA
- Automated Testing, Automation Testing
- API Testing, API Load Testing
- Selenium, JUnit
- Manual Testing
- Bug Reporting
- Agile/Scrum Testing

### Design & Creative
- Figma, Adobe XD
- Photoshop, Illustrator, InDesign
- Adobe Creative Suite
- UI/UX Design
- Wireframing
- After Effects
- 2D & 3D Camera Tracking

### Data & Analytics
- Data Analysis, Data Science
- Machine Learning, AI/ML
- Power BI, Tableau
- Excel, Advanced Excel
- Analytics Tools
- Big Data

### Soft Skills
- Communication Skills
- Team Collaboration
- Problem Solving
- Leadership
- Time Management
- Adaptability
- Critical Thinking

## Standard Job Fields

### Required Fields
- **title**: Job title
- **description**: Detailed job description
- **company_id**: Company ID (from companies table)
- **category_id**: Category ID (REQUIRED - from job_categories table)
- **location**: City/Location (e.g., "Bengaluru, Karnataka")
- **location_type**: remote, hybrid, or onsite
- **job_type**: full-time, part-time, contract, or internship
- **status**: active, published, draft, paused, closed, or expired

### Optional Fields
- **experience_level**: "fresher", "1 years", "2 years", "5 years", "10+ years"
- **salary_min**: Minimum salary (numeric)
- **salary_max**: Maximum salary (numeric)
- **currency**: Currency code (default: "INR")
- **required_skills**: Array of skills
- **preferred_skills**: Array of skills
- **benefits**: Array of benefits
- **application_deadline**: Date (YYYY-MM-DD)
- **is_remote_friendly**: boolean
- **featured**: boolean
- **urgent**: boolean

## Salary Ranges by Experience (INR)

- **Fresher**: 200K - 400K
- **1-2 years**: 400K - 700K
- **3-5 years**: 700K - 1,200K
- **5-10 years**: 1,200K - 2,500K
- **10+ years**: 2,500K - 5,000K

## Indian Tech Cities

- Bengaluru, Karnataka
- Hyderabad, Telangana
- Pune, Maharashtra
- Mumbai, Maharashtra
- Chennai, Tamil Nadu
- Delhi NCR
- Noida, Uttar Pradesh
- Gurugram, Haryana
- Kolkata, West Bengal
- Ahmedabad, Gujarat
- Kochi, Kerala
- Jaipur, Rajasthan

## Bulk Job Creation Notes

### Goal
Create 50 jobs per category (20 categories × 50 = 1000 jobs total)

### Distribution Strategy
1. Mix of experience levels (fresher to 10+ years)
2. Varied location types (remote, hybrid, onsite)
3. Different cities across India
4. Rotate through available companies
5. Relevant skills for each category
6. Realistic salary ranges based on experience

### API Endpoint
- **POST** `/api/job-listings`
- **Authentication**: Required (Admin/Company)
- **Headers**: 
  - Content-Type: application/json
  - Authorization: Bearer {token}
