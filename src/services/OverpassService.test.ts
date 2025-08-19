import overpassService from './OverpassService';

// Mock fetch for testing
global.fetch = jest.fn();

describe('OverpassService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should fetch nearby services successfully and limit to 4 each', async () => {
    const mockResponse = {
      elements: [
        // Hospitals
        {
          type: 'node',
          id: 123456,
          lat: 16.4537,
          lon: 80.5286,
          tags: {
            amenity: 'hospital',
            name: 'Main Hospital 1',
            phone: '+91-123-456-7890',
            'addr:street': 'Test Street',
            'addr:city': 'Test City'
          }
        },
        {
          type: 'node',
          id: 123457,
          lat: 16.4538,
          lon: 80.5287,
          tags: {
            amenity: 'hospital',
            name: 'Main Hospital 2',
            phone: '+91-123-456-7891',
            'addr:street': 'Test Street 2',
            'addr:city': 'Test City'
          }
        },
        {
          type: 'node',
          id: 123458,
          lat: 16.4539,
          lon: 80.5288,
          tags: {
            amenity: 'hospital',
            name: 'Main Hospital 3',
            phone: '+91-123-456-7892',
            'addr:street': 'Test Street 3',
            'addr:city': 'Test City'
          }
        },
        {
          type: 'node',
          id: 123459,
          lat: 16.4540,
          lon: 80.5289,
          tags: {
            amenity: 'hospital',
            name: 'Main Hospital 4',
            phone: '+91-123-456-7893',
            'addr:street': 'Test Street 4',
            'addr:city': 'Test City'
          }
        },
        {
          type: 'node',
          id: 123460,
          lat: 16.4541,
          lon: 80.5290,
          tags: {
            amenity: 'hospital',
            name: 'Main Hospital 5',
            phone: '+91-123-456-7894',
            'addr:street': 'Test Street 5',
            'addr:city': 'Test City'
          }
        },
        // Police Stations
        {
          type: 'node',
          id: 789012,
          lat: 16.3067,
          lon: 80.4365,
          tags: {
            amenity: 'police',
            name: 'Main Police Station 1',
            phone: '+91-987-654-3210',
            'addr:street': 'Police Street',
            'addr:city': 'Test City'
          }
        },
        {
          type: 'node',
          id: 789013,
          lat: 16.3068,
          lon: 80.4366,
          tags: {
            amenity: 'police',
            name: 'Main Police Station 2',
            phone: '+91-987-654-3211',
            'addr:street': 'Police Street 2',
            'addr:city': 'Test City'
          }
        },
        {
          type: 'node',
          id: 789014,
          lat: 16.3069,
          lon: 80.4367,
          tags: {
            amenity: 'police',
            name: 'Main Police Station 3',
            phone: '+91-987-654-3212',
            'addr:street': 'Police Street 3',
            'addr:city': 'Test City'
          }
        },
        {
          type: 'node',
          id: 789015,
          lat: 16.3070,
          lon: 80.4368,
          tags: {
            amenity: 'police',
            name: 'Main Police Station 4',
            phone: '+91-987-654-3213',
            'addr:street': 'Police Street 4',
            'addr:city': 'Test City'
          }
        },
        {
          type: 'node',
          id: 789016,
          lat: 16.3071,
          lon: 80.4369,
          tags: {
            amenity: 'police',
            name: 'Main Police Station 5',
            phone: '+91-987-654-3214',
            'addr:street': 'Police Street 5',
            'addr:city': 'Test City'
          }
        }
      ]
    };

    (fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse
    });

    const result = await overpassService.fetchNearbyServices(16.4537, 80.5286, 5);

    // Should limit to 4 each
    expect(result.hospitals).toHaveLength(4);
    expect(result.policeStations).toHaveLength(4);
    expect(result.hospitals[0].name).toBe('Main Hospital 1');
    expect(result.policeStations[0].name).toBe('Main Police Station 1');
    // Should not include the 5th service
    expect(result.hospitals.find(h => h.name === 'Main Hospital 5')).toBeUndefined();
    expect(result.policeStations.find(p => p.name === 'Main Police Station 5')).toBeUndefined();
  });

  it('should handle API errors gracefully', async () => {
    (fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

    await expect(overpassService.fetchNearbyServices(16.4537, 80.5286, 5))
      .rejects.toThrow('Failed to fetch nearby services: Network error');
  });

  it('should generate correct navigation URLs', () => {
    const service = {
      id: 'test',
      name: 'Test Hospital',
      latitude: 16.4537,
      longitude: 80.5286,
      phone: '+91-123-456-7890',
      type: 'hospital' as const,
      address: 'Test Address'
    };

    const navigationUrl = overpassService.getNavigationUrl(16.3067, 80.4365, service);
    expect(navigationUrl).toContain('google.com/maps/dir/');
    expect(navigationUrl).toContain('16.3067,80.4365');
    expect(navigationUrl).toContain('16.4537,80.5286');
  });

  it('should get emergency contact information', () => {
    const hospitalService = {
      id: 'test',
      name: 'Test Hospital',
      latitude: 16.4537,
      longitude: 80.5286,
      phone: '+91-123-456-7890',
      type: 'hospital' as const,
      address: 'Test Address'
    };

    const policeService = {
      id: 'test',
      name: 'Test Police Station',
      latitude: 16.4537,
      longitude: 80.5286,
      phone: '',
      type: 'police' as const,
      address: 'Test Address'
    };

    expect(overpassService.getEmergencyContact(hospitalService)).toBe('+91-123-456-7890');
    expect(overpassService.getEmergencyContact(policeService)).toBe('+91-100');
  });
}); 