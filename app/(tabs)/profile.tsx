import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Switch,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { 
  User, 
  Settings, 
  Moon, 
  Sun, 
  Bell, 
  Share, 
  Heart, 
  MessageCircle,
  ChevronRight,
  LogOut,
  Info
} from 'lucide-react-native';
import { useNewsStore } from '../../store/newsStore';
import { router } from 'expo-router';

export default function ProfileScreen() {
  const systemColorScheme = useColorScheme();
  const {
    darkMode,
    toggleDarkMode,
    bookmarkedPosts,
    user,
    readPosts,
    currentTheme,
    isAuthenticated,
    setUser,
    signOut,
  } = useNewsStore();

  // Defensive checks for selectors
  const getReadingTimeSelector = useNewsStore(state => state.getReadingTime);
  const getStreakSelector = useNewsStore(state => state.getStreak);

  const readingTime = typeof getReadingTimeSelector === 'function' ? getReadingTimeSelector() : 0;
  const streak = typeof getStreakSelector === 'function' ? getStreakSelector() : 0;

  const isDark = darkMode !== undefined ? darkMode : systemColorScheme === 'dark';

  // Defensive check for readPosts and bookmarkedPosts
  const safeReadPosts = Array.isArray(readPosts) ? readPosts : [];
  const safeBookmarkedPosts = Array.isArray(bookmarkedPosts) ? bookmarkedPosts : [];

  const articlesRead = safeReadPosts.length;
  const bookmarksCount = safeBookmarkedPosts.length;

  const hasStats = (articlesRead > 0 || bookmarksCount > 0 || readingTime > 0 || streak > 0);

  const menuItems = [
    {
      title: 'Notifications',
      subtitle: 'Manage your alerts',
      icon: Bell,
      onPress: () => {},
    },
    {
      title: 'Share App',
      subtitle: 'Tell your friends',
      icon: Share,
      onPress: () => {},
    },
    {
      title: 'Rate Us',
      subtitle: 'Show us some love',
      icon: Heart,
      onPress: () => {},
    },
    {
      title: 'Feedback',
      subtitle: 'Help us improve',
      icon: MessageCircle,
      onPress: () => {},
    },
    {
      title: 'About',
      subtitle: 'App info and terms',
      icon: Info,
      onPress: () => {},
    },
  ];

  const handleSignOut = () => {
    signOut();
  };

  // Show sign in prompt if not authenticated
  if (!isAuthenticated || !user) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#111827' : '#F9FAFB' }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        
        <View style={styles.signInPrompt}>
          <View style={[styles.avatar, { backgroundColor: isDark ? '#374151' : '#F3F4F6' }]}>
            <User size={48} color={isDark ? '#FFFFFF' : '#6B7280'} />
          </View>
          <Text style={[styles.promptTitle, { color: isDark ? '#FFFFFF' : '#111827' }]}>
            Welcome to ThePodiumMedia
          </Text>
          <Text style={[styles.promptSubtitle, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
            Sign in to see your profile and personalize your experience
          </Text>
          <TouchableOpacity
            style={styles.signInButton}
            onPress={() => router.push('/auth')}
          >
            <Text style={styles.signInButtonText}>Sign In</Text>
          </TouchableOpacity>
          
          {/* Dark Mode Toggle for non-authenticated users */}
          <View style={styles.guestSettings}>
            <View style={[styles.settingItem, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }]}>
              <View style={styles.settingIcon}>
                {isDark ? (
                  <Moon size={20} color="#F97316" />
                ) : (
                  <Sun size={20} color="#F59E0B" />
                )}
              </View>
              <View style={styles.settingContent}>
                <Text style={[styles.settingTitle, { color: isDark ? '#FFFFFF' : '#111827' }]}>
                  Dark Mode
                </Text>
                <Text style={[styles.settingSubtitle, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                  {isDark ? 'Dark theme enabled' : 'Light theme enabled'}
                </Text>
              </View>
              <Switch
                value={isDark}
                onValueChange={toggleDarkMode}
                trackColor={{ false: '#E5E7EB', true: '#1E40AF' }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#111827' : '#F9FAFB' }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      
      {/* Header */}
      <View style={[styles.header, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }]}>
        <View style={styles.headerContent}>
          <View style={[styles.avatar, { backgroundColor: isDark ? '#374151' : '#F3F4F6' }]}>
            <User size={32} color={isDark ? '#FFFFFF' : '#6B7280'} />
          </View>
          <View style={styles.userInfo}>
            <Text style={[styles.userName, { color: isDark ? '#FFFFFF' : '#111827' }]}>
              {user?.displayName || 'Welcome!'}
            </Text>
            <Text style={[styles.userEmail, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              {user?.email || 'user@example.com'}
            </Text>
          </View>
          <TouchableOpacity style={styles.settingsButton}>
            <Settings size={24} color={isDark ? '#FFFFFF' : '#6B7280'} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        {/* Stats Section */}
        {hasStats && (
          <View style={styles.statsSection}>
            <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#111827' }]}>
              Your Reading Stats
            </Text>
            <View style={styles.statsGrid}>
              {articlesRead > 0 && (
                <View style={[styles.statCard, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }]}>
                  <Text style={styles.statIcon}>📖</Text>
                  <Text style={[styles.statValue, { color: '#1E40AF' }]}>{articlesRead}</Text>
                  <Text style={[styles.statLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>Articles Read</Text>
                </View>
              )}
              {bookmarkedPosts.length > 0 && (
                <View style={[styles.statCard, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }]}>
                  <Text style={styles.statIcon}>🔖</Text>
                  <Text style={[styles.statValue, { color: '#F97316' }]}>{bookmarkedPosts.length}</Text>
                  <Text style={[styles.statLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>Bookmarks</Text>
                </View>
              )}
              {readingTime > 0 && (
                <View style={[styles.statCard, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }]}>
                  <Text style={styles.statIcon}>⏱️</Text>
                  <Text style={[styles.statValue, { color: '#10B981' }]}>{readingTime}h</Text>
                  <Text style={[styles.statLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>Reading Time</Text>
                </View>
              )}
              {streak > 0 && (
                <View style={[styles.statCard, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }]}>
                  <Text style={styles.statIcon}>🔥</Text>
                  <Text style={[styles.statValue, { color: '#EF4444' }]}>{streak} days</Text>
                  <Text style={[styles.statLabel, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>Streak</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Settings Section */}
        <View style={styles.settingsSection}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#111827' }]}>
            Preferences
          </Text>
          {/* Dark Mode Toggle */}
          <View style={[styles.settingItem, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }]}>
            <View style={styles.settingIcon}>
              {isDark ? (
                <Moon size={20} color="#F97316" />
              ) : (
                <Sun size={20} color="#F59E0B" />
              )}
            </View>
            <View style={styles.settingContent}>
              <Text style={[styles.settingTitle, { color: isDark ? '#FFFFFF' : '#111827' }]}>
                Dark Mode
              </Text>
              <Text style={[styles.settingSubtitle, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                {isDark ? 'Dark theme enabled' : 'Light theme enabled'}
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleDarkMode}
              trackColor={{ false: '#E5E7EB', true: '#1E40AF' }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Menu Section */}
        <View style={styles.menuSection}>
          <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#111827' }]}>
            More Options
          </Text>
          <View style={[styles.menuContainer, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }]}>
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.menuItem,
                  index < menuItems.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: isDark ? '#374151' : '#E5E7EB',
                  },
                ]}
                onPress={item.onPress}
              >
                <View style={styles.menuIcon}>
                  <item.icon size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                </View>
                <View style={styles.menuContent}>
                  <Text style={[styles.menuTitle, { color: isDark ? '#FFFFFF' : '#111827' }]}>
                    {item.title}
                  </Text>
                  <Text style={[styles.menuSubtitle, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                    {item.subtitle}
                  </Text>
                </View>
                <ChevronRight size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Logout Section */}
        <View style={styles.logoutSection}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleSignOut}>
            <LogOut size={20} color="#EF4444" />
            <Text style={styles.logoutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>

        {/* App Info */}
        <View style={styles.appInfo}>
          <Text style={[styles.appVersion, { color: isDark ? '#6B7280' : '#9CA3AF' }]}>
            ThePodiumMedia v1.0.0
          </Text>
          <Text style={[styles.appCopyright, { color: isDark ? '#6B7280' : '#9CA3AF' }]}>
            © 2024 The Podium Media. All rights reserved.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  signInPrompt: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  promptTitle: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
    marginTop: 20,
  },
  promptSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 32,
  },
  signInButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 32,
  },
  signInButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  guestSettings: {
    width: '100%',
    paddingHorizontal: 20,
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  userInfo: {
    flex: 1,
    marginLeft: 16,
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#6B7280',
  },
  settingsButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  statsSection: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  settingsSection: {
    paddingHorizontal: 20,
    paddingTop: 32,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  menuSection: {
    paddingHorizontal: 20,
    paddingTop: 32,
  },
  menuContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuContent: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  menuSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  logoutSection: {
    paddingHorizontal: 20,
    paddingTop: 32,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    paddingVertical: 16,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#EF4444',
    marginLeft: 8,
  },
  appInfo: {
    paddingHorizontal: 20,
    paddingTop: 32,
    paddingBottom: 20,
    alignItems: 'center',
  },
  appVersion: {
    fontSize: 14,
    color: '#9CA3AF',
    marginBottom: 4,
  },
  appCopyright: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});