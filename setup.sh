#!/bin/bash

# Whisper Local - Setup Script
# This script helps set up the development environment

set -e

echo "🎙️ Whisper Local Setup"
echo "======================"
echo ""

# Check for required tools
check_command() {
    if ! command -v $1 &> /dev/null; then
        echo "❌ $1 is not installed"
        return 1
    else
        echo "✅ $1 found"
        return 0
    fi
}

echo "Checking prerequisites..."
echo ""

MISSING=0

check_command "node" || MISSING=1
check_command "npm" || MISSING=1
check_command "cargo" || MISSING=1
check_command "ffmpeg" || MISSING=1

echo ""

if [ $MISSING -eq 1 ]; then
    echo "⚠️  Some prerequisites are missing. Please install them:"
    echo ""
    echo "Node.js: https://nodejs.org/"
    echo "Rust:    https://rustup.rs/"
    echo "FFmpeg:  brew install ffmpeg (macOS)"
    echo "         winget install ffmpeg (Windows)"
    echo "         sudo apt install ffmpeg (Linux)"
    echo ""
    exit 1
fi

echo "All prerequisites found!"
echo ""

# Install npm dependencies
echo "📦 Installing npm dependencies..."
npm install

echo ""

# Check for whisper.cpp
if [ -d "../whisper.cpp" ] || [ -d "./whisper.cpp" ]; then
    echo "✅ whisper.cpp directory found"
else
    echo "📥 Would you like to clone whisper.cpp? (y/n)"
    read -r response
    if [ "$response" = "y" ]; then
        echo "Cloning whisper.cpp..."
        git clone https://github.com/ggerganov/whisper.cpp.git ../whisper.cpp
        cd ../whisper.cpp
        echo "Building whisper.cpp..."
        make
        cd -
        echo "✅ whisper.cpp built successfully"
    else
        echo "⚠️  You'll need to set up whisper.cpp manually"
    fi
fi

echo ""

# Download a model
echo "📥 Would you like to download a Whisper model? (y/n)"
read -r response
if [ "$response" = "y" ]; then
    echo ""
    echo "Available models:"
    echo "  1) tiny   (75 MB)  - Fastest, basic accuracy"
    echo "  2) base   (142 MB) - Good balance ⭐ Recommended"
    echo "  3) small  (466 MB) - Better accuracy"
    echo "  4) medium (1.5 GB) - Great accuracy"
    echo "  5) large  (2.9 GB) - Best accuracy"
    echo ""
    echo "Enter choice (1-5):"
    read -r choice

    case $choice in
        1) MODEL="tiny" ;;
        2) MODEL="base" ;;
        3) MODEL="small" ;;
        4) MODEL="medium" ;;
        5) MODEL="large" ;;
        *) MODEL="base" ;;
    esac

    if [ -d "../whisper.cpp" ]; then
        cd ../whisper.cpp
        ./models/download-ggml-model.sh $MODEL
        cd -
        echo "✅ Model '$MODEL' downloaded"
    else
        echo "⚠️  whisper.cpp not found. Download the model manually."
    fi
fi

echo ""
echo "🎉 Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Run 'npm run tauri:dev' to start development"
echo "  2. Run 'npm run tauri:build' to create distributable"
echo ""
echo "Happy transcribing! 🎙️"
