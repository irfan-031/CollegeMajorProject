# Overpass API Integration

## Overview

This project now integrates with the Overpass API to fetch real-time hospital and police station data from OpenStreetMap based on your live location. This replaces the static data with dynamic, location-based information.

## Features

### Real-Time Data Fetching
- **Live Location**: Uses your current GPS coordinates to find nearby services
- **Dynamic Results**: Data changes based on your location
- **Comprehensive Coverage**: Searches for hospitals, police stations, and emergency services
- **Global Coverage**: Works anywhere in the world where OpenStreetMap has data

### Service Types Supported
1. **Main Hospitals**: 4 primary medical facilities (prioritizes named, larger facilities)
2. **Main Police Stations**: 4 primary law enforcement facilities (prioritizes named, larger facilities)
3. **Emergency Services**: Main ambulance stations and emergency response units

### Data Quality
- **Verified Information**: Data from OpenStreetMap community
- **Contact Details**: Phone numbers when available
- **Address Information**: Full addresses for navigation
- **Distance Calculation**: Accurate distance from your location

## Technical Implementation

### OverpassService Class
```typescript
class OverpassAPIService {
  // Fetch nearby services based on coordinates
  async fetchNearbyServices(latitude: number, longitude: number, radiusKm: number)
  
  // Parse Overpass API responses
  private parseOverpassElement(element: any, userLat: number, userLon: number)
  
  // Calculate distances and format data
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number)
}
```

### Overpass Query Structure
The service uses Overpass QL queries to search for main facilities:
- `node["amenity"="hospital"]["name"]` - Named hospital nodes (prioritizes main facilities)
- `way["amenity"="hospital"]["name"]` - Named hospital areas/buildings
- `node["amenity"="police"]["name"]` - Named police station nodes (prioritizes main facilities)
- `way["amenity"="police"]["name"]` - Named police station areas/buildings
- `node["healthcare"="hospital"]["operator"~"government|public"]` - Government/public hospitals
- `node["emergency"="ambulance_station"]["name"]` - Named emergency services

### Data Processing
1. **Coordinate Extraction**: Handles both node and way elements
2. **Tag Parsing**: Extracts name, phone, address, and other details
3. **Distance Calculation**: Uses Haversine formula for accurate distances
4. **Data Filtering**: Removes invalid or incomplete entries
5. **Sorting**: Orders results by distance from user location

## User Interface

### Settings Panel
- **Overpass API Toggle**: Enable/disable live data fetching
- **Search Radius**: Adjustable from 1-30km
- **Status Indicators**: Shows when using live vs static data

### Service Cards
Each service card displays:
- **Name**: Hospital or police station name
- **Distance**: Accurate distance from your location
- **Address**: Full address when available
- **Operator**: Facility operator information
- **Contact**: Phone number or emergency number
- **Actions**: Call, Navigate, and View on Map buttons

### Navigation Features
- **Direct Navigation**: Opens Google Maps with route from your location
- **Map View**: Shows service location on Google Maps
- **Emergency Calling**: Direct phone calls to facilities

## API Endpoints

### Overpass API
- **Base URL**: `https://overpass-api.de/api/interpreter`
- **Method**: POST
- **Timeout**: 30 seconds
- **Rate Limiting**: Respects Overpass API limits

### Query Examples
```overpass
[out:json][timeout:25];
(
  node["amenity"="hospital"](around:5000,16.4537,80.5286);
  way["amenity"="hospital"](around:5000,16.4537,80.5286);
  node["amenity"="police"](around:5000,16.4537,80.5286);
  way["amenity"="police"](around:5000,16.4537,80.5286);
);
out center tags;
```

## Error Handling

### Network Issues
- **Timeout Handling**: 30-second timeout for API calls
- **Fallback System**: Automatically switches to static data if API fails
- **Error Messages**: Clear feedback to users about data source

### Data Validation
- **Coordinate Validation**: Ensures valid latitude/longitude
- **Required Fields**: Validates essential service information
- **Duplicate Removal**: Prevents duplicate entries

## Performance Optimizations

### Caching Strategy
- **Local Storage**: Caches recent searches
- **Request Deduplication**: Prevents duplicate API calls
- **Result Limiting**: Limits to top 4 main services per category

### Search Optimization
- **Radius-Based Search**: Configurable search radius
- **Distance Sorting**: Results ordered by proximity
- **Efficient Parsing**: Optimized data processing

## Usage Examples

### Basic Usage
```typescript
import overpassService from './services/OverpassService';

// Fetch nearby services
const services = await overpassService.fetchNearbyServices(
  16.4537,  // latitude
  80.5286,  // longitude
  5          // radius in km
);

console.log(`Found ${services.hospitals.length} main hospitals`);
console.log(`Found ${services.policeStations.length} main police stations`);
```

### Integration with Components
```typescript
// In NearbyServices component
useEffect(() => {
  if (location && useOverpassAPI) {
    overpassService.fetchNearbyServices(
      location.latitude,
      location.longitude,
      searchRadius
    ).then(({ hospitals, policeStations }) => {
      setNearestHospitals(hospitals);
      setNearestPoliceStations(policeStations);
    });
  }
}, [location, searchRadius, useOverpassAPI]);
```

## Benefits

### For Users
1. **Real-Time Data**: Always up-to-date information
2. **Global Coverage**: Works anywhere in the world
3. **Accurate Distances**: Precise distance calculations
4. **Focused Results**: 4 main services each for quick access
5. **Location-Based**: Results change with your location

### For Developers
1. **Scalable**: Handles any location worldwide
2. **Maintainable**: Clean, modular code structure
3. **Testable**: Comprehensive test coverage
4. **Extensible**: Easy to add new service types
5. **Reliable**: Robust error handling and fallbacks

## Future Enhancements

### Planned Features
- **Caching System**: Offline data storage
- **Advanced Filtering**: Filter by service type, rating, etc.
- **Route Optimization**: Multi-stop navigation
- **Real-Time Updates**: Live service status updates
- **User Reviews**: Community feedback integration

### API Improvements
- **Multiple Providers**: Support for other mapping APIs
- **Enhanced Queries**: More detailed service information
- **Batch Processing**: Efficient bulk data fetching
- **Custom Filters**: User-defined search criteria

## Troubleshooting

### Common Issues
1. **No Results**: Check internet connection and location permissions
2. **Slow Loading**: Reduce search radius or check network
3. **Inaccurate Data**: Report issues to OpenStreetMap community
4. **API Errors**: Service automatically falls back to static data

### Debug Information
- **Console Logs**: Detailed API request/response logging
- **Error Messages**: Clear feedback about issues
- **Status Indicators**: Visual feedback about data source
- **Network Monitoring**: Automatic retry and fallback

## Privacy & Security

### Data Handling
- **No Personal Data**: Only location coordinates are sent
- **Secure Requests**: HTTPS-only API communication
- **Local Processing**: Data processing happens client-side
- **No Tracking**: No user behavior tracking

### Location Privacy
- **Optional Sharing**: Users control location access
- **Temporary Use**: Location only used for service search
- **No Storage**: Location not stored permanently
- **User Control**: Can disable location features

This integration provides a robust, scalable solution for fetching real-time emergency service data based on user location, significantly improving the app's utility and accuracy. 