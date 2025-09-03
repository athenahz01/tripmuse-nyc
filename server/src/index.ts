import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { nanoid } from 'nanoid';
import path from 'path';
import { fileURLToPath } from 'url';
import { SEED_EXPERIENCES } from './seed.js';
import prisma from './db.js';
import { fetchFoursquare } from './fetchers/foursquare.js';
import { fetchTicketmaster } from './fetchers/ticketmaster.js';
import { fetchNYCParks } from './fetchers/nycdata.js';
import { deduplicateVenues } from './utils/geo.js';
import { fetcherCache } from './cache.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());
app.use(cors({ origin: true, credentials: true }));
app.use(cookieParser(process.env.SESSION_SECRET || 'dev_secret'));

// Serve static files from the React build
app.use(express.static(path.join(__dirname, '../public')));

type Experience = {
  id: string;
  name: string;
  category: 'food'|'museum'|'park'|'event';
  neighborhood?: string;
  borough?: string;
  lat?: number;
  lng?: number;
  rating?: number | null;
  priceTier?: number | null;
  isOpenNow?: boolean | null;
  hoursSummary?: string | null;
  shortDesc?: string;
  url?: string | null;
  tags?: string[];
  imageUrl?: string | null;
};

async function getSession(req: express.Request, res: express.Response) {
  let sid = req.signedCookies['sid'];
  if (!sid) {
    sid = nanoid();
    res.cookie('sid', sid, { httpOnly: true, signed: true, sameSite: 'lax' });
  }
  
  // Get or create session in database
  let session = await prisma.session.findUnique({
    where: { id: sid },
    include: {
      likes: true,
      passes: true
    }
  });
  
  if (!session) {
    session = await prisma.session.create({
      data: { id: sid },
      include: {
        likes: true,
        passes: true
      }
    });
  }
  
  const likes = session.likes.map(l => l.experienceId);
  const passes = session.passes.map(p => p.experienceId);
  
  return { sid, state: { likes, passes } };
}

// Helper function to fetch data with caching
async function fetchWithCache<T>(
  fetcher: string,
  category: string,
  fetcherFn: () => Promise<T[]>
): Promise<T[]> {
  try {
    // First, try to get from cache
    const cached = await fetcherCache.get<T[]>(fetcher, category);
    if (cached && cached.length > 0) {
      console.log(`[cache] Using cached ${fetcher}:${category} data (${cached.length} items)`);
      
      // Check if cache is stale and refresh in background
      const isStale = await fetcherCache.isStale(fetcher, category);
      if (isStale) {
        console.log(`[cache] Cache stale for ${fetcher}:${category}, refreshing in background`);
        
        // Refresh in background (don't await)
        fetcherFn().then(async (freshData) => {
          if (freshData && freshData.length > 0) {
            await fetcherCache.set(fetcher, category, freshData);
            console.log(`[cache] Background refresh completed for ${fetcher}:${category}`);
          }
        }).catch(error => {
          console.warn(`[cache] Background refresh failed for ${fetcher}:${category}:`, error);
        });
      }
      
      return cached;
    }
    
    // Cache miss or empty, fetch fresh data
    console.log(`[cache] Cache miss for ${fetcher}:${category}, fetching fresh data`);
    const freshData = await fetcherFn();
    
    if (freshData && freshData.length > 0) {
      await fetcherCache.set(fetcher, category, freshData);
      console.log(`[cache] Cached fresh ${fetcher}:${category} data (${freshData.length} items)`);
      return freshData;
    }
    
    // If fresh fetch failed, try to get last good cache data
    const lastGood = await fetcherCache.getLastGood<T[]>(fetcher, category);
    if (lastGood && lastGood.length > 0) {
      console.log(`[cache] Using last good cache for ${fetcher}:${category} (${lastGood.length} items)`);
      return lastGood;
    }
    
    return [];
    
  } catch (error) {
    console.warn(`[cache] Error in fetchWithCache for ${fetcher}:${category}:`, error);
    
    // Try to get last good cache data on error
    const lastGood = await fetcherCache.getLastGood<T[]>(fetcher, category);
    if (lastGood && lastGood.length > 0) {
      console.log(`[cache] Using last good cache on error for ${fetcher}:${category} (${lastGood.length} items)`);
      return lastGood;
    }
    
    return [];
  }
}

app.get('/', (_req, res) => res.json({ 
  message: 'TripMuse NYC API Server',
  version: '1.0.0',
  endpoints: {
    health: '/api/health',
    deck: '/api/deck',
    swipe: '/api/swipe',
    shortlist: '/api/shortlist',
    weather: '/api/weather'
  }
}));

app.get('/api/health', (_req, res) => res.json({ 
  ok: true, 
  timestamp: new Date().toISOString(),
  version: '1.0.0'
}));

app.get('/api/cache/stats', async (_req, res) => {
  try {
    const stats = await fetcherCache.getStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get cache stats' });
  }
});

app.post('/api/cache/clear', async (_req, res) => {
  try {
    await fetcherCache.clear();
    res.json({ ok: true, message: 'Cache cleared' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to clear cache' });
  }
});

app.post('/api/session', async (req, res) => {
  const { sid, state } = await getSession(req, res);
  res.json({ sid, ...state });
});

app.get('/api/deck', async (req, res) => {
  const { state } = await getSession(req, res);
  const category = String(req.query.category || 'food');
  const limit = Math.min(30, Number(req.query.limit || 30));
  
  // Start with seed experiences
  let pool = SEED_EXPERIENCES.filter(x => x.category === category);
  
  // Add live Foursquare data for food and museum categories
  if (category === 'food' || category === 'museum') {
    const liveVenues = await fetchWithCache(
      'foursquare',
      category,
      () => fetchFoursquare(category as 'food' | 'museum', 40)
    );
    
    if (liveVenues.length > 0) {
      // Combine seed and live data, then deduplicate
      const combined = [...pool, ...liveVenues];
      pool = deduplicateVenues(combined, 150);
    }
  }
  
  // Add live Ticketmaster data for event category
  if (category === 'event') {
    const liveEvents = await fetchWithCache(
      'ticketmaster',
      category,
      () => fetchTicketmaster(40)
    );
    
    if (liveEvents.length > 0) {
      // Combine seed and live data, then deduplicate
      const combined = [...pool, ...liveEvents];
      pool = deduplicateVenues(combined, 150);
    }
  }
  
  // Add live NYC Open Data parks for park category
  if (category === 'park') {
    const liveParks = await fetchWithCache(
      'nycdata',
      category,
      () => fetchNYCParks(20)
    );
    
    if (liveParks.length > 0) {
      // Combine seed and live data, then deduplicate
      const combined = [...pool, ...liveParks];
      pool = deduplicateVenues(combined, 150);
    }
  }
  
  // Filter out already seen experiences
  const unseen = pool.filter(x => !state.likes.includes(x.id) && !state.passes.includes(x.id));
  
  // naive shuffle
  for (let i = unseen.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [unseen[i], unseen[j]] = [unseen[j], unseen[i]];
  }
  
  res.json(unseen.slice(0, limit));
});

app.post('/api/swipe', async (req, res) => {
  const { sid, state } = await getSession(req, res);
  const { experienceId, action } = req.body || {};
  if (!experienceId || !['like','pass'].includes(action)) {
    return res.status(400).json({ error: 'invalid payload' });
  }
  
  if (action === 'like' && !state.likes.includes(experienceId)) {
    await prisma.like.create({
      data: {
        sessionId: sid,
        experienceId: experienceId
      }
    });
    state.likes.push(experienceId);
  }
  
  if (action === 'pass' && !state.passes.includes(experienceId)) {
    await prisma.pass.create({
      data: {
        sessionId: sid,
        experienceId: experienceId
      }
    });
    state.passes.push(experienceId);
  }
  
  res.json({ ok: true, ...state });
});

app.get('/api/shortlist', async (req, res) => {
  const { state } = await getSession(req, res);
  
  // Get all experiences (seed + live) for categories that have live data
  let allExperiences = [...SEED_EXPERIENCES];
  
  // Add live venues for food and museum categories
  try {
    const foodVenues = await fetchFoursquare('food', 40);
    const museumVenues = await fetchFoursquare('museum', 40);
    
    if (foodVenues.length > 0 || museumVenues.length > 0) {
      const combined = [...allExperiences, ...foodVenues, ...museumVenues];
      allExperiences = deduplicateVenues(combined, 150);
    }
  } catch (error) {
    console.warn('Error fetching Foursquare data for shortlist:', error);
    // Continue with seed data only
  }
  
  // Add live Ticketmaster events
  try {
    const liveEvents = await fetchTicketmaster(40);
    
    if (liveEvents.length > 0) {
      const combined = [...allExperiences, ...liveEvents];
      allExperiences = deduplicateVenues(combined, 150);
    }
  } catch (error) {
    console.warn('Error fetching Ticketmaster data for shortlist:', error);
    // Continue with seed data only
  }
  
  // Add live NYC Open Data parks
  try {
    const liveParks = await fetchNYCParks(20);
    
    if (liveParks.length > 0) {
      const combined = [...allExperiences, ...liveParks];
      allExperiences = deduplicateVenues(combined, 150);
    }
  } catch (error) {
    console.warn('Error fetching NYC Open Data parks for shortlist:', error);
    // Continue with seed data only
  }
  
  const liked = allExperiences.filter(x => state.likes.includes(x.id));
  res.json(liked);
});

app.get('/api/experience/:id', async (req, res) => {
  const id = req.params.id;
  
  // First check seed experiences
  let item = SEED_EXPERIENCES.find(x => x.id === id);
  
  // If not found in seeds, check live venues
  if (!item && (id.startsWith('foursquare:') || id.startsWith('ticketmaster:') || id.startsWith('nycdata:'))) {
    try {
      // Extract category from the ID or try both categories
      const foodVenues = await fetchFoursquare('food', 40);
      const museumVenues = await fetchFoursquare('museum', 40);
      const liveEvents = await fetchTicketmaster(40);
      const liveParks = await fetchNYCParks(20);
      
      const allLiveVenues = [...foodVenues, ...museumVenues, ...liveEvents, ...liveParks];
      item = allLiveVenues.find(x => x.id === id);
    } catch (error) {
      console.warn('Error fetching live data for experience detail:', error);
    }
  }
  
  if (!item) return res.status(404).json({ error: 'not found' });
  res.json(item);
});

app.post('/api/reset', async (req, res) => {
  const { sid } = await getSession(req, res);
  
  // Delete all likes and passes for this session
  await prisma.like.deleteMany({
    where: { sessionId: sid }
  });
  
  await prisma.pass.deleteMany({
    where: { sessionId: sid }
  });
  
  res.json({ ok: true, message: 'Session reset successfully' });
});

app.get('/api/weather', async (req, res) => {
  const lat = req.query.lat;
  const lng = req.query.lng;
  
  if (!lat || !lng) {
    return res.status(400).json({ error: 'lat and lng parameters required' });
  }
  
  try {
    // Open-Meteo API - no key required
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=temperature_2m_max,precipitation_probability_max&timezone=auto`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      console.warn(`Open-Meteo API error: ${response.status} ${response.statusText}`);
      return res.status(500).json({ error: 'Weather service unavailable' });
    }
    
    const data = await response.json();
    
    if (!data.daily || !data.daily.temperature_2m_max || !data.daily.precipitation_probability_max) {
      return res.status(500).json({ error: 'Invalid weather data format' });
    }
    
    // Get today's data (first element in arrays)
    const tempMax = data.daily.temperature_2m_max[0];
    const precipProbMax = data.daily.precipitation_probability_max[0];
    
    res.json({
      temp_max: tempMax,
      precip_probability_max: precipProbMax
    });
    
  } catch (error) {
    console.warn('Open-Meteo API error:', error);
    res.status(500).json({ error: 'Weather service unavailable' });
  }
});

// Serve React app for any non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  console.log(`[server] listening on http://localhost:${port}`);
});