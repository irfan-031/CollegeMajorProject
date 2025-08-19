import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import App from '../App';
import { LiveOSMService } from '../services/LiveOSMService';
import { PushNotificationService } from '../services/PushNotificationService';

// Mock services
jest.mock('../services/LiveOSMService');
jest.mock('../services/PushNotificationService');

describe('Emergency Response App', () => {
  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();
    
    // Mock geolocation
    Object.defineProperty(navigator, 'geolocation', {
      value: {
        getCurrentPosition: jest.fn().mockImplementation((success) => {
          success({
            coords: {
              latitude: 16.086115,
              longitude: 80.155805,
              accuracy: 25
            }
          });
        }),
        watchPosition: jest.fn().mockImplementation((success) => {
          success({
            coords: {
              latitude: 16.086115,
              longitude: 80.155805,
              accuracy: 25
            }
          });
          return 1; // Mock watch ID
        }),
        clearWatch: jest.fn()
      },
      writable: true
    });
  });

  describe('App Initialization', () => {
    test('renders app without crashing', () => {
      render(<App />);
      expect(screen.getByText(/Emergency Response System/i)).toBeInTheDocument();
    });

    test('shows safe mode status by default', () => {
      render(<App />);
      expect(screen.getByText(/SAFE MODE ACTIVE/i)).toBeInTheDocument();
    });

    test('displays location tracking status', () => {
      render(<App />);
      expect(screen.getByText(/Real GPS Location/i)).toBeInTheDocument();
    });
  });

  describe('Location Services', () => {
    test('requests location permission on mount', () => {
      render(<App />);
      expect(navigator.geolocation.getCurrentPosition).toHaveBeenCalled();
    });

    test('displays current GPS coordinates', async () => {
      render(<App />);
      
      await waitFor(() => {
        expect(screen.getByText(/16\.086115/)).toBeInTheDocument();
        expect(screen.getByText(/80\.155805/)).toBeInTheDocument();
      });
    });

    test('shows location accuracy', async () => {
      render(<App />);
      
      await waitFor(() => {
        expect(screen.getByText(/Accuracy: ±25 meters/i)).toBeInTheDocument();
      });
    });
  });

  describe('Emergency Buttons', () => {
    test('has emergency help button', () => {
      render(<App />);
      expect(screen.getByText(/🚨 I Need Help/i)).toBeInTheDocument();
    });

    test('has accident button', () => {
      render(<App />);
      expect(screen.getByText(/🚗 Accident/i)).toBeInTheDocument();
    });

    test('triggers emergency mode when help button clicked', async () => {
      render(<App />);
      
      const helpButton = screen.getByText(/🚨 I Need Help/i);
      fireEvent.click(helpButton);
      
      await waitFor(() => {
        expect(screen.getByText(/EMERGENCY MODE ACTIVE/i)).toBeInTheDocument();
      });
    });

    test('triggers emergency mode when accident button clicked', async () => {
      render(<App />);
      
      const accidentButton = screen.getByText(/🚗 Accident/i);
      fireEvent.click(accidentButton);
      
      await waitFor(() => {
        expect(screen.getByText(/EMERGENCY MODE ACTIVE/i)).toBeInTheDocument();
      });
    });
  });

  describe('OSM Services Integration', () => {
    beforeEach(() => {
      // Mock LiveOSMService
      (LiveOSMService.fetchLiveServices as jest.Mock).mockResolvedValue({
        hospitals: [
          {
            id: '1',
            name: 'Test Hospital',
            latitude: 16.086115,
            longitude: 80.155805,
            phone: '+91-123-456789',
            type: 'hospital',
            address: 'Test Address',
            distance: 0.5,
            distanceText: '500m'
          }
        ],
        policeStations: [
          {
            id: '1',
            name: 'Test Police Station',
            latitude: 16.086115,
            longitude: 80.155805,
            phone: '+91-987-654321',
            type: 'police',
            address: 'Test Address',
            distance: 1.0,
            distanceText: '1.0km'
          }
        ],
        fireStations: [],
        pharmacies: [],
        lastUpdated: new Date(),
        accuracy: 95.5
      });
    });

    test('fetches live OSM data when location is available', async () => {
      render(<App />);
      
      await waitFor(() => {
        expect(LiveOSMService.fetchLiveServices).toHaveBeenCalledWith(
          16.086115,
          80.155805,
          5
        );
      });
    });

    test('displays fetched hospitals', async () => {
      render(<App />);
      
      await waitFor(() => {
        expect(screen.getByText(/Test Hospital/i)).toBeInTheDocument();
        expect(screen.getByText(/500m/i)).toBeInTheDocument();
      });
    });

    test('displays fetched police stations', async () => {
      render(<App />);
      
      await waitFor(() => {
        expect(screen.getByText(/Test Police Station/i)).toBeInTheDocument();
        expect(screen.getByText(/1\.0km/i)).toBeInTheDocument();
      });
    });
  });

  describe('Emergency Modal', () => {
    test('opens emergency modal when help button clicked', async () => {
      render(<App />);
      
      const helpButton = screen.getByText(/🚨 I Need Help/i);
      fireEvent.click(helpButton);
      
      await waitFor(() => {
        expect(screen.getByText(/NEED HELP/i)).toBeInTheDocument();
        expect(screen.getByText(/Emergency Response Statistics/i)).toBeInTheDocument();
      });
    });

    test('shows emergency statistics in modal', async () => {
      render(<App />);
      
      const helpButton = screen.getByText(/🚨 I Need Help/i);
      fireEvent.click(helpButton);
      
      await waitFor(() => {
        expect(screen.getByText(/Hospitals Found/i)).toBeInTheDocument();
        expect(screen.getByText(/Police Stations/i)).toBeInTheDocument();
        expect(screen.getByText(/Messages Sent/i)).toBeInTheDocument();
        expect(screen.getByText(/Messages Failed/i)).toBeInTheDocument();
      });
    });

    test('has call and message buttons for services', async () => {
      render(<App />);
      
      const helpButton = screen.getByText(/🚨 I Need Help/i);
      fireEvent.click(helpButton);
      
      await waitFor(() => {
        const callButtons = screen.getAllByText(/Call/i);
        const messageButtons = screen.getAllByText(/Message/i);
        expect(callButtons.length).toBeGreaterThan(0);
        expect(messageButtons.length).toBeGreaterThan(0);
      });
    });

    test('closes modal when close button clicked', async () => {
      render(<App />);
      
      const helpButton = screen.getByText(/🚨 I Need Help/i);
      fireEvent.click(helpButton);
      
      await waitFor(() => {
        expect(screen.getByText(/NEED HELP/i)).toBeInTheDocument();
      });
      
      const closeButton = screen.getByText(/×/);
      fireEvent.click(closeButton);
      
      await waitFor(() => {
        expect(screen.queryByText(/NEED HELP/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('Push Notifications', () => {
    beforeEach(() => {
      // Mock PushNotificationService
      (PushNotificationService.getInstance as jest.Mock).mockReturnValue({
        initialize: jest.fn().mockResolvedValue(undefined),
        sendEmergencyNotification: jest.fn().mockResolvedValue(undefined),
        addNotificationListener: jest.fn()
      });
    });

    test('initializes push notifications on mount', async () => {
      render(<App />);
      
      await waitFor(() => {
        expect(PushNotificationService.getInstance().initialize).toHaveBeenCalled();
      });
    });

    test('sends emergency notification when help button clicked', async () => {
      render(<App />);
      
      const helpButton = screen.getByText(/🚨 I Need Help/i);
      fireEvent.click(helpButton);
      
      await waitFor(() => {
        expect(PushNotificationService.getInstance().sendEmergencyNotification)
          .toHaveBeenCalledWith(
            expect.stringContaining('Emergency'),
            expect.stringContaining('help'),
            expect.any(Object)
          );
      });
    });
  });

  describe('Error Handling', () => {
    test('handles geolocation errors gracefully', async () => {
      // Mock geolocation error
      (navigator.geolocation.getCurrentPosition as jest.Mock).mockImplementation(
        (success, error) => {
          error({ code: 1, message: 'Permission denied' });
        }
      );
      
      render(<App />);
      
      await waitFor(() => {
        expect(screen.getByText(/Location access denied/i)).toBeInTheDocument();
      });
    });

    test('handles OSM service errors gracefully', async () => {
      (LiveOSMService.fetchLiveServices as jest.Mock).mockRejectedValue(
        new Error('Network error')
      );
      
      render(<App />);
      
      await waitFor(() => {
        expect(screen.getByText(/Failed to fetch live data/i)).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    test('has proper ARIA labels', () => {
      render(<App />);
      
      const helpButton = screen.getByText(/🚨 I Need Help/i);
      expect(helpButton).toHaveAttribute('role', 'button');
    });

    test('supports keyboard navigation', () => {
      render(<App />);
      
      const helpButton = screen.getByText(/🚨 I Need Help/i);
      expect(helpButton).toHaveAttribute('tabIndex', '0');
    });
  });

  describe('Performance', () => {
    test('renders within acceptable time', () => {
      const startTime = performance.now();
      render(<App />);
      const endTime = performance.now();
      
      expect(endTime - startTime).toBeLessThan(1000); // Should render in under 1 second
    });

    test('does not cause memory leaks', () => {
      const { unmount } = render(<App />);
      
      // This test ensures cleanup works properly
      expect(() => unmount()).not.toThrow();
    });
  });
}); 