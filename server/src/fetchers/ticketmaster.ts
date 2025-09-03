import 'dotenv/config';

const TICKETMASTER_API_KEY = process.env.TICKETMASTER_API_KEY;

interface TicketmasterEvent {
  id: string;
  name: string;
  url: string;
  dates: {
    start: {
      localDate: string;
      localTime: string;
      dateTime: string;
    };
    status: {
      code: string;
    };
  };
  priceRanges?: Array<{
    type: string;
    currency: string;
    min: number;
    max: number;
  }>;
  images?: Array<{
    ratio: string;
    url: string;
    width: number;
    height: number;
    fallback: boolean;
  }>;
  _embedded?: {
    venues?: Array<{
      name: string;
      city: {
        name: string;
      };
      state: {
        name: string;
      };
      address: {
        line1: string;
        line2?: string;
      };
      location: {
        latitude: string;
        longitude: string;
      };
    }>;
  };
  classifications?: Array<{
    segment: {
      name: string;
    };
    genre: {
      name: string;
    };
    subGenre: {
      name: string;
    };
  }>;
}

interface TicketmasterResponse {
  _embedded: {
    events: TicketmasterEvent[];
  };
  page: {
    totalElements: number;
    totalPages: number;
    size: number;
    number: number;
  };
}

export async function fetchTicketmaster(limit: number = 40): Promise<any[]> {
  if (!TICKETMASTER_API_KEY) {
    return [];
  }

  try {
    // NYC metro area (Manhattan and surrounding boroughs)
    const lat = 40.7589;
    const lng = -73.9851;
    const radius = 50; // 50 mile radius to cover NYC metro
    
    // Get current date and 14 days from now
    const now = new Date();
    const endDate = new Date();
    endDate.setDate(now.getDate() + 14);
    
    const startDateStr = now.toISOString().split('T')[0];
    const endDateStr = endDate.toISOString().split('T')[0];
    
    const url = `https://app.ticketmaster.com/discovery/v2/events.json?apikey=${TICKETMASTER_API_KEY}&latlong=${lat},${lng}&radius=${radius}&unit=miles&startDateTime=${startDateStr}T00:00:00Z&endDateTime=${endDateStr}T23:59:59Z&size=${limit}&sort=date,asc&classificationName=music,sports,arts&marketId=10`;
    
    const response = await fetch(url);

    if (!response.ok) {
      console.warn(`Ticketmaster API error: ${response.status} ${response.statusText}`);
      return [];
    }

    const data: TicketmasterResponse = await response.json();
    
    if (!data._embedded?.events) {
      return [];
    }
    
    return data._embedded.events
      .filter(event => {
        // Filter out past events and ensure it's a valid event
        const eventDate = new Date(event.dates.start.dateTime);
        return eventDate > now && event.dates.status.code === 'onsale';
      })
      .map(event => {
        const venue = event._embedded?.venues?.[0];
        const eventDate = new Date(event.dates.start.dateTime);
        
        // Get the best image (prefer non-fallback images)
        let imageUrl: string | null = null;
        if (event.images && event.images.length > 0) {
          const bestImage = event.images.find(img => !img.fallback) || event.images[0];
          imageUrl = bestImage.url;
        }
        
        // Create time snippet
        const timeSnippet = eventDate.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        });
        
        // Determine price tier
        let priceTier: number | null = null;
        if (event.priceRanges && event.priceRanges.length > 0) {
          const avgPrice = (event.priceRanges[0].min + event.priceRanges[0].max) / 2;
          if (avgPrice < 25) priceTier = 1;
          else if (avgPrice < 75) priceTier = 2;
          else if (avgPrice < 150) priceTier = 3;
          else priceTier = 4;
        }
        
        // Create tags from classifications
        const tags: string[] = [];
        if (event.classifications) {
          event.classifications.forEach(classification => {
            if (classification.segment?.name) tags.push(classification.segment.name.toLowerCase());
            if (classification.genre?.name) tags.push(classification.genre.name.toLowerCase());
            if (classification.subGenre?.name) tags.push(classification.subGenre.name.toLowerCase());
          });
        }
        
        return {
          id: `ticketmaster:${event.id}`,
          name: event.name,
          category: 'event' as const,
          neighborhood: venue?.name || 'NYC',
          borough: venue?.city?.name || 'New York',
          lat: venue?.location?.latitude ? parseFloat(venue.location.latitude) : undefined,
          lng: venue?.location?.longitude ? parseFloat(venue.location.longitude) : undefined,
          rating: null, // Ticketmaster doesn't provide ratings
          priceTier: priceTier,
          isOpenNow: null, // Not applicable for events
          hoursSummary: timeSnippet,
          shortDesc: `${event.classifications?.[0]?.segment?.name || 'Event'} on ${timeSnippet}${venue ? ` at ${venue.name}` : ''}`,
          url: event.url,
          tags: tags,
          imageUrl: imageUrl
        };
      });

  } catch (error) {
    console.warn('Ticketmaster API error:', error);
    return [];
  }
}

