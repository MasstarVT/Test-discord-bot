import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { getLanguageCode } from '../utils/config.js';

export default {
  data: new SlashCommandBuilder()
    .setName('autotranslateserver')
    .setDescription('Enable auto-translate for entire server (Admin only)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption(option =>
      option.setName('languages')
        .setDescription('Comma-separated languages for auto-translation (e.g., english, spanish, french)')
        .setRequired(true))
    .addBooleanOption(option =>
      option.setName('enable')
        .setDescription('Enable or disable server-wide auto-translation')
        .setRequired(true)),

  async execute(interaction, translator, database) {
    if (!interaction.guildId) {
      await interaction.reply('❌ This command can only be used in a server');
      return;
    }

    const guildId = interaction.guildId;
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

      await database.setAutoTranslateServer(guildId, targetCodes);
      
      const langDisplay = targetCodes.map(code => `**${code}**`).join(', ');
      await interaction.reply(
        `✅ Server-wide auto-translation enabled\n` +
        `🌐 Target languages: ${langDisplay}\n` +
        `ℹ️ This will translate messages in ALL channels (except channel-specific overrides)`
      );
    } else {
      await database.deleteAutoTranslateServer(guildId);
      await interaction.reply('✅ Server-wide auto-translation disabled');
    }
  }
};
