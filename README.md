# Discord Translation Bot (JavaScript)

A Discord bot that automatically translates messages using Google Translate with SQLite database for persistent settings.

## Features

- 🌐 **Translation Commands**
  - `/translate` - Translate text to a single language
  - `/multitranslate` - Translate text to multiple languages at once
  - `/detectlanguage` - Detect the language of text
  - `/languages` - List all supported languages

- 🔄 **Auto-Translation**
  - `/autotranslate` - Enable/disable auto-translation for a specific channel
  - `/autotranslateserver` - Enable/disable auto-translation for entire server (Admin only)
  
- 💾 **Persistent Storage**
  - SQLite database for storing auto-translate settings
  - Automatically deletes translation messages when original is deleted

- 🌍 **30+ Languages Supported**
  - English, Spanish, French, German, Italian, Portuguese, Russian, Japanese, Korean, Chinese, Arabic, Hindi, and many more!

## Setup Instructions

### Choose Your Deployment Method

- **🐳 Docker (Recommended)** - See [DOCKER.md](DOCKER.md) for Docker deployment
- **📦 Node.js** - Traditional installation (instructions below)

### 1. Prerequisites

**For Docker:**
- Docker and Docker Compose
- A Discord Bot Token

**For Node.js:**
- Node.js (v18 or higher)
- A Discord Bot Token

### 2. Create a Discord Bot

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
#### Using Docker (Recommended)

```bash
# Create environment file
cp .env.example .env
nano .env  # Add your Discord bot token

# Run the helper script
./docker-run.sh
```

See [DOCKER.md](DOCKER.md) for complete Docker documentation.

#### Using Node.js

2. Click "New Application" and give it a name
3. Go to the "Bot" section
4. Click "Add Bot"
5. Under "Privileged Gateway Intents", enable:
   - ✅ Message Content Intent
   - ✅ Server Members Intent (optional)
6. Copy the bot token (you'll need this later)

### 3. Installation

```bash
# Clone or download this project
cd discord-translator-bot

# Install dependencies
npm install

# Create environment file
cp .env.example .env

#### Using Docker

```bash
# Using the helper script
./docker-run.sh

# Or manually with docker-compose
docker-compose up -d

# View logs
docker-compose logs -f
```

#### Using Node.js

# Edit .env and add your bot token
nano .env  # or use any text editor
```

### 4. Configure Environment Variables

Edit the `.env` file:

```env
DISCORD_BOT_TOKEN=your_bot_token_here
DB_PATH=./bot_database.db
```

### 5. Run the Bot

```bash
# Start the bot
npm start

# Or for development with auto-reload
npm run dev
```

### 6. Invite the Bot to Your Server

After the bot starts, it will display invite URLs in the console. Use the server invite link to add the bot to your Discord server.

The bot needs these permissions:
- Read Messages/View Channels
- Send Messages
- Embed Links
- Read Message History
- Add Reactions
- Use Slash Commands

## Usage Examples

### Basic Translation

```
/translate text:"Hello, how are you?" target_language:spanish
```

### Translate to Multiple Languages

```
/multitranslate text:"Good morning!" languages:spanish, french, german
```

### Enable Auto-Translation in a Channel

```
/autotranslate languages:english, spanish enable:true
```

This will automatically translate all messages in the channel to both English and Spanish.

### Enable Auto-Translation for Entire Server (Admin Only)

```
/autotranslateserver languages:english, spanish enable:true
```

### Detect Language

```
/detectlanguage text:"Bonjour le monde"
```

### List Supported Languages

```
/languages
```

## Supported Languages

The bot supports 30+ languages including:
- English (en)
- Spanish (es)
- French (fr)
- German (de)
- Italian (it)
- Portuguese (pt)
- Russian (ru)
- Japanese (ja)
- Korean (ko)
- Chinese (zh-CN)
- Arabic (ar)
- Hindi (hi)
- And many more!

Use `/languages` to see the full list.

## Database Schema

The bot uses SQLite with three main tables:

1. **auto_translate_channels** - Stores channel-specific auto-translate settings
2. **auto_translate_servers** - Stores server-wide auto-translate settings
3. **translation_messages** - Tracks translation messages for deletion when original is deleted

## Project Structure

```
discord-translator-bot/
├── src/
│   ├── commands/           # Slash command files
│   │   ├── translate.js
│   │   ├── multitranslate.js
│   │   ├── autotranslate.js
│   │   ├── autotranslateserver.js
│   │   ├── detectlanguage.js
│   │   └── languages.js
│   ├── database/           # Database connection and queries
│   │   └── db.js
│   ├── handlers/           # Event handlers
│   │   └── messageHandler.js
│   ├── services/           # Translation service
│   │   └── translator.js
│   ├── utils/              # Utility functions and config
│   │   └── config.js
│   └── index.js            # Main bot file
├── .env                    # Environment variables (create from .env.example)
├── .env.example            # Example environment file
├── .gitignore
├── package.json
└── README.md
```

## Translation Service

The bot uses Google Translate's free API endpoint. For production use with high volumes, consider implementing:
- Google Cloud Translation API (requires API key)
- DeepL API
- Rate limiting
- Caching (already implemented)

## Troubleshooting

### Bot doesn't respond to commands

1. Make sure Message Content Intent is enabled in Discord Developer Portal
2. Ensure the bot has proper permissions in your server
3. Wait a few minutes for slash commands to register globally

### Translation errors

- Check your internet connection
- The free Google Translate API may have rate limits
- Some languages may not be available for certain text

### Database errors

- Ensure the bot has write permissions in the directory
- Check that SQLite is properly installed
- The database file will be created automatically on first run

## Contributing

Feel free to submit issues and pull requests!

## License

ISC

## Credits

Based on the Python translation bot reference implementation, converted to JavaScript with Discord.js and SQLite.
