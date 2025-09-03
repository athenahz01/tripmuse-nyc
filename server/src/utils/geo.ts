// Calculate distance between two coordinates using Haversine formula
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c * 1000; // Convert to meters
}

// Deduplicate venues by name similarity and proximity
export function deduplicateVenues(
  venues: any[],
  maxDistance: number = 150
): any[] {
  const unique: any[] = [];
  
  for (const venue of venues) {
    let isDuplicate = false;
    
    for (const existing of unique) {
      // Check if names are similar (case-insensitive, ignoring common variations)
      const name1 = venue.name.toLowerCase().replace(/[^\w\s]/g, '');
      const name2 = existing.name.toLowerCase().replace(/[^\w\s]/g, '');
      
      const nameSimilarity = name1.includes(name2) || name2.includes(name1);
      
      // Check if coordinates are close
      let isClose = false;
      if (venue.lat && venue.lng && existing.lat && existing.lng) {
        const distance = calculateDistance(venue.lat, venue.lng, existing.lat, existing.lng);
        isClose = distance <= maxDistance;
      }
      
      // If both name is similar and location is close, consider it a duplicate
      if (nameSimilarity && isClose) {
        isDuplicate = true;
        break;
      }
    }
    
    if (!isDuplicate) {
      unique.push(venue);
    }
  }
  
  return unique;
}

