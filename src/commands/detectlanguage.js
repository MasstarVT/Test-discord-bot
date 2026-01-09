import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('detectlanguage')
    .setDescription('Detect the language of text')
    .addStringOption(option =>
      option.setName('text')
        .setDescription('The text to analyze')
        .setRequired(true)),

  async execute(interaction, translator, database) {
    const text = interaction.options.getString('text');

    try {
      const detectedLang = translator.detectLanguage(text);
      
      const embed = new EmbedBuilder()
        .setTitle('🔍 Language Detection')
        .setColor(0x800080)
        .addFields(
          { name: 'Text', value: text.substring(0, 1024), inline: false },
          { name: 'Detected Language', value: `${detectedLang}`, inline: false }
        );

      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Detection error:', error);
      await interaction.reply(`❌ Detection error: ${error.message}`);
    }
  }
};
