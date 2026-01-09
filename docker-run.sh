#!/bin/bash

echo "🐳 Discord Translation Bot - Docker Deployment"
echo "=============================================="
echo ""

# Check if .env file exists
if [ ! -f .env ]; then
    echo "❌ .env file not found!"
    echo "Creating .env from .env.example..."
    cp .env.example .env
    echo ""
    echo "⚠️  Please edit .env and add your Discord bot token:"
    echo "   nano .env"
    echo ""
    exit 1
fi

# Check if DISCORD_BOT_TOKEN is set
source .env
if [ -z "$DISCORD_BOT_TOKEN" ] || [ "$DISCORD_BOT_TOKEN" = "your_discord_bot_token_here" ]; then
    echo "⚠️  WARNING: DISCORD_BOT_TOKEN is not configured in .env file"
    echo ""
    echo "Please edit .env and add your Discord bot token:"
    echo "  nano .env"
    echo ""
    exit 1
fi

echo "✅ Environment configured"
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    echo "Visit: https://docs.docker.com/get-docker/"
    exit 1
fi

echo "✅ Docker $(docker --version) detected"
echo ""

# Check if docker-compose is available
if command -v docker-compose &> /dev/null; then
    COMPOSE_CMD="docker-compose"
elif docker compose version &> /dev/null 2>&1; then
    COMPOSE_CMD="docker compose"
else
    echo "❌ docker-compose is not installed. Please install docker-compose first."
    echo "Visit: https://docs.docker.com/compose/install/"
    exit 1
fi

echo "✅ Docker Compose detected"
echo ""

# Ask user what to do
echo "What would you like to do?"
echo "1) Build and start the bot"
echo "2) Stop the bot"
echo "3) View logs"
echo "4) Restart the bot"
echo "5) Rebuild and restart"
echo "6) Remove everything (including database)"
echo ""
read -p "Enter choice [1-6]: " choice

case $choice in
    1)
        echo ""
        echo "🔨 Building Docker image..."
        $COMPOSE_CMD build
        echo ""
        echo "🚀 Starting bot..."
        $COMPOSE_CMD up -d
        echo ""
        echo "✅ Bot started successfully!"
        echo ""
        echo "To view logs, run:"
        echo "  $COMPOSE_CMD logs -f"
        ;;
    2)
        echo ""
        echo "🛑 Stopping bot..."
        $COMPOSE_CMD down
        echo "✅ Bot stopped"
        ;;
    3)
        echo ""
        echo "📋 Showing logs (Ctrl+C to exit)..."
        $COMPOSE_CMD logs -f
        ;;
    4)
        echo ""
        echo "🔄 Restarting bot..."
        $COMPOSE_CMD restart
        echo "✅ Bot restarted"
        ;;
    5)
        echo ""
        echo "🔨 Rebuilding and restarting..."
        $COMPOSE_CMD down
        $COMPOSE_CMD build --no-cache
        $COMPOSE_CMD up -d
        echo "✅ Bot rebuilt and started"
        ;;
    6)
        echo ""
        read -p "⚠️  This will DELETE the database. Are you sure? [y/N]: " confirm
        if [ "$confirm" = "y" ] || [ "$confirm" = "Y" ]; then
            echo "🗑️  Removing everything..."
            $COMPOSE_CMD down -v
            echo "✅ Everything removed"
        else
            echo "❌ Cancelled"
        fi
        ;;
    *)
        echo "Invalid choice"
        exit 1
        ;;
esac

echo ""
