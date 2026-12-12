#!/bin/bash

# Script to replace all console methods with logger methods
# Usage: ./scripts/replace-console-with-logger.sh

set -e

WORKSPACE_DIR="/home/prabeer/DevelopmentNov/HYLUMINIX/nextdashboard"
cd "$WORKSPACE_DIR"

# Color output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}Starting console.* replacement with logger...${NC}"

# Function to add logger import if not present
add_logger_import() {
    local file="$1"
    
    # Check if logger is already imported
    if ! grep -q "from '@/app/lib/logger'" "$file" && ! grep -q 'from "@/app/lib/logger"' "$file"; then
        # Check if file has any imports
        if grep -q "^import" "$file"; then
            # Add after the first import block
            sed -i '0,/^import/s/^\(import.*\)$/\1\nimport { logger } from '\''@\/app\/lib\/logger'\'';/' "$file"
        else
            # Add at the beginning of the file
            sed -i '1i import { logger } from '\''@/app/lib/logger'\'';' "$file"
        fi
        echo -e "${YELLOW}  Added logger import to $file${NC}"
    fi
}

# Get all TypeScript and JavaScript files
FILES=$(find app/ components/ hooks/ lib/ -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" \) ! -path "*/node_modules/*" ! -name "logger.ts" 2>/dev/null)

total_files=0
modified_files=0
total_replacements=0

for file in $FILES; do
    # Check if file contains console methods
    if grep -q "console\." "$file"; then
        ((total_files++))
        
        # Count occurrences before replacement
        before_count=$(grep -o "console\." "$file" | wc -l)
        
        # Add logger import if needed
        add_logger_import "$file"
        
        # Replace console methods with logger methods
        # Note: We use logger.debug for console.log as it's more appropriate for debug output
        sed -i 's/console\.log(/logger.debug(/g' "$file"
        sed -i 's/console\.debug(/logger.debug(/g' "$file"
        sed -i 's/console\.info(/logger.info(/g' "$file"
        sed -i 's/console\.warn(/logger.warn(/g' "$file"
        sed -i 's/console\.error(/logger.error(/g' "$file"
        
        # Count occurrences after replacement
        after_count=$(grep -o "console\." "$file" 2>/dev/null | wc -l || echo "0")
        
        replaced=$((before_count - after_count))
        
        if [ $replaced -gt 0 ]; then
            ((modified_files++))
            total_replacements=$((total_replacements + replaced))
            echo -e "${GREEN}✓ $file${NC} - Replaced $replaced console methods"
        fi
    fi
done

echo ""
echo -e "${GREEN}=====================================${NC}"
echo -e "${GREEN}Replacement Summary:${NC}"
echo -e "${GREEN}=====================================${NC}"
echo -e "Total files scanned: $total_files"
echo -e "Files modified: $modified_files"
echo -e "Total console methods replaced: $total_replacements"
echo -e "${GREEN}=====================================${NC}"

# Check for any remaining console methods
remaining=$(grep -r "console\." app/ components/ hooks/ lib/ --include="*.ts" --include="*.tsx" --include="*.js" --include="*.jsx" 2>/dev/null | grep -v "node_modules" | grep -v "logger.ts" | grep -v "// console\." | grep -v "console.table" | wc -l || echo "0")

if [ "$remaining" -gt 0 ]; then
    echo -e "${YELLOW}Warning: $remaining console method calls still remain${NC}"
    echo -e "${YELLOW}(This may include console.table, comments, or special cases)${NC}"
else
    echo -e "${GREEN}Success! All console methods have been replaced with logger!${NC}"
fi

echo ""
echo -e "${GREEN}Next steps:${NC}"
echo -e "1. Review the changes: git diff"
echo -e "2. Run linter: npm run lint"
echo -e "3. Test the application: npm run dev"
echo -e "4. Commit changes: git add . && git commit -m 'refactor: replace console methods with central logger'"
