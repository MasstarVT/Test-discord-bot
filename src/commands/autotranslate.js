import { SlashCommandBuilder } from 'discord.js';
import { getLanguageCode, LANGUAGE_NAMES } from '../utils/config.js';

export default {
  data: new SlashCommandBuilder()
    .setName('autotranslate')
    .setDescription('Auto-translate messages in this channel')
    .addStringOption(option =>
      option.setName('languages')
        .setDescription('Comma-separated languages for auto-translation (e.g., english, spanish, french)')
        .setRequired(true))
    .addBooleanOption(option =>
      option.setName('enable')
        .setDescription('Enable or disable auto-translation')
        .setRequired(true)),

  async execute(interaction, translator, database) {
    const channelId = interaction.channelId;
    const languages = interaction.options.getString('languages');
    const enable = interaction.options.getBoolean('enable');

    if (enable) {
      // Parse target languages
      const targetLangs = languages.split(',').map(lang => lang.trim());
      const targetCodes = [];

      for (const lang of targetLangs) {
        const code = getLanguageCode(lang);
        if (code) {
          targetCodes.push(code);
        } else {
          await interaction.reply(`❌ Invalid language: \`${lang}\``);
          return;
        }
      }

      if (targetCodes.length === 0) {
        await interaction.reply('❌ No valid target languages specified');
        return;
      }

      await database.setAutoTranslateChannel(channelId, targetCodes);
      
      const langDisplay = targetCodes.map(code => `**${code}**`).join(', ');
      await interaction.reply(
        `✅ Auto-translation enabled for this channel\n🌐 Target languages: ${langDisplay}`
      );
    } else {
      await database.deleteAutoTranslateChannel(channelId);
      await interaction.reply('✅ Auto-translation disabled for this channel');
    }
  }
};
