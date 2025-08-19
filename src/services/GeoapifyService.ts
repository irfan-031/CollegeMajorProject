interface GeoapifyPlace {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  phone?: string;
  type: 'hospital' | 'police' | 'emergency';
  address: string;
  distance: number;
  distanceText: string;
  rating?: number;
  website?: string;
}

interface GeoapifyResponse {
  hospitals: GeoapifyPlace[];
  policeStations: GeoapifyPlace[];
  emergencyServices: GeoapifyPlace[];
}

class GeoapifyService {
  private apiKey: string;
  private baseURL = 'https://api.geoapify.com/v1';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  /**
   * Find nearby hospitals and police stations using Geoapify Places API
   */
       async fetchNearbyServices(
    latitude: number,
    longitude: number,
    radiusKm: number = 10
  ): Promise<GeoapifyResponse> {
    try {
      console.log(`🚀 Fetching services within ${radiusKm}km of ${latitude}, ${longitude} using Geoapify`);
      console.log(`🔑 Using API key: ${this.apiKey.substring(0, 10)}...`);

      // Search for hospitals with multiple strategies
      console.log(`🏥 Searching for hospitals...`);
      const hospitals1 = await this.searchPlaces(
        latitude,
        longitude,
        radiusKm,
        'hospital',
        'hospital'
      );
      
      const hospitals2 = await this.searchPlaces(
        latitude,
        longitude,
        radiusKm * 1.5, // Wider search for hospitals
        'medical',
        'hospital'
      );
      
      // Combine and deduplicate hospitals
      const allHospitals = [...hospitals1, ...hospitals2];
      const uniqueHospitals = this.removeDuplicates(allHospitals);
      const hospitals = uniqueHospitals.slice(0, 6);
      console.log(`✅ Found ${hospitals.length} hospitals`);

      // Search for police stations - using multiple search strategies
      console.log(`🚔 Searching for police stations...`);
      const policeStations1 = await this.searchPlaces(
        latitude,
        longitude,
        radiusKm,
        'police',
        'police'
      );
      
      const policeStations2 = await this.searchPlaces(
        latitude,
        longitude,
        radiusKm * 1.5, // Wider search for police
        'police station',
        'police'
      );
      
      // Combine and deduplicate police stations
      const allPoliceStations = [...policeStations1, ...policeStations2];
      const uniquePoliceStations = this.removeDuplicates(allPoliceStations);
      const policeStations = uniquePoliceStations.slice(0, 4);
      console.log(`✅ Found ${policeStations.length} police stations`);

      // Search for emergency services
      console.log(`🚑 Searching for emergency services...`);
      const emergencyServices = await this.searchPlaces(
        latitude,
        longitude,
        radiusKm,
        'ambulance',
        'emergency'
      );
      console.log(`✅ Found ${emergencyServices.length} emergency services`);

      const result = {
        hospitals: hospitals.slice(0, 6), // Increased to 6 hospitals
        policeStations: policeStations.slice(0, 4), // Keep 4 police stations
        emergencyServices: emergencyServices.slice(0, 2)
      };

      console.log(`🎉 Final results:`, result);
      return result;

    } catch (error) {
      console.error('❌ Geoapify API error:', error);
      // Return empty results instead of throwing
      return {
        hospitals: [],
        policeStations: [],
        emergencyServices: []
      };
    }
  }

  /**
   * Search for specific types of places
   */
  private async searchPlaces(
    latitude: number,
    longitude: number,
    radiusKm: number,
    categories: string,
    filterType?: 'hospital' | 'police' | 'emergency'
  ): Promise<GeoapifyPlace[]> {
    const url = `${this.baseURL}/places/search`;
    const params = new URLSearchParams({
      apiKey: this.apiKey,
      lat: latitude.toString(),
      lon: longitude.toString(),
      radius: (radiusKm * 1000).toString(), // Convert to meters
      limit: '50', // Increased limit to get more results
      format: 'json'
    });

    // Add categories based on search type
    let categoriesParam = '';
    if (categories.includes('hospital') || categories.includes('medical')) {
      categoriesParam = 'healthcare.hospital,healthcare.clinic,healthcare.doctor';
    } else if (categories.includes('police')) {
      categoriesParam = 'amenity.police,government.police';
    } else if (categories.includes('emergency') || categories.includes('ambulance')) {
      categoriesParam = 'emergency.ambulance_station,emergency.fire_station';
    }
    
    if (categoriesParam) {
      params.append('categories', categoriesParam);
    }

    console.log(`🔍 Searching for ${categories} at ${latitude}, ${longitude}`);
    console.log(`🌐 API URL: ${url}?${params}`);
    console.log(`🔑 API Key: ${this.apiKey.substring(0, 10)}...`);

    try {
      const response = await fetch(`${url}?${params}`);
      
      console.log(`📡 Response status: ${response.status} ${response.statusText}`);
      
      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unable to read error response');
        console.error(`❌ Geoapify API error: ${response.status} ${response.statusText} - ${errorText}`);
        throw new Error(`Geoapify API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const features = data.features || data.results || [];
      console.log(`✅ Found ${features.length} places for category: ${categories}`);
      console.log(`📊 Raw data:`, data);
      
      return this.parseGeoapifyResults(data, latitude, longitude, filterType);
    } catch (error) {
      console.error(`❌ Search failed for ${categories}:`, error);
      return [];
    }
  }

  /**
   * Parse Geoapify API results
   */
  private parseGeoapifyResults(data: any, userLat: number, userLon: number, filterType?: 'hospital' | 'police' | 'emergency'): GeoapifyPlace[] {
    const places: GeoapifyPlace[] = [];

    // Handle different response formats
    const features = data.features || data.results || [];
    
    console.log(`🔍 Parsing ${features.length} results...`);

    for (const feature of features) {
      const properties = feature.properties || feature;
      const geometry = feature.geometry;

      console.log(`🔍 Processing feature:`, feature);

      // Handle different geometry formats
      let lat, lon;
      if (geometry && geometry.coordinates) {
        [lon, lat] = geometry.coordinates;
      } else if (properties.lat && properties.lon) {
        lat = properties.lat;
        lon = properties.lon;
      } else if (properties.latitude && properties.longitude) {
        lat = properties.latitude;
        lon = properties.longitude;
      } else {
        console.log(`❌ Skipping feature without coordinates:`, feature);
        continue;
      }
      const distance = this.calculateDistance(userLat, userLon, lat, lon);
      const serviceType = this.determineServiceType(properties);

      // Filter based on the search type
      if (filterType && serviceType !== filterType) {
        continue;
      }

      const place: GeoapifyPlace = {
        id: properties.place_id || properties.osm_id || properties.id || Math.random().toString(),
        name: properties.name || properties.formatted || properties.display_name || 'Unknown',
        latitude: lat,
        longitude: lon,
        phone: properties.phone || properties['contact:phone'] || properties.tel,
        type: serviceType,
        address: properties.formatted || properties.address_line1 || properties.display_name || 'Address not available',
        distance: distance,
        distanceText: this.formatDistance(distance),
        rating: properties.rating,
        website: properties.website || properties.url
      };

      places.push(place);
    }

    console.log(`✅ Parsed ${places.length} places of type ${filterType}`);
    // Sort by distance
    places.sort((a, b) => a.distance - b.distance);
    return places;
  }

  /**
   * Determine service type based on properties
   */
  private determineServiceType(properties: any): 'hospital' | 'police' | 'emergency' {
    const amenity = properties.amenity;
    const healthcare = properties.healthcare;
    const emergency = properties.emergency;
    const name = properties.name?.toLowerCase() || '';
    const tags = properties.tags || {};
    const type = properties.type?.toLowerCase() || '';

    console.log(`🔍 Analyzing place: "${properties.name}" (type: ${type}, amenity: ${amenity})`);

    // Check for hospitals
    if (healthcare === 'hospital' || amenity === 'hospital' || 
        name.includes('hospital') || name.includes('medical') || name.includes('clinic') ||
        type.includes('hospital') || type.includes('medical')) {
      console.log(`✅ Identified as hospital: ${properties.name}`);
      return 'hospital';
    }

    // Check for police stations and headquarters
    if (amenity === 'police' || emergency === 'police' || 
        name.includes('police') || name.includes('cop') || name.includes('law enforcement') ||
        name.includes('headquarters') || name.includes('hq') || name.includes('station') ||
        name.includes('department') || name.includes('precinct') || name.includes('substation') ||
        name.includes('outpost') || name.includes('post') || name.includes('office') ||
        tags.amenity === 'police' || tags.emergency === 'police' || tags.office === 'government' ||
        type.includes('police') || type.includes('government')) {
      console.log(`✅ Identified as police: ${properties.name}`);
      return 'police';
    }

    // Check for emergency services
    if (emergency === 'ambulance_station' || name.includes('ambulance') || 
        name.includes('emergency') || name.includes('rescue') ||
        type.includes('emergency') || type.includes('ambulance')) {
      console.log(`✅ Identified as emergency: ${properties.name}`);
      return 'emergency';
    }
    
    console.log(`❌ Could not identify type for: ${properties.name}`);
    return 'hospital'; // Default
  }

  /**
   * Calculate distance between two points using Haversine formula
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI/180);
  }

  private formatDistance(distance: number): string {
    if (distance < 1) {
      return `${(distance * 1000).toFixed(0)}m`;
    }
    return `${distance.toFixed(1)}km`;
  }

  /**
   * Reverse geocoding - get address from coordinates
   */
  async getAddressFromCoordinates(latitude: number, longitude: number): Promise<string> {
    try {
      const url = `${this.baseURL}/geocode/reverse`;
      const params = new URLSearchParams({
        apiKey: this.apiKey,
        lat: latitude.toString(),
        lon: longitude.toString(),
        format: 'json'
      });

      const response = await fetch(`${url}?${params}`);
      
      if (!response.ok) {
        throw new Error(`Reverse geocoding failed: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.features && data.features.length > 0) {
        return data.features[0].properties.formatted || 'Address not available';
      }
      
      return 'Address not available';
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      return 'Address not available';
    }
  }

  /**
   * Get directions between two points
   */
  async getDirections(
    fromLat: number,
    fromLon: number,
    toLat: number,
    toLon: number
  ): Promise<{
    distance: number;
    duration: number;
    instructions: string[];
  }> {
    try {
      const url = `${this.baseURL}/routing`;
      const params = new URLSearchParams({
        apiKey: this.apiKey,
        waypoints: `${fromLat},${fromLon}|${toLat},${toLon}`,
        mode: 'drive',
        format: 'json'
      });

      const response = await fetch(`${url}?${params}`);
      
      if (!response.ok) {
        throw new Error(`Routing failed: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.features && data.features.length > 0) {
        const route = data.features[0];
        const properties = route.properties;
        
        return {
          distance: properties.distance / 1000, // Convert to km
          duration: properties.time / 60, // Convert to minutes
          instructions: this.parseRouteInstructions(route)
        };
      }
      
      throw new Error('No route found');
    } catch (error) {
      console.error('Routing error:', error);
      throw error;
    }
  }

     private removeDuplicates(places: GeoapifyPlace[]): GeoapifyPlace[] {
     const seen = new Set();
     return places.filter(place => {
       const key = `${place.name}-${place.latitude}-${place.longitude}`;
       if (seen.has(key)) {
         return false;
       }
       seen.add(key);
       return true;
     });
   }

   private parseRouteInstructions(route: any): string[] {
     const instructions: string[] = [];
     
     if (route.properties.legs && route.properties.legs.length > 0) {
       const steps = route.properties.legs[0].steps || [];
       
       for (const step of steps) {
         if (step.instruction) {
           instructions.push(step.instruction);
         }
       }
     }
     
     return instructions;
   }


}

export { GeoapifyService, type GeoapifyPlace, type GeoapifyResponse }; 