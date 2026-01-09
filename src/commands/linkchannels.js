import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { getLanguageCode } from '../utils/config.js';

export default {
  data: new SlashCommandBuilder()
    .setName('linkchannels')
    .setDescription('Link multiple channels for cross-posting translations')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addStringOption(option =>
      option.setName('setup')
        .setDescription('Channel setup in format: #channel1:language1,#channel2:language2')
        .setRequired(true)),

  async execute(interaction, translator, database) {
    if (!interaction.guild) {
      await interaction.reply('❌ This command can only be used in a server');
      return;
    }

    await interaction.deferReply();

    const setup = interaction.options.getString('setup');
    
    // Parse the setup string
    // Format: #channel1:english,#channel2:spanish,#channel3:french
    const parts = setup.split(',').map(p => p.trim());
    const channels = [];

    for (const part of parts) {
      // Extract channel mention and language
      const match = part.match(/<#(\d+)>:(\w+)/);
      
      if (!match) {
        await interaction.editReply(
          `❌ Invalid format for: \`${part}\`\n` +
          `Use format: #channel:language (e.g., #english-chat:english,#spanish-chat:spanish)`
        );
        return;
      }

      const channelId = match[1];
      const languageName = match[2];
      
      // Verify channel exists
      const channel = interaction.guild.channels.cache.get(channelId);
      if (!channel) {
        await interaction.editReply(`❌ Channel <#${channelId}> not found`);
        return;
      }

      // Verify language code
      const languageCode = getLanguageCode(languageName);
      if (!languageCode) {
        await interaction.editReply(`❌ Invalid language: \`${languageName}\``);
        return;
      }

      channels.push({
        channelId,
        channelName: channel.name,
        language: languageCode
      });
    }

    if (channels.length < 2) {
      await interaction.editReply('❌ You need at least 2 channels to link');
      return;
    }

    try {
      // Create the linked channel group
      const groupId = await database.createChannelGroup(
        interaction.guildId,
        channels
      );

      // Build response
      const channelList = channels
        .map(ch => `• <#${ch.channelId}> → **${ch.language}**`)
        .join('\n');

      await interaction.editReply(
        `✅ **Linked Channels Created!**\n\n` +
        `**Group ID:** \`${groupId}\`\n\n` +
        `**Linked Channels:**\n${channelList}\n\n` +
        `Messages sent in any of these channels will be automatically translated and cross-posted to the others!`
      );
    } catch (error) {
      console.error('Error linking channels:', error);
      await interaction.editReply(`❌ Error creating channel link: ${error.message}`);
    }
  }
};
