# Geoapify API Integration Guide

## Overview

Geoapify is a powerful geolocation and mapping API that can enhance your emergency response system with better location data, routing, and place search capabilities.

## Why Use Geoapify?

### Advantages over current Overpass API:
- **Better Data Quality**: More comprehensive and up-to-date location data
- **Faster Response Times**: Optimized API with better performance
- **More Features**: Geocoding, reverse geocoding, routing, and detailed place information
- **Better Categorization**: More precise filtering of emergency services
- **Contact Information**: More reliable phone numbers and contact details
- **Address Data**: Better formatted addresses for navigation

### Additional Features:
- **Routing API**: Get directions to emergency services
- **Reverse Geocoding**: Convert coordinates to readable addresses
- **Place Details**: Get detailed information about hospitals and police stations
- **Real-time Data**: More current information than OpenStreetMap

## Setup Instructions

### 1. Get Geoapify API Key

1. Visit [Geoapify](https://www.geoapify.com/)
2. Sign up for a free account
3. Get your API key from the dashboard
4. Free tier includes 3,000 requests per day

### 2. Add API Key to Environment

Create a `.env` file in your project root:

```env
VITE_GEOAPIFY_API_KEY=your_api_key_here
```

### 3. Update Configuration

Add to your `vite.config.ts`:

```typescript
export default defineConfig({
  // ... existing config
  define: {
    'process.env.VITE_GEOAPIFY_API_KEY': JSON.stringify(process.env.VITE_GEOAPIFY_API_KEY)
  }
});
```

## Usage Examples

### Basic Implementation

```typescript
import { GeoapifyService } from './services/GeoapifyService';

// Initialize service
const geoapifyService = new GeoapifyService(process.env.VITE_GEOAPIFY_API_KEY);

// Find nearby services
const services = await geoapifyService.fetchNearbyServices(
  latitude,
  longitude,
  5 // radius in km
);

console.log('Hospitals:', services.hospitals);
console.log('Police Stations:', services.policeStations);
console.log('Emergency Services:', services.emergencyServices);
```

### Enhanced LocationTracker Integration

```typescript
// In LocationTracker.tsx
import { GeoapifyService } from '../services/GeoapifyService';

const geoapifyService = new GeoapifyService(process.env.VITE_GEOAPIFY_API_KEY);

// Get address from coordinates
const address = await geoapifyService.getAddressFromCoordinates(
  currentLocation.latitude,
  currentLocation.longitude
);

// Get directions to nearest hospital
const directions = await geoapifyService.getDirections(
  currentLocation.latitude,
  currentLocation.longitude,
  nearestHospital.latitude,
  nearestHospital.longitude
);
```

## API Endpoints Used

### 1. Places Search
- **Endpoint**: `/v1/geocode/search`
- **Purpose**: Find nearby hospitals, police stations, emergency services
- **Parameters**: lat, lon, radius, categories, limit

### 2. Reverse Geocoding
- **Endpoint**: `/v1/geocode/reverse`
- **Purpose**: Convert coordinates to address
- **Parameters**: lat, lon

### 3. Routing
- **Endpoint**: `/v1/routing`
- **Purpose**: Get directions between two points
- **Parameters**: waypoints, mode (drive/walk/cycle)

## Integration Options

### Option 1: Replace Overpass API (Recommended)
Replace your current Overpass implementation with Geoapify for better reliability and data quality.

### Option 2: Hybrid Approach
- Use Geoapify for primary searches
- Keep Overpass as fallback
- Use Geoapify for routing and geocoding

### Option 3: Feature Enhancement
- Keep current Overpass implementation
- Add Geoapify for additional features (routing, better addresses)

## Migration Strategy

### Phase 1: Setup and Testing
1. Add Geoapify service
2. Test with sample coordinates
3. Compare data quality with current implementation

### Phase 2: Gradual Migration
1. Add Geoapify as fallback to Overpass
2. Monitor performance and data quality
3. Gradually increase Geoapify usage

### Phase 3: Full Migration
1. Replace Overpass with Geoapify
2. Update all components to use new service
3. Remove old Overpass implementation

## Cost Considerations

### Free Tier Limits:
- 3,000 requests per day
- Sufficient for development and small-scale testing

### Paid Plans:
- $0.50 per 1,000 requests
- $0.25 per 1,000 requests (with volume discounts)

### Estimated Usage:
- Location search: ~10 requests per user session
- Reverse geocoding: ~5 requests per session
- Routing: ~2 requests per session
- **Total**: ~17 requests per user session

## Error Handling

The Geoapify service includes comprehensive error handling:

```typescript
try {
  const services = await geoapifyService.fetchNearbyServices(lat, lon);
  // Handle success
} catch (error) {
  console.error('Geoapify error:', error);
  // Fallback to Overpass API or show error message
}
```

## Performance Optimization

### Caching Strategy:
```typescript
// Cache results for 5 minutes
const cacheKey = `${lat}-${lon}-${radius}`;
const cached = sessionStorage.getItem(cacheKey);
if (cached) {
  return JSON.parse(cached);
}

const results = await geoapifyService.fetchNearbyServices(lat, lon, radius);
sessionStorage.setItem(cacheKey, JSON.stringify(results));
```

### Request Optimization:
- Limit results to essential services
- Use appropriate radius for search
- Implement request debouncing

## Testing

### Test Coordinates:
```typescript
// New York City
const testCoords = { lat: 40.7128, lon: -74.0060 };

// London
const testCoords2 = { lat: 51.5074, lon: -0.1278 };

// Tokyo
const testCoords3 = { lat: 35.6762, lon: 139.6503 };
```

## Next Steps

1. **Get API Key**: Sign up at Geoapify and get your free API key
2. **Test Integration**: Use the provided service class to test with your coordinates
3. **Compare Data**: Compare Geoapify results with your current Overpass implementation
4. **Implement Gradually**: Start with basic place search, then add routing and geocoding
5. **Monitor Usage**: Track API usage to stay within free tier limits

## Support

- [Geoapify Documentation](https://www.geoapify.com/docs)
- [API Reference](https://www.geoapify.com/api-docs)
- [Pricing](https://www.geoapify.com/pricing) 