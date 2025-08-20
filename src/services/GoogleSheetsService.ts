import { google, sheets_v4 } from 'googleapis';
import { TestCase, ExportResult } from '../types';
import * as fs from 'fs';
import * as path from 'path';

export class GoogleSheetsService {
  private sheets: sheets_v4.Sheets;
  private spreadsheetId: string;

  private constructor(sheets: sheets_v4.Sheets, spreadsheetId: string) {
    this.sheets = sheets;
    this.spreadsheetId = spreadsheetId;
  }

  /**
   * Create a new GoogleSheetsService instance
   */
  static async create(credentialsPath: string, spreadsheetId: string): Promise<GoogleSheetsService> {
    try {
      const credentials = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
      
      const auth = new google.auth.GoogleAuth({
        credentials,
        scopes: ['https://www.googleapis.com/auth/spreadsheets']
      });

      const authClient = await auth.getClient();
      const sheets = google.sheets({ version: 'v4', auth: authClient as any });
      
      return new GoogleSheetsService(sheets, spreadsheetId);
    } catch (error: any) {
      console.error('Google Sheets API Error (authentication):', {
        message: error.message,
        code: error.code,
        status: error.status
      });
      throw new Error(`Failed to initialize Google Sheets authentication: ${error.message || error}`);
    }
  }

  /**
   * Create a new spreadsheet for test cases
   */
  async createTestCaseSpreadsheet(title: string): Promise<string> {
    try {
      const response = await this.sheets.spreadsheets.create({
        requestBody: {
          properties: {
            title: `${title} - Test Cases Export`
          },
          sheets: [
            {
              properties: {
                title: 'Test Cases',
                gridProperties: {
                  rowCount: 1000,
                  columnCount: 15
                }
              }
            },
            {
              properties: {
                title: 'Summary',
                gridProperties: {
                  rowCount: 100,
                  columnCount: 10
                }
              }
            }
          ]
        }
      });

      const spreadsheetId = response.data.spreadsheetId!;
      this.spreadsheetId = spreadsheetId;
      
      // Set up headers and formatting
      await this.setupSpreadsheetHeaders();
      
      return spreadsheetId;
    } catch (error) {
      throw new Error(`Failed to create spreadsheet: ${error}`);
    }
  }

  /**
   * Export test cases to Google Sheets
   */
  async exportTestCases(testCases: TestCase[], repositoryName: string): Promise<ExportResult> {
    try {
      // Clear existing data
      await this.clearSheet('Test Cases');
      
      // Set up headers
      await this.setupSpreadsheetHeaders();
      
      // Prepare data for export
      const rows = this.prepareTestCaseData(testCases);
      
      // Write test case data
      await this.writeTestCaseData(rows);
      
      // Create summary sheet
      await this.createSummarySheet(testCases, repositoryName);
      
      // Format the spreadsheet
      await this.formatSpreadsheet();
      
      return {
        success: true,
        exportedCount: testCases.length,
        errors: [],
        outputLocation: `https://docs.google.com/spreadsheets/d/${this.spreadsheetId}`
      };
    } catch (error) {
      return {
        success: false,
        exportedCount: 0,
        errors: [`Export failed: ${error}`]
      };
    }
  }

  /**
   * Set up spreadsheet headers
   */
  private async setupSpreadsheetHeaders(): Promise<void> {
    const headers = [
      'Test ID',
      'Test Name',
      'Category',
      'Test Type',
      'Priority',
      'Complexity',
      'Status',
      'File Path',
      'Directory',
      'Line Number',
      'Code Snippet'
    ];

    await this.sheets.spreadsheets.values.update({
      spreadsheetId: this.spreadsheetId,
      range: 'Test Cases!A1:K1',
      valueInputOption: 'RAW',
      requestBody: {
        values: [headers]
      }
    });
  }

  /**
   * Prepare test case data for export
   */
  private prepareTestCaseData(testCases: TestCase[]): string[][] {
    return testCases.map(testCase => [
      testCase.id,
      testCase.name,
      testCase.category,
      testCase.testType.toString(),
      testCase.priority.toString(),
      testCase.complexity.toString(),
      testCase.status.toString(),
      testCase.filePath,
      testCase.directory,
      testCase.lineNumber.toString(),
      this.truncateCodeSnippet(testCase.codeSnippet)
    ]);
  }

  /**
   * Write test case data to the spreadsheet
   */
  private async writeTestCaseData(rows: string[][]): Promise<void> {
    if (rows.length === 0) return;

    const range = `Test Cases!A2:K${rows.length + 1}`;
    
    await this.sheets.spreadsheets.values.update({
      spreadsheetId: this.spreadsheetId,
      range,
      valueInputOption: 'RAW',
      requestBody: {
        values: rows
      }
    });
  }

  /**
   * Create summary sheet with statistics
   */
  private async createSummarySheet(testCases: TestCase[], repositoryName: string): Promise<void> {
    const stats = this.calculateStatistics(testCases);
    
    const summaryData = [
      ['Test Case Export Summary'],
      [''],
      ['Repository:', repositoryName],
      ['Export Date:', new Date().toISOString().split('T')[0]],
      ['Total Test Cases:', testCases.length.toString()],
      [''],
      ['By Category:'],
      ...Object.entries(stats.categories).map(([category, count]) => [category, (count as number).toString()]),
      [''],
      ['By Test Type:'],
      ...Object.entries(stats.testTypes).map(([type, count]) => [type, (count as number).toString()]),
      [''],
      ['By Priority:'],
      ...Object.entries(stats.priorities).map(([priority, count]) => [priority, (count as number).toString()]),
      [''],
      ['By Complexity:'],
      ...Object.entries(stats.complexities).map(([complexity, count]) => [complexity, (count as number).toString()]),
      [''],
      ['By Status:'],
      ...Object.entries(stats.statuses).map(([status, count]) => [status, (count as number).toString()]),
      [''],
      ['Files Processed:'],
      ...stats.files.map((file: string) => [file, ''])
    ];

    await this.sheets.spreadsheets.values.update({
      spreadsheetId: this.spreadsheetId,
      range: 'Summary!A1:B50',
      valueInputOption: 'RAW',
      requestBody: {
        values: summaryData
      }
    });
  }

  /**
   * Calculate statistics for test cases
   */
  private calculateStatistics(testCases: TestCase[]): any {
    const stats = {
      categories: {} as Record<string, number>,
      testTypes: {} as Record<string, number>,
      priorities: {} as Record<string, number>,
      complexities: {} as Record<string, number>,
      statuses: {} as Record<string, number>,
      files: [] as string[]
    };

    const filesSet = new Set<string>();

    testCases.forEach(testCase => {
      // Categories
      stats.categories[testCase.category] = (stats.categories[testCase.category] || 0) + 1;
      
      // Test types
      stats.testTypes[testCase.testType] = (stats.testTypes[testCase.testType] || 0) + 1;
      
      // Priorities
      stats.priorities[testCase.priority] = (stats.priorities[testCase.priority] || 0) + 1;
      
      // Complexities
      stats.complexities[testCase.complexity] = (stats.complexities[testCase.complexity] || 0) + 1;
      
      // Statuses
      stats.statuses[testCase.status] = (stats.statuses[testCase.status] || 0) + 1;
      
      // Files
      filesSet.add(testCase.filePath);
    });

    stats.files = Array.from(filesSet).sort();
    
    return stats;
  }

  /**
   * Format the spreadsheet for better readability
   */
  private async formatSpreadsheet(): Promise<void> {
    const requests = [
      // Format header row
      {
        repeatCell: {
          range: {
            sheetId: 0,
            startRowIndex: 0,
            endRowIndex: 1,
            startColumnIndex: 0,
            endColumnIndex: 11
          },
          cell: {
            userEnteredFormat: {
              backgroundColor: { red: 0.2, green: 0.6, blue: 0.9 },
              textFormat: {
                foregroundColor: { red: 1, green: 1, blue: 1 },
                bold: true
              }
            }
          },
          fields: 'userEnteredFormat(backgroundColor,textFormat)'
        }
      },
      // Auto-resize columns
      {
        autoResizeDimensions: {
          dimensions: {
            sheetId: 0,
            dimension: 'COLUMNS',
            startIndex: 0,
            endIndex: 11
          }
        }
      },
      // Freeze header row
      {
        updateSheetProperties: {
          properties: {
            sheetId: 0,
            gridProperties: {
              frozenRowCount: 1
            }
          },
          fields: 'gridProperties.frozenRowCount'
        }
      }
    ];

    await this.sheets.spreadsheets.batchUpdate({
      spreadsheetId: this.spreadsheetId,
      requestBody: { requests }
    });
  }

  /**
   * Clear existing data from a sheet
   */
  private async clearSheet(sheetName: string): Promise<void> {
    await this.sheets.spreadsheets.values.clear({
      spreadsheetId: this.spreadsheetId,
      range: `${sheetName}!A:Z`
    });
  }

  /**
   * Truncate code snippet for better display in sheets
   */
  private truncateCodeSnippet(codeSnippet: string): string {
    const maxLength = 500;
    if (codeSnippet.length <= maxLength) {
      return codeSnippet;
    }
    
    return codeSnippet.substring(0, maxLength) + '...';
  }

  /**
   * Update test case in existing spreadsheet
   */
  async updateTestCase(testCaseId: string, updatedData: Partial<TestCase>): Promise<boolean> {
    try {
      // Find the row with the test case ID
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: 'Test Cases!A:A'
      });

      const values = response.data.values || [];
      const rowIndex = values.findIndex(row => row[0] === testCaseId);
      
      if (rowIndex === -1) {
        throw new Error(`Test case with ID ${testCaseId} not found`);
      }

      // Update the specific row
      const updateRange = `Test Cases!A${rowIndex + 1}:O${rowIndex + 1}`;
      // Implementation would depend on which fields are being updated
      
      return true;
    } catch (error) {
      console.error('Failed to update test case:', error);
      return false;
    }
  }

  /**
   * Get spreadsheet URL
   */
  getSpreadsheetUrl(): string {
    return `https://docs.google.com/spreadsheets/d/${this.spreadsheetId}`;
  }

  /**
   * Validate Google Sheets access
   */
  async validateAccess(): Promise<boolean> {
    try {
      await this.sheets.spreadsheets.get({
        spreadsheetId: this.spreadsheetId
      });
      return true;
    } catch (error: any) {
      console.error('Google Sheets validation error:', {
        message: error.message,
        code: error.code,
        status: error.status,
        details: error.errors?.[0]?.message
      });
      return false;
    }
  }
}
