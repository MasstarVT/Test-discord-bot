#!/bin/bash

echo "🤖 Discord Translation Bot - Setup Script"
echo "=========================================="
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js v18 or higher."
    echo "Visit: https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js $(node --version) detected"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm."
    exit 1
fi

echo "✅ npm $(npm --version) detected"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✅ Dependencies installed successfully"
echo ""

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cp .env.example .env
    echo "✅ .env file created"
    echo ""
    echo "⚠️  IMPORTANT: Please edit the .env file and add your Discord bot token:"
    echo "   nano .env"
    echo ""
else
    echo "ℹ️  .env file already exists"
fi

# Check if DISCORD_BOT_TOKEN is set
if [ -f .env ]; then
    source .env
    if [ -z "$DISCORD_BOT_TOKEN" ] || [ "$DISCORD_BOT_TOKEN" = "your_discord_bot_token_here" ]; then
        echo "⚠️  WARNING: DISCORD_BOT_TOKEN is not configured in .env file"
        echo ""
        echo "To get your bot token:"
        echo "1. Go to https://discord.com/developers/applications"
        echo "2. Create a new application or select an existing one"
        echo "3. Go to the 'Bot' section"
        echo "4. Click 'Reset Token' and copy it"
        echo "5. Enable 'Message Content Intent' under Privileged Gateway Intents"
        echo "6. Paste the token in your .env file"
        echo ""
    else
        echo "✅ Bot token configured"
    fi
fi

echo "=========================================="
echo "Setup complete! 🎉"
echo ""
echo "To start the bot, run:"
echo "  npm start"
echo ""
echo "For development with auto-reload:"
echo "  npm run dev"
echo ""
