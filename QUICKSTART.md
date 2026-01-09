# Quick Start Guide

## Getting Started in 5 Minutes

### Choose Your Method

- **🐳 Docker (Easiest)** - Recommended for most users
- **📦 Node.js** - For developers who want to modify the code

---

## 🐳 Docker Method (Recommended)

### Step 1: Prerequisites

- Docker and Docker Compose installed
- Discord bot token

### Step 2: Configure

```bash
# Create environment file
cp .env.example .env
nano .env  # Add your Discord bot token
```

### Step 3: Run

```bash
./docker-run.sh
# Choose option 1 to build and start
```

That's it! Skip to "First Commands to Try" below.

For details, see [DOCKER.md](DOCKER.md)

---

## 📦 Node.js Method

### Step 1: Install Dependencies

```bash
npm install
```

Or use the setup script:
```bash
./setup.sh
```

### Step 2: Get Your Discord Bot Token

1. Go to https://discord.com/developers/applications
2. Click "New Application" (or select existing)
3. Go to "Bot" section → Click "Add Bot"
4. **Important:** Enable "Message Content Intent" under Privileged Gateway Intents
5. Click "Reset Token" and copy your bot token

### Step 3: Configure the Bot

Create a `.env` file:
```bash
cp .env.example .env
```

Edit `.env` and add your token:
```env
DISCORD_BOT_TOKEN=your_actual_bot_token_here
DB_PATH=./bot_database.db
```

### Step 4: Start the Bot

```bash
npm start
```

### Step 5: Invite to Your Server

When the bot starts, copy the "Server Invite" URL from the console and open it in your browser. Select your server and authorize the bot.

## First Commands to Try

Once the bot is in your server:

1. **Test basic translation:**
   ```
   /translate text:"Hello world" target_language:spanish
   ```

2. **Enable auto-translation in a channel:**
   ```
   /autotranslate languages:english, spanish enable:true
   ```

3. **See all supported languages:**
   ```
   /languages
   ```

That's it! Your bot is ready to translate messages! 🎉

## Features Overview

- ✅ Translate to 30+ languages
- ✅ Auto-translate messages in channels
- ✅ Multi-language translation
- ✅ Language detection
- ✅ SQLite database for persistent settings
- ✅ Auto-delete translations when original message is deleted

## Need Help?

Check the [README.md](README.md) for detailed documentation.

## Common Issues

**Bot doesn't respond:**
- Make sure "Message Content Intent" is enabled
- Wait a few minutes for commands to register globally

**Translation fails:**
- Check your internet connection
- Free API may have rate limits

**Database errors:**
- Ensure write permissions in the directory
- Database is created automatically
