#!/bin/bash

# Quick reference for common Docker commands

cat << 'EOF'

🐳 DOCKER QUICK REFERENCE
========================

GETTING STARTED
---------------
./docker-run.sh                          # Interactive menu
docker-compose up -d                     # Start bot in background
docker-compose down                      # Stop bot

VIEWING LOGS
------------
docker-compose logs                      # View all logs
docker-compose logs -f                   # Follow logs (live)
docker-compose logs --tail=100           # Last 100 lines

MANAGING
--------
docker-compose restart                   # Restart bot
docker-compose ps                        # Check status
docker stats discord-translation-bot     # Resource usage

UPDATING
--------
docker-compose build                     # Rebuild after code changes
docker-compose up -d --build            # Rebuild and restart
docker-compose pull                      # Pull updated base images

DATABASE
--------
# Backup
docker cp discord-translation-bot:/app/data/bot_database.db ./backup.db

# Restore
docker cp ./backup.db discord-translation-bot:/app/data/bot_database.db
docker-compose restart

# Access container shell
docker exec -it discord-translation-bot sh

CLEANUP
-------
docker-compose down                      # Stop and remove containers
docker-compose down -v                   # Also remove volumes (DELETES DB!)
docker system prune                      # Clean unused Docker data

TROUBLESHOOTING
---------------
docker-compose logs --tail=50            # Check recent logs
docker ps -a                            # See all containers
docker inspect discord-translation-bot   # Detailed info

DOCKER STACK (SWARM)
--------------------
docker swarm init                        # Initialize swarm
docker build -t discord-translation-bot:latest .
docker stack deploy -c docker-stack.yml discord-bot
docker stack services discord-bot        # List services
docker service logs -f discord-bot_discord-bot
docker stack rm discord-bot              # Remove stack

For complete documentation, see DOCKER.md

EOF
