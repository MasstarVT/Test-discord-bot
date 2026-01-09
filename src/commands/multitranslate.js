import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { getLanguageCode, LANGUAGE_NAMES } from '../utils/config.js';

export default {
  data: new SlashCommandBuilder()
    .setName('multitranslate')
    .setDescription('Translate text to multiple languages at once')
    .addStringOption(option =>
      option.setName('text')
        .setDescription('The text to translate')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('languages')
        .setDescription('Comma-separated list of target languages (e.g., spanish, french, german)')
        .setRequired(true)),

  async execute(interaction, translator, database) {
    await interaction.deferReply();

    const text = interaction.options.getString('text');
    const languages = interaction.options.getString('languages');

    // Parse target languages
    const targetLangs = languages.split(',').map(lang => lang.trim());
    const targetCodes = [];

    for (const lang of targetLangs) {
      const code = getLanguageCode(lang);
      if (code) {
        targetCodes.push({ name: lang, code });
      } else {
        await interaction.editReply(`❌ Invalid language: \`${lang}\``);
        return;
      }
    }

    if (targetCodes.length === 0) {
      await interaction.editReply('❌ No valid target languages specified');
      return;
    }

    try {
      const sourceLang = translator.detectLanguage(text);
      
      const embed = new EmbedBuilder()
        .setTitle('🌐 Multi-Language Translation')
        .setColor(0x00FF00)
        .addFields({ name: `Original (${sourceLang})`, value: text.substring(0, 1024), inline: false });

      // Translate to each language
      for (const { name, code } of targetCodes) {
        // Skip if target language is same as source
        if (code === sourceLang || code === sourceLang.split('-')[0]) {
          continue;
        }

        try {
          const translated = await translator.translate(text, code);
          embed.addFields({ 
            name: `${name.charAt(0).toUpperCase() + name.slice(1)} (${code})`, 
            value: translated.substring(0, 1024), 
            inline: false 
          });
        } catch (error) {
          embed.addFields({ 
            name: `${name.charAt(0).toUpperCase() + name.slice(1)} (${code})`, 
            value: `❌ Error: ${error.message}`, 
            inline: false 
          });
        }
      }

      embed.setFooter({ text: `Requested by ${interaction.user.username}` });
      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error('Translation error:', error);
      await interaction.editReply(`❌ Translation error: ${error.message}`);
    }
  }
};
