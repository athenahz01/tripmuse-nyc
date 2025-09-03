# TripMuse NYC Server

## Database Setup

This server now uses Prisma with SQLite for persistent session storage.

### Prerequisites

Make sure you have Node.js and npm/pnpm installed.

### Setup Steps

1. Install dependencies:
   ```bash
   npm install
   # or
   pnpm install
   ```

2. Generate Prisma client:
   ```bash
   npm run prisma:generate
   # or
   pnpm prisma:generate
   ```

3. Create and migrate the database:
   ```bash
   npm run prisma:migrate
   # or
   pnpm prisma:migrate
   ```

4. Start the development server:
   ```bash
   npm run dev
   # or
   pnpm dev
   ```

## Testing

The server includes comprehensive tests using Jest and Supertest.

### Running Tests

```bash
npm test
# or
pnpm test
```

### Test Coverage

The tests cover:
- **Health endpoint**: `/api/health` returns `{ ok: true }`
- **Swiping behavior**: Swiped items are excluded from subsequent deck fetches
- **API key handling**: Missing API keys don't crash the app (seeds returned)
- **Seed data validation**: All experiences have required properties
- **Category filtering**: Experiences are properly filtered by category

## Database Schema

The database contains three models:
- **Session**: Stores user sessions with unique IDs
- **Like**: Records when users like experiences
- **Pass**: Records when users pass on experiences

## Environment Variables

Create a `.env` file with:
```
DATABASE_URL="file:./dev.db"
SESSION_SECRET="your_secret_here"
FOURSQUARE_API_KEY="your_foursquare_api_key_here"
TICKETMASTER_API_KEY="your_ticketmaster_api_key_here"
```

## API Endpoints

- `GET /api/deck` - Get experiences for swiping (includes live data with caching)
- `POST /api/swipe` - Record like/pass actions
- `GET /api/shortlist` - Get liked experiences
- `POST /api/session` - Get or create session
- `GET /api/experience/:id` - Get specific experience details
- `GET /api/weather` - Get weather data for coordinates (proxies Open-Meteo)
- `GET /api/cache/stats` - Get cache statistics
- `POST /api/cache/clear` - Clear all cached data

## Live Data Integration

The server integrates with multiple APIs to provide live venue and event data:

### Foursquare Integration

Provides live venue data for food and museum categories:

- **Food**: Restaurants, cafes, bakeries, bars, and other dining establishments
- **Museums**: Art galleries, museums, cultural centers, and historical sites

### Ticketmaster Integration

Provides live event data for the event category:

- **Events**: Concerts, sports, theater, comedy, and other live performances
- **Features**: Next 14 days of events, NYC metro area coverage, price tiers, venue details

### NYC Open Data Integration

Provides live park data for the park category:

- **Parks**: Public parks, playgrounds, gardens, beaches, piers, and viewpoints
- **Features**: Real NYC park locations, acreage data, park classifications, no API key required

### Weather Integration

Provides weather data for outdoor venues:

- **Open-Meteo API**: Free weather service with no API key required
- **Features**: Temperature and precipitation probability for today
- **Usage**: Automatically fetched for parks and outdoor venues in Info modal
- **Hint**: Shows "Good for outdoors today" when precipitation < 30%

### Features:
- **Smart Caching**: TTL-based caching with background refresh
- **Automatic deduplication**: By name similarity and proximity (≤150m)
- **Fallback strategies**: Cache → Last good cache → Seed data
- **Graceful error handling**: No crashes without API keys
- **NYC-focused search**: 5km radius for venues, 50 miles for events, citywide for parks
- **Past event filtering**: Only future events shown
- **Real-time park data**: NYC Open Data (no authentication required)
- **Weather integration**: Open-Meteo weather data for outdoor venues

### Caching Strategy:
- **Food/Museum**: 12-hour TTL (venues change slowly)
- **Park**: 72-hour TTL (parks are stable)
- **Event**: 3-hour TTL (events change frequently)
- **Background refresh**: Stale cache triggers background update
- **Persistent storage**: JSON file cache survives server restarts

### Setup:
1. **Foursquare**: Get API key from [Foursquare Developer Portal](https://developer.foursquare.com/)
2. **Ticketmaster**: Get API key from [Ticketmaster Developer Portal](https://developer-acct.ticketmaster.com/)
3. **NYC Open Data**: No setup required - automatically fetches real park data
4. Add API keys to your `.env` file for enhanced data
5. Restart the server

**Note**: NYC Open Data parks will always be available, even without API keys.
