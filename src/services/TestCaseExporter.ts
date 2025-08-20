import { GitHubService } from './GitHubService';
import { PlaywrightParser } from './PlaywrightParser';
import { CategorizationEngine } from './CategorizationEngine';
import { GoogleSheetsService } from './GoogleSheetsService';
import { ExportOptions, ExportResult, TestCase, GitHubRepository } from '../types';
import * as path from 'path';

export class TestCaseExporter {
  private githubService: GitHubService;
  private playwrightParser: PlaywrightParser;
  private categorizationEngine: CategorizationEngine;
  private googleSheetsService?: GoogleSheetsService;

  constructor(githubToken?: string) {
    this.githubService = new GitHubService(githubToken);
    this.playwrightParser = new PlaywrightParser();
    this.categorizationEngine = new CategorizationEngine();
  }

  /**
   * Export test cases from a GitHub repository
   */
  async exportTestCases(options: ExportOptions): Promise<ExportResult> {
    try {
      console.log('🚀 Starting test case export...');
      
      // Validate repository access
      const isValid = await this.githubService.validateRepository(options.repository);
      if (!isValid) {
        throw new Error('Cannot access the specified repository. Check your GitHub token and repository URL.');
      }

      console.log('✅ Repository access validated');

      // Get repository information
      const repoInfo = await this.githubService.getRepositoryInfo(options.repository);
      console.log(`📦 Repository: ${repoInfo.name} (${repoInfo.language})`);

      // Fetch test files from repository
      console.log('📁 Fetching test files...');
      const testFiles = await this.githubService.getRepositoryContents(options.repository);
      console.log(`📄 Found ${testFiles.length} test files`);

      if (testFiles.length === 0) {
        return {
          success: false,
          exportedCount: 0,
          errors: ['No test files found in the specified repository path']
        };
      }

      // Parse test files to extract test cases
      console.log('🔍 Parsing test files...');
      const allTestCases: TestCase[] = [];
      const parseErrors: string[] = [];

      for (const testFile of testFiles) {
        try {
          const parsedFile = this.playwrightParser.parseTestFile(testFile.path, testFile.content);
          allTestCases.push(...parsedFile.testCases);
          console.log(`  ✓ ${testFile.path}: ${parsedFile.testCases.length} test cases`);
        } catch (error) {
          const errorMsg = `Failed to parse ${testFile.path}: ${error}`;
          parseErrors.push(errorMsg);
          console.warn(`  ⚠️  ${errorMsg}`);
        }
      }

      console.log(`📊 Total test cases found: ${allTestCases.length}`);

      if (allTestCases.length === 0) {
        return {
          success: false,
          exportedCount: 0,
          errors: ['No test cases could be parsed from the files', ...parseErrors]
        };
      }

      // Categorize test cases
      console.log('🏷️  Categorizing test cases...');
      const categorizedTestCases = options.enableSmartCategorization 
        ? this.categorizationEngine.categorizeTestCases(allTestCases)
        : allTestCases;

      // Display categorization statistics
      const categoryStats = this.categorizationEngine.getCategoryStatistics(categorizedTestCases);
      console.log('📈 Categorization summary:');
      Object.entries(categoryStats).forEach(([category, count]) => {
        console.log(`  • ${category}: ${count} tests`);
      });

      // Export to the specified format
      let exportResult: ExportResult;
      switch (options.outputFormat) {
        case 'google-sheets':
          exportResult = await this.exportToGoogleSheets(categorizedTestCases, options, repoInfo.name);
          break;
        case 'csv':
          exportResult = await this.exportToCsv(categorizedTestCases, repoInfo.name, options.force);
          break;
        case 'json':
          exportResult = await this.exportToJson(categorizedTestCases, repoInfo.name, options.force);
          break;
        default:
          throw new Error(`Unsupported output format: ${options.outputFormat}`);
      }

      // Add parse errors to the result
      if (parseErrors.length > 0) {
        exportResult.errors = [...(exportResult.errors || []), ...parseErrors];
      }

      // Suggest improvements
      const suggestions = this.categorizationEngine.suggestImprovements(categorizedTestCases);
      if (suggestions.length > 0) {
        console.log('💡 Suggestions for improvement:');
        suggestions.forEach(suggestion => console.log(`  • ${suggestion}`));
      }

      console.log('✨ Export completed successfully!');
      return exportResult;

    } catch (error) {
      console.error('❌ Export failed:', error);
      return {
        success: false,
        exportedCount: 0,
        errors: [`Export failed: ${error}`]
      };
    }
  }

  /**
   * Export test cases to Google Sheets
   */
  private async exportToGoogleSheets(
    testCases: TestCase[], 
    options: ExportOptions, 
    repositoryName: string
  ): Promise<ExportResult> {
    if (!options.googleSheetsId) {
      throw new Error('Google Sheets ID is required for Google Sheets export');
    }

    const credentialsPath = process.env.GOOGLE_SHEETS_CREDENTIALS_PATH;
    if (!credentialsPath) {
      throw new Error('Google Sheets credentials path not configured');
    }

    this.googleSheetsService = await GoogleSheetsService.create(credentialsPath, options.googleSheetsId);
    
    console.log('📊 Exporting to Google Sheets...');
    return await this.googleSheetsService.exportTestCases(testCases, repositoryName);
  }

  /**
   * Export test cases to CSV format
   */
  private async exportToCsv(testCases: TestCase[], repositoryName: string, force = false): Promise<ExportResult> {
    const fs = await import('fs');
    const inquirer = await import('inquirer');
    const csvRows: string[] = [];
    
    // Add header
    csvRows.push([
      'Test ID', 'Test Name', 'Category',
      'Test Type', 'Priority', 'Complexity', 'Status', 'File Path', 'Directory',
      'Line Number'
    ].join(','));

    // Add test case data
    testCases.forEach(testCase => {
      const row = [
        this.escapeCsvField(testCase.id),
        this.escapeCsvField(testCase.name),
        this.escapeCsvField(testCase.category),
        this.escapeCsvField(testCase.testType.toString()),
        this.escapeCsvField(testCase.priority.toString()),
        this.escapeCsvField(testCase.complexity.toString()),
        this.escapeCsvField(testCase.status.toString()),
        this.escapeCsvField(testCase.filePath),
        this.escapeCsvField(testCase.directory),
        testCase.lineNumber.toString()
      ];
      csvRows.push(row.join(','));
    });

    // Handle file name and overwrite logic
    let fileName = `${repositoryName.replace(/[^a-z0-9]/gi, '_')}_test_cases.csv`;
    let filePath = path.join(process.cwd(), fileName);
    
    // Check if file already exists
    if (fs.existsSync(filePath) && !force) {
      console.log(`\n⚠️  File already exists: ${fileName}`);
      
      const answer = await inquirer.default.prompt([
        {
          type: 'list',
          name: 'action',
          message: 'What would you like to do?',
          choices: [
            { name: 'Overwrite the existing file', value: 'overwrite' },
            { name: 'Provide a different filename', value: 'rename' },
            { name: 'Cancel export', value: 'cancel' }
          ]
        }
      ]);

      if (answer.action === 'cancel') {
        return {
          success: false,
          exportedCount: 0,
          errors: ['Export cancelled by user']
        };
      }

      if (answer.action === 'rename') {
        const nameAnswer = await inquirer.default.prompt([
          {
            type: 'input',
            name: 'newFileName',
            message: 'Enter new filename (without .csv extension):',
            default: `${repositoryName.replace(/[^a-z0-9]/gi, '_')}_test_cases_${new Date().getTime()}`,
            validate: (input: string) => {
              if (!input.trim()) return 'Filename cannot be empty';
              if (input.includes('/') || input.includes('\\')) return 'Filename cannot contain path separators';
              if (input.includes('.')) return 'Please enter filename without extension';
              return true;
            }
          }
        ]);

        fileName = `${nameAnswer.newFileName}.csv`;
        filePath = path.join(process.cwd(), fileName);

        // Check if the new filename also exists
        if (fs.existsSync(filePath)) {
          const overwriteAnswer = await inquirer.default.prompt([
            {
              type: 'confirm',
              name: 'overwrite',
              message: `File ${fileName} also exists. Overwrite it?`,
              default: false
            }
          ]);

          if (!overwriteAnswer.overwrite) {
            return {
              success: false,
              exportedCount: 0,
              errors: ['Export cancelled - file already exists']
            };
          }
        }
      }
    }
    
    try {
      const fileExisted = fs.existsSync(filePath);
      fs.writeFileSync(filePath, csvRows.join('\n'), 'utf8');
      if (force && fileExisted) {
        console.log(`✅ CSV file overwritten: ${fileName}`);
      } else {
        console.log(`✅ CSV file saved: ${fileName}`);
      }
    } catch (error) {
      return {
        success: false,
        exportedCount: 0,
        errors: [`Failed to write CSV file: ${error}`]
      };
    }

    return {
      success: true,
      exportedCount: testCases.length,
      errors: [],
      outputLocation: filePath
    };
  }

  /**
   * Export test cases to JSON format
   */
  private async exportToJson(testCases: TestCase[], repositoryName: string, force = false): Promise<ExportResult> {
    const fs = await import('fs');
    const inquirer = await import('inquirer');
    
    const exportData = {
      metadata: {
        repositoryName,
        exportDate: new Date().toISOString(),
        totalTestCases: testCases.length,
        categories: this.categorizationEngine.getCategoryStatistics(testCases)
      },
      testCases
    };

    // Handle file name and overwrite logic
    let fileName = `${repositoryName.replace(/[^a-z0-9]/gi, '_')}_test_cases.json`;
    let filePath = path.join(process.cwd(), fileName);
    
    // Check if file already exists
    if (fs.existsSync(filePath) && !force) {
      console.log(`\n⚠️  File already exists: ${fileName}`);
      
      const answer = await inquirer.default.prompt([
        {
          type: 'list',
          name: 'action',
          message: 'What would you like to do?',
          choices: [
            { name: 'Overwrite the existing file', value: 'overwrite' },
            { name: 'Provide a different filename', value: 'rename' },
            { name: 'Cancel export', value: 'cancel' }
          ]
        }
      ]);

      if (answer.action === 'cancel') {
        return {
          success: false,
          exportedCount: 0,
          errors: ['Export cancelled by user']
        };
      }

      if (answer.action === 'rename') {
        const nameAnswer = await inquirer.default.prompt([
          {
            type: 'input',
            name: 'newFileName',
            message: 'Enter new filename (without .json extension):',
            default: `${repositoryName.replace(/[^a-z0-9]/gi, '_')}_test_cases_${new Date().getTime()}`,
            validate: (input: string) => {
              if (!input.trim()) return 'Filename cannot be empty';
              if (input.includes('/') || input.includes('\\')) return 'Filename cannot contain path separators';
              if (input.includes('.')) return 'Please enter filename without extension';
              return true;
            }
          }
        ]);

        fileName = `${nameAnswer.newFileName}.json`;
        filePath = path.join(process.cwd(), fileName);

        // Check if the new filename also exists
        if (fs.existsSync(filePath)) {
          const overwriteAnswer = await inquirer.default.prompt([
            {
              type: 'confirm',
              name: 'overwrite',
              message: `File ${fileName} also exists. Overwrite it?`,
              default: false
            }
          ]);

          if (!overwriteAnswer.overwrite) {
            return {
              success: false,
              exportedCount: 0,
              errors: ['Export cancelled - file already exists']
            };
          }
        }
      }
    }
    
    try {
      const fileExisted = fs.existsSync(filePath);
      fs.writeFileSync(filePath, JSON.stringify(exportData, null, 2), 'utf8');
      if (force && fileExisted) {
        console.log(`✅ JSON file overwritten: ${fileName}`);
      } else {
        console.log(`✅ JSON file saved: ${fileName}`);
      }
    } catch (error) {
      return {
        success: false,
        exportedCount: 0,
        errors: [`Failed to write JSON file: ${error}`]
      };
    }

    return {
      success: true,
      exportedCount: testCases.length,
      errors: [],
      outputLocation: filePath
    };
  }

  /**
   * Escape CSV field values
   */
  private escapeCsvField(value: string): string {
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  }

  /**
   * Preview test cases without exporting
   */
  async previewTestCases(repositoryUrl: string, targetPath?: string): Promise<TestCase[]> {
    const repository = this.githubService.parseGitHubUrl(repositoryUrl);
    if (targetPath) {
      repository.path = targetPath;
    }

    const testFiles = await this.githubService.getRepositoryContents(repository);
    const allTestCases: TestCase[] = [];

    for (const testFile of testFiles) {
      try {
        const parsedFile = this.playwrightParser.parseTestFile(testFile.path, testFile.content);
        allTestCases.push(...parsedFile.testCases);
      } catch (error) {
        console.warn(`Failed to parse ${testFile.path}:`, error);
      }
    }

    return this.categorizationEngine.categorizeTestCases(allTestCases);
  }

  /**
   * Get export statistics
   */
  getExportStatistics(testCases: TestCase[]): any {
    return {
      totalTests: testCases.length,
      categories: this.categorizationEngine.getCategoryStatistics(testCases),
      testTypes: this.getTestTypeStatistics(testCases),
      complexityDistribution: this.getComplexityDistribution(testCases),
      priorityDistribution: this.getPriorityDistribution(testCases),
      filesProcessed: [...new Set(testCases.map(tc => tc.filePath))].length
    };
  }

  private getTestTypeStatistics(testCases: TestCase[]): Record<string, number> {
    const stats: Record<string, number> = {};
    testCases.forEach(tc => {
      stats[tc.testType] = (stats[tc.testType] || 0) + 1;
    });
    return stats;
  }

  private getComplexityDistribution(testCases: TestCase[]): Record<string, number> {
    const stats: Record<string, number> = {};
    testCases.forEach(tc => {
      stats[tc.complexity] = (stats[tc.complexity] || 0) + 1;
    });
    return stats;
  }

  private getPriorityDistribution(testCases: TestCase[]): Record<string, number> {
    const stats: Record<string, number> = {};
    testCases.forEach(tc => {
      stats[tc.priority] = (stats[tc.priority] || 0) + 1;
    });
    return stats;
  }
}
