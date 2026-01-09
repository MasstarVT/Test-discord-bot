# Deployment Checklist

## Pre-Deployment

- [ ] Node.js v18+ installed
- [ ] npm installed
- [ ] Discord bot created at https://discord.com/developers/applications
- [ ] **Message Content Intent** enabled in Discord Developer Portal
- [ ] Bot token copied

## Setup Steps

- [ ] Run `npm install` or `./setup.sh`
- [ ] Create `.env` file from `.env.example`
- [ ] Add Discord bot token to `.env`
- [ ] Verify database path in `.env` (default: `./bot_database.db`)

## First Run

- [ ] Start bot with `npm start`
- [ ] Verify bot connects successfully (check console output)
- [ ] Copy invite URL from console
- [ ] Invite bot to your test server
- [ ] Verify slash commands appear in Discord

## Testing

### Basic Commands
- [ ] `/languages` - Shows language list
- [ ] `/translate text:"Hello" target_language:spanish` - Basic translation works
- [ ] `/detectlanguage text:"Bonjour"` - Language detection works

### Multi-Language
- [ ] `/multitranslate text:"Good morning" languages:spanish, french` - Multiple translations work

### Auto-Translation
- [ ] `/autotranslate languages:english enable:true` - Enable in test channel
- [ ] Send a message in another language
- [ ] Verify auto-translation reply appears
- [ ] Delete original message
- [ ] Verify translation is also deleted

### Server-Wide (Admin)
- [ ] `/autotranslateserver languages:english, spanish enable:true` - Server-wide translation
- [ ] Test in multiple channels

### Database Persistence
- [ ] Enable auto-translate in a channel
- [ ] Stop the bot (`Ctrl+C`)
- [ ] Restart the bot
- [ ] Verify auto-translate still enabled (check console output)
- [ ] Verify settings persist in `bot_database.db`

## Production Deployment

### Recommended Hosting Options
1. **VPS (DigitalOcean, Linode, AWS EC2)**
   - Install Node.js
   - Clone repository
   - Set up as systemd service or use PM2
   - Configure firewall

2. **Heroku**
   - Add buildpack for Node.js
   - Set environment variables
   - Deploy via Git

3. **Railway.app / Render.com**
   - Connect GitHub repository
   - Set environment variables
   - Auto-deploy on push

### Process Manager (PM2)

Install PM2:
```bash
npm install -g pm2
```

Start bot with PM2:
```bash
pm2 start src/index.js --name discord-bot
pm2 save
pm2 startup
```

Monitor:
```bash
pm2 status
pm2 logs discord-bot
```

### Systemd Service (Linux)

Create `/etc/systemd/system/discord-bot.service`:

```ini
[Unit]
Description=Discord Translation Bot
After=network.target

[Service]
Type=simple
User=youruser
WorkingDirectory=/path/to/bot
ExecStart=/usr/bin/node src/index.js
Restart=always
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl enable discord-bot
sudo systemctl start discord-bot
sudo systemctl status discord-bot
```

## Security Checklist

- [ ] `.env` file is in `.gitignore`
- [ ] Never commit Discord bot token to Git
- [ ] Bot token rotated if accidentally exposed
- [ ] Database file has proper permissions (readable/writable by bot only)
- [ ] Server has basic firewall configured

## Monitoring

- [ ] Check bot logs regularly
- [ ] Monitor database file size
- [ ] Set up alerts for bot downtime (optional)
- [ ] Track error rates

## Maintenance

### Weekly
- [ ] Check for Discord.js updates
- [ ] Review error logs
- [ ] Clean up old translation message records if needed

### Monthly
- [ ] Update dependencies (`npm update`)
- [ ] Check for security vulnerabilities (`npm audit`)
- [ ] Backup database file

## Troubleshooting

### Bot offline
- Check if process is running
- Check internet connection
- Verify bot token is valid
- Check console logs for errors

### Commands not appearing
- Wait 1-5 minutes for global command sync
- Check bot has `applications.commands` scope
- Try in a different server

### Database errors
- Check file permissions
- Ensure disk space available
- Verify SQLite is installed
- Check for file corruption

### Translation errors
- Check internet connection
- May hit rate limits (wait a few minutes)
- Verify target language code is valid

## Performance Optimization

- [ ] Enable caching (already implemented)
- [ ] Consider Google Cloud Translation API for higher limits
- [ ] Implement rate limiting for heavy usage
- [ ] Set up CDN for static assets (if any)
- [ ] Database indexing (already implemented)

## Scaling Considerations

For high-volume servers:
- [ ] Implement queue system for translations
- [ ] Use Redis for caching instead of in-memory
- [ ] Consider sharding for 2500+ servers
- [ ] Monitor memory usage
- [ ] Set up load balancing

## Done! 🎉

Your Discord translation bot is now ready for production!

Need help? Check:
- [README.md](README.md) - Full documentation
- [QUICKSTART.md](QUICKSTART.md) - Quick start guide
- [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md) - Technical overview
