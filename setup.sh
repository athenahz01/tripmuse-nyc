#!/bin/bash

echo "🚀 Setting up TripMuse NYC..."

# Install dependencies
echo "📦 Installing dependencies..."
npm run install:all

# Create server .env file if it doesn't exist
if [ ! -f "server/.env" ]; then
    echo "🔧 Creating server .env file..."
    cat > server/.env << EOF
# Database Configuration
DATABASE_URL="file:./dev.db"

# Session Security
SESSION_SECRET="dev_secret_$(date +%s)"

# Optional API Keys (app works without these - uses seed data as fallback)
FOURSQUARE_API_KEY=""
TICKETMASTER_API_KEY=""

# Server Configuration
PORT=3000
EOF
    echo "✅ Created server/.env file"
else
    echo "✅ server/.env already exists"
fi

# Generate Prisma client
echo "🗄️ Setting up database..."
cd server
npm run prisma:generate
npm run prisma:migrate
cd ..

echo "🎉 Setup complete!"
echo ""
echo "To start the development servers:"
echo "  npm run dev:replit"
echo ""
echo "Then open your browser to: http://localhost:5173"
echo ""
echo "For Replit: Just click the 'Run' button!"



