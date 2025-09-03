import 'dotenv/config';

const FOURSQUARE_API_KEY = process.env.FOURSQUARE_API_KEY;

// Category mappings for Foursquare to our categories
const CATEGORY_MAPPINGS = {
  food: [
    '13065', // Restaurant
    '13032', // Cafe
    '13033', // Bakery
    '13031', // Bar
    '13034', // Brewery
    '13035', // Coffee Shop
    '13036', // Deli
    '13037', // Diner
    '13038', // Food Court
    '13039', // Food Truck
    '13040', // Ice Cream Shop
    '13041', // Juice Bar
    '13042', // Pizza Place
    '13043', // Sandwich Place
    '13044', // Seafood Restaurant
    '13045', // Steakhouse
    '13046', // Sushi Restaurant
    '13047', // Thai Restaurant
    '13048', // Vietnamese Restaurant
    '13049', // Mexican Restaurant
    '13050', // Italian Restaurant
    '13051', // Chinese Restaurant
    '13052', // Indian Restaurant
    '13053', // Japanese Restaurant
    '13054', // Korean Restaurant
    '13055', // Mediterranean Restaurant
    '13056', // Middle Eastern Restaurant
    '13057', // Greek Restaurant
    '13058', // French Restaurant
    '13059', // Spanish Restaurant
    '13060', // German Restaurant
    '13061', // Irish Pub
    '13062', // Gastropub
    '13063', // Tapas Restaurant
    '13064', // Ramen Restaurant
  ],
  museum: [
    '10000', // Arts & Entertainment
    '10001', // Museum
    '10002', // Art Gallery
    '10003', // History Museum
    '10004', // Science Museum
    '10005', // Children's Museum
    '10006', // Natural History Museum
    '10007', // Modern Art Museum
    '10008', // Contemporary Art Museum
    '10009', // Photography Museum
    '10010', // Sculpture Garden
    '10011', // Cultural Center
    '10012', // Exhibition Center
    '10013', // Heritage Site
    '10014', // Archaeological Site
    '10015', // Historical Landmark
  ]
};

interface FoursquareVenue {
  fsq_id: string;
  name: string;
  categories: Array<{
    id: number;
    name: string;
    icon: {
      prefix: string;
      suffix: string;
    };
  }>;
  location: {
    address?: string;
    locality?: string;
    admin_region?: string;
    postcode?: string;
    country?: string;
    cross_street?: string;
    formatted_address?: string;
    neighborhood?: string[];
    coordinates?: {
      latitude: number;
      longitude: number;
    };
  };
  rating?: number;
  price?: number;
  hours?: {
    open_now: boolean;
    status: string;
  };
  description?: string;
  website?: string;
  tags?: string[];
  photos?: Array<{
    id: string;
    created_at: string;
    prefix: string;
    suffix: string;
    width: number;
    height: number;
  }>;
}

interface FoursquareResponse {
  results: FoursquareVenue[];
  context: {
    geo_bounds: {
      center: {
        latitude: number;
        longitude: number;
      };
      radius: number;
    };
  };
}

export async function fetchFoursquare(
  category: 'food' | 'museum',
  limit: number = 40
): Promise<any[]> {
  if (!FOURSQUARE_API_KEY) {
    return [];
  }

  try {
    // NYC coordinates (Manhattan center)
    const lat = 40.7589;
    const lng = -73.9851;
    const radius = 5000; // 5km radius
    
    const categoryIds = CATEGORY_MAPPINGS[category].join(',');
    
    const url = `https://api.foursquare.com/v3/places/search?query=${category}&categories=${categoryIds}&ll=${lat},${lng}&radius=${radius}&limit=${limit}&sort=RATING&fields=fsq_id,name,categories,location,rating,price,hours,description,website,tags,photos`;
    
    const response = await fetch(url, {
      headers: {
        'Authorization': FOURSQUARE_API_KEY,
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      console.warn(`Foursquare API error: ${response.status} ${response.statusText}`);
      return [];
    }

    const data: FoursquareResponse = await response.json();
    
    return data.results.map(venue => {
      // Get the first photo if available
      let imageUrl: string | null = null;
      if (venue.photos && venue.photos.length > 0) {
        const photo = venue.photos[0];
        imageUrl = `${photo.prefix}${photo.width}x${photo.height}${photo.suffix}`;
      }
      
      return {
        id: `foursquare:${venue.fsq_id}`,
        name: venue.name,
        category: category,
        neighborhood: venue.location.neighborhood?.[0] || venue.location.locality,
        borough: venue.location.admin_region,
        lat: venue.location.coordinates?.latitude,
        lng: venue.location.coordinates?.longitude,
        rating: venue.rating || null,
        priceTier: venue.price || null,
        isOpenNow: venue.hours?.open_now || null,
        hoursSummary: venue.hours?.status || null,
        shortDesc: venue.description || `${category === 'food' ? 'Restaurant' : 'Cultural venue'} in ${venue.location.neighborhood?.[0] || venue.location.locality || 'NYC'}`,
        url: venue.website || null,
        tags: venue.tags || [],
        imageUrl: imageUrl
      };
    });

  } catch (error) {
    console.warn('Foursquare API error:', error);
    return [];
  }
}

