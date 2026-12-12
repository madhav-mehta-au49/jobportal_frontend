#!/usr/bin/env python3
"""
Direct SQL Bulk Job Generator - Inserts jobs directly into database
This bypasses API validation issues and is faster
"""

import json
import random
from datetime import datetime, timedelta
import sys

# Import the job generation functions from the main script
sys.path.append('.')
from bulk_job_generator import (
    COMPANIES, CATEGORIES, generate_job, 
    generate_random_date, INDIAN_CITIES
)

def escape_sql_string(s):
    """Escape string for SQL"""
    if s is None:
        return 'NULL'
    return "'" + str(s).replace("'", "''").replace("\\", "\\\\") + "'"

def generate_sql_insert(job_data):
    """Generate SQL INSERT statement for a job"""
    
    # Convert arrays to JSON strings
    required_skills_json = json.dumps(job_data['required_skills'])
    preferred_skills_json = json.dumps(job_data['preferred_skills'])
    benefits_json = json.dumps(job_data['benefits'])
    
    # Requirements must also be JSON (it's stored as JSON in DB with CHECK constraint)
    # Split requirements by double newlines to create an array
    requirements_text = job_data['requirements']
    requirements_lines = [line.strip() for line in requirements_text.split('\n') if line.strip() and not line.strip().startswith('•')]
    # Group into meaningful sections but keep as array
    requirements_json = json.dumps(requirements_lines[:10])  # Take first 10 lines as array
    
    # Escape strings
    title = escape_sql_string(job_data['title'])
    description = escape_sql_string(job_data['description'])
    requirements = escape_sql_string(requirements_json)  # Use JSON version
    location = escape_sql_string(job_data['location'])
    
    # Build SQL
    sql = f"""INSERT INTO job_listings (
    company_id, category_id, title, description, requirements, benefits,
    location, location_type, job_type, experience_level,
    salary_min, salary_max, currency,
    required_skills, preferred_skills,
    is_remote_friendly, status, featured, urgent,
    posted_date, created_at, updated_at
) VALUES (
    {job_data['company_id']},
    {job_data['category_id']},
    {title},
    {description},
    {requirements},
    {escape_sql_string(benefits_json)},
    {location},
    {escape_sql_string(job_data['location_type'])},
    {escape_sql_string(job_data['job_type'])},
    {escape_sql_string(job_data['experience_level'])},
    {job_data['salary_min']},
    {job_data['salary_max']},
    {escape_sql_string(job_data['currency'])},
    {escape_sql_string(required_skills_json)},
    {escape_sql_string(preferred_skills_json)},
    {job_data['is_remote_friendly']},
    {escape_sql_string(job_data['status'])},
    {job_data['featured']},
    {job_data['urgent']},
    {escape_sql_string(job_data['posted_date'])},
    NOW(),
    NOW()
);"""
    
    return sql

def generate_all_sql():
    """Generate SQL file with all job insertions"""
    
    print("=" * 60)
    print("GENERATING SQL FOR BULK JOB INSERTION")
    print("=" * 60)
    
    sql_statements = []
    sql_statements.append("-- Bulk Job Insertion SQL")
    sql_statements.append(f"-- Generated: {datetime.now()}")
    sql_statements.append("-- Total jobs to insert: checking each category...\n")
    sql_statements.append("USE u402421085_jobportal;\n")
    sql_statements.append("START TRANSACTION;\n")
    
    total_jobs = 0
    company_index = 0
    
    for category in CATEGORIES:
        jobs_needed = category['target'] - category['current']
        
        if jobs_needed <= 0:
            print(f"⏭️  Skipping {category['name']} - Already has {category['current']} jobs")
            continue
        
        print(f"\n📂 {category['name']}: Generating {jobs_needed} jobs...")
        sql_statements.append(f"\n-- Category: {category['name']} ({jobs_needed} jobs)")
        
        for i in range(jobs_needed):
            company = COMPANIES[company_index % len(COMPANIES)]
            company_index += 1
            
            # Generate job data
            job_data = generate_job(category, company)
            
            # Generate SQL
            sql = generate_sql_insert(job_data)
            sql_statements.append(sql)
            
            total_jobs += 1
            
            if (i + 1) % 10 == 0:
                print(f"   Generated {i + 1}/{jobs_needed} SQL statements")
    
    sql_statements.append("\nCOMMIT;")
    sql_statements.append(f"\n-- Total jobs inserted: {total_jobs}")
    sql_statements.append("-- Verify with: SELECT category_id, COUNT(*) FROM job_listings GROUP BY category_id;")
    
    # Write to file
    output_file = 'bulk_jobs_insert.sql'
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write('\n'.join(sql_statements))
    
    print("\n" + "=" * 60)
    print("SQL GENERATION COMPLETE")
    print("=" * 60)
    print(f"📄 Output file: {output_file}")
    print(f"📊 Total jobs: {total_jobs}")
    print("\nTo execute on production server:")
    print(f"1. Upload file: scp -P 65002 {output_file} u402421085@46.17.172.171:~/")
    print(f"2. SSH: ssh -p 65002 u402421085@46.17.172.171")
    print(f"3. Execute: mysql -u u402421085_jobportal_user -pJobportal_01042025 u402421085_jobportal < ~/{output_file}")
    print("=" * 60)

if __name__ == "__main__":
    generate_all_sql()
