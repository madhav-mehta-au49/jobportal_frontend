'use client';

import { useEffect, useState } from 'react';
import { logger } from '@/app/lib/logger';

export const useNotificationEffects = () => {
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Request notification permission
  useEffect(() => {
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        setPermissionGranted(true);
      } else if (Notification.permission === 'default') {
        Notification.requestPermission().then((permission) => {
          setPermissionGranted(permission === 'granted');
        });
      }
    }
  }, []);

  // Load sound preference
  useEffect(() => {
    const soundPref = localStorage.getItem('notificationSoundEnabled');
    setSoundEnabled(soundPref === null ? true : soundPref === 'true');
  }, []);

  const toggleSound = () => {
    const newSoundEnabled = !soundEnabled;
    setSoundEnabled(newSoundEnabled);
    localStorage.setItem('notificationSoundEnabled', newSoundEnabled.toString());
  };

  const playNotificationSound = () => {
    if (!soundEnabled) return;
    
    try {
      // Create a simple notification sound using Web Audio API
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
      logger.warn('Could not play notification sound:', error);
    }
  };

  const showBrowserNotification = (title: string, options?: NotificationOptions) => {
    if (!permissionGranted) return;

    try {
      const notification = new Notification(title, {
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        ...options
      });

      // Auto-close after 5 seconds
      setTimeout(() => {
        notification.close();
      }, 5000);

      return notification;
    } catch (error) {
      logger.warn('Could not show browser notification:', error);
    }
  };

  return {
    permissionGranted,
    soundEnabled,
    toggleSound,
    playNotificationSound,
    showBrowserNotification
  };
};
