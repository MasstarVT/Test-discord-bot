import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { getLanguageCode, LANGUAGE_NAMES } from '../utils/config.js';

export default {
  data: new SlashCommandBuilder()
    .setName('translate')
    .setDescription('Translate text to a target language')
    .addStringOption(option =>
      option.setName('text')
        .setDescription('The text to translate')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('target_language')
        .setDescription('Target language (e.g., spanish, es, french)')
        .setRequired(true)
        .setAutocomplete(true)),

  async autocomplete(interaction, translator) {
    const focusedValue = interaction.options.getFocused().toLowerCase();
    const choices = Object.keys(LANGUAGE_NAMES)
      .filter(lang => lang.startsWith(focusedValue))
      .slice(0, 25)
      .map(lang => ({ name: lang.charAt(0).toUpperCase() + lang.slice(1), value: lang }));
    
    await interaction.respond(choices);
  },

  async execute(interaction, translator, database) {
    await interaction.deferReply();

    const text = interaction.options.getString('text');
    const targetLanguage = interaction.options.getString('target_language');

    const targetCode = getLanguageCode(targetLanguage);
    if (!targetCode) {
      await interaction.editReply(`❌ Invalid language: \`${targetLanguage}\`. Use language names (e.g., 'spanish') or codes (e.g., 'es')`);
      return;
    }

    try {
      const sourceLang = translator.detectLanguage(text);
      const translated = await translator.translate(text, targetCode);

      const embed = new EmbedBuilder()
        .setTitle('🌐 Translation')
        .setColor(0x0099FF)
        .addFields(
          { name: `Original (${sourceLang})`, value: text.substring(0, 1024), inline: false },
          { name: `Translation (${targetCode})`, value: translated.substring(0, 1024), inline: false }
        )
        .setFooter({ text: `Requested by ${interaction.user.username}` });

      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error('Translation error:', error);
      await interaction.editReply(`❌ Translation error: ${error.message}`);
    }
  }
};
