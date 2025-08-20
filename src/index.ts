#!/usr/bin/env node

import { Command } from 'commander';
import inquirer from 'inquirer';
import chalk from 'chalk';
import ora from 'ora';
import * as dotenv from 'dotenv';
import { TestCaseExporter } from './services/TestCaseExporter';
import { ExportOptions, GitHubRepository } from './types';
import * as path from 'path';
import * as fs from 'fs';

// Load environment variables
dotenv.config();

const program = new Command();

program
  .name('playwright-test-exporter')
  .description('Export Playwright test cases from GitHub repositories to Google Sheets with intelligent categorization')
  .version('1.0.0');

program
  .command('export')
  .description('Export Playwright test cases from a GitHub repository')
  .option('-r, --repo <url>', 'GitHub repository URL')
  .option('-p, --path <path>', 'Path within the repository (optional)')
  .option('-o, --output <format>', 'Output format (google-sheets, csv, json)', 'google-sheets')
  .option('-s, --sheets-id <id>', 'Google Sheets ID (required for Google Sheets export)')
  .option('--no-smart-categorization', 'Disable smart categorization')
  .option('--no-code-snippets', 'Exclude code snippets from export')
  .option('--force', 'Overwrite existing files without prompting')
  .action(async (options) => {
    try {
      console.log(chalk.blue.bold('🎭 Playwright Test Case Exporter'));
      console.log(chalk.gray('Export Playwright test cases from GitHub repositories to Google Sheets\n'));

      // Validate required environment variables
      if (!process.env.GITHUB_TOKEN) {
        console.error(chalk.red('❌ GITHUB_TOKEN environment variable is required'));
        console.log(chalk.yellow('Please set your GitHub personal access token in the .env file'));
        process.exit(1);
      }

      let repoUrl = options.repo;
      let targetPath = options.path;
      let outputFormat = options.output;
      let sheetsId = options.sheetsId;

      // Interactive mode if no repository URL provided
      if (!repoUrl) {
        const answers = await inquirer.prompt([
          {
            type: 'input',
            name: 'repoUrl',
            message: 'Enter GitHub repository URL:',
            validate: (input) => {
              if (!input) return 'Repository URL is required';
              if (!input.includes('github.com')) return 'Please enter a valid GitHub URL';
              return true;
            }
          },
          {
            type: 'input',
            name: 'targetPath',
            message: 'Enter path within repository (optional):',
            default: ''
          },
          {
            type: 'list',
            name: 'outputFormat',
            message: 'Choose output format:',
            choices: [
              { name: 'Google Sheets', value: 'google-sheets' },
              { name: 'CSV File', value: 'csv' },
              { name: 'JSON File', value: 'json' }
            ],
            default: 'google-sheets'
          }
        ]);

        repoUrl = answers.repoUrl;
        targetPath = answers.targetPath;
        outputFormat = answers.outputFormat;

        if (outputFormat === 'google-sheets') {
          const sheetsAnswer = await inquirer.prompt([
            {
              type: 'input',
              name: 'sheetsId',
              message: 'Enter Google Sheets ID:',
              validate: (input) => {
                if (!input) return 'Google Sheets ID is required for Google Sheets export';
                return true;
              }
            }
          ]);
          sheetsId = sheetsAnswer.sheetsId;
        }
      }

      // Validate Google Sheets requirements
      if (outputFormat === 'google-sheets') {
        if (!sheetsId) {
          console.error(chalk.red('❌ Google Sheets ID is required for Google Sheets export'));
          process.exit(1);
        }

        if (!process.env.GOOGLE_SHEETS_CREDENTIALS_PATH) {
          console.error(chalk.red('❌ GOOGLE_SHEETS_CREDENTIALS_PATH environment variable is required'));
          console.log(chalk.yellow('Please set the path to your Google Sheets credentials JSON file'));
          process.exit(1);
        }

        if (!fs.existsSync(process.env.GOOGLE_SHEETS_CREDENTIALS_PATH)) {
          console.error(chalk.red('❌ Google Sheets credentials file not found'));
          console.log(chalk.yellow(`Expected at: ${process.env.GOOGLE_SHEETS_CREDENTIALS_PATH}`));
          process.exit(1);
        }
      }

      // Create exporter instance
      const exporter = new TestCaseExporter(process.env.GITHUB_TOKEN);

      // Parse repository URL
      const spinner = ora('Parsing repository information...').start();
      let repository: GitHubRepository;
      
      try {
        repository = exporter['githubService'].parseGitHubUrl(repoUrl);
        if (targetPath) {
          repository.path = targetPath;
        }
        spinner.succeed('Repository information parsed');
      } catch (error) {
        spinner.fail(`Failed to parse repository URL: ${error}`);
        process.exit(1);
      }

      // Prepare export options
      const exportOptions: ExportOptions = {
        repository,
        outputFormat: outputFormat as any,
        googleSheetsId: sheetsId,
        includeCodeSnippets: options.codeSnippets !== false,
        categorizeByDirectory: true,
        enableSmartCategorization: options.smartCategorization !== false,
        force: options.force || false
      };

      // Export test cases
      const result = await exporter.exportTestCases(exportOptions);

      if (result.success) {
        console.log(chalk.green.bold('\n✅ Export completed successfully!'));
        console.log(chalk.cyan(`📊 Exported ${result.exportedCount} test cases`));
        
        if (result.outputLocation) {
          console.log(chalk.blue(`🔗 Output: ${result.outputLocation}`));
        }

        if (result.errors && result.errors.length > 0) {
          console.log(chalk.yellow('\n⚠️  Warnings:'));
          result.errors.forEach(error => console.log(chalk.yellow(`  • ${error}`)));
        }
      } else {
        console.log(chalk.red.bold('\n❌ Export failed'));
        if (result.errors) {
          result.errors.forEach(error => console.log(chalk.red(`  • ${error}`)));
        }
        process.exit(1);
      }

    } catch (error) {
      console.error(chalk.red(`\n❌ Unexpected error: ${error}`));
      process.exit(1);
    }
  });

program
  .command('preview')
  .description('Preview Playwright test cases without exporting')
  .option('-r, --repo <url>', 'GitHub repository URL')
  .option('-p, --path <path>', 'Path within the repository (optional)')
  .option('-l, --limit <number>', 'Limit number of test cases to show', '10')
  .action(async (options) => {
    try {
      if (!process.env.GITHUB_TOKEN) {
        console.error(chalk.red('❌ GITHUB_TOKEN environment variable is required'));
        process.exit(1);
      }

      let repoUrl = options.repo;
      let targetPath = options.path;

      if (!repoUrl) {
        const answers = await inquirer.prompt([
          {
            type: 'input',
            name: 'repoUrl',
            message: 'Enter GitHub repository URL:',
            validate: (input) => {
              if (!input) return 'Repository URL is required';
              if (!input.includes('github.com')) return 'Please enter a valid GitHub URL';
              return true;
            }
          },
          {
            type: 'input',
            name: 'targetPath',
            message: 'Enter path within repository (optional):',
            default: ''
          }
        ]);

        repoUrl = answers.repoUrl;
        targetPath = answers.targetPath;
      }

      const exporter = new TestCaseExporter(process.env.GITHUB_TOKEN);
      const spinner = ora('Fetching and parsing test cases...').start();

      const testCases = await exporter.previewTestCases(repoUrl, targetPath);
      spinner.succeed(`Found ${testCases.length} test cases`);

      const limit = parseInt(options.limit);
      const displayCases = testCases.slice(0, limit);

      console.log(chalk.blue.bold('\n📋 Test Cases Preview:'));
      displayCases.forEach((testCase, index) => {
        console.log(chalk.cyan(`\n${index + 1}. ${testCase.name}`));
        console.log(chalk.gray(`   Category: ${testCase.category}`));
        console.log(chalk.gray(`   Type: ${testCase.testType}`));
        console.log(chalk.gray(`   Status: ${testCase.status}`));
        console.log(chalk.gray(`   File: ${testCase.filePath}:${testCase.lineNumber}`));
      });

      if (testCases.length > limit) {
        console.log(chalk.yellow(`\n... and ${testCases.length - limit} more test cases`));
      }

      // Show statistics
      const stats = exporter.getExportStatistics(testCases);
      console.log(chalk.blue.bold('\n📊 Statistics:'));
      console.log(chalk.cyan(`Total Tests: ${stats.totalTests}`));
      console.log(chalk.cyan(`Files Processed: ${stats.filesProcessed}`));
      
      console.log(chalk.blue('\nCategories:'));
      Object.entries(stats.categories).forEach(([category, count]) => {
        console.log(chalk.gray(`  • ${category}: ${count}`));
      });

    } catch (error) {
      console.error(chalk.red(`❌ Preview failed: ${error}`));
      process.exit(1);
    }
  });

program
  .command('diagnose')
  .description('Diagnose connectivity and configuration issues')
  .action(async () => {
    try {
      console.log(chalk.blue.bold('🔍 Test Case Exporter Diagnostics'));
      console.log(chalk.gray('Checking configuration and connectivity\n'));

      // Check Node.js version
      console.log(chalk.cyan('Node.js version:'), process.version);

      // Check environment variables
      console.log(chalk.cyan('\n📋 Environment Variables:'));
      console.log(`GITHUB_TOKEN: ${process.env.GITHUB_TOKEN ? '✅ Set' : '❌ Not set'}`);
      console.log(`GOOGLE_SHEETS_CREDENTIALS_PATH: ${process.env.GOOGLE_SHEETS_CREDENTIALS_PATH ? '✅ Set' : '❌ Not set'}`);
      console.log(`GOOGLE_SHEETS_ID: ${process.env.GOOGLE_SHEETS_ID ? '✅ Set' : '❌ Not set'}`);

      // Check credentials file
      if (process.env.GOOGLE_SHEETS_CREDENTIALS_PATH) {
        const fs = await import('fs');
        const exists = fs.existsSync(process.env.GOOGLE_SHEETS_CREDENTIALS_PATH);
        console.log(`Google Sheets credentials file: ${exists ? '✅ Found' : '❌ Not found'}`);
      }

      // Test GitHub connectivity
      if (process.env.GITHUB_TOKEN) {
        console.log(chalk.cyan('\n🐙 Testing GitHub connectivity...'));
        const { Octokit } = await import('@octokit/rest');
        const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
        
        try {
          const { data } = await octokit.rest.users.getAuthenticated();
          console.log(`✅ GitHub API: Connected as ${data.login}`);
          console.log(`   Rate limit: ${data.public_repos} public repos`);
        } catch (error: any) {
          console.log(`❌ GitHub API: ${error.message}`);
          if (error.status === 401) {
            console.log(chalk.yellow('   → Check your GitHub token permissions'));
          } else if (error.status === 403) {
            console.log(chalk.yellow('   → Rate limit exceeded or token invalid'));
          }
        }
      }

      // Test Google Sheets connectivity
      if (process.env.GOOGLE_SHEETS_CREDENTIALS_PATH && process.env.GOOGLE_SHEETS_ID) {
        console.log(chalk.cyan('\n📊 Testing Google Sheets connectivity...'));
        try {
          const GoogleSheetsService = (await import('./services/GoogleSheetsService')).GoogleSheetsService;
          const service = await GoogleSheetsService.create(
            process.env.GOOGLE_SHEETS_CREDENTIALS_PATH, 
            process.env.GOOGLE_SHEETS_ID
          );
          const isValid = await service.validateAccess();
          console.log(`${isValid ? '✅' : '❌'} Google Sheets API: ${isValid ? 'Connected' : 'Failed to connect'}`);
        } catch (error: any) {
          console.log(`❌ Google Sheets API: ${error.message}`);
          if (error.message.includes('ENOENT')) {
            console.log(chalk.yellow('   → Credentials file not found'));
          } else if (error.message.includes('permission')) {
            console.log(chalk.yellow('   → Check sheet sharing permissions'));
          } else if (error.code === 404) {
            console.log(chalk.yellow('   → Sheet not found or not accessible'));
            console.log(chalk.yellow('   → Verify the Google Sheets ID is correct'));
            console.log(chalk.yellow('   → Make sure the sheet is shared with your service account'));
          } else if (error.code === 403) {
            console.log(chalk.yellow('   → Permission denied - check service account permissions'));
          } else if (error.message.includes('service is currently unavailable')) {
            console.log(chalk.yellow('   → Google Sheets API is temporarily unavailable'));
            console.log(chalk.yellow('   → Try again in a few minutes'));
          }
        }
      }

      console.log(chalk.blue('\n💡 Recommendations:'));
      if (!process.env.GITHUB_TOKEN) {
        console.log(chalk.gray('• Set up GitHub token: Run "test-case-exporter setup"'));
      }
      if (!process.env.GOOGLE_SHEETS_CREDENTIALS_PATH) {
        console.log(chalk.gray('• Configure Google Sheets credentials'));
      }
      console.log(chalk.gray('• For detailed setup instructions, see README.md'));

    } catch (error) {
      console.error(chalk.red(`❌ Diagnostics failed: ${error}`));
    }
  });

program
  .command('create-sheet')
  .description('Create a new Google Sheet for test case export')
  .option('-n, --name <name>', 'Name for the new sheet', 'Test Cases Export')
  .action(async (options) => {
    try {
      if (!process.env.GOOGLE_SHEETS_CREDENTIALS_PATH) {
        console.error(chalk.red('❌ GOOGLE_SHEETS_CREDENTIALS_PATH environment variable is required'));
        process.exit(1);
      }

      console.log(chalk.blue.bold('📊 Creating Google Sheet'));
      console.log(chalk.gray('Setting up a new sheet for test case export\n'));

      const GoogleSheetsService = (await import('./services/GoogleSheetsService')).GoogleSheetsService;
      
      // Create with a temporary ID, we'll get the real ID from the creation
      const tempService = await GoogleSheetsService.create(
        process.env.GOOGLE_SHEETS_CREDENTIALS_PATH,
        'temp'
      );
      
      const spreadsheetId = await tempService.createTestCaseSpreadsheet(options.name);
      const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;
      
      console.log(chalk.green('✅ Google Sheet created successfully!'));
      console.log(chalk.cyan(`📊 Sheet ID: ${spreadsheetId}`));
      console.log(chalk.cyan(`🔗 URL: ${url}`));
      
      console.log(chalk.blue('\n📋 Next steps:'));
      console.log(chalk.gray('1. Add this Sheet ID to your .env file:'));
      console.log(chalk.yellow(`   GOOGLE_SHEETS_ID=${spreadsheetId}`));
      console.log(chalk.gray('2. The sheet is now ready for test case export'));
      console.log(chalk.gray('3. Run an export command to populate it with test cases'));

    } catch (error: any) {
      console.error(chalk.red(`❌ Failed to create sheet: ${error.message}`));
      if (error.message.includes('credentials')) {
        console.log(chalk.yellow('💡 Make sure your Google Sheets credentials are properly configured'));
      }
    }
  });

program
  .command('setup')
  .description('Interactive setup for configuration')
  .action(async () => {
    console.log(chalk.blue.bold('🛠️  Test Case Exporter Setup'));
    console.log(chalk.gray('Configure your environment for test case export\n'));

    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'githubToken',
        message: 'Enter your GitHub Personal Access Token:',
        validate: (input) => input ? true : 'GitHub token is required'
      },
      {
        type: 'input',
        name: 'credentialsPath',
        message: 'Enter path to Google Sheets credentials JSON:',
        default: './credentials/google-sheets-credentials.json'
      },
      {
        type: 'input',
        name: 'defaultSheetsId',
        message: 'Enter default Google Sheets ID (optional):',
        default: ''
      }
    ]);

    // Create .env file
    const envContent = `# GitHub Personal Access Token
GITHUB_TOKEN=${answers.githubToken}

# Google Sheets API Credentials
GOOGLE_SHEETS_CREDENTIALS_PATH=${answers.credentialsPath}
${answers.defaultSheetsId ? `GOOGLE_SHEETS_ID=${answers.defaultSheetsId}` : '# GOOGLE_SHEETS_ID=your_default_sheets_id'}

# Optional: GitHub Enterprise Server URL (leave empty for github.com)
GITHUB_API_URL=
`;

    fs.writeFileSync('.env', envContent);
    console.log(chalk.green('✅ Configuration saved to .env file'));

    // Check if credentials directory exists
    const credentialsDir = path.dirname(answers.credentialsPath);
    if (!fs.existsSync(credentialsDir)) {
      fs.mkdirSync(credentialsDir, { recursive: true });
      console.log(chalk.yellow(`📁 Created credentials directory: ${credentialsDir}`));
      console.log(chalk.yellow('Please place your Google Sheets credentials JSON file in this directory'));
    }

    console.log(chalk.blue('\n📖 Next steps:'));
    console.log(chalk.gray('1. Place your Google Sheets service account JSON file in the credentials directory'));
    console.log(chalk.gray('2. Create a Google Sheets document and share it with your service account email'));
    console.log(chalk.gray('3. Run "test-case-exporter export" to start exporting test cases'));
  });

// Parse command line arguments
program.parse();

// Show help if no command provided
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
