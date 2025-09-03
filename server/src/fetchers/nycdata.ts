interface NYCPark {
  name: string;
  address: string;
  city: string;
  zip: string;
  latitude: string;
  longitude: string;
  park_type: string;
  park_classification: string;
  acreage?: string;
  description?: string;
}

interface NYCDataResponse {
  data: NYCPark[];
}

export async function fetchNYCParks(limit: number = 20): Promise<any[]> {
  try {
    // NYC Parks Properties dataset - no API key required
    const url = `https://data.cityofnewyork.us/resource/5rq2-4xqu.json?$limit=${limit}&$where=latitude IS NOT NULL AND longitude IS NOT NULL AND name IS NOT NULL&$order=acreage DESC NULLS LAST`;
    
    const response = await fetch(url);

    if (!response.ok) {
      console.warn(`NYC Open Data API error: ${response.status} ${response.statusText}`);
      return [];
    }

    const data: NYCDataResponse = await response.json();
    
    if (!data.data || data.data.length === 0) {
      return [];
    }
    
    return data.data
      .filter(park => {
        // Filter for valid parks with coordinates and names
        return park.name && 
               park.latitude && 
               park.longitude && 
               park.name.trim().length > 0 &&
               park.name !== 'Unnamed' &&
               park.name !== 'Unknown';
      })
      .map(park => {
        const lat = parseFloat(park.latitude);
        const lng = parseFloat(park.longitude);
        
        // Determine borough from coordinates or city field
        let borough = park.city || 'New York';
        if (borough.toLowerCase().includes('brooklyn')) borough = 'Brooklyn';
        else if (borough.toLowerCase().includes('queens')) borough = 'Queens';
        else if (borough.toLowerCase().includes('bronx')) borough = 'Bronx';
        else if (borough.toLowerCase().includes('staten island')) borough = 'Staten Island';
        else borough = 'Manhattan';
        
        // Create neighborhood approximation from coordinates
        let neighborhood = 'NYC';
        if (lat >= 40.75 && lat <= 40.78 && lng >= -73.98 && lng <= -73.95) neighborhood = 'Midtown';
        else if (lat >= 40.72 && lat <= 40.75 && lng >= -74.01 && lng <= -73.98) neighborhood = 'SoHo';
        else if (lat >= 40.77 && lat <= 40.80 && lng >= -73.96 && lng <= -73.93) neighborhood = 'Upper East Side';
        else if (lat >= 40.77 && lat <= 40.80 && lng >= -73.99 && lng <= -73.96) neighborhood = 'Upper West Side';
        else if (lat >= 40.70 && lat <= 40.73 && lng >= -73.99 && lng <= -73.96) neighborhood = 'Lower Manhattan';
        else if (lat >= 40.73 && lat <= 40.76 && lng >= -73.98 && lng <= -73.95) neighborhood = 'Chelsea';
        else if (lat >= 40.75 && lat <= 40.78 && lng >= -73.95 && lng <= -73.92) neighborhood = 'Murray Hill';
        
        // Determine tags based on park type and classification
        const tags: string[] = ['outdoor'];
        
        if (park.park_type) {
          const parkType = park.park_type.toLowerCase();
          if (parkType.includes('playground')) tags.push('playground');
          if (parkType.includes('garden')) tags.push('garden');
          if (parkType.includes('beach')) tags.push('beach');
          if (parkType.includes('pier')) tags.push('pier');
          if (parkType.includes('plaza')) tags.push('plaza');
          if (parkType.includes('square')) tags.push('square');
        }
        
        if (park.park_classification) {
          const classification = park.park_classification.toLowerCase();
          if (classification.includes('recreation')) tags.push('recreation');
          if (classification.includes('natural')) tags.push('natural');
          if (classification.includes('historic')) tags.push('historic');
        }
        
        // Add viewpoint tag for parks with good elevation or water views
        if (park.acreage && parseFloat(park.acreage) > 10) {
          tags.push('viewpoint');
        }
        
        // Create description
        let shortDesc = 'Public park in NYC';
        if (park.description && park.description.length > 10) {
          shortDesc = park.description.length > 100 
            ? park.description.substring(0, 100) + '...'
            : park.description;
        } else if (park.park_type) {
          shortDesc = `${park.park_type} in ${neighborhood}`;
        }
        
        // Determine if it's a major park (likely open 24/7)
        const isMajorPark = park.acreage && parseFloat(park.acreage) > 50;
        const hoursSummary = isMajorPark ? '24/7' : 'Dawn to Dusk';
        
        // Add generic park image based on park type
        let imageUrl: string | null = null;
        if (park.park_type) {
          const parkType = park.park_type.toLowerCase();
          if (parkType.includes('playground')) {
            imageUrl = 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop';
          } else if (parkType.includes('garden')) {
            imageUrl = 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=800&h=600&fit=crop';
          } else if (parkType.includes('beach')) {
            imageUrl = 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&h=600&fit=crop';
          } else if (parkType.includes('pier')) {
            imageUrl = 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&h=600&fit=crop';
          } else {
            // Generic NYC park image
            imageUrl = 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=800&h=600&fit=crop';
          }
        }
        
        return {
          id: `nycdata:${park.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${park.latitude}_${park.longitude}`,
          name: park.name,
          category: 'park' as const,
          neighborhood: neighborhood,
          borough: borough,
          lat: lat,
          lng: lng,
          rating: null, // NYC Open Data doesn't provide ratings
          priceTier: null, // Parks are free
          isOpenNow: null, // Most parks are open during daylight hours
          hoursSummary: hoursSummary,
          shortDesc: shortDesc,
          url: null, // No direct URL for individual parks
          tags: tags,
          imageUrl: imageUrl
        };
      })
      .slice(0, limit); // Ensure we don't exceed the limit

  } catch (error) {
    console.warn('NYC Open Data API error:', error);
    return [];
  }
}

