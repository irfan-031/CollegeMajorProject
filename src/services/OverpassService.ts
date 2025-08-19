export interface OverpassService {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  phone: string;
  type: 'hospital' | 'police';
  address: string;
  website?: string;
  emergency?: string;
  operator?: string;
  distance?: number;
  distanceText?: string;
}

export interface OverpassResponse {
  hospitals: OverpassService[];
  policeStations: OverpassService[];
}

class OverpassAPIService {
  private readonly baseUrl = 'https://overpass-api.de/api/interpreter';
  private readonly fallbackUrl = 'https://lz4.overpass-api.de/api/interpreter';
  private readonly timeout = 15000; // 15 seconds timeout (reduced for faster fallback)

  /**
   * Validate coordinates before making API call
   */
  private validateCoordinates(latitude: number, longitude: number): boolean {
    // Check if coordinates are valid numbers
    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      console.error('❌ Invalid coordinate types:', { latitude, longitude, latType: typeof latitude, lonType: typeof longitude });
      return false;
    }

    // Check if coordinates are within valid ranges
    if (latitude < -90 || latitude > 90) {
      console.error('❌ Invalid latitude:', latitude);
      return false;
    }

    if (longitude < -180 || longitude > 180) {
      console.error('❌ Invalid longitude:', longitude);
      return false;
    }

    // Check if coordinates are not zero (common error)
    if (latitude === 0 && longitude === 0) {
      console.error('❌ Coordinates are zero (0,0) - likely default/error values');
      return false;
    }

    console.log('✅ Coordinates validated:', { latitude, longitude });
    return true;
  }

  /**
   * Fetch hospitals and police stations from Overpass API based on location
   */
  async fetchNearbyServices(
    latitude: number,
    longitude: number,
    radiusKm: number = 5
  ): Promise<OverpassResponse> {
    // Validate coordinates first
    if (!this.validateCoordinates(latitude, longitude)) {
      throw new Error(`Invalid coordinates: ${latitude}, ${longitude}`);
    }

    const maxRetries = 3;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`🔍 Fetching services within ${radiusKm}km of ${latitude}, ${longitude} (attempt ${attempt}/${maxRetries})`);
        
        const radius = radiusKm * 1000; // Convert to meters
      
        // Enhanced Overpass QL query for comprehensive search
        let query: string;
        
        if (attempt === 1) {
          // First attempt: comprehensive query with multiple strategies
          query = `
            [out:json][timeout:25];
            (
              // Main Hospitals - comprehensive search
              node["amenity"="hospital"](around:${radius},${latitude},${longitude});
              way["amenity"="hospital"](around:${radius},${latitude},${longitude});
              relation["amenity"="hospital"](around:${radius},${latitude},${longitude});
              
              // Healthcare hospitals
              node["healthcare"="hospital"](around:${radius},${latitude},${longitude});
              way["healthcare"="hospital"](around:${radius},${latitude},${longitude});
              relation["healthcare"="hospital"](around:${radius},${latitude},${longitude});
              
              // Medical centers and clinics
              node["amenity"="clinic"](around:${radius},${latitude},${longitude});
              way["amenity"="clinic"](around:${radius},${latitude},${longitude});
              relation["amenity"="clinic"](around:${radius},${latitude},${longitude});
              
              // Main Police Stations - comprehensive search
              node["amenity"="police"](around:${radius},${latitude},${longitude});
              way["amenity"="police"](around:${radius},${latitude},${longitude});
              relation["amenity"="police"](around:${radius},${latitude},${longitude});
              
              // Government police
              node["office"="government"]["amenity"="police"](around:${radius},${latitude},${longitude});
              way["office"="government"]["amenity"="police"](around:${radius},${latitude},${longitude});
              relation["office"="government"]["amenity"="police"](around:${radius},${latitude},${longitude});
              
              // Police headquarters and stations
              node["office"="government"](around:${radius},${latitude},${longitude});
              way["office"="government"](around:${radius},${latitude},${longitude});
              relation["office"="government"](around:${radius},${latitude},${longitude});
              
              // Police departments
              node["amenity"="police"](around:${radius},${latitude},${longitude});
              way["amenity"="police"](around:${radius},${latitude},${longitude});
              relation["amenity"="police"](around:${radius},${latitude},${longitude});
              
              // Law enforcement
              node["office"="law_enforcement"](around:${radius},${latitude},${longitude});
              way["office"="law_enforcement"](around:${radius},${latitude},${longitude});
              relation["office"="law_enforcement"](around:${radius},${latitude},${longitude});
              
              // Emergency services
              node["emergency"="ambulance_station"](around:${radius},${latitude},${longitude});
              way["emergency"="ambulance_station"](around:${radius},${latitude},${longitude});
              relation["emergency"="ambulance_station"](around:${radius},${latitude},${longitude});
              
              // Fire stations (emergency)
              node["amenity"="fire_station"](around:${radius},${latitude},${longitude});
              way["amenity"="fire_station"](around:${radius},${latitude},${longitude});
              relation["amenity"="fire_station"](around:${radius},${latitude},${longitude});
            );
            out center tags;
          `;
        } else {
          // Fallback: simpler query
          query = `
            [out:json][timeout:25];
            (
              node["amenity"="hospital"](around:${radius},${latitude},${longitude});
              node["amenity"="police"](around:${radius},${latitude},${longitude});
            );
            out center tags;
          `;
        }

        const apiUrl = attempt === 1 ? this.baseUrl : this.fallbackUrl;
        console.log(`🌐 Attempt ${attempt}: Sending query to ${apiUrl}...`);
        console.log(`📊 Query radius: ${radius}m, Coordinates: ${latitude}, ${longitude}`);
        
        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: `data=${encodeURIComponent(query)}`,
          signal: AbortSignal.timeout(this.timeout),
        });

        console.log(`📡 Attempt ${attempt}: Response status: ${response.status} ${response.statusText}`);

        if (!response.ok) {
          const errorText = await response.text().catch(() => 'Unable to read error response');
          throw new Error(`Overpass API error: ${response.status} ${response.statusText} - ${errorText}`);
        }

        const data = await response.json();
        
        console.log(`📦 Attempt ${attempt}: Received ${data.elements?.length || 0} elements from API`);
        
        if (!data.elements || !Array.isArray(data.elements)) {
          throw new Error('Invalid response from Overpass API - no elements array');
        }

        if (data.elements.length === 0) {
          console.log(`⚠️ Attempt ${attempt}: No services found in the area`);
          console.log(`📍 Searched area: ${latitude}, ${longitude} with radius ${radiusKm}km`);
        }

        const hospitals: OverpassService[] = [];
        const policeStations: OverpassService[] = [];

        // Process each element from the response
        for (const element of data.elements) {
          const service = this.parseOverpassElement(element, latitude, longitude);
          
          if (service) {
            if (service.type === 'hospital') {
              hospitals.push(service);
            } else if (service.type === 'police') {
              policeStations.push(service);
            }
          } else {
            // Debug: Log elements that weren't parsed as services
            const tags = element.tags || {};
            if (tags.amenity === 'police' || tags.office === 'government' || tags.office === 'law_enforcement') {
              console.log('🔍 Debug: Found potential police element but not parsed:', {
                id: element.id,
                type: element.type,
                tags: tags,
                name: tags.name || tags.operator || 'unnamed'
              });
            }
          }
        }

        // Sort by distance
        hospitals.sort((a, b) => (a.distance || 0) - (b.distance || 0));
        policeStations.sort((a, b) => (a.distance || 0) - (b.distance || 0));

        console.log(`✅ Found ${hospitals.length} hospitals and ${policeStations.length} police stations`);
        
        // Log the actual services found for debugging
        if (hospitals.length > 0) {
          console.log('🏥 Hospitals found:', hospitals.map(h => `${h.name} (${h.distanceText})`));
        }
        if (policeStations.length > 0) {
          console.log('🚔 Police stations found:', policeStations.map(p => `${p.name} (${p.distanceText})`));
        }

        return {
          hospitals: hospitals.slice(0, 4), // Limit to top 4 main hospitals
          policeStations: policeStations.slice(0, 4), // Limit to top 4 main police stations
        };

      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        console.error(`❌ Attempt ${attempt} failed:`, lastError.message);
        
        if (attempt < maxRetries) {
          // Wait before retrying (exponential backoff)
          const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000);
          console.log(`⏳ Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    // All attempts failed
    console.error('❌ All attempts to fetch from Overpass API failed:', lastError?.message);
    throw new Error(`Failed to fetch nearby services after ${maxRetries} attempts: ${lastError?.message || 'Unknown error'}`);
  }

  /**
   * Parse an Overpass API element into our service format
   */
  private parseOverpassElement(
    element: any,
    userLat: number,
    userLon: number
  ): OverpassService | null {
    try {
      // Extract coordinates
      let lat: number, lon: number;
      
      if (element.type === 'node') {
        lat = element.lat;
        lon = element.lon;
      } else if (element.center) {
        lat = element.center.lat;
        lon = element.center.lon;
      } else {
        // Skip elements without coordinates
        return null;
      }

      const tags = element.tags || {};
      
      // Determine service type with enhanced detection
      let serviceType: 'hospital' | 'police' | null = null;
      
      // Hospital detection
      if (tags.amenity === 'hospital' || tags.healthcare === 'hospital' || 
          tags.amenity === 'clinic' || tags.emergency === 'ambulance_station') {
        serviceType = 'hospital';
      } 
      // Police detection - enhanced
      else if (tags.amenity === 'police' || 
               tags.office === 'government' || 
               tags.office === 'law_enforcement' ||
               tags['office:type'] === 'police' ||
               tags['amenity:type'] === 'police' ||
               (tags.office === 'government' && tags.name && tags.name.toLowerCase().includes('police')) ||
               (tags.office === 'government' && tags.operator && tags.operator.toLowerCase().includes('police'))) {
        serviceType = 'police';
      }

      if (!serviceType) {
        return null;
      }

             // Extract name - prioritize named facilities
       let name = tags.name || tags['name:en'] || tags['name:local'];
       
       if (!name) {
         if (serviceType === 'hospital') {
           name = tags.operator || 'Unnamed Hospital';
         } else {
           name = tags.operator || 'Unnamed Police Station';
         }
       }

               // Skip unnamed facilities to prioritize main ones, but allow some unnamed ones if we have few results
        if (!tags.name && !tags['name:en'] && !tags['name:local'] && !tags.operator) {
          return null;
        }

      // Extract phone number
      let phone = tags.phone || tags['contact:phone'] || '';
      
      // Extract address
      const addressParts = [
        tags['addr:housenumber'],
        tags['addr:street'],
        tags['addr:city'],
        tags['addr:state'],
        tags['addr:postcode'],
        tags['addr:country']
      ].filter(Boolean);
      
      const address = addressParts.join(', ');

      // Calculate distance
      const distance = this.calculateDistance(userLat, userLon, lat, lon);
      const distanceText = this.formatDistance(distance);

      return {
        id: `${element.type}_${element.id}`,
        name,
        latitude: lat,
        longitude: lon,
        phone,
        type: serviceType,
        address,
        website: tags.website || tags['contact:website'],
        emergency: tags.emergency,
        operator: tags.operator,
        distance,
        distanceText,
      };

    } catch (error) {
      console.error('Error parsing Overpass element:', error);
      return null;
    }
  }

  /**
   * Calculate distance between two points using Haversine formula
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Format distance for display
   */
  private formatDistance(distance: number): string {
    if (distance < 1) {
      return `${(distance * 1000).toFixed(0)} m`;
    } else if (distance < 10) {
      return `${distance.toFixed(1)} km`;
    } else {
      return `${distance.toFixed(0)} km`;
    }
  }

  /**
   * Get emergency contact information for a service
   */
  getEmergencyContact(service: OverpassService): string {
    if (service.phone) {
      return service.phone;
    }
    
    // Fallback emergency numbers based on type
    if (service.type === 'hospital') {
      return '+91-108'; // Indian emergency number
    } else if (service.type === 'police') {
      return '+91-100'; // Indian police emergency number
    }
    
    return '+91-108'; // General emergency
  }

  /**
   * Generate navigation URL for a service
   */
  getNavigationUrl(userLat: number, userLon: number, service: OverpassService): string {
    return `https://www.google.com/maps/dir/${userLat},${userLon}/${service.latitude},${service.longitude}`;
  }

  /**
   * Generate Google Maps URL for a service
   */
  getMapsUrl(service: OverpassService): string {
    return `https://www.google.com/maps?q=${service.latitude},${service.longitude}`;
  }
}

// Create singleton instance
export const overpassService = new OverpassAPIService();
export default overpassService; 