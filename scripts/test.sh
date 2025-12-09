#!/bin/bash

# BCI Platform Test Runner Script
# This script runs the comprehensive test suite

set -e

echo "🧪 Running BCI Platform Test Suite"
echo "=================================="

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed. Please install Python 3.12+"
    exit 1
fi

# Change to tests directory
cd tests

echo "📋 Installing test dependencies..."
pip3 install -r requirements.txt --user 2>/dev/null || echo "⚠️  Using existing Python packages"

echo ""
echo "🧠 Running BCI Platform comprehensive test suite..."
echo ""

# Run the test suite
python3 bci_platform_test_simple.py

echo ""
echo "🎉 Test suite completed!"
echo ""
echo "Test results saved to: tests/bci_platform_test_results.json"
echo "Detailed report available in: docs/TEST_REPORT.md"