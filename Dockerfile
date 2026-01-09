# Use Node.js LTS version
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy source code
COPY . .

# Create directory for database with proper permissions
RUN mkdir -p /app/data && \
    chown -R node:node /app

# Use non-root user
USER node

# Set environment variable for database path
ENV DB_PATH=/app/data/bot_database.db

# Start the bot
CMD ["node", "src/index.js"]
