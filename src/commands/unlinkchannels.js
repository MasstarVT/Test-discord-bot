import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('unlinkchannels')
    .setDescription('Remove channel linking')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addStringOption(option =>
      option.setName('group_id')
        .setDescription('The group ID to unlink (use /listlinks to see group IDs)')
        .setRequired(true)),

  async execute(interaction, translator, database) {
    const groupId = interaction.options.getString('group_id');

    try {
      await database.deleteLinkedGroup(groupId);
      await interaction.reply(`✅ Unlinked channel group: \`${groupId}\``);
    } catch (error) {
      console.error('Error unlinking channels:', error);
      await interaction.reply(`❌ Error: ${error.message}`);
    }
  }
};
