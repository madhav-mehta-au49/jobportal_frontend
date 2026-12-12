#!/usr/bin/env python3
"""
Unit tests for the Workspace Manager

This script contains unit tests for the WorkspaceManager class.
It tests all the functionality provided by the WorkspaceManager,
including environment validation, database connection testing,
database setup, and project initialization.

Author: GitHub Copilot as Manager with 15+ years of experience
Date: July 8, 2025
"""

import os
import sys
import unittest
from unittest import mock
from pathlib import Path
import json
import tempfile

# Add the parent directory to the Python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

# Import the WorkspaceManager class
from workspace_manager import WorkspaceManager


class TestWorkspaceManager(unittest.TestCase):
    """Test case for the WorkspaceManager class."""
    
    def setUp(self):
        """Set up test environment."""
        # Create a temporary directory for testing
        self.temp_dir = tempfile.TemporaryDirectory()
        self.project_root = Path(self.temp_dir.name)
        
        # Create backend directory
        self.backend_dir = self.project_root / 'backend'
        self.backend_dir.mkdir(exist_ok=True)
        
        # Create .env files
        self._create_backend_env()
        self._create_frontend_env()
        
        # Create manager instance
        self.manager = WorkspaceManager(self.project_root)
        
    def tearDown(self):
        """Clean up after tests."""
        self.temp_dir.cleanup()
        
    def _create_backend_env(self):
        """Create a backend .env file."""
        backend_env_content = """
APP_NAME=Laravel
APP_ENV=local
APP_KEY=base64:T84qDpafkGBawt1pAt60V6RbXaPqnpzg0CuF8xuHfGs=
APP_DEBUG=true
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:3000
APP_LOCALE=en
APP_FALLBACK_LOCALE=en
APP_FAKER_LOCALE=en_US

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=job_portal_test
DB_USERNAME=jobportal_user_test
DB_PASSWORD=jobportal_password_test
"""
        with open(self.backend_dir / '.env', 'w') as f:
            f.write(backend_env_content)
            
    def _create_frontend_env(self):
        """Create a frontend .env.local file."""
        frontend_env_content = """
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXT_PUBLIC_BASE_URL=http://localhost:8000
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=test-secret-key
"""
        with open(self.project_root / '.env.local', 'w') as f:
            f.write(frontend_env_content)
    
    @mock.patch('subprocess.run')
    def test_validate_environment_success(self, mock_run):
        """Test environment validation when all components are present."""
        # Mock subprocess.run to return successful results
        mock_run.side_effect = [
            mock.Mock(stdout="PHP 8.2.0", returncode=0),  # PHP version
            mock.Mock(stdout="v18.12.0", returncode=0),   # Node.js version
            mock.Mock(stdout="Active: active (running)", returncode=0)  # MySQL status
        ]
        
        # Run validation
        issues = self.manager.validate_environment()
        
        # Verify no issues were found
        self.assertEqual(len(issues), 0)
        
    @mock.patch('subprocess.run')
    def test_validate_environment_failure(self, mock_run):
        """Test environment validation when components are missing."""
        # Mock subprocess.run to return failed results
        mock_run.side_effect = [
            mock.Mock(stdout="", stderr="Command not found", returncode=1),  # PHP version
            mock.Mock(stdout="v18.12.0", returncode=0),                     # Node.js version
            mock.Mock(stdout="Active: inactive (dead)", returncode=0)       # MySQL status
        ]
        
        # Run validation
        issues = self.manager.validate_environment()
        
        # Verify issues were found
        self.assertEqual(len(issues), 2)  # PHP and MySQL should be reported as issues
        
    @mock.patch('subprocess.run')
    def test_test_database_connection_success(self, mock_run):
        """Test database connection testing when connection is successful."""
        # Mock subprocess.run to return successful results
        mock_run.return_value = mock.Mock(
            stdout=json.dumps({
                'success': True,
                'server_version': '8.0.32',
                'database': 'job_portal_test',
                'table_count': 5,
                'tables': ['users', 'migrations', 'jobs', 'failed_jobs', 'password_resets']
            }),
            returncode=0
        )
        
        # Test database connection
        result = self.manager.test_database_connection()
        
        # Verify connection was successful
        self.assertTrue(result['success'])
        self.assertEqual(result['database'], 'job_portal_test')
        self.assertEqual(result['table_count'], 5)
        
    @mock.patch('subprocess.run')
    def test_test_database_connection_failure(self, mock_run):
        """Test database connection testing when connection fails."""
        # Mock subprocess.run to return failed results
        mock_run.return_value = mock.Mock(
            stdout=json.dumps({
                'success': False,
                'error': 'Access denied for user'
            }),
            returncode=0
        )
        
        # Test database connection
        result = self.manager.test_database_connection()
        
        # Verify connection failed
        self.assertFalse(result['success'])
        self.assertEqual(result['error'], 'Access denied for user')
        
    @mock.patch('subprocess.run')
    def test_setup_database_success(self, mock_run):
        """Test database setup when setup is successful."""
        # Mock subprocess.run to return successful results
        mock_run.return_value = mock.Mock(
            stdout=json.dumps({
                'success': True,
                'message': "Database 'job_portal_test' created and user 'jobportal_user_test' configured",
                'connected_as': 'root'
            }),
            returncode=0
        )
        
        # Set up database
        result = self.manager.setup_database()
        
        # Verify setup was successful
        self.assertTrue(result['success'])
        self.assertIn('job_portal_test', result['message'])
        
    @mock.patch('subprocess.run')
    def test_setup_database_failure(self, mock_run):
        """Test database setup when setup fails."""
        # Mock subprocess.run to return failed results
        mock_run.return_value = mock.Mock(
            stdout=json.dumps({
                'success': False,
                'error': "Failed to connect to MySQL with any credentials"
            }),
            returncode=0
        )
        
        # Set up database
        result = self.manager.setup_database()
        
        # Verify setup failed
        self.assertFalse(result['success'])
        self.assertEqual(result['error'], "Failed to connect to MySQL with any credentials")
        
    @mock.patch('subprocess.run')
    def test_run_migrations_success(self, mock_run):
        """Test running migrations when migrations are successful."""
        # Mock subprocess.run to return successful results
        mock_run.return_value = mock.Mock(
            stdout="Migration table created successfully.\nMigrated: 2023_01_01_000000_create_users_table",
            stderr="",
            returncode=0
        )
        
        # Run migrations
        result = self.manager.run_migrations()
        
        # Verify migrations were successful
        self.assertTrue(result['success'])
        self.assertIn('Migration table created successfully', result['output'])
        
    @mock.patch('subprocess.run')
    def test_run_migrations_failure(self, mock_run):
        """Test running migrations when migrations fail."""
        # Mock subprocess.run to return failed results
        mock_run.return_value = mock.Mock(
            stdout="",
            stderr="SQLSTATE[HY000] [1049] Unknown database 'job_portal_test'",
            returncode=1
        )
        
        # Run migrations
        result = self.manager.run_migrations()
        
        # Verify migrations failed
        self.assertFalse(result['success'])
        self.assertIn('Unknown database', result['error'])
        
    @mock.patch('workspace_manager.WorkspaceManager.validate_environment')
    @mock.patch('workspace_manager.WorkspaceManager.test_database_connection')
    @mock.patch('workspace_manager.WorkspaceManager.setup_database')
    @mock.patch('workspace_manager.WorkspaceManager.run_migrations')
    def test_initialize_project_success(self, mock_run_migrations, mock_setup_database, 
                                        mock_test_connection, mock_validate):
        """Test project initialization when all steps are successful."""
        # Mock validation to return no issues
        mock_validate.return_value = []
        
        # Mock database connection to return success but database doesn't exist
        mock_test_connection.return_value = {
            'success': True,
            'server_version': '8.0.32',
            'note': "Connected to MySQL but database 'job_portal_test' might not exist yet.",
            'can_create_database': True
        }
        
        # Mock database setup to return success
        mock_setup_database.return_value = {
            'success': True,
            'message': "Database 'job_portal_test' created and user 'jobportal_user_test' configured"
        }
        
        # Mock migrations to return success
        mock_run_migrations.return_value = {
            'success': True,
            'output': "Migration table created successfully.\nMigrated: 2023_01_01_000000_create_users_table"
        }
        
        # Initialize project
        result = self.manager.initialize_project()
        
        # Verify initialization was successful
        self.assertTrue(result['validation']['success'])
        self.assertTrue(result['database_connection']['success'])
        self.assertTrue(result['database_setup']['success'])
        self.assertTrue(result['migrations']['success'])
        
    @mock.patch('workspace_manager.WorkspaceManager.validate_environment')
    def test_initialize_project_validation_failure(self, mock_validate):
        """Test project initialization when validation fails."""
        # Mock validation to return issues
        mock_validate.return_value = [{
            'component': 'MySQL',
            'issue': 'MySQL server is not running',
            'recommendation': 'Start MySQL server with: systemctl start mysql'
        }]
        
        # Initialize project
        result = self.manager.initialize_project()
        
        # Verify initialization stopped at validation
        self.assertFalse(result['validation']['success'])
        self.assertEqual(len(result['validation']['issues']), 1)
        self.assertNotIn('database_connection', result)


if __name__ == '__main__':
    unittest.main()
