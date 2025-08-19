import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PermissionManager from './PermissionManager';

// Mock Capacitor Geolocation
jest.mock('@capacitor/geolocation', () => ({
  Geolocation: {
    checkPermissions: jest.fn(),
    requestPermissions: jest.fn()
  }
}));

// Mock Notification API
Object.defineProperty(window, 'Notification', {
  value: {
    permission: 'default',
    requestPermission: jest.fn()
  },
  writable: true
});

describe('PermissionManager', () => {
  const mockOnClose = jest.fn();
  const mockOnPermissionsGranted = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders permission manager with correct title', () => {
    render(
      <PermissionManager 
        onClose={mockOnClose}
        onPermissionsGranted={mockOnPermissionsGranted}
      />
    );

    expect(screen.getByText('Permission Manager')).toBeInTheDocument();
    expect(screen.getByText('Location Access')).toBeInTheDocument();
    expect(screen.getByText('Notifications')).toBeInTheDocument();
  });

  it('shows grant all permissions button when permissions are not granted', () => {
    render(
      <PermissionManager 
        onClose={mockOnClose}
        onPermissionsGranted={mockOnPermissionsGranted}
      />
    );

    expect(screen.getByText('Grant All Permissions')).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', () => {
    render(
      <PermissionManager 
        onClose={mockOnClose}
        onPermissionsGranted={mockOnPermissionsGranted}
      />
    );

    const closeButton = screen.getByRole('button', { name: /close/i });
    fireEvent.click(closeButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('shows progress indicator when requesting permissions', async () => {
    const { Geolocation } = require('@capacitor/geolocation');
    Geolocation.requestPermissions.mockResolvedValue({ location: 'granted' });
    
    Object.defineProperty(window, 'Notification', {
      value: {
        permission: 'default',
        requestPermission: jest.fn().mockResolvedValue('granted')
      },
      writable: true
    });

    render(
      <PermissionManager 
        onClose={mockOnClose}
        onPermissionsGranted={mockOnPermissionsGranted}
      />
    );

    const grantButton = screen.getByText('Grant All Permissions');
    fireEvent.click(grantButton);

    await waitFor(() => {
      expect(screen.getByText('Requesting permissions...')).toBeInTheDocument();
    });
  });
}); 