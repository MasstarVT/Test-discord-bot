import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('addchanneltolink')
    .setDescription('Add a channel to an existing linked channel group')
    .addStringOption(option =>
      option.setName('groupid')
        .setDescription('The group ID to add the channel to')
        .setRequired(true))
    .addChannelOption(option =>
      option.setName('channel')
        .setDescription('The channel to add')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('language')
        .setDescription('The target language for this channel (e.g., english, spanish, es)')
        .setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction, translator, database) {
    const groupId = interaction.options.getString('groupid');
    const channel = interaction.options.getChannel('channel');
    const language = interaction.options.getString('language').toLowerCase();

    try {
      // Check if channel is already in any group
      const existing = await database.db.get(
        'SELECT group_id FROM linked_channels WHERE channel_id = ?',
        [channel.id]
      );

      if (existing) {
        return interaction.reply({
          content: `❌ <#${channel.id}> is already in a linked group (ID: ${existing.group_id}). Use \`/unlinkchannels\` first to remove it.`,
          ephemeral: true
        });
      }

      // Verify the group exists and belongs to this guild
      const groupChannels = await database.getLinkedChannels(groupId);
      
      if (!groupChannels || groupChannels.length === 0) {
        return interaction.reply({
          content: `❌ Group ID \`${groupId}\` not found. Use \`/listlinks\` to see available groups.`,
          ephemeral: true
        });
      }

      // Verify all channels in the group are from the same guild
      const firstChannel = interaction.client.channels.cache.get(groupChannels[0].channelId);
      if (firstChannel && firstChannel.guild.id !== interaction.guild.id) {
        return interaction.reply({
          content: '❌ This group belongs to a different server.',
          ephemeral: true
        });
      }

      // Add the channel to the group
      await database.addChannelToGroup(groupId, channel.id, language);

      await interaction.reply({
        content: `✅ Added <#${channel.id}> to linked group \`${groupId}\` with language **${language}**\n\nMessages sent in any linked channel will now be translated and cross-posted to this channel.`,
        ephemeral: false
      });

    } catch (error) {
      console.error('Error adding channel to link:', error);
      await interaction.reply({
        content: `❌ Error: ${error.message}`,
        ephemeral: true
      });
    }
  }
};

