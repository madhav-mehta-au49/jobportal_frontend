#!/usr/bin/env python3
"""
Job Alerts Implementation Progress Tracker
Updates task completion status and manages workflow
"""

import json
import os
import subprocess
import threading
import time
from datetime import datetime
from pathlib import Path

class JobAlertsTaskManager:
    def __init__(self):
        self.base_path = Path("/home/asktech/Desktop/job_portal_2")
        self.frontend_path = self.base_path / "nextdashboard"
        self.backend_path = self.base_path / "jobportalbackend"
        self.memory_file = self.frontend_path / "docs" / "jobs_module" / "job_alerts_memory.json"
        self.task_file = self.frontend_path / "docs" / "jobs_module" / "task4_job_alerts_plan.md"
        self.load_memory()

    def load_memory(self):
        """Load existing memory or create new"""
        if self.memory_file.exists():
            with open(self.memory_file, 'r') as f:
                self.task_status = json.load(f)
        else:
            # Initialize with discovered information
            self.task_status = {
                "validation_results": {
                    "backend_routes_checked": True,
                    "no_existing_job_alerts": True,
                    "job_service_exists": True,
                    "frontend_structure_verified": True
                },
                "phase_1_validation": {
                    "1.1_backend_routes": "completed",
                    "1.2_database_migrations": "in_progress", 
                    "1.3_frontend_components": "completed",
                    "1.4_workflow_system": "completed"
                },
                "phase_2_backend": {
                    "2.1_job_alerts_migration": "pending",
                    "2.2_job_alert_model": "pending",
                    "2.3_job_alert_controller": "pending",
                    "2.4_api_routes": "pending",
                    "2.5_job_alert_service": "pending",
                    "2.6_email_service": "pending",
                    "2.7_smtp_config": "pending"
                },
                "phase_3_frontend": {
                    "3.1_job_service_update": "pending",
                    "3.2_job_alert_widget": "pending",
                    "3.3_job_detail_fix": "pending",
                    "3.4_jobs_page_fix": "pending",
                    "3.5_email_validation": "pending",
                    "3.6_mobile_responsive": "pending"
                },
                "phase_4_testing": {
                    "4.1_unit_tests_backend": "pending",
                    "4.2_unit_tests_frontend": "pending",
                    "4.3_integration_tests": "pending",
                    "4.4_mobile_responsive_tests": "pending",
                    "4.5_security_validation": "pending",
                    "4.6_linting_analysis": "pending"
                },
                "phase_5_deployment": {
                    "5.1_commit_push": "pending",
                    "5.2_api_docs": "pending",
                    "5.3_user_docs": "pending",
                    "5.4_final_validation": "pending"
                },
                "discovered_components": {
                    "existing_job_service": "/app/services/jobs/jobService.ts",
                    "api_base_url": "http://localhost:8000/api",
                    "existing_routes": [
                        "/job-listings",
                        "/job-listings/search", 
                        "/job-listings/{id}",
                        "/job-listings/{id}/similar"
                    ],
                    "job_cards_found": [
                        "/app/user/components/jobs/jobCard.tsx",
                        "/app/user/components/jobs/NormalJobCard.tsx",
                        "/app/user/components/jobs/JobCardFeatured.tsx"
                    ]
                },
                "last_updated": datetime.now().isoformat()
            }
            self.save_memory()

    def save_memory(self):
        """Save current status to memory"""
        self.task_status["last_updated"] = datetime.now().isoformat()
        os.makedirs(self.memory_file.parent, exist_ok=True)
        with open(self.memory_file, 'w') as f:
            json.dump(self.task_status, f, indent=2)

    def mark_task_completed(self, phase, task):
        """Mark a specific task as completed"""
        if phase in self.task_status and task in self.task_status[phase]:
            self.task_status[phase][task] = "completed"
            self.save_memory()
            print(f"✓ Marked {phase}.{task} as completed")
            self.update_task_file_checkmarks(phase, task)

    def update_task_file_checkmarks(self, phase, task):
        """Update task file with checkmarks"""
        try:
            with open(self.task_file, 'r') as f:
                content = f.read()
            
            # Map phase numbers to task patterns
            task_mappings = {
                "phase_1_validation": {
                    "1.1_backend_routes": "- [ ] 1.1 Verify backend routes and controllers existence",
                    "1.2_database_migrations": "- [ ] 1.2 Check database migrations for job alerts",
                    "1.3_frontend_components": "- [ ] 1.3 Validate frontend components structure",
                    "1.4_workflow_system": "- [ ] 1.4 Initialize workflow management system"
                }
            }
            
            if phase in task_mappings and task in task_mappings[phase]:
                old_line = task_mappings[phase][task]
                new_line = old_line.replace("- [ ]", "- [✓]")
                content = content.replace(old_line, new_line)
                
                with open(self.task_file, 'w') as f:
                    f.write(content)
                print(f"✓ Updated task file with checkmark for {task}")
        except Exception as e:
            print(f"⚠ Failed to update task file: {e}")

    def get_next_task(self):
        """Get the next pending task"""
        for phase, tasks in self.task_status.items():
            if isinstance(tasks, dict) and phase.startswith('phase_'):
                for task, status in tasks.items():
                    if status == "pending":
                        return phase, task
        return None, None

    def print_progress(self):
        """Print current progress"""
        print("\n🎯 Job Alerts Implementation Progress:")
        print("=" * 50)
        
        for phase, tasks in self.task_status.items():
            if isinstance(tasks, dict) and phase.startswith('phase_'):
                completed = sum(1 for status in tasks.values() if status == "completed")
                total = len(tasks)
                print(f"📋 {phase.replace('_', ' ').title()}: {completed}/{total} completed")
                
                for task, status in tasks.items():
                    icon = "✓" if status == "completed" else "🔄" if status == "in_progress" else "⏳"
                    print(f"   {icon} {task.replace('_', ' ')}")
        
        next_phase, next_task = self.get_next_task()
        if next_task:
            print(f"\n➡️  Next task: {next_phase}.{next_task}")

if __name__ == "__main__":
    manager = JobAlertsTaskManager()
    manager.print_progress()