import { Octokit } from '@octokit/rest';
import { GitHubRepository, TestFileInfo } from '../types';

export class GitHubService {
  private octokit: Octokit;

  constructor(token?: string) {
    this.octokit = new Octokit({
      auth: token || process.env.GITHUB_TOKEN,
      baseUrl: process.env.GITHUB_API_URL || 'https://api.github.com'
    });
  }

  /**
   * Parse GitHub URL to extract repository information
   */
  parseGitHubUrl(url: string): GitHubRepository {
    const regex = /github\.com\/([^\/]+)\/([^\/]+)(?:\/tree\/([^\/]+))?(?:\/(.+))?/;
    const match = url.match(regex);
    
    if (!match) {
      throw new Error('Invalid GitHub URL format');
    }

    const [, owner, repo, branch, path] = match;
    
    return {
      owner,
      repo: repo.replace('.git', ''),
      branch: branch || 'main',
      path: path || ''
    };
  }

  /**
   * Get repository contents recursively
   */
  async getRepositoryContents(
    repository: GitHubRepository,
    targetPath: string = ''
  ): Promise<TestFileInfo[]> {
    const files: TestFileInfo[] = [];
    const path = targetPath || repository.path;

    try {
      const response = await this.octokit.rest.repos.getContent({
        owner: repository.owner,
        repo: repository.repo,
        path,
        ref: repository.branch
      });

      const contents = Array.isArray(response.data) ? response.data : [response.data];

      for (const item of contents) {
        if (item.type === 'file' && this.isTestFile(item.name)) {
          const fileContent = await this.getFileContent(repository, item.path);
          files.push({
            path: item.path,
            content: fileContent,
            size: item.size || 0,
            lastModified: new Date().toISOString() // GitHub API doesn't provide last modified in contents
          });
        } else if (item.type === 'dir') {
          const subFiles = await this.getRepositoryContents(repository, item.path);
          files.push(...subFiles);
        }
      }
            } catch (error: any) {
          console.error('GitHub API Error (getRepositoryContents):', {
            status: error.status,
            message: error.message,
            path: path,
            rateLimit: error.response?.headers?.['x-ratelimit-remaining']
          });
          throw new Error(`Failed to fetch repository contents: ${error.message || error}`);
        }

    return files;
  }

  /**
   * Get content of a specific file
   */
  private async getFileContent(repository: GitHubRepository, filePath: string): Promise<string> {
    try {
      const response = await this.octokit.rest.repos.getContent({
        owner: repository.owner,
        repo: repository.repo,
        path: filePath,
        ref: repository.branch
      });

      if (Array.isArray(response.data) || response.data.type !== 'file') {
        throw new Error('Expected file content');
      }

      return Buffer.from(response.data.content, 'base64').toString('utf-8');
    } catch (error: any) {
      console.error('GitHub API Error (getFileContent):', {
        status: error.status,
        message: error.message,
        filePath: filePath,
        rateLimit: error.response?.headers?.['x-ratelimit-remaining']
      });
      throw new Error(`Failed to fetch file content for ${filePath}: ${error.message || error}`);
    }
  }

  /**
   * Check if file is a Playwright test file based on naming conventions
   */
  private isTestFile(fileName: string): boolean {
    // Playwright-specific test file patterns
    const playwrightTestPatterns = [
      /\.spec\.ts$/,        // Standard Playwright spec files
      /\.test\.ts$/,        // Alternative test naming
      /\.e2e\.ts$/,         // End-to-end tests
      /\.pw\.ts$/,          // Playwright-specific naming
      /\.playwright\.ts$/   // Explicit Playwright naming
    ];

    return playwrightTestPatterns.some(pattern => pattern.test(fileName));
  }

  /**
   * Validate repository access
   */
  async validateRepository(repository: GitHubRepository): Promise<boolean> {
    try {
      await this.octokit.rest.repos.get({
        owner: repository.owner,
        repo: repository.repo
      });
      return true;
    } catch (error: any) {
      console.error('GitHub API Error:', {
        status: error.status,
        message: error.message,
        url: error.request?.url,
        rateLimit: error.response?.headers?.['x-ratelimit-remaining']
      });
      return false;
    }
  }

  /**
   * Get repository information
   */
  async getRepositoryInfo(repository: GitHubRepository) {
    try {
      const response = await this.octokit.rest.repos.get({
        owner: repository.owner,
        repo: repository.repo
      });

      return {
        name: response.data.name,
        description: response.data.description,
        language: response.data.language,
        stars: response.data.stargazers_count,
        forks: response.data.forks_count,
        lastUpdated: response.data.updated_at
      };
    } catch (error) {
      throw new Error(`Failed to fetch repository info: ${error}`);
    }
  }
}
