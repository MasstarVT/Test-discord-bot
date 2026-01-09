import express from 'express';
import cors from 'cors';
import bcrypt from 'bcrypt';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class WebServer {
  constructor(client, database, translator) {
    this.client = client;
    this.database = database;
    this.translator = translator;
    this.app = express();
    this.sessions = new Map(); // Simple session storage
    
    this.setupMiddleware();
    this.setupRoutes();
  }

  setupMiddleware() {
    this.app.use(cors());
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
    this.app.use(express.static(join(__dirname, 'public')));
  }

  // Simple authentication middleware
  authenticate(req, res, next) {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token || !this.sessions.has(token)) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    req.session = this.sessions.get(token);
    next();
  }

  setupRoutes() {
    // Serve dashboard
    this.app.get('/', (req, res) => {
      res.sendFile(join(__dirname, 'public', 'index.html'));
    });

    // Login endpoint
    this.app.post('/api/login', async (req, res) => {
      const { password } = req.body;
      
      const adminPassword = process.env.WEB_ADMIN_PASSWORD || 'admin123';
      
      if (password === adminPassword) {
        const token = Math.random().toString(36).substring(2);
        this.sessions.set(token, { 
          authenticated: true, 
          loginTime: new Date() 
        });
        
        res.json({ success: true, token });
      } else {
        res.status(401).json({ error: 'Invalid password' });
      }
    });

    // Bot status
    this.app.get('/api/status', this.authenticate.bind(this), (req, res) => {
      const guilds = this.client.guilds.cache.map(guild => ({
        id: guild.id,
        name: guild.name,
        memberCount: guild.memberCount,
        icon: guild.iconURL()
      }));

      res.json({
        botUser: {
          id: this.client.user.id,
          username: this.client.user.username,
          tag: this.client.user.tag,
          avatar: this.client.user.displayAvatarURL()
        },
        stats: {
          guilds: this.client.guilds.cache.size,
          users: this.client.guilds.cache.reduce((acc, guild) => acc + guild.memberCount, 0),
          uptime: process.uptime(),
          memory: process.memoryUsage()
        },
        guilds
      });
    });

    // Get all auto-translate settings
    this.app.get('/api/autotranslate/channels', this.authenticate.bind(this), async (req, res) => {
      try {
        const channels = await this.database.getAllAutoTranslateChannels();
        
        // Enrich with channel names
        const enrichedChannels = Object.entries(channels).map(([channelId, languages]) => {
          const channel = this.client.channels.cache.get(channelId);
          return {
            channelId,
            channelName: channel ? `${channel.guild.name} / #${channel.name}` : 'Unknown Channel',
            guildName: channel?.guild.name || 'Unknown',
            languages
          };
        });

        res.json(enrichedChannels);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    // Get server-wide auto-translate settings
    this.app.get('/api/autotranslate/servers', this.authenticate.bind(this), async (req, res) => {
      try {
        const servers = [];
        
        for (const guild of this.client.guilds.cache.values()) {
          const languages = await this.database.getAutoTranslateServer(guild.id);
          if (languages) {
            servers.push({
              guildId: guild.id,
              guildName: guild.name,
              languages
            });
          }
        }

        res.json(servers);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    // Set channel auto-translate
    this.app.post('/api/autotranslate/channel', this.authenticate.bind(this), async (req, res) => {
      try {
        const { channelId, languages, enable } = req.body;

        if (enable) {
          await this.database.setAutoTranslateChannel(channelId, languages);
          res.json({ success: true, message: 'Auto-translate enabled for channel' });
        } else {
          await this.database.deleteAutoTranslateChannel(channelId);
          res.json({ success: true, message: 'Auto-translate disabled for channel' });
        }
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    // Set server-wide auto-translate
    this.app.post('/api/autotranslate/server', this.authenticate.bind(this), async (req, res) => {
      try {
        const { guildId, languages, enable } = req.body;

        if (enable) {
          await this.database.setAutoTranslateServer(guildId, languages);
          res.json({ success: true, message: 'Auto-translate enabled for server' });
        } else {
          await this.database.deleteAutoTranslateServer(guildId);
          res.json({ success: true, message: 'Auto-translate disabled for server' });
        }
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    // Get channels in a guild
    this.app.get('/api/guild/:guildId/channels', this.authenticate.bind(this), async (req, res) => {
      try {
        const { guildId } = req.params;
        const guild = this.client.guilds.cache.get(guildId);

        if (!guild) {
          return res.status(404).json({ error: 'Guild not found' });
        }

        const channels = guild.channels.cache
          .filter(channel => channel.isTextBased())
          .map(channel => ({
            id: channel.id,
            name: channel.name,
            type: channel.type,
            autoTranslate: false // Will be updated by client
          }));

        res.json(channels);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    // Get all linked channel groups
    this.app.get('/api/linkedchannels', this.authenticate.bind(this), async (req, res) => {
      try {
        const allGroups = await this.database.getAllLinkedGroups();
        
        // Enrich with channel and guild names
        const enrichedGroups = allGroups.map(group => {
          const channels = group.channels.map(ch => {
            const channel = this.client.channels.cache.get(ch.channelId);
            return {
              channelId: ch.channelId,
              language: ch.language,
              channelName: channel ? channel.name : 'Unknown',
              guildName: channel ? channel.guild.name : 'Unknown'
            };
          });

          return {
            groupId: group.groupId,
            guildId: group.guildId,
            channels
          };
        });

        res.json(enrichedGroups);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    // Create linked channel group
    this.app.post('/api/linkedchannels', this.authenticate.bind(this), async (req, res) => {
      try {
        const { guildId, channels } = req.body;

        if (!channels || channels.length < 2) {
          return res.status(400).json({ error: 'At least 2 channels required' });
        }

        const groupId = await this.database.createChannelGroup(guildId, channels);
        res.json({ success: true, groupId });
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    // Add channel to existing group
    this.app.post('/api/linkedchannels/:groupId/channel', this.authenticate.bind(this), async (req, res) => {
      try {
        const { groupId } = req.params;
        const { channelId, language } = req.body;

        if (!channelId || !language) {
          return res.status(400).json({ error: 'channelId and language required' });
        }

        await this.database.addChannelToGroup(groupId, channelId, language);
        res.json({ success: true });
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    // Delete linked channel group
    this.app.delete('/api/linkedchannels/:groupId', this.authenticate.bind(this), async (req, res) => {
      try {
        const { groupId } = req.params;
        await this.database.deleteLinkedGroup(groupId);
        res.json({ success: true });
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    // Logout
    this.app.post('/api/logout', this.authenticate.bind(this), (req, res) => {
      const token = req.headers.authorization?.replace('Bearer ', '');
      this.sessions.delete(token);
      res.json({ success: true });
    });
  }

  start(port = 3000) {
    return new Promise((resolve) => {
      this.server = this.app.listen(port, () => {
        console.log(`🌐 Web dashboard running on http://localhost:${port}`);
        resolve();
      });
    });
  }

  stop() {
    if (this.server) {
      this.server.close();
    }
  }
}

export default WebServer;
