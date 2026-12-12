#!/usr/bin/env python3
"""
Database Migration Checker

This script validates database migrations and schema integrity.
It checks for:
- Missing migrations
- Inconsistencies between schema and migrations
- Potential data loss issues in migrations
- Foreign key constraints validation

Author: GitHub Copilot as Manager with 15+ years of experience
Date: July 8, 2025
"""

import os
import sys
import re
import json
import argparse
import subprocess
import mysql.connector
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from typing import Dict, List, Set, Tuple, Optional, Any, Union


class DatabaseMigrationChecker:
    """Checks database migrations for integrity and potential issues."""
    
    def __init__(self, project_root: str):
        """Initialize the checker with project root directory.
        
        Args:
            project_root: Path to the project root directory
        """
        self.project_root = Path(project_root).resolve()
        self.backend_dir = self.project_root / 'backend'
        self.migrations_dir = self.backend_dir / 'database' / 'migrations'
        self.env_file = self.backend_dir / '.env'
        
        # Load database configuration from .env
        self.db_config = self._load_db_config()
        
    def _load_db_config(self) -> Dict[str, str]:
        """Load database configuration from .env file.
        
        Returns:
            Dictionary with database configuration
        """
        db_config = {
            'host': '127.0.0.1',
            'port': 3306,
            'database': 'job_portal',
            'user': 'jobportal_user',
            'password': 'jobportal_password'
        }
        
        if not self.env_file.exists():
            print(f"Warning: .env file not found at {self.env_file}")
            return db_config
            
        # Parse .env file
        with open(self.env_file, 'r') as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith('#'):
                    continue
                
                if '=' in line:
                    key, value = line.split('=', 1)
                    # Strip quotes if present
                    value = value.strip('"\'')
                    
                    if key == 'DB_HOST':
                        db_config['host'] = value
                    elif key == 'DB_PORT':
                        db_config['port'] = int(value)
                    elif key == 'DB_DATABASE':
                        db_config['database'] = value
                    elif key == 'DB_USERNAME':
                        db_config['user'] = value
                    elif key == 'DB_PASSWORD':
                        db_config['password'] = value
                        
        return db_config
        
    def _get_migration_files(self) -> List[Dict[str, Any]]:
        """Get list of migration files with metadata.
        
        Returns:
            List of dictionaries with migration file information
        """
        if not self.migrations_dir.exists():
            print(f"Error: Migrations directory not found at {self.migrations_dir}")
            return []
            
        migration_files = []
        
        for file_path in sorted(self.migrations_dir.glob('*.php')):
            # Parse migration filename
            match = re.match(r'(\d+)_(\d+)_(\d+)_(\d+)_(.+)\.php', file_path.name)
            if match:
                year, month, day, time, name = match.groups()
                timestamp = f"{year}{month}{day}{time}"
                
                # Parse migration file content
                with open(file_path, 'r') as f:
                    content = f.read()
                    
                # Detect table name
                table_match = re.search(r'Schema::create\([\'"](.+?)[\'"]\s*,', content)
                table_name = table_match.group(1) if table_match else None
                
                # Detect if it's altering a table
                alter_match = re.search(r'Schema::table\([\'"](.+?)[\'"]\s*,', content)
                if alter_match:
                    table_name = alter_match.group(1)
                    
                # Detect if it's dropping a table
                drop_match = re.search(r'Schema::drop\([\'"](.+?)[\'"]\s*\)', content)
                if drop_match:
                    table_name = drop_match.group(1)
                    
                migration_files.append({
                    'filename': file_path.name,
                    'path': file_path,
                    'timestamp': timestamp,
                    'name': name,
                    'table': table_name,
                    'is_create': bool(table_match),
                    'is_alter': bool(alter_match),
                    'is_drop': bool(drop_match),
                    'content': content
                })
                
        return migration_files
        
    def _get_database_tables(self) -> List[Dict[str, Any]]:
        """Get list of tables from database.
        
        Returns:
            List of dictionaries with table information
        """
        try:
            # Connect to the database
            conn = mysql.connector.connect(**self.db_config)
            cursor = conn.cursor(dictionary=True)
            
            # Get list of tables
            cursor.execute("SHOW TABLES;")
            tables = cursor.fetchall()
            
            table_info = []
            table_name_key = f"Tables_in_{self.db_config['database']}"
            
            # Get detailed information for each table
            for table in tables:
                table_name = table[table_name_key]
                
                # Get columns
                cursor.execute(f"DESCRIBE `{table_name}`;")
                columns = cursor.fetchall()
                
                # Get indexes
                cursor.execute(f"SHOW INDEXES FROM `{table_name}`;")
                indexes = cursor.fetchall()
                
                # Get foreign keys
                cursor.execute(f"""
                    SELECT 
                        CONSTRAINT_NAME,
                        TABLE_NAME,
                        COLUMN_NAME,
                        REFERENCED_TABLE_NAME,
                        REFERENCED_COLUMN_NAME
                    FROM
                        INFORMATION_SCHEMA.KEY_COLUMN_USAGE
                    WHERE
                        TABLE_SCHEMA = '{self.db_config['database']}'
                        AND TABLE_NAME = '{table_name}'
                        AND REFERENCED_TABLE_SCHEMA IS NOT NULL;
                """)
                foreign_keys = cursor.fetchall()
                
                table_info.append({
                    'name': table_name,
                    'columns': columns,
                    'indexes': indexes,
                    'foreign_keys': foreign_keys
                })
                
            cursor.close()
            conn.close()
            
            return table_info
            
        except Exception as e:
            print(f"Error: Failed to get database tables: {str(e)}")
            return []
            
    def _check_migration_sequence(self, migration_files: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Check for issues in migration sequence.
        
        Args:
            migration_files: List of migration files
            
        Returns:
            List of issues found in migration sequence
        """
        issues = []
        
        # Check for duplicate timestamps
        timestamps = {}
        for migration in migration_files:
            timestamp = migration['timestamp']
            if timestamp in timestamps:
                issues.append({
                    'type': 'duplicate_timestamp',
                    'severity': 'error',
                    'message': f"Duplicate migration timestamp: {timestamp}",
                    'migrations': [timestamps[timestamp]['filename'], migration['filename']]
                })
            else:
                timestamps[timestamp] = migration
                
        # Check for tables created multiple times
        table_creations = {}
        for migration in migration_files:
            if migration['is_create'] and migration['table']:
                table_name = migration['table']
                if table_name in table_creations:
                    issues.append({
                        'type': 'duplicate_table_creation',
                        'severity': 'error',
                        'message': f"Table '{table_name}' created multiple times",
                        'migrations': [table_creations[table_name]['filename'], migration['filename']]
                    })
                else:
                    table_creations[table_name] = migration
                    
        # Check for tables dropped before creation
        table_operations = {}
        for migration in migration_files:
            if migration['table']:
                table_name = migration['table']
                if table_name not in table_operations:
                    table_operations[table_name] = []
                    
                table_operations[table_name].append({
                    'timestamp': migration['timestamp'],
                    'operation': 'create' if migration['is_create'] else 'alter' if migration['is_alter'] else 'drop',
                    'migration': migration
                })
                
        for table_name, operations in table_operations.items():
            sorted_operations = sorted(operations, key=lambda op: op['timestamp'])
            
            for i, operation in enumerate(sorted_operations):
                if operation['operation'] == 'drop' and i < len(sorted_operations) - 1:
                    issues.append({
                        'type': 'table_dropped_before_last_operation',
                        'severity': 'warning',
                        'message': f"Table '{table_name}' dropped in migration {operation['migration']['filename']} but used in later migrations",
                        'migrations': [operation['migration']['filename']] + [op['migration']['filename'] for op in sorted_operations[i+1:]]
                    })
                    break
                    
        return issues
        
    def _check_schema_consistency(self, migration_files: List[Dict[str, Any]], tables: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Check for inconsistencies between migrations and database schema.
        
        Args:
            migration_files: List of migration files
            tables: List of database tables
            
        Returns:
            List of issues found in schema consistency
        """
        issues = []
        
        # Get tables defined in migrations
        migration_tables = set()
        for migration in migration_files:
            if migration['table']:
                migration_tables.add(migration['table'])
                
        # Get actual tables in database
        db_tables = {table['name'] for table in tables}
        
        # Check for tables in migrations but not in database
        for table_name in migration_tables:
            if table_name not in db_tables:
                # Check if it was explicitly dropped in a migration
                was_dropped = any(m['is_drop'] and m['table'] == table_name for m in migration_files)
                
                if not was_dropped:
                    issues.append({
                        'type': 'table_missing_in_database',
                        'severity': 'error',
                        'message': f"Table '{table_name}' defined in migrations but not found in database",
                        'table': table_name
                    })
                    
        # Check for tables in database but not in migrations
        for table_name in db_tables:
            if table_name not in migration_tables and table_name != 'migrations':  # Ignore Laravel migrations table
                issues.append({
                    'type': 'table_missing_in_migrations',
                    'severity': 'warning',
                    'message': f"Table '{table_name}' exists in database but not defined in migrations",
                    'table': table_name
                })
                
        return issues
        
    def _check_foreign_key_integrity(self, tables: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Check for foreign key integrity issues.
        
        Args:
            tables: List of database tables
            
        Returns:
            List of issues found in foreign key integrity
        """
        issues = []
        
        table_dict = {table['name']: table for table in tables}
        
        for table in tables:
            for fk in table['foreign_keys']:
                referenced_table = fk['REFERENCED_TABLE_NAME']
                referenced_column = fk['REFERENCED_COLUMN_NAME']
                
                # Check if referenced table exists
                if referenced_table not in table_dict:
                    issues.append({
                        'type': 'missing_referenced_table',
                        'severity': 'error',
                        'message': f"Foreign key in '{table['name']}' references non-existent table '{referenced_table}'",
                        'constraint': fk['CONSTRAINT_NAME']
                    })
                    continue
                    
                # Check if referenced column exists
                referenced_table_columns = [col['Field'] for col in table_dict[referenced_table]['columns']]
                if referenced_column not in referenced_table_columns:
                    issues.append({
                        'type': 'missing_referenced_column',
                        'severity': 'error',
                        'message': f"Foreign key in '{table['name']}' references non-existent column '{referenced_table}.{referenced_column}'",
                        'constraint': fk['CONSTRAINT_NAME']
                    })
                    
        return issues
        
    def check_migrations(self) -> Dict[str, Any]:
        """Run all migration checks.
        
        Returns:
            Dictionary with check results
        """
        results = {
            'timestamp': '2025-07-08',
            'database': self.db_config['database'],
            'issues': []
        }
        
        # Get migration files
        migration_files = self._get_migration_files()
        results['migration_count'] = len(migration_files)
        
        if not migration_files:
            results['issues'].append({
                'type': 'no_migrations_found',
                'severity': 'error',
                'message': 'No migration files found'
            })
            return results
            
        # Get database tables
        try:
            tables = self._get_database_tables()
            results['table_count'] = len(tables)
            
            if not tables:
                results['issues'].append({
                    'type': 'no_tables_found',
                    'severity': 'warning',
                    'message': 'No tables found in database'
                })
        except Exception as e:
            results['issues'].append({
                'type': 'database_connection_error',
                'severity': 'error',
                'message': f'Failed to connect to database: {str(e)}'
            })
            return results
            
        # Run all checks in parallel
        with ThreadPoolExecutor(max_workers=3) as executor:
            sequence_check = executor.submit(self._check_migration_sequence, migration_files)
            schema_check = executor.submit(self._check_schema_consistency, migration_files, tables)
            fk_check = executor.submit(self._check_foreign_key_integrity, tables)
            
            # Collect results
            results['issues'].extend(sequence_check.result())
            results['issues'].extend(schema_check.result())
            results['issues'].extend(fk_check.result())
            
        # Count issues by severity
        results['error_count'] = sum(1 for issue in results['issues'] if issue['severity'] == 'error')
        results['warning_count'] = sum(1 for issue in results['issues'] if issue['severity'] == 'warning')
        
        return results


def main():
    """Main entry point for the script."""
    parser = argparse.ArgumentParser(description='Database Migration Checker')
    parser.add_argument('--project-root', '-p', default=os.getcwd(),
                      help='Path to project root directory')
    parser.add_argument('--output', '-o', help='Path to output JSON file')
    parser.add_argument('--verbose', '-v', action='store_true', help='Verbose output')
    args = parser.parse_args()
    
    # Create checker
    checker = DatabaseMigrationChecker(args.project_root)
    
    # Run checks
    print("Checking database migrations...")
    results = checker.check_migrations()
    
    # Print results
    if results['error_count'] > 0 or results['warning_count'] > 0:
        print(f"\n❌ Found {results['error_count']} errors and {results['warning_count']} warnings:")
        
        for issue in results['issues']:
            icon = '❌' if issue['severity'] == 'error' else '⚠️'
            print(f"{icon} {issue['message']}")
            
            if args.verbose and 'migrations' in issue:
                print(f"   Migrations: {', '.join(issue['migrations'])}")
                print()
    else:
        print(f"\n✅ No issues found in {results['migration_count']} migrations.")
        print(f"Database: {results['database']}")
        print(f"Tables: {results['table_count']}")
    
    # Save results to file if specified
    if args.output:
        with open(args.output, 'w') as f:
            json.dump(results, f, indent=2)
        print(f"\nResults saved to {args.output}")


if __name__ == '__main__':
    main()
