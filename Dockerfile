# Use Node.js 18 alpine image as base
FROM node:18-alpine

# Install pnpm
RUN npm install -g pnpm

# Set working directory
WORKDIR /app

# Copy package files and lock file
COPY package*.json pnpm-lock.yaml ./

# Install dependencies using pnpm with frozen lockfile for reproducible builds
RUN pnpm install --prod --frozen-lockfile

# Copy Prisma schema and generate client
COPY prisma ./prisma/
# Install Prisma CLI temporarily for client generation
RUN pnpm add -D prisma
RUN npx prisma generate

# Copy application code
COPY . .

# Expose port
EXPOSE 3000

# Build the Next.js application
RUN pnpm build

# Start the application
CMD ["pnpm", "start"]