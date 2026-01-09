import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('listlinks')
    .setDescription('List all linked channel groups in this server')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction, translator, database) {
    if (!interaction.guild) {
      await interaction.reply('❌ This command can only be used in a server');
      return;
    }

    try {
      const allGroups = await database.getAllLinkedGroups();
      
      // Filter to current guild
      const guildGroups = allGroups.filter(g => g.guildId === interaction.guildId);

      if (guildGroups.length === 0) {
        await interaction.reply('ℹ️ No linked channel groups in this server');
        return;
      }

      const embed = new EmbedBuilder()
        .setTitle('🔗 Linked Channel Groups')
        .setColor(0x0099FF)
        .setDescription('Messages in these channels are cross-posted with translation:');

      for (const group of guildGroups) {
        const channelList = group.channels
          .map(ch => `<#${ch.channelId}> → **${ch.language}**`)
          .join('\n');

        embed.addFields({
          name: `Group: \`${group.groupId}\``,
          value: channelList,
          inline: false
        });
      }

      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Error listing links:', error);
      await interaction.reply(`❌ Error: ${error.message}`);
    }
  }
};
