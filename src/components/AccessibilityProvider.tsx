import React, { createContext, useContext, useState, useEffect } from 'react';

interface AccessibilityState {
  // Visual Accessibility
  highContrast: boolean;
  largeText: boolean;
  reducedMotion: boolean;
  
  // Audio Accessibility
  screenReader: boolean;
  voiceCommands: boolean;
  audioDescriptions: boolean;
  
  // Navigation Accessibility
  keyboardNavigation: boolean;
  focusIndicators: boolean;
  
  // Cognitive Accessibility
  simplifiedUI: boolean;
  clearLanguage: boolean;
  
  // Actions
  toggleHighContrast: () => void;
  toggleLargeText: () => void;
  toggleReducedMotion: () => void;
  toggleScreenReader: () => void;
  toggleVoiceCommands: () => void;
  toggleAudioDescriptions: () => void;
  toggleKeyboardNavigation: () => void;
  toggleFocusIndicators: () => void;
  toggleSimplifiedUI: () => void;
  toggleClearLanguage: () => void;
  resetToDefaults: () => void;
}

const AccessibilityContext = createContext<AccessibilityState | undefined>(undefined);

export const useAccessibility = () => {
  const context = useContext(AccessibilityContext);
  if (!context) {
    throw new Error('useAccessibility must be used within AccessibilityProvider');
  }
  return context;
};

interface AccessibilityProviderProps {
  children: React.ReactNode;
}

export const AccessibilityProvider: React.FC<AccessibilityProviderProps> = ({ children }) => {
  const [highContrast, setHighContrast] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [screenReader, setScreenReader] = useState(false);
  const [voiceCommands, setVoiceCommands] = useState(false);
  const [audioDescriptions, setAudioDescriptions] = useState(false);
  const [keyboardNavigation, setKeyboardNavigation] = useState(true);
  const [focusIndicators, setFocusIndicators] = useState(true);
  const [simplifiedUI, setSimplifiedUI] = useState(false);
  const [clearLanguage, setClearLanguage] = useState(false);

  // Load settings from localStorage
  useEffect(() => {
    const savedSettings = localStorage.getItem('accessibility-settings');
    if (savedSettings) {
      const settings = JSON.parse(savedSettings);
      setHighContrast(settings.highContrast || false);
      setLargeText(settings.largeText || false);
      setReducedMotion(settings.reducedMotion || false);
      setScreenReader(settings.screenReader || false);
      setVoiceCommands(settings.voiceCommands || false);
      setAudioDescriptions(settings.audioDescriptions || false);
      setKeyboardNavigation(settings.keyboardNavigation !== false);
      setFocusIndicators(settings.focusIndicators !== false);
      setSimplifiedUI(settings.simplifiedUI || false);
      setClearLanguage(settings.clearLanguage || false);
    }
  }, []);

  // Save settings to localStorage
  useEffect(() => {
    const settings = {
      highContrast,
      largeText,
      reducedMotion,
      screenReader,
      voiceCommands,
      audioDescriptions,
      keyboardNavigation,
      focusIndicators,
      simplifiedUI,
      clearLanguage
    };
    localStorage.setItem('accessibility-settings', JSON.stringify(settings));
  }, [
    highContrast, largeText, reducedMotion, screenReader, voiceCommands,
    audioDescriptions, keyboardNavigation, focusIndicators, simplifiedUI, clearLanguage
  ]);

  // Apply accessibility styles
  useEffect(() => {
    const root = document.documentElement;
    
    // High contrast
    if (highContrast) {
      root.style.setProperty('--bg-primary', '#000000');
      root.style.setProperty('--text-primary', '#FFFFFF');
      root.style.setProperty('--accent-color', '#FFFF00');
    } else {
      root.style.removeProperty('--bg-primary');
      root.style.removeProperty('--text-primary');
      root.style.removeProperty('--accent-color');
    }

    // Large text
    if (largeText) {
      root.style.setProperty('--font-size-base', '18px');
      root.style.setProperty('--font-size-lg', '24px');
      root.style.setProperty('--font-size-xl', '32px');
    } else {
      root.style.removeProperty('--font-size-base');
      root.style.removeProperty('--font-size-lg');
      root.style.removeProperty('--font-size-xl');
    }

    // Reduced motion
    if (reducedMotion) {
      root.style.setProperty('--transition-duration', '0s');
    } else {
      root.style.removeProperty('--transition-duration');
    }

    // Focus indicators
    if (focusIndicators) {
      root.style.setProperty('--focus-outline', '3px solid #FFFF00');
    } else {
      root.style.removeProperty('--focus-outline');
    }
  }, [highContrast, largeText, reducedMotion, focusIndicators]);

  // Voice commands setup
  useEffect(() => {
    if (!voiceCommands) return;

    const handleVoiceCommand = (event: SpeechRecognitionEvent) => {
      const command = event.results[0][0].transcript.toLowerCase();
      
      if (command.includes('emergency') || command.includes('help')) {
        // Trigger emergency mode
        window.dispatchEvent(new CustomEvent('voice-emergency'));
      } else if (command.includes('safe') || command.includes('okay')) {
        // Clear emergency mode
        window.dispatchEvent(new CustomEvent('voice-safe'));
      } else if (command.includes('location')) {
        // Get current location
        window.dispatchEvent(new CustomEvent('voice-location'));
      }
    };

    if ('webkitSpeechRecognition' in window) {
      const recognition = new (window as any).webkitSpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.onresult = handleVoiceCommand;
      recognition.start();

      return () => {
        recognition.stop();
      };
    }
  }, [voiceCommands]);

  // Screen reader announcements
  useEffect(() => {
    if (!screenReader) return;

    const announce = (message: string) => {
      const announcement = document.createElement('div');
      announcement.setAttribute('aria-live', 'polite');
      announcement.setAttribute('aria-atomic', 'true');
      announcement.style.position = 'absolute';
      announcement.style.left = '-10000px';
      announcement.style.width = '1px';
      announcement.style.height = '1px';
      announcement.style.overflow = 'hidden';
      announcement.textContent = message;
      
      document.body.appendChild(announcement);
      
      setTimeout(() => {
        document.body.removeChild(announcement);
      }, 1000);
    };

    // Listen for accessibility events
    const handleAccessibilityEvent = (event: CustomEvent) => {
      announce(event.detail.message);
    };

    window.addEventListener('accessibility-announce', handleAccessibilityEvent as EventListener);
    
    return () => {
      window.removeEventListener('accessibility-announce', handleAccessibilityEvent as EventListener);
    };
  }, [screenReader]);

  const value: AccessibilityState = {
    highContrast,
    largeText,
    reducedMotion,
    screenReader,
    voiceCommands,
    audioDescriptions,
    keyboardNavigation,
    focusIndicators,
    simplifiedUI,
    clearLanguage,
    
    toggleHighContrast: () => setHighContrast(!highContrast),
    toggleLargeText: () => setLargeText(!largeText),
    toggleReducedMotion: () => setReducedMotion(!reducedMotion),
    toggleScreenReader: () => setScreenReader(!screenReader),
    toggleVoiceCommands: () => setVoiceCommands(!voiceCommands),
    toggleAudioDescriptions: () => setAudioDescriptions(!audioDescriptions),
    toggleKeyboardNavigation: () => setKeyboardNavigation(!keyboardNavigation),
    toggleFocusIndicators: () => setFocusIndicators(!focusIndicators),
    toggleSimplifiedUI: () => setSimplifiedUI(!simplifiedUI),
    toggleClearLanguage: () => setClearLanguage(!clearLanguage),
    resetToDefaults: () => {
      setHighContrast(false);
      setLargeText(false);
      setReducedMotion(false);
      setScreenReader(false);
      setVoiceCommands(false);
      setAudioDescriptions(false);
      setKeyboardNavigation(true);
      setFocusIndicators(true);
      setSimplifiedUI(false);
      setClearLanguage(false);
    }
  };

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
    </AccessibilityContext.Provider>
  );
}; 