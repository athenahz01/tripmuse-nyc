# TripMuse NYC - Replit Deployment Guide

## 🚀 Quick Start

This project is configured for easy deployment on Replit. Simply fork this repository and run it on Replit!

## 📋 Prerequisites

- Replit account
- No additional setup required - everything is pre-configured

## 🔧 Configuration

The project includes the following Replit-specific files:

- `.replit` - Main Replit configuration
- `replit.nix` - Nix environment configuration
- `package.json` - Contains Replit-specific scripts

## 🏃‍♂️ Running the App

1. **Fork this repository to Replit**
2. **Click "Run"** - The app will automatically:
   - Install dependencies with pnpm
   - Generate Prisma client
   - Run database migrations
   - Start the server

## 🌐 Accessing the App

- **Server API**: Available at your Replit URL (e.g., `https://your-repl.replit.co`)
- **Client**: The server serves the API, and you can access it directly

## 🔧 Environment Variables

The app uses these environment variables (automatically set in Replit):

- `DATABASE_URL` - SQLite database file
- `PORT` - Server port (default: 3000)

## 📊 Features

- **Food & Coffee**: NYC's best restaurants and cafes
- **Museums & Art**: World-class museums and galleries
- **Parks & Viewpoints**: Beautiful parks and scenic spots
- **Events & Landmarks**: Iconic NYC landmarks and events

## 🎯 API Endpoints

- `GET /` - API info
- `GET /api/health` - Health check
- `GET /api/deck?category=food` - Get experiences by category
- `POST /api/swipe` - Like/pass an experience
- `GET /api/shortlist` - Get liked experiences
- `POST /api/reset` - Reset session
- `GET /api/weather` - Get weather data

## 🛠️ Development

To run locally:

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev:replit
```

## 📝 Notes

- The app uses SQLite for the database (perfect for Replit)
- All images are served from Unsplash (no local storage needed)
- The app works with seed data by default (no API keys required)
- Live data from Foursquare, Ticketmaster, and NYC Open Data is optional

## 🎉 Enjoy!

Your TripMuse NYC app is now running on Replit! 🗽✨
