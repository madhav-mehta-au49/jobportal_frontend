#!/usr/bin/env python3
"""
Bulk Job Generator for JobLumin
Generates realistic job postings with LLM-powered descriptions
"""

import requests
import json
import random
from datetime import datetime, timedelta
from typing import List, Dict, Any
import time

# API Configuration
API_BASE_URL = "https://api.joblumin.com/api"
# Admin token from backend
ADMIN_TOKEN = "359|2yyfDR76KDrylphhvffwJAb1YKndsJaBoEqjdPBta2bca1b5"

# Database Reference Data
COMPANIES = [
    {"id": 3, "name": "Belltech Infosystem"},
    {"id": 4, "name": "Hyluminix Infosystems"},
    {"id": 10, "name": "Divyateja IT Consultancy Services Pvt. Ltd."},
    {"id": 11, "name": "EMV Software Pvt Ltd"},
    {"id": 12, "name": "Bsquare IT Solution"},
    {"id": 13, "name": "Techmicra IT Solution"},
    {"id": 15, "name": "Webkik Services"},
    {"id": 16, "name": "Exclogy Software Solutions Pvt. Ltd"},
    {"id": 17, "name": "Phoenix Consultants"},
    {"id": 18, "name": "SmartX Technology"},
    {"id": 19, "name": "Globe Consultancy"}
]

CATEGORIES = [
    {"id": 1, "name": "Software Development", "current": 28, "target": 50},
    {"id": 2, "name": "Data Science & Analytics", "current": 6, "target": 50},
    {"id": 3, "name": "Design & Creative", "current": 3, "target": 50},
    {"id": 4, "name": "Product Management", "current": 4, "target": 50},
    {"id": 5, "name": "Marketing & Sales", "current": 6, "target": 50},
    {"id": 6, "name": "Operations & Management", "current": 2, "target": 50},
    {"id": 7, "name": "DevOps & Infrastructure", "current": 3, "target": 50},
    {"id": 8, "name": "Quality Assurance", "current": 7, "target": 50},
    {"id": 9, "name": "Customer Success", "current": 2, "target": 50},
    {"id": 10, "name": "Finance & Accounting", "current": 1, "target": 50},
    {"id": 11, "name": "Human Resources", "current": 3, "target": 50},
    {"id": 12, "name": "Legal & Compliance", "current": 1, "target": 50},
    {"id": 13, "name": "Custom Software Development", "current": 3, "target": 50},
    {"id": 14, "name": "Cloud Computing", "current": 1, "target": 50},
    {"id": 15, "name": "Sales & Business Development", "current": 1, "target": 50},
    {"id": 16, "name": "Full Stack Development", "current": 8, "target": 50},
    {"id": 17, "name": "Front End Development", "current": 10, "target": 50},
    {"id": 18, "name": "Project Management", "current": 1, "target": 50},
    {"id": 19, "name": "IT Project Coordination", "current": 0, "target": 50},
    {"id": 20, "name": "Business Development Manager", "current": 1, "target": 50}
]

INDIAN_CITIES = [
    "Bengaluru, Karnataka",
    "Hyderabad, Telangana",
    "Pune, Maharashtra",
    "Mumbai, Maharashtra",
    "Chennai, Tamil Nadu",
    "Delhi NCR",
    "Noida, Uttar Pradesh",
    "Gurugram, Haryana",
    "Kolkata, West Bengal",
    "Ahmedabad, Gujarat",
    "Kochi, Kerala",
    "Jaipur, Rajasthan"
]

# Job Titles by Category (LinkedIn/Naukri inspired)
JOB_TITLES_BY_CATEGORY = {
    1: [  # Software Development
        "Backend Developer", "Full Stack Engineer", "API Developer", "Microservices Developer",
        "Node.js Developer", "Python Developer", "Java Developer", "Ruby Developer",
        "Go Developer", "Rust Developer", "Software Engineer", "Senior Software Developer",
        "Lead Software Engineer", "Software Architect", "Application Developer",
        "Database Developer", ".NET Developer", "PHP Developer", "C++ Developer",
        "Software Development Engineer", "Platform Engineer", "Systems Developer"
    ],
    2: [  # Data Science & Analytics
        "Data Analyst", "Data Scientist", "Machine Learning Engineer", "ML Ops Engineer",
        "AI Research Engineer", "Business Intelligence Analyst", "Data Engineer",
        "Big Data Engineer", "Analytics Engineer", "Quantitative Analyst",
        "Research Scientist", "Computer Vision Engineer", "NLP Engineer",
        "Deep Learning Engineer", "Data Architect", "BI Developer",
        "Statistical Analyst", "Data Visualization Specialist", "Analytics Consultant",
        "Predictive Modeler", "Senior Data Scientist", "Lead Data Engineer"
    ],
    3: [  # Design & Creative
        "UI/UX Designer", "Product Designer", "Graphic Designer", "Visual Designer",
        "Interaction Designer", "Motion Graphics Designer", "Brand Designer",
        "UX Researcher", "Design Lead", "Creative Director", "Art Director",
        "Illustrator", "3D Designer", "Game Designer", "Web Designer",
        "Mobile App Designer", "Design Systems Designer", "Experience Designer",
        "Content Designer", "Service Designer", "UI Designer", "Senior UX Designer"
    ],
    4: [  # Product Management
        "Product Manager", "Senior Product Manager", "Associate Product Manager",
        "Technical Product Manager", "Product Owner", "Product Lead",
        "VP of Product", "Head of Product", "Product Strategy Manager",
        "Growth Product Manager", "Data Product Manager", "AI Product Manager",
        "Platform Product Manager", "Principal Product Manager", "Product Analyst",
        "Product Marketing Manager", "Product Operations Manager", "Agile Product Owner",
        "Digital Product Manager", "B2B Product Manager", "Consumer Product Manager"
    ],
    5: [  # Marketing & Sales
        "Digital Marketing Manager", "Marketing Executive", "Sales Manager",
        "Business Development Executive", "Marketing Analyst", "Content Marketing Manager",
        "SEO Specialist", "SEM Specialist", "Social Media Manager", "Brand Manager",
        "Growth Marketing Manager", "Performance Marketing Manager", "Marketing Coordinator",
        "Sales Executive", "Account Manager", "Inside Sales Representative",
        "Email Marketing Specialist", "Marketing Automation Specialist", "Demand Generation Manager",
        "Field Marketing Manager", "Channel Marketing Manager", "Product Marketing Manager"
    ],
    6: [  # Operations & Management
        "Operations Manager", "Operations Analyst", "Business Operations Manager",
        "Operations Coordinator", "Supply Chain Manager", "Logistics Manager",
        "Process Improvement Manager", "Operations Lead", "Chief Operating Officer",
        "VP Operations", "Regional Operations Manager", "Operations Director",
        "Facilities Manager", "Operations Specialist", "Business Process Manager",
        "Vendor Management Specialist", "Operations Consultant", "Program Manager",
        "Operational Excellence Manager", "Strategic Operations Manager", "Operations Head"
    ],
    7: [  # DevOps & Infrastructure
        "DevOps Engineer", "Site Reliability Engineer", "Cloud Engineer",
        "Infrastructure Engineer", "Platform Engineer", "DevOps Architect",
        "Build & Release Engineer", "Automation Engineer", "Systems Engineer",
        "Cloud Architect", "Kubernetes Engineer", "AWS Solutions Architect",
        "Azure DevOps Engineer", "CI/CD Engineer", "Infrastructure Architect",
        "Cloud Security Engineer", "Network Engineer", "Linux Administrator",
        "Container Engineer", "Senior DevOps Engineer", "Lead SRE", "DevSecOps Engineer"
    ],
    8: [  # Quality Assurance
        "QA Engineer", "Test Engineer", "Automation Test Engineer", "SDET",
        "QA Lead", "Test Analyst", "Manual Tester", "Performance Test Engineer",
        "Security Test Engineer", "QA Architect", "Quality Manager",
        "Test Automation Architect", "Mobile QA Engineer", "API Test Engineer",
        "ETL Tester", "Database Tester", "UAT Tester", "Regression Tester",
        "Selenium Tester", "QA Consultant", "Test Manager", "Senior QA Engineer"
    ],
    9: [  # Customer Success
        "Customer Success Manager", "Customer Support Engineer", "Technical Support Engineer",
        "Customer Success Specialist", "Client Success Manager", "Customer Experience Manager",
        "Support Team Lead", "Customer Onboarding Specialist", "Customer Success Lead",
        "Enterprise Customer Success Manager", "Customer Success Operations Manager",
        "Customer Advocate", "Technical Account Manager", "Customer Engagement Manager",
        "Customer Success Analyst", "Renewal Manager", "Customer Success Director",
        "VP Customer Success", "Head of Customer Success", "Support Operations Manager"
    ],
    10: [  # Finance & Accounting
        "Financial Analyst", "Accountant", "Senior Accountant", "Finance Manager",
        "Controller", "Financial Controller", "Accounts Payable Specialist",
        "Accounts Receivable Specialist", "Tax Analyst", "Audit Manager",
        "Internal Auditor", "Financial Planning & Analysis Manager", "Treasury Analyst",
        "Cost Accountant", "Management Accountant", "Revenue Accountant",
        "Finance Business Partner", "CFO", "Finance Director", "Accounting Manager",
        "Payroll Specialist", "Budget Analyst"
    ],
    11: [  # Human Resources
        "HR Manager", "HR Business Partner", "Recruiter", "Technical Recruiter",
        "Talent Acquisition Specialist", "HR Generalist", "HR Coordinator",
        "Compensation & Benefits Analyst", "Training & Development Manager",
        "Organizational Development Specialist", "Employee Relations Manager",
        "HR Operations Manager", "HRIS Analyst", "Diversity & Inclusion Manager",
        "People Operations Manager", "Talent Management Specialist", "HR Director",
        "VP of HR", "Chief People Officer", "Learning & Development Manager",
        "Performance Management Specialist", "Recruitment Lead"
    ],
    12: [  # Legal & Compliance
        "Legal Counsel", "Corporate Lawyer", "Compliance Manager", "Legal Manager",
        "Contract Manager", "Legal Analyst", "Compliance Analyst", "Risk Manager",
        "Regulatory Affairs Specialist", "Intellectual Property Lawyer",
        "Data Privacy Officer", "Compliance Officer", "Legal Operations Manager",
        "General Counsel", "Senior Legal Counsel", "Corporate Secretary",
        "Legal Associate", "Paralegal", "Contract Specialist", "Compliance Consultant",
        "Risk & Compliance Manager", "Chief Legal Officer"
    ],
    13: [  # Custom Software Development
        "Custom Software Developer", "Enterprise Software Engineer", "Solutions Developer",
        "Application Development Consultant", "Software Solutions Architect",
        "Custom Application Developer", "Bespoke Software Engineer",
        "Enterprise Solutions Developer", "Software Consultant", "Technical Consultant",
        "Solutions Engineer", "Implementation Engineer", "Integration Developer",
        "Enterprise Software Architect", "Custom Solutions Developer",
        "Software Engineering Consultant", "Application Architect", "Technical Solutions Engineer",
        "Delivery Architect", "Client Solutions Developer", "Software Implementation Specialist"
    ],
    14: [  # Cloud Computing
        "Cloud Solutions Architect", "Cloud Engineer", "AWS Architect",
        "Azure Cloud Engineer", "GCP Engineer", "Cloud Consultant",
        "Cloud Infrastructure Engineer", "Cloud Security Engineer",
        "Cloud DevOps Engineer", "Multi-Cloud Architect", "Cloud Migration Engineer",
        "Cloud Operations Engineer", "Cloud Platform Engineer", "Cloud Networking Engineer",
        "Cloud Database Administrator", "Cloud Application Developer",
        "Serverless Developer", "Cloud Support Engineer", "Cloud Architect",
        "Senior Cloud Engineer", "Lead Cloud Architect", "Cloud Technologies Manager"
    ],
    15: [  # Sales & Business Development
        "Business Development Manager", "Sales Development Representative",
        "Enterprise Sales Manager", "Account Executive", "Sales Director",
        "Regional Sales Manager", "Inside Sales Manager", "Field Sales Executive",
        "Business Development Executive", "Strategic Partnerships Manager",
        "Channel Sales Manager", "Key Account Manager", "Sales Operations Manager",
        "VP of Sales", "Chief Revenue Officer", "Head of Sales",
        "Sales Enablement Manager", "Territory Manager", "Sales Engineer",
        "Solution Sales Manager", "B2B Sales Manager", "Commercial Manager"
    ],
    16: [  # Full Stack Development
        "Full Stack Developer", "Full Stack Engineer", "MERN Stack Developer",
        "MEAN Stack Developer", "Full Stack Web Developer", "Full Stack Software Engineer",
        "Senior Full Stack Developer", "Lead Full Stack Engineer",
        "Full Stack Architect", "Full Stack JavaScript Developer",
        "Full Stack Python Developer", "Full Stack Java Developer",
        "Full Stack .NET Developer", "Full Stack PHP Developer",
        "Full Stack Mobile Developer", "Full Stack Cloud Developer",
        "Full Stack Application Developer", "Full Stack Solutions Developer",
        "Principal Full Stack Engineer", "Staff Full Stack Engineer"
    ],
    17: [  # Front End Development
        "Frontend Developer", "React Developer", "Angular Developer", "Vue.js Developer",
        "UI Developer", "JavaScript Developer", "TypeScript Developer",
        "Senior Frontend Engineer", "Lead Frontend Developer", "Frontend Architect",
        "Mobile Frontend Developer", "Web Frontend Engineer", "HTML/CSS Developer",
        "Frontend Performance Engineer", "Accessibility Engineer", "Frontend Tech Lead",
        "React Native Developer", "Next.js Developer", "Frontend Team Lead",
        "Principal Frontend Engineer", "Staff Frontend Developer"
    ],
    18: [  # Project Management
        "Project Manager", "Technical Project Manager", "IT Project Manager",
        "Senior Project Manager", "Program Manager", "Delivery Manager",
        "Project Coordinator", "PMO Lead", "Agile Project Manager",
        "Scrum Master", "Project Management Consultant", "Portfolio Manager",
        "Project Director", "VP of Project Management", "Project Lead",
        "Infrastructure Project Manager", "Software Project Manager",
        "Digital Project Manager", "Project Management Officer",
        "Enterprise Project Manager", "Strategic Project Manager"
    ],
    19: [  # IT Project Coordination
        "IT Project Coordinator", "Technical Coordinator", "Project Scheduler",
        "IT Delivery Coordinator", "Technology Coordinator", "Implementation Coordinator",
        "Systems Coordinator", "IT Operations Coordinator", "Technical Project Coordinator",
        "Software Delivery Coordinator", "Agile Coordinator", "Sprint Coordinator",
        "Release Coordinator", "Deployment Coordinator", "Change Coordinator",
        "IT Support Coordinator", "Infrastructure Coordinator", "Application Coordinator",
        "Development Coordinator", "QA Coordinator", "Production Coordinator"
    ],
    20: [  # Business Development Manager
        "Business Development Manager", "Senior Business Development Manager",
        "Strategic Business Development Manager", "Enterprise Business Development Manager",
        "Regional Business Development Manager", "International Business Development Manager",
        "Business Development Lead", "Business Development Director",
        "VP Business Development", "Head of Business Development",
        "Corporate Business Development Manager", "B2B Business Development Manager",
        "Digital Business Development Manager", "Channel Business Development Manager",
        "Alliance Manager", "Partnership Manager", "Growth Manager",
        "Strategic Alliances Manager", "Business Growth Manager",
        "Market Development Manager", "Business Expansion Manager"
    ]
}

# Skills by Category
SKILLS_BY_CATEGORY = {
    1: ["Python", "Java", "JavaScript", "Node.js", "React", "Angular", "SQL", "MongoDB", "AWS", "Docker", "Git", "REST API", "Microservices", "GraphQL", "PostgreSQL", "Redis", "TypeScript", "Spring Boot", "Django", "Flask"],
    2: ["Python", "R", "SQL", "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "Pandas", "NumPy", "Scikit-learn", "Data Visualization", "Tableau", "Power BI", "Statistics", "Big Data", "Spark", "Hadoop", "Azure ML", "AWS SageMaker", "NLP"],
    3: ["Figma", "Adobe XD", "Sketch", "Photoshop", "Illustrator", "InDesign", "UI/UX Design", "Wireframing", "Prototyping", "User Research", "Design Systems", "After Effects", "Principle", "InVision", "Zeplin", "Adobe Creative Suite", "Typography", "Color Theory"],
    4: ["Product Strategy", "Roadmap Planning", "Agile", "Scrum", "User Stories", "JIRA", "Market Research", "A/B Testing", "Analytics", "SQL", "Product Analytics", "Stakeholder Management", "Prioritization", "Competitive Analysis", "Go-to-Market Strategy"],
    5: ["Digital Marketing", "SEO", "SEM", "Google Ads", "Facebook Ads", "Content Marketing", "Email Marketing", "Social Media Marketing", "Marketing Automation", "HubSpot", "Salesforce", "Google Analytics", "CRM", "Lead Generation", "Brand Management"],
    6: ["Operations Management", "Process Improvement", "Lean Six Sigma", "Project Management", "Supply Chain", "Logistics", "Vendor Management", "Excel", "Data Analysis", "ERP", "SAP", "Business Analysis", "KPI Management", "Resource Planning"],
    7: ["AWS", "Azure", "GCP", "Docker", "Kubernetes", "Jenkins", "CI/CD", "Terraform", "Ansible", "Linux", "Python", "Bash", "Git", "Monitoring", "Prometheus", "Grafana", "ELK Stack", "Infrastructure as Code", "CloudFormation"],
    8: ["Selenium", "Automation Testing", "Manual Testing", "JIRA", "Test Planning", "Bug Tracking", "API Testing", "Postman", "JUnit", "TestNG", "Cypress", "Appium", "Performance Testing", "Load Testing", "Regression Testing"],
    9: ["Customer Success", "CRM", "Salesforce", "Zendesk", "Customer Support", "Communication Skills", "Problem Solving", "Technical Support", "Product Knowledge", "Customer Onboarding", "Account Management", "Relationship Building"],
    10: ["Accounting", "Financial Analysis", "Excel", "QuickBooks", "SAP", "Tally", "Financial Reporting", "Budgeting", "Forecasting", "Taxation", "Audit", "GAAP", "Financial Modeling", "ERP", "Cost Analysis"],
    11: ["Recruitment", "Talent Acquisition", "HR Management", "HRIS", "Workday", "Performance Management", "Employee Relations", "Training & Development", "Compensation & Benefits", "Labor Laws", "Organizational Development"],
    12: ["Legal Research", "Contract Management", "Compliance", "Corporate Law", "Regulatory Affairs", "Risk Management", "Legal Documentation", "Negotiation", "Intellectual Property", "Data Privacy", "GDPR", "Legal Analysis"],
    13: ["Custom Software Development", "Requirements Gathering", "Solution Architecture", "System Design", "Agile Development", "Client Management", "Technical Consulting", "Enterprise Architecture", "Integration", "API Design"],
    14: ["AWS", "Azure", "GCP", "Cloud Architecture", "Cloud Migration", "Cloud Security", "Serverless", "Lambda", "Cloud Native", "Containerization", "Microservices", "DevOps", "Cloud Networking", "Cloud Storage"],
    15: ["Business Development", "Sales Strategy", "Lead Generation", "B2B Sales", "Negotiation", "CRM", "Salesforce", "Market Analysis", "Relationship Building", "Pipeline Management", "Sales Forecasting"],
    16: ["JavaScript", "TypeScript", "React", "Node.js", "Angular", "Vue.js", "MongoDB", "PostgreSQL", "REST API", "GraphQL", "Docker", "AWS", "Git", "HTML/CSS", "Express.js", "Next.js", "Redux"],
    17: ["React", "Angular", "Vue.js", "JavaScript", "TypeScript", "HTML", "CSS", "SASS", "Responsive Design", "Redux", "Webpack", "Git", "REST API", "UI/UX", "Jest", "React Native", "Next.js"],
    18: ["Project Management", "Agile", "Scrum", "PMP", "JIRA", "MS Project", "Stakeholder Management", "Risk Management", "Budget Management", "Resource Planning", "Gantt Charts", "Waterfall", "Kanban"],
    19: ["Project Coordination", "JIRA", "MS Project", "Documentation", "Communication Skills", "Agile", "Scrum", "Task Management", "Schedule Management", "Stakeholder Communication", "Status Reporting"],
    20: ["Business Development", "Strategic Planning", "Client Relationship Management", "Sales Strategy", "Market Analysis", "Negotiation", "CRM", "Salesforce", "Partnership Development", "Revenue Growth"]
}

def generate_random_date(days_back=60):
    """Generate random date within last N days with proper timestamp"""
    today = datetime.now()
    random_days = random.randint(0, days_back)
    
    # Weighted towards recent dates
    if random.random() < 0.4:  # 40% in last 2 weeks
        random_days = random.randint(0, 14)
    elif random.random() < 0.7:  # 30% in weeks 3-4
        random_days = random.randint(15, 28)
    elif random.random() < 0.9:  # 20% in weeks 5-6
        random_days = random.randint(29, 42)
    
    # Generate backdated datetime with random time of day
    backdated = today - timedelta(days=random_days)
    # Set a random time during business hours (9 AM - 6 PM)
    hour = random.randint(9, 18)
    minute = random.randint(0, 59)
    second = random.randint(0, 59)
    backdated = backdated.replace(hour=hour, minute=minute, second=second)
    
    # Return as MySQL datetime format
    return backdated.strftime('%Y-%m-%d %H:%M:%S')

def get_salary_range(experience):
    """Get salary range based on experience"""
    ranges = {
        "fresher": (200000, 400000),
        "1 year": (400000, 600000),
        "2 years": (500000, 800000),
        "3 years": (700000, 1000000),
        "4 years": (800000, 1200000),
        "5 years": (1000000, 1500000),
        "7 years": (1500000, 2500000),
        "10 years": (2500000, 4000000),
        "10+ years": (3000000, 6000000)
    }
    return ranges.get(experience, (500000, 1000000))

def generate_job_description(title, category_name, company_name, experience, skills):
    """Generate realistic job description"""
    
    templates = [
        f"""We are seeking a talented {title} to join our dynamic team at {company_name}. 

About the Role:
As a {title}, you will be responsible for developing and implementing innovative solutions that drive business growth. You will work closely with cross-functional teams to deliver high-quality products and services.

Key Responsibilities:
• Design, develop, and maintain scalable applications and systems
• Collaborate with product managers, designers, and other engineers
• Write clean, maintainable, and efficient code
• Participate in code reviews and provide constructive feedback
• Troubleshoot and debug issues in production environments
• Stay updated with industry trends and emerging technologies
• Mentor junior team members and contribute to team knowledge sharing

Requirements:
• {experience} of relevant experience in {category_name}
• Strong proficiency in {', '.join(skills[:3])}
• Experience with {', '.join(skills[3:6])}
• Excellent problem-solving and analytical skills
• Strong communication and teamwork abilities
• Bachelor's degree in Computer Science or related field (or equivalent experience)

Nice to Have:
• Experience with {', '.join(skills[6:8]) if len(skills) > 6 else 'modern development practices'}
• Knowledge of agile methodologies
• Contributions to open-source projects

What We Offer:
• Competitive salary and benefits package
• Flexible work arrangements
• Learning and development opportunities
• Collaborative and inclusive work environment
• Health insurance and wellness programs
• Performance bonuses and stock options""",

        f"""Join {company_name} as a {title}!

Company Overview:
{company_name} is a leading technology company focused on delivering innovative solutions. We're growing rapidly and looking for talented individuals to join our team.

Position Summary:
We're looking for an experienced {title} with {experience} of experience to help us build cutting-edge products. This role offers the opportunity to work on challenging projects and make a real impact.

What You'll Do:
• Develop and implement technical solutions using {', '.join(skills[:2])}
• Work collaboratively with engineering, product, and design teams
• Participate in architectural decisions and technical planning
• Optimize application performance and scalability
• Ensure code quality through testing and reviews
• Document technical specifications and processes
• Contribute to continuous improvement initiatives

Must-Have Skills:
• Proven experience with {', '.join(skills[:4])}
• Strong understanding of software development principles
• Experience with version control systems (Git)
• Excellent debugging and troubleshooting skills
• Ability to work independently and in team settings

Preferred Qualifications:
• Experience with {', '.join(skills[4:7]) if len(skills) > 4 else 'cloud platforms'}
• Familiarity with CI/CD pipelines
• Track record of delivering projects on time
• Strong attention to detail

Benefits:
• Competitive compensation
• Remote work options
• Professional development budget
• Team outings and events
• Modern office facilities""",

        f"""{company_name} is hiring a {title}!

About Us:
We are a fast-growing technology company committed to innovation and excellence. Our team is passionate about building products that make a difference.

Role Description:
We are seeking a skilled {title} with {experience} of experience to join our {category_name} team. You will play a key role in designing and developing solutions that meet our clients' needs.

Your Responsibilities:
• Build and maintain high-quality software applications
• Collaborate with stakeholders to understand requirements
• Design scalable and efficient system architectures
• Implement best practices for code quality and testing
• Monitor and optimize system performance
• Participate in agile ceremonies and sprint planning
• Provide technical guidance to team members

Required Skills:
• Hands-on experience with {', '.join(skills[:3])}
• Proficiency in {', '.join(skills[3:5])}
• Strong foundation in data structures and algorithms
• Experience with RESTful APIs and web services
• Excellent written and verbal communication skills

Bonus Points:
• Certifications in relevant technologies
• Experience in {category_name} domain
• Previous startup experience
• Active tech community participation

Why Join Us:
• Innovative projects and latest technologies
• Flexible working hours
• Comprehensive health coverage
• Annual performance bonuses
• Career growth opportunities
• Friendly and supportive team culture"""
    ]
    
    return random.choice(templates)

def generate_job_benefits():
    """Generate random benefits list"""
    all_benefits = [
        "Health Insurance",
        "Dental Insurance",
        "Vision Insurance",
        "Life Insurance",
        "Flexible Work Hours",
        "Work From Home",
        "Paid Time Off",
        "Sick Leave",
        "Parental Leave",
        "401(k) Matching",
        "Stock Options",
        "Performance Bonus",
        "Learning & Development Budget",
        "Gym Membership",
        "Free Snacks & Beverages",
        "Team Outings",
        "Conference Attendance",
        "Remote Work Allowance",
        "Commuter Benefits",
        "Employee Assistance Program"
    ]
    return random.sample(all_benefits, random.randint(5, 10))

def generate_job(category: Dict, company: Dict) -> Dict[str, Any]:
    """Generate a single job posting"""
    
    # Select random job title from category
    available_titles = JOB_TITLES_BY_CATEGORY.get(category['id'], [f"{category['name']} Specialist"])
    title = random.choice(available_titles)
    
    # Experience level distribution
    experience_options = ["fresher", "1 year", "2 years", "3 years", "4 years", "5 years", "7 years", "10 years", "10+ years"]
    experience_weights = [0.15, 0.20, 0.20, 0.15, 0.10, 0.10, 0.05, 0.03, 0.02]
    experience = random.choices(experience_options, weights=experience_weights)[0]
    
    # Skills selection
    available_skills = SKILLS_BY_CATEGORY.get(category['id'], ["Communication", "Problem Solving", "Teamwork"])
    required_skills = random.sample(available_skills, min(random.randint(4, 6), len(available_skills)))
    preferred_skills = random.sample([s for s in available_skills if s not in required_skills], 
                                    min(random.randint(2, 4), len(available_skills) - len(required_skills)))
    
    # Location and type
    location = random.choice(INDIAN_CITIES)
    location_types = ["onsite", "hybrid", "remote"]
    location_type_weights = [0.40, 0.35, 0.25]
    location_type = random.choices(location_types, weights=location_type_weights)[0]
    
    job_types = ["Full-time", "Contract", "Part-time", "Internship"]
    job_type_weights = [0.75, 0.15, 0.08, 0.02]
    job_type = random.choices(job_types, weights=job_type_weights)[0]
    
    # Salary
    salary_min, salary_max = get_salary_range(experience)
    
    # Generate description
    description = generate_job_description(title, category['name'], company['name'], experience, required_skills)
    
    # Requirements section
    requirements = f"""Required Experience: {experience}

Technical Skills:
{chr(10).join([f'• {skill}' for skill in required_skills])}

Preferred Skills:
{chr(10).join([f'• {skill}' for skill in preferred_skills])}

General Requirements:
• Strong problem-solving and analytical abilities
• Excellent communication skills
• Ability to work in a fast-paced environment
• Bachelor's degree in relevant field or equivalent experience
• Team player with collaborative mindset"""
    
    # Featured and urgent flags
    featured = random.random() < 0.10  # 10% featured
    urgent = random.random() < 0.05    # 5% urgent
    
    # Format skills and benefits as JSON arrays (API expects this format)
    benefits_list = generate_job_benefits()
    posted_date = generate_random_date()
    
    job_data = {
        "title": title,
        "description": description,
        "requirements": requirements,
        "benefits": benefits_list,  # Array will be JSON encoded by requests
        "company_id": company['id'],
        "category_id": category['id'],
        "location": location,
        "location_type": location_type,
        "job_type": job_type,
        "experience_level": experience,
        "salary_min": float(salary_min),
        "salary_max": float(salary_max),
        "currency": "INR",
        "required_skills": required_skills,  # Array will be JSON encoded by requests
        "preferred_skills": preferred_skills,  # Array will be JSON encoded by requests
        "is_remote_friendly": 1 if location_type in ["remote", "hybrid"] else 0,
        "status": "active",
        "featured": 1 if featured else 0,
        "urgent": 1 if urgent else 0,
        "posted_date": posted_date,
        "created_at": posted_date,  # Ensure created_at matches posted_date for backdating
        "updated_at": posted_date   # Ensure updated_at matches posted_date for backdating
    }
    
    return job_data

def post_job_to_api(job_data: Dict[str, Any]) -> bool:
    """Post job to backend API"""
    headers = {
        "Authorization": f"Bearer {ADMIN_TOKEN}",
        "Content-Type": "application/json",
        "Accept": "application/json"
    }
    
    try:
        # Use admin endpoint for job creation
        response = requests.post(
            f"{API_BASE_URL}/admin/jobs",
            headers=headers,
            json=job_data,
            timeout=30
        )
        
        if response.status_code in [200, 201]:
            print(f"✅ Created: {job_data['title']} at {job_data['company_id']}")
            return True
        else:
            print(f"❌ Failed: {job_data['title']} - Status: {response.status_code}")
            print(f"   Response: {response.text[:200]}")
            return False
            
    except Exception as e:
        print(f"❌ Error posting job: {str(e)}")
        return False

def generate_and_post_jobs():
    """Main function to generate and post all jobs"""
    
    print("=" * 60)
    print("BULK JOB GENERATOR FOR JOBLUMIN")
    print("=" * 60)
    print(f"\nTarget: 50 jobs per category")
    print(f"Total categories: {len(CATEGORIES)}")
    print(f"Total companies: {len(COMPANIES)}")
    print("\n" + "=" * 60 + "\n")
    
    total_created = 0
    total_failed = 0
    company_index = 0
    
    for category in CATEGORIES:
        jobs_needed = category['target'] - category['current']
        
        if jobs_needed <= 0:
            print(f"⏭️  Skipping {category['name']} - Already has {category['current']} jobs")
            continue
        
        print(f"\n📂 Category: {category['name']}")
        print(f"   Current: {category['current']} | Need: {jobs_needed} | Target: {category['target']}")
        print(f"   {'─' * 55}")
        
        for i in range(jobs_needed):
            # Rotate through companies
            company = COMPANIES[company_index % len(COMPANIES)]
            company_index += 1
            
            # Generate job
            job_data = generate_job(category, company)
            
            # Post to API
            success = post_job_to_api(job_data)
            
            if success:
                total_created += 1
            else:
                total_failed += 1
            
            # Rate limiting - small delay between requests
            time.sleep(0.5)
            
            # Progress indicator
            if (i + 1) % 10 == 0:
                print(f"   Progress: {i + 1}/{jobs_needed} jobs created")
        
        print(f"   ✅ Completed {category['name']}: {jobs_needed} jobs created")
    
    print("\n" + "=" * 60)
    print("SUMMARY")
    print("=" * 60)
    print(f"✅ Successfully created: {total_created} jobs")
    print(f"❌ Failed: {total_failed} jobs")
    print(f"📊 Total processed: {total_created + total_failed} jobs")
    print("=" * 60)

def save_jobs_to_file():
    """Generate jobs and save to JSON file for review"""
    all_jobs = []
    company_index = 0
    
    for category in CATEGORIES:
        jobs_needed = category['target'] - category['current']
        
        if jobs_needed <= 0:
            continue
        
        for i in range(jobs_needed):
            company = COMPANIES[company_index % len(COMPANIES)]
            company_index += 1
            
            job_data = generate_job(category, company)
            all_jobs.append(job_data)
    
    # Save to file
    with open('generated_jobs.json', 'w', encoding='utf-8') as f:
        json.dump(all_jobs, f, indent=2, ensure_ascii=False)
    
    print(f"✅ Generated {len(all_jobs)} jobs and saved to generated_jobs.json")
    print("   Review the file before posting to API")

def test_api_connection():
    """Test API connection and authentication"""
    print("=" * 60)
    print("API CONNECTION TEST")
    print("=" * 60)
    print(f"\nAPI Base URL: {API_BASE_URL}")
    print(f"Token Set: {'Yes' if ADMIN_TOKEN != 'YOUR_ADMIN_TOKEN_HERE' else 'No'}")
    
    if ADMIN_TOKEN == "YOUR_ADMIN_TOKEN_HERE":
        print("\n❌ ERROR: Admin token not configured!")
        print("   Please update ADMIN_TOKEN in the script")
        return False
    
    # Test with a simple GET request first
    headers = {
        "Authorization": f"Bearer {ADMIN_TOKEN}",
        "Content-Type": "application/json"
    }
    
    try:
        print("\n🔍 Testing connection to API...")
        response = requests.get(f"{API_BASE_URL}/job-categories", headers=headers, timeout=10)
        
        if response.status_code == 200:
            print("✅ API connection successful!")
            print(f"   Status: {response.status_code}")
            return True
        elif response.status_code == 401:
            print("❌ Authentication failed!")
            print("   Status: 401 Unauthorized")
            print("   Please check your admin token")
            return False
        else:
            print(f"⚠️  Unexpected response: {response.status_code}")
            print(f"   Response: {response.text[:200]}")
            return False
            
    except requests.exceptions.ConnectionError:
        print("❌ Connection Error!")
        print(f"   Cannot connect to {API_BASE_URL}")
        print("   Please check the URL and network connection")
        return False
    except Exception as e:
        print(f"❌ Error: {str(e)}")
        return False

def test_with_small_dataset():
    """Test by creating 5 jobs (1 per company cycle)"""
    print("\n" + "=" * 60)
    print("SMALL DATASET TEST - Creating 5 sample jobs")
    print("=" * 60)
    
    # Test with first category only
    category = CATEGORIES[0]  # Software Development
    test_jobs = 5
    
    print(f"\nCategory: {category['name']}")
    print(f"Creating {test_jobs} test jobs...")
    print("─" * 60)
    
    success_count = 0
    failed_count = 0
    
    for i in range(test_jobs):
        company = COMPANIES[i % len(COMPANIES)]
        
        # Generate job
        job_data = generate_job(category, company)
        
        print(f"\n{i+1}. {job_data['title']}")
        print(f"   Company: {company['name']}")
        print(f"   Location: {job_data['location']}")
        print(f"   Experience: {job_data['experience_level']}")
        print(f"   Skills: {', '.join(job_data['required_skills'][:3])}")
        
        # Post to API
        success = post_job_to_api(job_data)
        
        if success:
            success_count += 1
        else:
            failed_count += 1
        
        time.sleep(1)  # 1 second delay for testing
    
    print("\n" + "=" * 60)
    print("TEST SUMMARY")
    print("=" * 60)
    print(f"✅ Success: {success_count}/{test_jobs}")
    print(f"❌ Failed: {failed_count}/{test_jobs}")
    
    if success_count == test_jobs:
        print("\n🎉 All test jobs created successfully!")
        print("   You can now run the full batch with confidence.")
        return True
    else:
        print("\n⚠️  Some jobs failed. Please review errors above.")
        return False

if __name__ == "__main__":
    import sys
    
    if len(sys.argv) > 1 and sys.argv[1] == "--preview":
        print("📝 Generating jobs to file for preview...")
        save_jobs_to_file()
    elif len(sys.argv) > 1 and sys.argv[1] == "--test":
        print("🧪 Running API connection test...")
        if test_api_connection():
            print("\n🧪 Running small dataset test...")
            test_with_small_dataset()
    elif len(sys.argv) > 1 and sys.argv[1] == "--test-connection":
        test_api_connection()
    else:
        print("⚠️  WARNING: This will create 909 new jobs in the database!")
        print("   Make sure ADMIN_TOKEN is set correctly")
        print("\nAvailable options:")
        print("  --preview          Generate jobs to JSON file")
        print("  --test-connection  Test API connection only")
        print("  --test             Test with 5 sample jobs")
        print("\nRecommended: Run --test first before full execution")
        
        confirm = input("\nDo you want to proceed with FULL execution? (yes/no): ")
        if confirm.lower() == 'yes':
            generate_and_post_jobs()
        else:
            print("❌ Cancelled")
