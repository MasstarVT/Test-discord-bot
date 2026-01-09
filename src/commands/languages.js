import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { LANGUAGE_NAMES } from '../utils/config.js';

export default {
  data: new SlashCommandBuilder()
    .setName('languages')
    .setDescription('List all supported languages'),

  async execute(interaction, translator, database) {
    const langList = Object.entries(LANGUAGE_NAMES)
      .sort(([nameA], [nameB]) => nameA.localeCompare(nameB))
      .map(([name, code]) => `**${name.charAt(0).toUpperCase() + name.slice(1)}**: \`${code}\``)
      .join('\n');

    const embed = new EmbedBuilder()
      .setTitle('🌍 Supported Languages')
      .setDescription(langList)
      .setColor(0xFFD700)
      .setFooter({ text: 'Use language names or codes in commands' });

    await interaction.reply({ embeds: [embed] });
  }
};
