#!/usr/bin/env node

/**
 * Automated Console Statement Replacement Script
 * Replaces all console.log/error/warn/info with production-safe logger
 * 
 * Usage: node scripts/replace-console-with-logger.js
 */

const fs = require('fs');
const path = require('path');
const glob = require('glob');

const API_ROUTES_PATTERN = 'app/api/**/route.ts';
const LOGGER_IMPORT = "import { logger } from '@/app/lib/logger';";

// Map console methods to logger methods
const CONSOLE_TO_LOGGER = {
  'console.log': 'logger.info',
  'console.info': 'logger.info',
  'console.debug': 'logger.debug',
  'console.warn': 'logger.warn',
  'console.error': 'logger.error',
};

let filesProcessed = 0;
let statementsReplaced = 0;
let filesWithChanges = 0;

/**
 * Check if file already has logger import
 */
function hasLoggerImport(content) {
  return content.includes("from '@/app/lib/logger'") || 
         content.includes('from "@/app/lib/logger"');
}

/**
 * Add logger import at the top of the file
 */
function addLoggerImport(content) {
  const lines = content.split('\n');
  let insertIndex = 0;
  
  // Find the last import statement
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().startsWith('import ')) {
      insertIndex = i + 1;
    } else if (lines[i].trim() && !lines[i].trim().startsWith('//') && !lines[i].trim().startsWith('/*')) {
      // Stop at first non-import, non-comment line
      break;
    }
  }
  
  // Insert logger import
  lines.splice(insertIndex, 0, LOGGER_IMPORT);
  return lines.join('\n');
}

/**
 * Replace console statements with logger
 */
function replaceConsoleStatements(content) {
  let modified = content;
  let replacements = 0;
  
  // Replace each console method
  Object.entries(CONSOLE_TO_LOGGER).forEach(([consoleMethod, loggerMethod]) => {
    const regex = new RegExp(consoleMethod.replace('.', '\\.'), 'g');
    const matches = modified.match(regex);
    if (matches) {
      replacements += matches.length;
      modified = modified.replace(regex, loggerMethod);
    }
  });
  
  return { content: modified, replacements };
}

/**
 * Process a single file
 */
function processFile(filePath) {
  try {
    const originalContent = fs.readFileSync(filePath, 'utf8');
    let content = originalContent;
    
    // Check if file has console statements
    const hasConsole = /console\.(log|error|warn|info|debug)/.test(content);
    
    if (!hasConsole) {
      return; // Skip files without console statements
    }
    
    // Add logger import if not present
    if (!hasLoggerImport(content)) {
      content = addLoggerImport(content);
    }
    
    // Replace console statements
    const { content: modifiedContent, replacements } = replaceConsoleStatements(content);
    
    // Write back if changes were made
    if (modifiedContent !== originalContent) {
      fs.writeFileSync(filePath, modifiedContent, 'utf8');
      filesWithChanges++;
      statementsReplaced += replacements;
      console.log(`✅ ${path.relative(process.cwd(), filePath)}: ${replacements} statements replaced`);
    }
    
    filesProcessed++;
  } catch (error) {
    console.error(`❌ Error processing ${filePath}:`, error.message);
  }
}

/**
 * Main execution
 */
function main() {
  console.log('🚀 Starting console statement replacement...\n');
  
  // Find all API route files
  const files = glob.sync(API_ROUTES_PATTERN, { cwd: process.cwd() });
  
  console.log(`📁 Found ${files.length} API route files\n`);
  
  // Process each file
  files.forEach(file => {
    const fullPath = path.join(process.cwd(), file);
    processFile(fullPath);
  });
  
  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('📊 SUMMARY');
  console.log('='.repeat(60));
  console.log(`Files scanned:        ${filesProcessed}`);
  console.log(`Files modified:       ${filesWithChanges}`);
  console.log(`Statements replaced:  ${statementsReplaced}`);
  console.log('='.repeat(60));
  console.log('\n✨ Console replacement complete!\n');
  console.log('Next steps:');
  console.log('1. Run: npm run lint -- --fix');
  console.log('2. Test API routes to ensure functionality');
  console.log('3. Commit changes\n');
}

// Run if executed directly
if (require.main === module) {
  main();
}

module.exports = { processFile, replaceConsoleStatements };
