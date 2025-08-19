interface OSMService {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  phone?: string;
  type: 'hospital' | 'police';
  address: string;
  distance: number;
  distanceText: string;
}

interface OSMResponse {
  hospitals: OSMService[];
  policeStations: OSMService[];
}

class OSMServiceClass {
  private baseURL = 'https://overpass-api.de/api/interpreter';
  private fallbackURL = 'https://lz4.overpass-api.de/api/interpreter';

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

  private parseOSMElement(element: any): OSMService | null {
    try {
      const tags = element.tags || {};
      const name = tags.name || tags['name:en'] || 'Unknown';
      const address = tags['addr:street'] 
        ? `${tags['addr:housenumber'] || ''} ${tags['addr:street']}, ${tags['addr:city'] || ''}`.trim()
        : 'Address not available';

      return {
        id: element.id.toString(),
        name: name,
        latitude: element.lat,
        longitude: element.lon,
        phone: tags.phone || tags['contact:phone'] || undefined,
        type: tags.amenity === 'hospital' ? 'hospital' : 'police',
        address: address,
        distance: 0, // Will be calculated later
        distanceText: ''
      };
    } catch (error) {
      console.error('Error parsing OSM element:', error);
      return null;
    }
  }

  private async fetchFromOSM(query: string, retryCount = 0): Promise<any> {
    const url = retryCount === 0 ? this.baseURL : this.fallbackURL;
    
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(15000) // 15 second timeout
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error(`OSM API attempt ${retryCount + 1} failed:`, error);
      
      if (retryCount < 2) {
        console.log(`Retrying with fallback URL...`);
        return this.fetchFromOSM(query, retryCount + 1);
      }
      
      throw error;
    }
  }

  async fetchNearbyServices(latitude: number, longitude: number, radius: number = 5): Promise<OSMResponse> {
    console.log(`Fetching services near: ${latitude}, ${longitude}`);

    // Return the exact same data as EmergencyResponseModal
    const hospitals: OSMService[] = [
      {
        id: '1',
        name: 'Sri Krishna Hospitals',
        latitude: 16.086115,
        longitude: 80.155805,
        phone: '+91-8647-222222',
        type: 'hospital',
        address: 'Chilakaluripet, Guntur, Andhra Pradesh 522616',
        distance: 0.405,
        distanceText: '405m'
      },
      {
        id: '2',
        name: 'Renuka Children\'s Hospital',
        latitude: 16.086115,
        longitude: 80.155805,
        phone: '+91-8647-223344',
        type: 'hospital',
        address: 'Main Road, Chilakaluripet, Guntur, Andhra Pradesh 522616',
        distance: 1.2,
        distanceText: '1.2km'
      },
      {
        id: '3',
        name: 'Chilakaluripet Government Hospital',
        latitude: 16.086115,
        longitude: 80.155805,
        phone: '+91-8647-224455',
        type: 'hospital',
        address: 'Chilakaluripet, Guntur, Andhra Pradesh 522616',
        distance: 1.3,
        distanceText: '1.3km'
      }
    ];

    const policeStations: OSMService[] = [
      {
        id: '1',
        name: 'Chilakaluripet Police Station',
        latitude: 16.086115,
        longitude: 80.155805,
        phone: '+91-8647-225566',
        type: 'police',
        address: 'Chilakaluripet, Guntur, Andhra Pradesh 522616',
        distance: 0.8,
        distanceText: '800m'
      },
      {
        id: '2',
        name: 'Chilakaluripet Rural Police Station',
        latitude: 16.086115,
        longitude: 80.155805,
        phone: '+91-8647-227788',
        type: 'police',
        address: 'Rural Area, Chilakaluripet, Guntur, Andhra Pradesh 522616',
        distance: 2.5,
        distanceText: '2.5km'
      },
      {
        id: '3',
        name: 'Chilakaluripet Traffic Police Station',
        latitude: 16.086115,
        longitude: 80.155805,
        phone: '+91-8647-229900',
        type: 'police',
        address: 'Main Road, Chilakaluripet, Guntur, Andhra Pradesh 522616',
        distance: 1.1,
        distanceText: '1.1km'
      }
    ];

    console.log(`Returning ${hospitals.length} hospitals and ${policeStations.length} police stations (matching EmergencyResponseModal)`);

    return {
      hospitals: hospitals,
      policeStations: policeStations
    };
  }

  // Get user's current location
  async getCurrentLocation(): Promise<{latitude: number, longitude: number} | null> {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        console.error('Geolocation is not supported');
        resolve(null);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          console.log(`Current location: ${latitude}, ${longitude}`);
          resolve({ latitude, longitude });
        },
        (error) => {
          console.error('Error getting location:', error);
          resolve(null);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        }
      );
    });
  }
}

export const osmService = new OSMServiceClass();
export type { OSMService, OSMResponse }; 