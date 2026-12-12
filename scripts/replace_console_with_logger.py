#!/usr/bin/env python3
"""
Script to replace all console methods with logger methods
"""
import os
import re
from pathlib import Path

WORKSPACE_DIR = Path("/home/prabeer/DevelopmentNov/HYLUMINIX/nextdashboard")

def has_logger_import(content):
    """Check if file already imports logger"""
    return "from '@/app/lib/logger'" in content or 'from "@/app/lib/logger"' in content

def add_logger_import(content):
    """Add logger import to file content"""
    if has_logger_import(content):
        return content
    
    # Find first import statement
    import_match = re.search(r'^import\s', content, re.MULTILINE)
    if import_match:
        # Add after first import line
        first_import_end = content.find('\n', import_match.start())
        return content[:first_import_end+1] + "import { logger } from '@/app/lib/logger';\n" + content[first_import_end+1:]
    else:
        # Add at beginning
        return "import { logger } from '@/app/lib/logger';\n" + content

def replace_console_methods(content):
    """Replace console methods with logger methods"""
    replacements = {
        r'console\.log\(': 'logger.debug(',
        r'console\.debug\(': 'logger.debug(',
        r'console\.info\(': 'logger.info(',
        r'console\.warn\(': 'logger.warn(',
        r'console\.error\(': 'logger.error(',
    }
    
    for pattern, replacement in replacements.items():
        content = re.sub(pattern, replacement, content)
    
    return content

def process_file(file_path):
    """Process a single file"""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            original_content = f.read()
        
        # Check if file has console methods
        if not re.search(r'console\.(log|debug|info|warn|error)\(', original_content):
            return 0
        
        # Count console methods before
        before_count = len(re.findall(r'console\.(log|debug|info|warn|error)\(', original_content))
        
        # Add logger import if needed
        new_content = add_logger_import(original_content)
        
        # Replace console methods
        new_content = replace_console_methods(new_content)
        
        # Count console methods after
        after_count = len(re.findall(r'console\.(log|debug|info|warn|error)\(', new_content))
        
        replaced = before_count - after_count
        
        if replaced > 0:
            with open(file_path, 'w', encoding='utf-8') as f:
                f.write(new_content)
            print(f"✓ {file_path} - Replaced {replaced} console methods")
            return replaced
        
        return 0
    except Exception as e:
        print(f"✗ Error processing {file_path}: {e}")
        return 0

def main():
    print("Starting console.* replacement with logger...")
    print()
    
    # Find all TypeScript and JavaScript files
    extensions = ['*.ts', '*.tsx', '*.js', '*.jsx']
    directories = ['app', 'components', 'hooks', 'lib']
    
    total_replacements = 0
    modified_files = 0
    
    for directory in directories:
        dir_path = WORKSPACE_DIR / directory
        if not dir_path.exists():
            continue
        
        for ext in extensions:
            for file_path in dir_path.rglob(ext):
                # Skip node_modules and logger.ts itself
                if 'node_modules' in str(file_path) or file_path.name == 'logger.ts':
                    continue
                
                replacements = process_file(file_path)
                if replacements > 0:
                    modified_files += 1
                    total_replacements += replacements
    
    print()
    print("=" * 50)
    print("Replacement Summary:")
    print("=" * 50)
    print(f"Files modified: {modified_files}")
    print(f"Total console methods replaced: {total_replacements}")
    print("=" * 50)
    
    # Check for remaining console methods
    remaining = 0
    for directory in directories:
        dir_path = WORKSPACE_DIR / directory
        if not dir_path.exists():
            continue
        
        for ext in extensions:
            for file_path in dir_path.rglob(ext):
                if 'node_modules' in str(file_path) or file_path.name == 'logger.ts':
                    continue
                
                try:
                    with open(file_path, 'r', encoding='utf-8') as f:
                        content = f.read()
                        remaining += len(re.findall(r'console\.(log|debug|info|warn|error)\(', content))
                except:
                    pass
    
    if remaining > 0:
        print(f"\nWarning: {remaining} console method calls still remain")
        print("(This may include console.table, comments, or special cases)")
    else:
        print("\nSuccess! All console methods have been replaced with logger!")

if __name__ == '__main__':
    main()
