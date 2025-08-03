import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WordPressPost, WordPressCategory } from '../types/wordpress';
import { ArticleSummary } from '../services/aiService';
import { PlaybackState } from '../services/ttsService';

export interface UserPreferences {
  interests: string[];
  preferredLanguage: string;
  notificationsEnabled: boolean;
  autoPlayTTS: boolean;
  darkModePreference: 'auto' | 'light' | 'dark';
  readingSpeed: number;
  fontSize: 'small' | 'medium' | 'large';
}

export interface User {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  preferences: UserPreferences;
  createdAt: string;
}

interface NewsState {
  // Posts
  posts: WordPressPost[];
  featuredPosts: WordPressPost[];
  categoryPosts: { [categoryId: number]: WordPressPost[] };
  personalizedFeed: WordPressPost[];
  
  // Categories
  categories: WordPressCategory[];
  
  // Search
  searchResults: WordPressPost[];
  searchQuery: string;
  
  // Bookmarks & Engagement
  bookmarkedPosts: WordPressPost[];
  likedPosts: Set<number>;
  readPosts: Set<number>;
  readProgress: { [postId: number]: number };
  
  // AI & Summaries
  summaries: { [postId: number]: ArticleSummary };
  loadingSummary: Set<number>;
  
  // TTS State
  ttsPlayback: PlaybackState | null;
  ttsSettings: {
    rate: number;
    pitch: number;
    language: string;
    voice?: string;
  };
  
  // User & Authentication
  user: User | null;
  isAuthenticated: boolean;
  onboardingCompleted: boolean;
  
  // UI State
  loading: boolean;
  refreshing: boolean;
  darkMode: boolean;
  currentTheme: 'light' | 'dark';
  
  // Actions - Posts
  setPosts: (posts: WordPressPost[]) => void;
  setFeaturedPosts: (posts: WordPressPost[]) => void;
  setCategoryPosts: (categoryId: number, posts: WordPressPost[]) => void;
  setPersonalizedFeed: (posts: WordPressPost[]) => void;
  setCategories: (categories: WordPressCategory[]) => void;
  setSearchResults: (posts: WordPressPost[]) => void;
  setSearchQuery: (query: string) => void;
  setLoading: (loading: boolean) => void;
  setRefreshing: (refreshing: boolean) => void;
  
  // Actions - Theme
  toggleDarkMode: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
  updateThemeFromSystem: (systemTheme: 'light' | 'dark') => void;
  
  // Actions - Bookmarks
  addBookmark: (post: WordPressPost) => void;
  removeBookmark: (postId: number) => void;
  isBookmarked: (postId: number) => boolean;
  
  // Actions - Likes
  toggleLike: (postId: number) => void;
  isLiked: (postId: number) => boolean;
  getLikeCount: (postId: number) => number;
  
  // Actions - Read Tracking
  markAsRead: (postId: number) => void;
  updateReadProgress: (postId: number, progress: number) => void;
  isRead: (postId: number) => boolean;
  getReadProgress: (postId: number) => number;
  
  // Actions - Summaries
  setSummary: (postId: number, summary: ArticleSummary) => void;
  getSummary: (postId: number) => ArticleSummary | null;
  setLoadingSummary: (postId: number, loading: boolean) => void;
  isLoadingSummary: (postId: number) => boolean;
  
  // Actions - TTS
  setTTSPlayback: (playback: PlaybackState | null) => void;
  updateTTSSettings: (settings: Partial<typeof this.ttsSettings>) => void;
  
  // Actions - User & Auth
  setUser: (user: User | null) => void;
  updateUserPreferences: (preferences: Partial<UserPreferences>) => void;
  setOnboardingCompleted: (completed: boolean) => void;
  
  // Actions - Persistence
  loadPersistedData: () => Promise<void>;
  saveUserData: () => Promise<void>;

  // Reading time: assume average 3 minutes per article
  getReadingTime: () => number; // in minutes

  // Streak: count consecutive days with at least one article read
  getStreak: () => number;      // in days
}

const defaultPreferences: UserPreferences = {
  interests: [],
  preferredLanguage: 'en-NG',
  notificationsEnabled: true,
  autoPlayTTS: false,
  darkModePreference: 'auto',
  readingSpeed: 1.0,
  fontSize: 'medium'
};

export const useNewsStore = create<NewsState>((set, get) => ({
  // Initial state
  posts: [],
  featuredPosts: [],
  categoryPosts: {},
  personalizedFeed: [],
  categories: [],
  searchResults: [],
  searchQuery: '',
  bookmarkedPosts: [],
  likedPosts: new Set(),
  readPosts: new Set(),
  readProgress: {},
  summaries: {},
  loadingSummary: new Set(),
  ttsPlayback: null,
  ttsSettings: {
    rate: 1.0,
    pitch: 1.0,
    language: 'en-NG'
  },
  user: null,
  isAuthenticated: false,
  onboardingCompleted: false,
  loading: false,
  refreshing: false,
  darkMode: false,
  currentTheme: 'light',

  // Post actions
  setPosts: (posts) => set({ posts }),
  setFeaturedPosts: (posts) => set({ featuredPosts: posts }),
  setCategoryPosts: (categoryId, posts) => 
    set((state) => ({
      categoryPosts: { ...state.categoryPosts, [categoryId]: posts }
    })),
  setPersonalizedFeed: (posts) => set({ personalizedFeed: posts }),
  setCategories: (categories) => set({ categories }),
  setSearchResults: (posts) => set({ searchResults: posts }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setLoading: (loading) => set({ loading }),
  setRefreshing: (refreshing) => set({ refreshing }),

  // Theme actions
  toggleDarkMode: () => {
    const state = get();
    const newDarkMode = !state.darkMode;
    const newTheme = newDarkMode ? 'dark' : 'light';
    set({ darkMode: newDarkMode, currentTheme: newTheme });
    
    if (state.user) {
      get().updateUserPreferences({ 
        darkModePreference: newDarkMode ? 'dark' : 'light' 
      });
    } else {
      AsyncStorage.setItem('darkMode', JSON.stringify(newDarkMode));
    }
  },

  setTheme: (theme) => {
    set({ currentTheme: theme, darkMode: theme === 'dark' });
  },

  updateThemeFromSystem: (systemTheme) => {
    const state = get();
    const userPref = state.user?.preferences.darkModePreference || 'auto';
    
    if (userPref === 'auto') {
      set({ currentTheme: systemTheme, darkMode: systemTheme === 'dark' });
    }
  },

  // Bookmark actions
  addBookmark: (post) => {
    const state = get();
    if (!state.isBookmarked(post.id)) {
      const newBookmarks = [...state.bookmarkedPosts, post];
      set({ bookmarkedPosts: newBookmarks });
      state.saveUserData();
    }
  },

  removeBookmark: (postId) => {
    const state = get();
    const newBookmarks = state.bookmarkedPosts.filter(post => post.id !== postId);
    set({ bookmarkedPosts: newBookmarks });
    state.saveUserData();
  },

  isBookmarked: (postId) => {
    const state = get();
    return state.bookmarkedPosts.some(post => post.id === postId);
  },

  // Like actions
  toggleLike: (postId) => {
    const state = get();
    const newLikedPosts = new Set(state.likedPosts);
    
    if (newLikedPosts.has(postId)) {
      newLikedPosts.delete(postId);
    } else {
      newLikedPosts.add(postId);
    }
    
    set({ likedPosts: newLikedPosts });
    state.saveUserData();
  },

  isLiked: (postId) => {
    const state = get();
    return state.likedPosts.has(postId);
  },

  getLikeCount: (postId) => {
    // This would typically come from the server
    // For now, return a base count plus our like
    const baseCount = Math.floor(Math.random() * 50) + 10;
    return baseCount + (get().isLiked(postId) ? 1 : 0);
  },

  // Read tracking actions
  markAsRead: (postId) => {
    const state = get();
    const newReadPosts = new Set(state.readPosts);
    newReadPosts.add(postId);

    // Add today's date to readDates
    const today = new Date().toISOString().slice(0, 10);
    const newReadDates = new Set(state.readDates || []);
    newReadDates.add(today);

    set({ readPosts: newReadPosts, readDates: newReadDates });
    state.saveUserData();
  },

  updateReadProgress: (postId, progress) => {
    const state = get();
    const newProgress = { ...state.readProgress, [postId]: progress };
    set({ readProgress: newProgress });
    
    // Mark as read if progress > 80%
    if (progress > 0.8) {
      state.markAsRead(postId);
    }
    
    state.saveUserData();
  },

  isRead: (postId) => {
    const state = get();
    return state.readPosts.has(postId);
  },

  getReadProgress: (postId) => {
    const state = get();
    return state.readProgress[postId] || 0;
  },

  // Summary actions
  setSummary: (postId, summary) => {
    const state = get();
    set({ summaries: { ...state.summaries, [postId]: summary } });
  },

  getSummary: (postId) => {
    const state = get();
    return state.summaries[postId] || null;
  },

  setLoadingSummary: (postId, loading) => {
    const state = get();
    const newLoadingSummary = new Set(state.loadingSummary);
    
    if (loading) {
      newLoadingSummary.add(postId);
    } else {
      newLoadingSummary.delete(postId);
    }
    
    set({ loadingSummary: newLoadingSummary });
  },

  isLoadingSummary: (postId) => {
    const state = get();
    return state.loadingSummary.has(postId);
  },

  // TTS actions
  setTTSPlayback: (playback) => set({ ttsPlayback: playback }),

  updateTTSSettings: (settings) => {
    const state = get();
    const newSettings = { ...state.ttsSettings, ...settings };
    set({ ttsSettings: newSettings });
    AsyncStorage.setItem('ttsSettings', JSON.stringify(newSettings));
  },

  // User & Auth actions
  setUser: (user) => {
    set({ user, isAuthenticated: !!user });
    if (!user) {
      // Clear user-specific data on logout
      set({
        bookmarkedPosts: [],
        likedPosts: new Set(),
        readPosts: new Set(),
        readProgress: {},
        personalizedFeed: []
      });
    }
  },

  updateUserPreferences: (preferences) => {
    const state = get();
    if (state.user) {
      const updatedUser = {
        ...state.user,
        preferences: { ...state.user.preferences, ...preferences }
      };
      set({ user: updatedUser });
      state.saveUserData();
    }
  },

  setOnboardingCompleted: (completed) => {
    set({ onboardingCompleted: completed });
    AsyncStorage.setItem('onboardingCompleted', JSON.stringify(completed));
  },

  // Persistence actions
  loadPersistedData: async () => {
    try {
      const [
        bookmarksJson,
        darkModeJson,
        onboardingJson,
        likedPostsJson,
        readPostsJson,
        readProgressJson,
        ttsSettingsJson
      ] = await Promise.all([
        AsyncStorage.getItem('bookmarkedPosts'),
        AsyncStorage.getItem('darkMode'),
        AsyncStorage.getItem('onboardingCompleted'),
        AsyncStorage.getItem('likedPosts'),
        AsyncStorage.getItem('readPosts'),
        AsyncStorage.getItem('readProgress'),
        AsyncStorage.getItem('ttsSettings')
      ]);

      const updates: Partial<NewsState> = {};

      if (bookmarksJson) {
        updates.bookmarkedPosts = JSON.parse(bookmarksJson);
      }

      if (darkModeJson) {
        const darkMode = JSON.parse(darkModeJson);
        updates.darkMode = darkMode;
        updates.currentTheme = darkMode ? 'dark' : 'light';
      }

      if (onboardingJson) {
        updates.onboardingCompleted = JSON.parse(onboardingJson);
      }

      if (likedPostsJson) {
        updates.likedPosts = new Set(JSON.parse(likedPostsJson));
      }

      if (readPostsJson) {
        updates.readPosts = new Set(JSON.parse(readPostsJson));
      }

      if (readProgressJson) {
        updates.readProgress = JSON.parse(readProgressJson);
      }

      if (ttsSettingsJson) {
        updates.ttsSettings = JSON.parse(ttsSettingsJson);
      }

      set(updates);
    } catch (error) {
      console.error('Error loading persisted data:', error);
    }
  },

  saveUserData: async () => {
    try {
      const state = get();
      
      await Promise.all([
        AsyncStorage.setItem('bookmarkedPosts', JSON.stringify(state.bookmarkedPosts)),
        AsyncStorage.setItem('likedPosts', JSON.stringify([...state.likedPosts])),
        AsyncStorage.setItem('readPosts', JSON.stringify([...state.readPosts])),
        AsyncStorage.setItem('readProgress', JSON.stringify(state.readProgress))
      ]);
    } catch (error) {
      console.error('Error saving user data:', error);
    }
  }
}));