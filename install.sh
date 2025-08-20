#!/bin/bash

# Test Case Exporter Installation Script

set -e

echo "🧪 Test Case Exporter Installation"
echo "=================================="

# Check Node.js version
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 16+ first."
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    echo "❌ Node.js version 16+ is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js $(node -v) detected"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Build the project
echo "🔨 Building the project..."
npm run build

# Create credentials directory
echo "📁 Creating credentials directory..."
mkdir -p credentials

echo ""
echo "✅ Installation completed successfully!"
echo ""
echo "🚀 Next steps:"
echo "1. Copy your environment file: cp env.example .env"
echo "2. Edit .env with your GitHub token and Google Sheets credentials"
echo "3. Place your Google Sheets service account JSON in ./credentials/"
echo "4. Run setup: npm run dev -- setup"
echo "5. Start exporting: npm run dev -- export"
echo ""
echo "📖 For detailed instructions, see README.md"
