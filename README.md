# TripMuse NYC 🗽

A Tinder-like app for discovering experiences in New York City. Swipe through restaurants, museums, parks, and events to build your perfect NYC itinerary.

## 🚀 Quick Start

### Option 1: Replit (Recommended)
1. **Fork this project** on Replit
2. **Click "Run"** - the app will automatically start
3. **Open the webview** to start swiping!

### Option 2: Local Development
1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd TripMuse_Cursor
   ```

2. **Run the setup script** (automatically installs dependencies and creates .env file)
   ```bash
   chmod +x setup.sh
   ./setup.sh
   ```

3. **Start the development servers**
   ```bash
   npm run dev:replit
   ```

4. **Open your browser** to `http://localhost:5173`

## 🌟 Features

- **Swipe Interface**: Tinder-like card swiping for experiences
- **Live Data**: Real-time venue and event data from multiple APIs
- **Weather Integration**: Weather data for outdoor venues
- **Smart Caching**: Fast loading with intelligent data caching
- **Persistent Sessions**: Your likes and passes are saved
- **Responsive Design**: Works on desktop and mobile

## 🔧 Environment Variables

Create a `.env` file in the `server/` directory:

```bash
# Required
DATABASE_URL="file:./dev.db"
SESSION_SECRET="your_secret_here"

# Optional - for enhanced live data
FOURSQUARE_API_KEY="your_foursquare_api_key_here"
TICKETMASTER_API_KEY="your_ticketmaster_api_key_here"
```

### API Keys (Optional)

**Foursquare API Key** (for live restaurant/museum data):
1. Visit [Foursquare Developer Portal](https://developer.foursquare.com/)
2. Create a new app
3. Copy your API key to `FOURSQUARE_API_KEY`

**Ticketmaster API Key** (for live event data):
1. Visit [Ticketmaster Developer Portal](https://developer-acct.ticketmaster.com/)
2. Create a new app
3. Copy your API key to `TICKETMASTER_API_KEY`

**Note**: The app works perfectly without API keys - it will use seed data instead!

## 📱 How to Use

1. **Choose a category**: Food & Coffee, Museums & Art, Parks & Viewpoints, or Events
2. **Swipe right** to like an experience
3. **Swipe left** to pass
4. **Tap "Info"** for detailed information and weather data
5. **View your shortlist** by clicking the "Shortlist" button
6. **Use keyboard shortcuts**: Arrow keys to swipe, 'i' for info

## 🏗️ Architecture

### Frontend (Client)
- **React 18** with TypeScript
- **Tailwind CSS** for styling
- **Vite** for fast development
- **Vitest** for testing

### Backend (Server)
- **Express.js** with TypeScript
- **Prisma** with SQLite database
- **Jest** for testing
- **Multiple API integrations**:
  - Foursquare (restaurants/museums)
  - Ticketmaster (events)
  - NYC Open Data (parks)
  - Open-Meteo (weather)

## 🧪 Testing

Run all tests:
```bash
npm test
```

Run server tests only:
```bash
cd server && npm test
```

Run client tests only:
```bash
cd client && npm test
```

## 📊 API Endpoints

- `GET /api/deck` - Get experiences for swiping
- `POST /api/swipe` - Record like/pass actions
- `GET /api/shortlist` - Get saved experiences
- `GET /api/weather` - Get weather data for coordinates
- `GET /api/health` - Health check

## 🚀 Deployment

### Build for Production
```bash
npm run build
```

### Start Production Server
```bash
cd server && npm start
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 🆘 Support

If you encounter any issues:
1. Check the environment variables are set correctly
2. Ensure all dependencies are installed
3. Check the server logs for API errors
4. Open an issue with details about your setup

---

**Happy exploring NYC! 🗽✨**
