# Docker Deployment Guide

## Quick Start with Docker

### Option 1: Using the Helper Script (Recommended)

```bash
# Make sure you have .env configured
cp .env.example .env
nano .env  # Add your Discord bot token

# Run the helper script
./docker-run.sh
```

The script will guide you through building and starting the bot.

### Option 2: Using Docker Compose Manually

```bash
# Build the image
docker-compose build

# Start the bot
docker-compose up -d

# View logs
docker-compose logs -f

# Stop the bot
docker-compose down
```

### Option 3: Using Docker Stack (Swarm Mode)

```bash
# Initialize swarm (if not already done)
docker swarm init

# Build the image first
docker build -t discord-translation-bot:latest .

# Deploy the stack
docker stack deploy -c docker-stack.yml discord-bot

# View services
docker stack services discord-bot

# View logs
docker service logs -f discord-bot_discord-bot

# Remove the stack
docker stack rm discord-bot
```

## Prerequisites

1. **Docker installed** - https://docs.docker.com/get-docker/
2. **Docker Compose installed** (usually comes with Docker Desktop)
3. **Discord bot token** configured in `.env` file

## Configuration

### Environment Variables

Create a `.env` file:

```env
DISCORD_BOT_TOKEN=your_bot_token_here
DB_PATH=/app/data/bot_database.db
NODE_ENV=production
```

### Volume Persistence

The bot uses a Docker volume to persist the SQLite database:

- **Volume name:** `bot-data`
- **Mount path:** `/app/data`
- **Database file:** `/app/data/bot_database.db`

This ensures your auto-translate settings survive container restarts!

## Docker Compose Commands

### Basic Operations

```bash
# Start bot in background
docker-compose up -d

# Start bot with logs visible
docker-compose up

# Stop bot
docker-compose down

# Restart bot
docker-compose restart

# View logs
docker-compose logs

# Follow logs (live)
docker-compose logs -f

# View last 100 lines
docker-compose logs --tail=100
```

### Rebuild

```bash
# Rebuild after code changes
docker-compose build

# Rebuild without cache
docker-compose build --no-cache

# Rebuild and restart
docker-compose up -d --build
```

### Database Management

```bash
# Backup database
docker cp discord-translation-bot:/app/data/bot_database.db ./backup.db

# Restore database
docker cp ./backup.db discord-translation-bot:/app/data/bot_database.db
docker-compose restart

# Access database directly
docker exec -it discord-translation-bot sh
# Inside container:
cd /app/data
ls -la
```

### Cleanup

```bash
# Stop and remove containers
docker-compose down

# Remove containers and volumes (DELETES DATABASE!)
docker-compose down -v

# Remove containers, volumes, and images
docker-compose down -v --rmi all
```

## Docker Stack Commands (Swarm Mode)

### Deploy

```bash
# Initialize swarm
docker swarm init

# Build image
docker build -t discord-translation-bot:latest .

# Deploy stack
docker stack deploy -c docker-stack.yml discord-bot
```

### Manage

```bash
# List stacks
docker stack ls

# List services
docker stack services discord-bot

# View logs
docker service logs discord-bot_discord-bot

# Follow logs
docker service logs -f discord-bot_discord-bot

# Scale service (not recommended for Discord bots)
docker service scale discord-bot_discord-bot=1

# Update service
docker service update discord-bot_discord-bot
```

### Remove

```bash
# Remove stack
docker stack rm discord-bot

# Leave swarm
docker swarm leave --force
```

## Resource Limits

The default configuration limits resources:

```yaml
limits:
  cpus: '0.5'      # 50% of one CPU core
  memory: 512M     # 512 MB RAM

reservations:
  cpus: '0.25'     # Guaranteed 25% CPU
  memory: 256M     # Guaranteed 256 MB RAM
```

Adjust these in `docker-compose.yml` or `docker-stack.yml` based on your needs.

## Monitoring

### Check Container Status

```bash
# List running containers
docker ps

# Container stats
docker stats discord-translation-bot

# Inspect container
docker inspect discord-translation-bot
```

### Health Checks

Add to `docker-compose.yml`:

```yaml
healthcheck:
  test: ["CMD", "node", "-e", "process.exit(0)"]
  interval: 30s
  timeout: 10s
  retries: 3
  start_period: 40s
```

## Troubleshooting

### Bot won't start

```bash
# Check logs
docker-compose logs

# Check if token is set
docker-compose exec discord-bot env | grep DISCORD

# Restart with fresh build
docker-compose down
docker-compose build --no-cache
docker-compose up
```

### Database issues

```bash
# Check database file exists
docker exec discord-translation-bot ls -la /app/data/

# Check permissions
docker exec discord-translation-bot ls -la /app/data/bot_database.db

# Reset database (WARNING: deletes all settings)
docker-compose down -v
docker-compose up -d
```

### Container keeps restarting

```bash
# View crash logs
docker-compose logs --tail=50

# Check exit code
docker ps -a

# Run container interactively to debug
docker-compose run --rm discord-bot sh
```

### Out of memory

Increase memory limits in `docker-compose.yml`:

```yaml
deploy:
  resources:
    limits:
      memory: 1G
```

## Production Deployment

### Using a Remote Docker Host

```bash
# Set Docker host
export DOCKER_HOST=ssh://user@remote-server

# Deploy
docker-compose up -d
```

### Using Portainer

1. Install Portainer
2. Add stack
3. Paste contents of `docker-compose.yml`
4. Add environment variables
5. Deploy

### Using Kubernetes (Advanced)

Convert docker-compose to Kubernetes:

```bash
# Install kompose
curl -L https://github.com/kubernetes/kompose/releases/download/v1.28.0/kompose-linux-amd64 -o kompose
chmod +x kompose
sudo mv kompose /usr/local/bin/

# Convert
kompose convert -f docker-compose.yml

# Deploy to k8s
kubectl apply -f .
```

## Security Best Practices

1. **Never commit .env file** (already in .gitignore)
2. **Use secrets for production**:
   ```bash
   docker secret create discord_token ./token.txt
   ```
3. **Run as non-root** (already configured in Dockerfile)
4. **Keep image updated**:
   ```bash
   docker-compose pull
   docker-compose up -d
   ```
5. **Limit container capabilities**
6. **Use read-only filesystem where possible**

## Updates and Maintenance

### Update Bot Code

```bash
# Pull latest code
git pull

# Rebuild and restart
docker-compose down
docker-compose build
docker-compose up -d
```

### Update Dependencies

```bash
# Update package.json
# Then rebuild
docker-compose build --no-cache
docker-compose up -d
```

### Update Base Image

```bash
# Edit Dockerfile to change Node version
# Then rebuild
docker-compose build --pull --no-cache
docker-compose up -d
```

## Backup Strategy

### Automated Backup Script

```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
docker cp discord-translation-bot:/app/data/bot_database.db ./backups/backup_$DATE.db
# Keep only last 7 days
find ./backups/ -name "backup_*.db" -mtime +7 -delete
```

Add to crontab:
```bash
0 2 * * * /path/to/backup-script.sh
```

## Migration from Non-Docker

If you were running the bot without Docker:

```bash
# Copy your existing database
cp ./bot_database.db ./data/

# Start with Docker
docker-compose up -d

# Database will be preserved in volume
```

## Performance Optimization

- Use Alpine-based images (already done)
- Multi-stage builds for smaller images
- Layer caching optimization
- Use `.dockerignore` (already configured)
- Enable BuildKit for faster builds:
  ```bash
  export DOCKER_BUILDKIT=1
  docker-compose build
  ```

## Support

For issues specific to Docker deployment, check:
- Container logs: `docker-compose logs`
- Docker status: `docker ps`
- System resources: `docker stats`

For bot-specific issues, see [README.md](README.md)
