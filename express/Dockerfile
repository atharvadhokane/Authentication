# Use Node base image
FROM node:18-alpine

# Set working directory inside container
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install --only=production

# Copy rest of code
COPY . .

# Expose port (change if your app uses different port)
EXPOSE 5000

# Start the app
CMD ["node", "server.js"]
