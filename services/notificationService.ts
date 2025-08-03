import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface NotificationSettings {
  enabled: boolean;
  breakingNews: boolean;
  dailyDigest: boolean;
  categoryUpdates: boolean;
  personalizedAlerts: boolean;
  quietHours: {
    enabled: boolean;
    start: string; // HH:MM format
    end: string; // HH:MM format
  };
}

class NotificationService {
  private expoPushToken: string | null = null;
  private settings: NotificationSettings = {
    enabled: true,
    breakingNews: true,
    dailyDigest: true,
    categoryUpdates: false,
    personalizedAlerts: true,
    quietHours: {
      enabled: false,
      start: '22:00',
      end: '08:00',
    },
  };

  async initialize(): Promise<void> {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });

    await this.loadSettings();

    if (this.settings.enabled) {
      await this.registerForPushNotifications();
    }
  }

  async registerForPushNotifications(): Promise<string | null> {
    if (!Device.isDevice) {
      console.log('Must use physical device for Push Notifications');
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Failed to get push token for push notification!');
      return null;
    }

    try {
      const token = await Notifications.getExpoPushTokenAsync({
        projectId: 'your-project-id', // TODO: Replace with your actual Expo project ID
      });

      this.expoPushToken = token.data;
      console.log('Push token:', token.data);

      await AsyncStorage.setItem('expoPushToken', token.data);

      return token.data;
    } catch (error) {
      console.error('Error getting push token:', error);
      return null;
    }
  }

  async scheduleBreakingNewsAlert(title: string, body: string, data?: any): Promise<void> {
    if (!this.settings.enabled || !this.settings.breakingNews) return;
    if (this.isInQuietHours()) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🚨 Breaking News',
        body: title,
        data: { type: 'breaking_news', ...data },
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.HIGH,
      },
      trigger: null,
    });
  }

  async scheduleDailyDigest(articles: any[]): Promise<void> {
    if (!this.settings.enabled || !this.settings.dailyDigest) return;

    const topStories = articles.slice(0, 3);
    const body = `${topStories.length} top stories today: ${topStories.map(a => a.title.rendered.substring(0, 50)).join(', ')}...`;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '📰 Your Daily News Digest',
        body,
        data: { type: 'daily_digest', articles: topStories },
      },
      trigger: {
        hour: 8,
        minute: 0,
        repeats: true,
      },
    });
  }

  async schedulePersonalizedAlert(article: any, reason: string): Promise<void> {
    if (!this.settings.enabled || !this.settings.personalizedAlerts) return;
    if (this.isInQuietHours()) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '✨ Recommended for You',
        body: `${reason}: ${article.title.rendered.substring(0, 100)}...`,
        data: { type: 'personalized', article, reason },
      },
      trigger: null,
    });
  }

  async scheduleCategoryUpdate(category: string, count: number): Promise<void> {
    if (!this.settings.enabled || !this.settings.categoryUpdates) return;
    if (this.isInQuietHours()) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: `📂 ${category} Updates`,
        body: `${count} new articles in ${category}`,
        data: { type: 'category_update', category, count },
      },
      trigger: null,
    });
  }

  async scheduleReadingReminder(articles: any[]): Promise<void> {
    if (!this.settings.enabled) return;

    const unreadCount = articles.length;
    if (unreadCount === 0) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '📖 Reading Reminder',
        body: `You have ${unreadCount} saved articles waiting to be read`,
        data: { type: 'reading_reminder', count: unreadCount },
      },
      trigger: {
        seconds: 3600,
      },
    });
  }

  private isInQuietHours(): boolean {
    if (!this.settings.quietHours.enabled) return false;

    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    const start = this.settings.quietHours.start;
    const end = this.settings.quietHours.end;

    if (start > end) {
      return currentTime >= start || currentTime <= end;
    } else {
      return currentTime >= start && currentTime <= end;
    }
  }

  async updateSettings(newSettings: Partial<NotificationSettings>): Promise<void> {
    this.settings = { ...this.settings, ...newSettings };
    await AsyncStorage.setItem('notificationSettings', JSON.stringify(this.settings));

    if (newSettings.enabled && !this.expoPushToken) {
      await this.registerForPushNotifications();
    }
  }

  async loadSettings(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem('notificationSettings');
      if (stored) {
        this.settings = { ...this.settings, ...JSON.parse(stored) };
      }
    } catch (error) {
      console.error('Error loading notification settings:', error);
    }
  }

  getSettings(): NotificationSettings {
    return this.settings;
  }

  async clearAllNotifications(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }

  async clearNotificationsByType(type: string): Promise<void> {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const toCancel = scheduled.filter(n => n.content.data?.type === type);

    for (const notification of toCancel) {
      await Notifications.cancelScheduledNotificationAsync(notification.identifier);
    }
  }

  async getBadgeCount(): Promise<number> {
    return await Notifications.getBadgeCountAsync();
  }

  async setBadgeCount(count: number): Promise<void> {
    await Notifications.setBadgeCountAsync(count);
  }

  async clearBadge(): Promise<void> {
    await Notifications.setBadgeCountAsync(0);
  }

  // Handle notification responses
  addNotificationResponseListener(
    listener: (response: Notifications.NotificationResponse) => void
  ): Notifications.Subscription {
    return Notifications.addNotificationResponseReceivedListener(listener);
  }

  addNotificationReceivedListener(
    listener: (notification: Notifications.Notification) => void
  ): Notifications.Subscription {
    return Notifications.addNotificationReceivedListener(listener);
  }

  // Server integration methods (for backend to send notifications)
  async sendToServer(endpoint: string, data: any): Promise<void> {
    if (!this.expoPushToken) return;

    try {
      await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: this.expoPushToken,
          ...data,
        }),
      });
    } catch (error) {
      console.error('Error sending to server:', error);
    }
  }

  async registerTokenWithServer(serverEndpoint: string, userId?: string): Promise<void> {
    if (!this.expoPushToken) return;

    await this.sendToServer(serverEndpoint, {
      action: 'register',
      userId,
      platform: Platform.OS,
      settings: this.settings,
    });
  }

  async unregisterTokenFromServer(serverEndpoint: string): Promise<void> {
    if (!this.expoPushToken) return;

    await this.sendToServer(serverEndpoint, {
      action: 'unregister',
    });
  }
}

export const notificationService = new NotificationService();