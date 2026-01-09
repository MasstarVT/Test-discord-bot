import sqlite3 from 'sqlite3';
import { promisify } from 'util';

const sqlite = sqlite3.verbose();

class Database {
  constructor(dbPath) {
    this.db = new sqlite.Database(dbPath);
    
    // Promisify database methods
    this.run = promisify(this.db.run.bind(this.db));
    this.get = promisify(this.db.get.bind(this.db));
    this.all = promisify(this.db.all.bind(this.db));
  }

  async initialize() {
    // Create tables if they don't exist
    await this.run(`
      CREATE TABLE IF NOT EXISTS auto_translate_channels (
        channel_id TEXT PRIMARY KEY,
        target_languages TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await this.run(`
      CREATE TABLE IF NOT EXISTS auto_translate_servers (
        guild_id TEXT PRIMARY KEY,
        target_languages TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await this.run(`
      CREATE TABLE IF NOT EXISTS translation_messages (
        original_message_id TEXT PRIMARY KEY,
        translation_message_id TEXT NOT NULL,
        channel_id TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await this.run(`
      CREATE TABLE IF NOT EXISTS linked_channels (
        group_id TEXT NOT NULL,
        channel_id TEXT NOT NULL,
        language TEXT NOT NULL,
        guild_id TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (group_id, channel_id)
      )
    `);

    console.log('✅ Database initialized successfully');
  }

  // Auto-translate channels methods
  async getAutoTranslateChannel(channelId) {
    const row = await this.get(
      'SELECT target_languages FROM auto_translate_channels WHERE channel_id = ?',
      [channelId]
    );
    
    if (row) {
      return JSON.parse(row.target_languages);
    }
    return null;
  }

  async setAutoTranslateChannel(channelId, languages) {
    await this.run(
      `INSERT OR REPLACE INTO auto_translate_channels (channel_id, target_languages) 
       VALUES (?, ?)`,
      [channelId, JSON.stringify(languages)]
    );
  }

  async deleteAutoTranslateChannel(channelId) {
    await this.run(
      'DELETE FROM auto_translate_channels WHERE channel_id = ?',
      [channelId]
    );
  }

  async getAllAutoTranslateChannels() {
    const rows = await this.all('SELECT channel_id, target_languages FROM auto_translate_channels');
    const channels = {};
    
    for (const row of rows) {
      channels[row.channel_id] = JSON.parse(row.target_languages);
    }
    
    return channels;
  }

  // Auto-translate servers methods
  async getAutoTranslateServer(guildId) {
    const row = await this.get(
      'SELECT target_languages FROM auto_translate_servers WHERE guild_id = ?',
      [guildId]
    );
    
    if (row) {
      return JSON.parse(row.target_languages);
    }
    return null;
  }

  async setAutoTranslateServer(guildId, languages) {
    await this.run(
      `INSERT OR REPLACE INTO auto_translate_servers (guild_id, target_languages) 
       VALUES (?, ?)`,
      [guildId, JSON.stringify(languages)]
    );
  }

  async deleteAutoTranslateServer(guildId) {
    await this.run(
      'DELETE FROM auto_translate_servers WHERE guild_id = ?',
      [guildId]
    );
  }

  // Translation messages methods
  async saveTranslationMessage(originalMessageId, translationMessageId, channelId) {
    await this.run(
      `INSERT INTO translation_messages (original_message_id, translation_message_id, channel_id) 
       VALUES (?, ?, ?)`,
      [originalMessageId, translationMessageId, channelId]
    );
  }

  async getTranslationMessage(originalMessageId) {
    const row = await this.get(
      'SELECT translation_message_id FROM translation_messages WHERE original_message_id = ?',
      [originalMessageId]
    );
    
    return row ? row.translation_message_id : null;
  }

  async deleteTranslationMessage(originalMessageId) {
    await this.run(
      'DELETE FROM translation_messages WHERE original_message_id = ?',
      [originalMessageId]
    );
  }

  // Linked channels methods
  async createChannelGroup(guildId, channels) {
    const groupId = `group_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    for (const { channelId, language } of channels) {
      await this.run(
        `INSERT INTO linked_channels (group_id, channel_id, language, guild_id) 
         VALUES (?, ?, ?, ?)`,
        [groupId, channelId, language, guildId]
      );
    }
    
    return groupId;
  }

  async getLinkedChannels(channelId) {
    // First find the group this channel belongs to
    const row = await this.get(
      'SELECT group_id FROM linked_channels WHERE channel_id = ?',
      [channelId]
    );
    
    if (!row) return null;
    
    // Get all channels in this group
    const channels = await this.all(
      'SELECT channel_id, language FROM linked_channels WHERE group_id = ?',
      [row.group_id]
    );
    
    return channels;
  }

  async getAllLinkedGroups() {
    const rows = await this.all('SELECT * FROM linked_channels ORDER BY group_id, created_at');
    
    // Group by group_id
    const groups = {};
    for (const row of rows) {
      if (!groups[row.group_id]) {
        groups[row.group_id] = {
          groupId: row.group_id,
          guildId: row.guild_id,
          channels: []
        };
      }
      groups[row.group_id].channels.push({
        channelId: row.channel_id,
        language: row.language
      });
    }
    
    return Object.values(groups);
  }

  async deleteLinkedGroup(groupId) {
    await this.run(
      'DELETE FROM linked_channels WHERE group_id = ?',
      [groupId]
    );
  }

  async addChannelToGroup(groupId, channelId, language) {
    // First check if channel is already in any group
    const existing = await this.get(
      'SELECT group_id FROM linked_channels WHERE channel_id = ?',
      [channelId]
    );
    
    if (existing) {
      throw new Error('Channel is already in a linked group');
    }
    
    // Get guild_id from existing group
    const guildRow = await this.get(
      'SELECT guild_id FROM linked_channels WHERE group_id = ? LIMIT 1',
      [groupId]
    );
    
    if (!guildRow) {
      throw new Error('Group not found');
    }
    
    // Add the channel
    await this.run(
      'INSERT INTO linked_channels (guild_id, group_id, channel_id, language) VALUES (?, ?, ?, ?)',
      [guildRow.guild_id, groupId, channelId, language.toLowerCase()]
    );
  }

  async unlinkChannel(channelId) {
    await this.run(
      'DELETE FROM linked_channels WHERE channel_id = ?',
      [channelId]
    );
  }

  close() {
    this.db.close();
  }
}

export default Database;
