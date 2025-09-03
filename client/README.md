# TripMuse NYC Client

A React-based client for the TripMuse NYC application.

## Development

### Prerequisites

Make sure you have Node.js and npm/pnpm installed.

### Setup Steps

1. Install dependencies:
   ```bash
   npm install
   # or
   pnpm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   # or
   pnpm dev
   ```

3. Build for production:
   ```bash
   npm run build
   # or
   pnpm build
   ```

## Testing

The client includes comprehensive tests using Vitest and React Testing Library.

### Running Tests

```bash
npm test
# or
pnpm test
```

### Test Coverage

The tests cover:
- **Component rendering**: All major components render correctly
- **API integration**: Fetch calls are made with correct parameters
- **User interactions**: Button clicks, keyboard navigation, and swiping
- **State management**: Component state updates correctly
- **Error handling**: App handles API errors gracefully
- **Missing API keys**: App works without external API keys

### Test Features

- **Mocked API calls**: All fetch requests are mocked for consistent testing
- **User interaction testing**: Click events, keyboard events, and form interactions
- **Component isolation**: Each component is tested independently
- **Async testing**: Proper handling of asynchronous operations
- **Error scenarios**: Testing error states and edge cases

## Features

- **Swipe interface**: Tinder-like card swiping for experiences
- **Category filtering**: Switch between food, museums, parks, and events
- **Shortlist management**: Save and manage liked experiences
- **Info modals**: Detailed information about each experience
- **Weather integration**: Weather data for outdoor venues
- **Keyboard navigation**: Arrow keys for swiping, 'i' for info
- **Responsive design**: Works on desktop and mobile devices

## Key Components

- **App**: Main application component with state management
- **SwipeDeck**: Card swiping interface with drag physics
- **InfoModal**: Detailed experience information with weather data
- **ShortlistDrawer**: Saved experiences management
- **TopBar**: Navigation and app header
- **Tabs**: Category selection interface

## API Integration

The client communicates with the server via:
- `GET /api/deck` - Fetch experiences for swiping
- `POST /api/swipe` - Record like/pass actions
- `GET /api/shortlist` - Get saved experiences
- `GET /api/weather` - Get weather data for outdoor venues

## Technologies

- **React 18**: Modern React with hooks
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first styling
- **Vitest**: Fast unit testing
- **React Testing Library**: Component testing utilities



