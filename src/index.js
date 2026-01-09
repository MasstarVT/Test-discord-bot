import { Client, GatewayIntentBits, Collection, REST, Routes } from 'discord.js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readdirSync } from 'fs';
import Database from './database/db.js';
import TranslationService from './services/translator.js';
import { handleAutoTranslate, handleMessageDelete, handleLinkedChannels } from './handlers/messageHandler.js';
import WebServer from './web/server.js';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Create Discord client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages
  ]
});

// Initialize services
const database = new Database(process.env.DB_PATH || './bot_database.db');
const translator = new TranslationService();
let webServer = null;

// Commands collection
client.commands = new Collection();

// Load command files
const commandsPath = join(__dirname, 'commands');
const commandFiles = readdirSync(commandsPath).filter(file => file.endsWith('.js'));

const commands = [];

for (const file of commandFiles) {
  const filePath = join(commandsPath, file);
  const command = await import(`file://${filePath}`);
  const commandData = command.default;
  
  if ('data' in commandData && 'execute' in commandData) {
    client.commands.set(commandData.data.name, commandData);
    commands.push(commandData.data.toJSON());
    console.log(`✅ Loaded command: ${commandData.data.name}`);
  } else {
    console.log(`⚠️ The command at ${filePath} is missing required "data" or "execute" property.`);
  }
}

// Bot ready event
client.once('ready', async () => {
  console.log(`✅ ${client.user.tag} has connected to Discord!`);
  console.log(`🤖 Bot is in ${client.guilds.cache.size} guilds`);
  console.log(`🆔 Bot ID: ${client.user.id}`);

  // Initialize database
  await database.initialize();

  // Load auto-translate settings
  const channels = await database.getAllAutoTranslateChannels();
  const channelCount = Object.keys(channels).length;
  
  if (channelCount > 0) {
    console.log(`📋 Loaded ${channelCount} auto-translate channel(s)`);
    for (const [channelId, langs] of Object.entries(channels)) {
      console.log(`  - Channel ${channelId} → ${langs.join(', ')}`);
    }
  }

  // Start web server
  const webPort = process.env.WEB_PORT || 3000;
  webServer = new WebServer(client, database, translator);
  await webServer.start(webPort);

  // Register slash commands
  try {
    console.log(`🔄 Started refreshing ${commands.length} application (/) commands.`);

    const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_BOT_TOKEN);

    const data = await rest.put(
      Routes.applicationCommands(client.user.id),
      { body: commands }
    );

    console.log(`✅ Successfully reloaded ${data.length} application (/) commands.`);
    
    // Generate invite URLs
    const serverInvite = `https://discord.com/api/oauth2/authorize?client_id=${client.user.id}&permissions=274878286848&scope=bot%20applications.commands`;
    const userInvite = `https://discord.com/api/oauth2/authorize?client_id=${client.user.id}&scope=applications.commands`;
    
    console.log(`\n🔗 Server Invite: ${serverInvite}`);
    console.log(`🔗 User Install (DMs/Groups): ${userInvite}\n`);
  } catch (error) {
    console.error('❌ Error registering commands:', error);
  }
});

// Interaction handler
client.on('interactionCreate', async interaction => {
  if (interaction.isChatInputCommand()) {
    const command = client.commands.get(interaction.commandName);

    if (!command) {
      console.error(`No command matching ${interaction.commandName} was found.`);
      return;
    }

    try {
      await command.execute(interaction, translator, database);
    } catch (error) {
      console.error(`Error executing ${interaction.commandName}:`, error);
      
      const errorMessage = `❌ There was an error executing this command: ${error.message}`;
      
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ content: errorMessage, ephemeral: true });
      } else {
        await interaction.reply({ content: errorMessage, ephemeral: true });
      }
    }
  } else if (interaction.isAutocomplete()) {
    const command = client.commands.get(interaction.commandName);

    if (!command || !command.autocomplete) {
      return;
    }

    try {
      await command.autocomplete(interaction, translator);
    } catch (error) {
      console.error(`Error with autocomplete for ${interaction.commandName}:`, error);
    }
  }
});

// Message handler for linked channels and auto-translation
client.on('messageCreate', async message => {
  // First check if message is in a linked channel
  const wasLinked = await handleLinkedChannels(message, translator, database);
  
  // If not handled by linked channels, check auto-translate
  if (!wasLinked) {
    await handleAutoTranslate(message, translator, database);
  }
});

// Message delete handler
client.on('messageDelete', async message => {
  await handleMessageDelete(message, database);
});

// Error handlers
client.on('error', error => {
  console.error('❌ Discord client error:', error);
});

process.on('unhandledRejection', error => {
  console.error('❌ Unhandled promise rejection:', error);
});

process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down bot...');
  if (webServer) {
    webServer.stop();
  }
  database.close();
  client.destroy();
  process.exit(0);
});

// Login to Discord
if (!process.env.DISCORD_BOT_TOKEN) {
  console.error('❌ ERROR: DISCORD_BOT_TOKEN not found in .env file!');
  console.error('Please create a .env file with your Discord bot token');
  process.exit(1);
} else {
  client.login(process.env.DISCORD_BOT_TOKEN);
}
