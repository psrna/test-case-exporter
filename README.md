# Test Case Exporter

A powerful TypeScript application that exports Playwright test cases from GitHub repositories to Google Sheets with intelligent categorization.

## 🚀 Features

- **GitHub Integration**: Fetch test files from any public or private GitHub repository
- **Playwright Test Parsing**: Extract test cases, descriptions, and metadata from TypeScript test files
- **Smart Categorization**: Automatically categorize tests based on:
  - Directory structure analysis
  - Content analysis and patterns
  - Test type detection (E2E, API, Unit, etc.)
- **Multiple Export Formats**: Google Sheets, CSV, or JSON
- **Rich Metadata Extraction**: Test complexity, priority, steps, and expected results
- **Interactive CLI**: User-friendly command-line interface
- **Preview Mode**: Preview test cases before exporting

## 📋 Prerequisites

- Node.js 16+ 
- GitHub Personal Access Token
- Google Sheets API credentials (for Google Sheets export)

## 🛠️ Installation

1. **Clone or download the project**
   ```bash
   git clone <repository-url>
   cd test-case-exporter
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Build the project**
   ```bash
   npm run build
   ```

4. **Install globally (optional)**
   ```bash
   npm install -g .
   ```

## ⚙️ Configuration

### Quick Setup

Run the interactive setup command:

```bash
npx test-case-exporter setup
```

This will guide you through:
- Setting up your GitHub token
- Configuring Google Sheets credentials
- Creating necessary directories

### Manual Setup

1. **Create environment file**
   ```bash
   cp env.example .env
   ```

2. **Configure environment variables**
   ```env
   # GitHub Personal Access Token
   GITHUB_TOKEN=your_github_token_here
   
   # Google Sheets API Credentials
   GOOGLE_SHEETS_CREDENTIALS_PATH=./credentials/google-sheets-credentials.json
   GOOGLE_SHEETS_ID=your_default_sheets_id
   ```

### GitHub Token Setup

1. Go to GitHub Settings → Developer settings → Personal access tokens
2. Generate a new token with `repo` scope
3. Add the token to your `.env` file

### Google Sheets Setup

1. **Create a Google Cloud Project**
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select existing one

2. **Enable Google Sheets API**
   - Navigate to "APIs & Services" → "Library"
   - Search for "Google Sheets API" and enable it

3. **Create Service Account**
   - Go to "APIs & Services" → "Credentials"
   - Click "Create Credentials" → "Service Account"
   - Download the JSON credentials file

4. **Set up credentials**
   ```bash
   mkdir credentials
   # Place your JSON file in credentials/google-sheets-credentials.json
   ```

5. **Create and share Google Sheets**
   - Create a new Google Sheets document
   - Share it with your service account email (found in the JSON file)
   - Copy the sheet ID from the URL

## 🎯 Usage

### Export Test Cases

**Interactive mode:**
```bash
test-case-exporter export
```

**Command line mode:**
```bash
test-case-exporter export \
  --repo "https://github.com/owner/repo/tree/main/tests" \
  --output google-sheets \
  --sheets-id "your-google-sheets-id"
```

**Export to CSV:**
```bash
test-case-exporter export \
  --repo "https://github.com/owner/repo" \
  --path "e2e/tests" \
  --output csv
```

**Export to JSON:**
```bash
test-case-exporter export \
  --repo "https://github.com/owner/repo" \
  --output json
```

### Preview Test Cases

Preview test cases without exporting:

```bash
test-case-exporter preview \
  --repo "https://github.com/owner/repo/tree/main/tests" \
  --limit 20
```

### Command Options

| Option | Description | Default |
|--------|-------------|---------|
| `-r, --repo <url>` | GitHub repository URL | Interactive prompt |
| `-p, --path <path>` | Path within repository | Repository root |
| `-o, --output <format>` | Output format (google-sheets, csv, json) | google-sheets |
| `-s, --sheets-id <id>` | Google Sheets ID | From environment |
| `--no-smart-categorization` | Disable smart categorization | Enabled |
| `--no-code-snippets` | Exclude code snippets | Included |
| `-l, --limit <number>` | Preview limit (preview command) | 10 |

## 📊 What Gets Exported

### Test Case Information

- **Basic Info**: Test ID, name, description
- **Location**: File path, directory, line number
- **Categorization**: Category, subcategory (auto-generated)
- **Classification**: Test type, priority, complexity
- **Content**: Steps, expected results, code snippets
- **Metadata**: Tags, file structure analysis

### Smart Categorization

The tool automatically categorizes tests based on:

**Directory Patterns:**
- `auth/` → Authentication
- `api/` → API Testing  
- `ui/` → User Interface
- `e2e/` → End-to-End
- `payment/` → E-commerce

**Content Analysis:**
- Page interactions → UI Testing
- API calls → API Testing
- Database operations → Integration Testing
- Authentication flows → Security Testing

**Test Type Detection:**
- Playwright page interactions → E2E
- Request/API calls → API
- Unit test patterns → Unit
- Performance indicators → Performance

## 🏗️ Project Structure

```
test-case-exporter/
├── src/
│   ├── types/           # TypeScript type definitions
│   ├── services/        # Core services
│   │   ├── GitHubService.ts
│   │   ├── PlaywrightParser.ts
│   │   ├── CategorizationEngine.ts
│   │   ├── GoogleSheetsService.ts
│   │   └── TestCaseExporter.ts
│   └── index.ts         # CLI interface
├── credentials/         # Google Sheets credentials
├── dist/               # Compiled JavaScript
└── README.md
```

## 🔧 Development

**Run in development mode:**
```bash
npm run dev -- export --repo "https://github.com/example/repo"
```

**Build:**
```bash
npm run build
```

**Run tests:**
```bash
npm test
```

**Lint code:**
```bash
npm run lint
```

## 📝 Examples

### Example Repository Structure

```
my-app/
├── tests/
│   ├── auth/
│   │   ├── login.spec.ts
│   │   └── signup.spec.ts
│   ├── api/
│   │   ├── users.test.ts
│   │   └── products.test.ts
│   └── e2e/
│       ├── checkout.spec.ts
│       └── navigation.spec.ts
```

### Example Test File

```typescript
import { test, expect } from '@playwright/test';

test.describe('User Authentication', () => {
  test('should login with valid credentials', async ({ page }) => {
    // Navigate to login page
    await page.goto('/login');
    
    // Fill login form
    await page.fill('[data-testid="email"]', 'user@example.com');
    await page.fill('[data-testid="password"]', 'password123');
    
    // Submit form
    await page.click('[data-testid="login-button"]');
    
    // Verify successful login
    await expect(page).toHaveURL('/dashboard');
    await expect(page.locator('[data-testid="user-menu"]')).toBeVisible();
  });
});
```

### Generated Export

| Field | Value |
|-------|-------|
| Test ID | `abc123-def456-42` |
| Test Name | `should login with valid credentials` |
| Category | `Authentication` |
| Test Type | `E2E` |
| Priority | `High` |
| Complexity | `Medium` |
| File Path | `tests/auth/login.spec.ts` |
| Steps | `page.goto('/login'); page.fill('[data-testid="email"]', ...` |

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🐛 Troubleshooting

### Diagnostic Command

First, run the built-in diagnostics to identify issues:

```bash
test-case-exporter diagnose
```

This will check:
- Environment variables
- GitHub API connectivity
- Google Sheets API connectivity
- Configuration files

### Common Issues

**"The service is currently unavailable"**
- **Cause**: External API (GitHub/Google Sheets) is temporarily down
- **Solution**: Wait a few minutes and try again
- **Check**: Run `test-case-exporter diagnose` to see which service is failing

**"Cannot access repository" / GitHub API Errors**
- Verify your GitHub token has the correct permissions (`repo` scope)
- Check if the repository URL is correct and accessible
- Ensure you haven't hit GitHub API rate limits
- For private repos, make sure your token has access

**"Requested entity was not found" (404 Error)**
- **Google Sheets**: The sheet ID doesn't exist or isn't accessible
- **Solution**: 
  1. Verify the Google Sheets ID in your `.env` file
  2. Make sure the sheet is shared with your service account email
  3. Create a new sheet: `test-case-exporter create-sheet`

**"Google Sheets credentials not found"**
- Verify the credentials file path in `.env`
- Ensure the JSON file is valid and readable
- Check file permissions (should be readable by your user)

**"Permission denied" (403 Error)**
- **Google Sheets**: Service account doesn't have permission to access the sheet
- **Solution**: Share the Google Sheet with your service account email (found in the credentials JSON)
- **GitHub**: Token doesn't have required permissions or rate limit exceeded

**"No test files found"**
- Verify the repository path contains test files
- Check if test files follow naming conventions (`.test.ts`, `.spec.ts`, `.e2e.ts`)
- Ensure the path parameter points to the correct directory

**"Failed to parse test files"**
- Verify test files are valid TypeScript
- Check for syntax errors in test files
- Review the parsing error messages for details

### Setup Issues

**Missing Google Sheets Setup**
1. Create a Google Cloud Project
2. Enable Google Sheets API
3. Create a Service Account and download credentials JSON
4. Create a Google Sheet and share it with the service account email
5. Use the sheet ID in your configuration

**Quick Sheet Creation**
```bash
test-case-exporter create-sheet --name "My Test Cases"
```

### Debug Mode

For verbose error information:
```bash
# Run diagnostics first
test-case-exporter diagnose

# Try CSV export (doesn't require Google Sheets)
test-case-exporter export --repo "your-repo" --output csv

# Check specific error details in console output
```

### Environment Variable Examples

```bash
# .env file
GITHUB_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
GOOGLE_SHEETS_CREDENTIALS_PATH=./credentials/service-account.json
GOOGLE_SHEETS_ID=1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms
```

## 📞 Support

For issues and questions:
- Create an issue on GitHub
- Check the troubleshooting section
- Review the example configurations

---

Made with ❤️ for the testing community
