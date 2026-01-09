import { EmbedBuilder } from 'discord.js';
import { LANGUAGE_FLAGS } from '../utils/config.js';

// Store processed messages to avoid infinite loops
const processedMessages = new Set();

export async function handleLinkedChannels(message, translator, database) {
  // Check if this channel is part of a linked group
  const linkedChannels = await database.getLinkedChannels(message.channelId);
  
  if (!linkedChannels || linkedChannels.length < 2) {
    return false; // Not a linked channel
  }

  // Prevent infinite loops - check if we already processed this message
  if (processedMessages.has(message.id)) {
    return true;
  }

  processedMessages.add(message.id);
  
  // Clean up old entries (keep only last 1000)
  if (processedMessages.size > 1000) {
    const firstKey = processedMessages.values().next().value;
    processedMessages.delete(firstKey);
  }

  // Find the language for current channel
  const currentChannel = linkedChannels.find(ch => ch.channel_id === message.channelId);
  if (!currentChannel) return true;

  const sourceLanguage = currentChannel.language;

  // Post to all other linked channels
  for (const linkedChannel of linkedChannels) {
    if (linkedChannel.channel_id === message.channelId) continue; // Skip source channel

    const targetLang = linkedChannel.language;
    
    try {
      const targetChannel = await message.client.channels.fetch(linkedChannel.channel_id);
      if (!targetChannel) continue;

      // Extract and preserve custom Discord emotes
      const customEmotes = [];
      const emoteRegex = /<a?:\w+:\d+>/g;
      let contentForTranslation = message.content;
      let emoteMatches = message.content.match(emoteRegex);
      
      if (emoteMatches) {
        // Replace emotes with placeholders for translation
        emoteMatches.forEach((emote, index) => {
          customEmotes.push(emote);
          contentForTranslation = contentForTranslation.replace(emote, `__EMOTE${index}__`);
        });
      }

      // Translate the message
      let translatedText = '';
      if (contentForTranslation.trim()) {
        translatedText = await translator.translate(contentForTranslation, targetLang, sourceLanguage);
        
        // Restore custom emotes
        customEmotes.forEach((emote, index) => {
          translatedText = translatedText.replace(`__EMOTE${index}__`, emote);
        });
      }

      // Create embed with translation
      const flag = LANGUAGE_FLAGS[targetLang] || '🌐';
      const sourceFlag = LANGUAGE_FLAGS[sourceLanguage] || '🌐';

      const embed = new EmbedBuilder()
        .setAuthor({
          name: message.author.username,
          iconURL: message.author.displayAvatarURL()
        })
        .setColor(0x0099FF)
        .setFooter({ 
          text: `${sourceFlag} ${sourceLanguage} → ${flag} ${targetLang} | From #${message.channel.name}` 
        })
        .setTimestamp(message.createdAt);

      // Add translated text if present
      if (translatedText) {
        embed.setDescription(translatedText);
      }

      // Handle attachments (images, GIFs, videos, files)
      const attachments = Array.from(message.attachments.values());
      let imageSet = false;
      
      if (attachments.length > 0) {
        const firstAttachment = attachments[0];
        
        // Set first image/GIF as embed image (GIFs work as images)
        if (firstAttachment.contentType?.startsWith('image/') || firstAttachment.url.match(/\.(gif|png|jpg|jpeg|webp)$/i)) {
          embed.setImage(firstAttachment.url);
          imageSet = true;
        } else if (firstAttachment.contentType?.startsWith('video/')) {
          embed.addFields({ name: '📹 Video', value: firstAttachment.url });
        } else {
          embed.addFields({ name: '📎 Attachment', value: firstAttachment.url });
        }
        
        // Add additional attachments
        for (let i = 1; i < attachments.length; i++) {
          const att = attachments[i];
          
          // Additional images/GIFs as clickable links
          if (att.contentType?.startsWith('image/') || att.url.match(/\.(gif|png|jpg|jpeg|webp)$/i)) {
            embed.addFields({ name: `🖼️ Image ${i}`, value: att.url });
          } else if (att.contentType?.startsWith('video/')) {
            embed.addFields({ name: `📹 Video ${i}`, value: att.url });
          } else {
            embed.addFields({ name: `📎 File ${i}`, value: att.url });
          }
        }
      }

      // Handle stickers - always show as image
      if (message.stickers.size > 0) {
        const sticker = message.stickers.first();
        
        // Get the sticker URL (works for all sticker formats)
        const stickerUrl = `https://media.discordapp.net/stickers/${sticker.id}.png?size=160`;
        
        if (!imageSet) {
          embed.setImage(stickerUrl);
          embed.addFields({ name: '✨ Sticker', value: sticker.name });
        } else {
          embed.addFields({ name: '✨ Sticker', value: `[${sticker.name}](${stickerUrl})` });
        }
      }

      await targetChannel.send({ embeds: [embed] });
    } catch (error) {
      console.error(`Failed to cross-post to channel ${linkedChannel.channel_id}:`, error.message);
    }
  }

  return true; // Message was handled by linked channels
}

export async function handleAutoTranslate(message, translator, database) {
  // Ignore bot messages
  if (message.author.bot) {
    return;
  }

  // Skip if message is empty
  if (!message.content || !message.content.trim()) {
    return;
  }

  // Skip if message is just a URL/link (common for GIFs, images, etc.)
  const urlPattern = /^https?:\/\/\S+$/i;
  if (urlPattern.test(message.content.trim())) {
    console.log(`⏭️ Skipping URL/GIF link: ${message.content.substring(0, 50)}`);
    return;
  }

  // Check if channel or server has auto-translation enabled
  let targetLangs = null;

  // Priority: Channel-specific settings > Server-wide settings
  const channelLangs = await database.getAutoTranslateChannel(message.channelId);
  if (channelLangs) {
    targetLangs = channelLangs;
  } else if (message.guildId) {
    const serverLangs = await database.getAutoTranslateServer(message.guildId);
    if (serverLangs) {
      targetLangs = serverLangs;
    }
  }

  if (!targetLangs || targetLangs.length === 0) {
    return;
  }

  console.log(`🔄 Auto-translating message in channel ${message.channelId}`);
  console.log(`📋 Target languages: ${targetLangs.join(', ')}`);

  try {
    // Detect source language
    const sourceLang = translator.detectLanguage(message.content);

    // Translate to all target languages that differ from source
    const translations = [];

    for (const targetLang of targetLangs) {
      // Skip if target is same as source
      if (sourceLang === targetLang || sourceLang.split('-')[0] === targetLang.split('-')[0]) {
        continue;
      }

      try {
        const translated = await translator.translate(message.content, targetLang);

        // Skip if translation is empty or just whitespace
        if (!translated || !translated.trim()) {
          console.log(`⚠️ Empty translation for ${targetLang}, skipping`);
          continue;
        }

        translations.push({ lang: targetLang, text: translated });
      } catch (error) {
        console.error(`❌ Error translating to ${targetLang}: ${error.message}`);
      }
    }

    // Only send if we have translations
    if (translations.length > 0) {
      // Build compact description with flags
      let description = '';

      for (const { lang, text } of translations) {
        const flag = LANGUAGE_FLAGS[lang] || '🌐';
        description += `${flag} **${lang.toUpperCase()}:** ${text.substring(0, 500)}\n`;
      }

      const embed = new EmbedBuilder()
        .setDescription(description)
        .setColor(0x0099FF)
        .setFooter({ text: '🌐 Auto-translate' });

      const reply = await message.reply({ embeds: [embed], allowedMentions: { repliedUser: false } });
      
      // Store the mapping so we can delete it later if original is deleted
      await database.saveTranslationMessage(message.id, reply.id, message.channelId);
    }
  } catch (error) {
    // Silently fail for auto-translation to avoid spam
    console.error(`Auto-translation error: ${error.message}`);
  }
}

export async function handleMessageDelete(message, database) {
  try {
    const translationId = await database.getTranslationMessage(message.id);
    
    if (translationId) {
      try {
        const translationMsg = await message.channel.messages.fetch(translationId);
        await translationMsg.delete();
        console.log(`🗑️ Deleted translation for message ${message.id}`);
      } catch (error) {
        console.log(`⚠️ Could not delete translation: ${error.message}`);
      } finally {
        await database.deleteTranslationMessage(message.id);
      }
    }
  } catch (error) {
    console.error(`Error handling message delete: ${error.message}`);
  }
}
