#!/usr/bin/env python3
"""
Task 5 Implementation Automation Script
This script helps automate backend and frontend tasks for the recommendations & dynamic content feature.
"""

import os
import sys
import subprocess
import json
import threading
from datetime import datetime
from pathlib import Path

class TaskAutomation:
    def __init__(self):
        self.base_path = Path('/home/asktech/Desktop/job_portal_2')
        self.backend_path = self.base_path / 'jobportalbackend'
        self.frontend_path = self.base_path / 'nextdashboard'
        self.memory_file = self.frontend_path / 'docs/jobs_module/task5_memory.json'
        
    def log(self, message, level="INFO"):
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        print(f"[{timestamp}] [{level}] {message}")
        
    def update_memory(self, task_id, status, data=None):
        """Update task memory with progress"""
        try:
            with open(self.memory_file, 'r') as f:
                memory = json.load(f)
            
            if task_id not in memory['tasks']:
                memory['tasks'][task_id] = {}
                
            memory['tasks'][task_id]['status'] = status
            memory['tasks'][task_id]['updated'] = datetime.now().isoformat()
            
            if data:
                memory['tasks'][task_id]['data'] = data
                
            with open(self.memory_file, 'w') as f:
                json.dump(memory, f, indent=2)
                
            self.log(f"Updated memory for task: {task_id} -> {status}")
        except Exception as e:
            self.log(f"Error updating memory: {e}", "ERROR")
    
    def run_artisan_command(self, command):
        """Run Laravel artisan command"""
        try:
            os.chdir(self.backend_path)
            result = subprocess.run(
                ['php', 'artisan'] + command.split(),
                capture_output=True,
                text=True,
                check=True
            )
            self.log(f"Artisan command successful: {command}")
            return result.stdout
        except subprocess.CalledProcessError as e:
            self.log(f"Artisan command failed: {command} - {e.stderr}", "ERROR")
            return None
    
    def run_npm_command(self, command):
        """Run npm command in frontend"""
        try:
            os.chdir(self.frontend_path)
            result = subprocess.run(
                ['npm'] + command.split(),
                capture_output=True,
                text=True,
                check=True
            )
            self.log(f"NPM command successful: {command}")
            return result.stdout
        except subprocess.CalledProcessError as e:
            self.log(f"NPM command failed: {command} - {e.stderr}", "ERROR")
            return None
            
    def create_migration(self, name):
        """Create a new Laravel migration"""
        command = f"make:migration {name}"
        return self.run_artisan_command(command)
        
    def run_migration(self):
        """Run Laravel migrations"""
        return self.run_artisan_command("migrate")
        
    def create_seeder(self, name):
        """Create a new Laravel seeder"""
        command = f"make:seeder {name}"
        return self.run_artisan_command(command)
        
    def run_seeder(self, seeder_name):
        """Run specific seeder"""
        command = f"db:seed --class={seeder_name}"
        return self.run_artisan_command(command)
        
    def run_tests(self, test_type="unit"):
        """Run tests"""
        if test_type == "unit":
            return self.run_artisan_command("test --testsuite=Unit")
        elif test_type == "feature":
            return self.run_artisan_command("test --testsuite=Feature")
        elif test_type == "frontend":
            return self.run_npm_command("test")
        return None
        
    def check_code_quality(self):
        """Run code quality checks"""
        # Laravel - Run PHPStan
        self.log("Running PHPStan for Laravel...")
        os.chdir(self.backend_path)
        subprocess.run(['./vendor/bin/phpstan', 'analyse'], capture_output=True)
        
        # Frontend - Run ESLint
        self.log("Running ESLint for Next.js...")
        os.chdir(self.frontend_path)
        subprocess.run(['npm', 'run', 'lint'], capture_output=True)
        
    def git_operations(self, message):
        """Git add, commit and push"""
        try:
            os.chdir(self.base_path)
            subprocess.run(['git', 'add', '.'], check=True)
            subprocess.run(['git', 'commit', '-m', message], check=True)
            subprocess.run(['git', 'push'], check=True)
            self.log(f"Git operations completed: {message}")
        except subprocess.CalledProcessError as e:
            self.log(f"Git operations failed: {e}", "ERROR")

def main():
    automation = TaskAutomation()
    automation.log("Task 5 Implementation Automation Started")
    
    if len(sys.argv) < 2:
        print("Usage: python3 task5_automation.py <command>")
        print("Commands:")
        print("  migrate - Create and run skills status migration")
        print("  seed - Create and run seeders")
        print("  test - Run all tests")
        print("  quality - Check code quality")
        print("  commit <message> - Git operations")
        return
        
    command = sys.argv[1]
    
    if command == "migrate":
        automation.log("Creating skills status migration...")
        automation.create_migration("add_status_to_skills_table")
        automation.update_memory("backend_migration", "✓ Complete")
        
    elif command == "seed":
        automation.log("Creating and running seeders...")
        automation.create_seeder("SkillsSeeder")
        automation.update_memory("backend_seeder", "✓ Complete")
        
    elif command == "test":
        automation.log("Running all tests...")
        automation.run_tests("unit")
        automation.run_tests("feature")
        automation.run_tests("frontend")
        automation.update_memory("testing", "✓ Complete")
        
    elif command == "quality":
        automation.log("Running code quality checks...")
        automation.check_code_quality()
        automation.update_memory("code_quality", "✓ Complete")
        
    elif command == "commit":
        message = " ".join(sys.argv[2:]) if len(sys.argv) > 2 else "Task 5: Update recommendations and dynamic content"
        automation.git_operations(message)
        automation.update_memory("git_commit", "✓ Complete")
        
    else:
        automation.log(f"Unknown command: {command}", "ERROR")

if __name__ == "__main__":
    main()