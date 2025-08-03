import React, { useEffect, useCallback, useState, useRef } from 'react';
import {
  View,
  Text,
  RefreshControl,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  useColorScheme,
  Dimensions,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  interpolate,
  useAnimatedScrollHandler,
  withSpring,
  withDelay,
  withTiming,
  runOnJS,
  interpolateColor,
} from 'react-native-reanimated';
import { 
  Bell, 
  Menu, 
  Flame, 
  User,
  Settings,
  Sparkles,
} from 'lucide-react-native';
import PostCard from '../../components/ui/PostCard';
import { PostCardSkeleton } from '../../components/ui/LoadingSkeleton';
import { WordPressService } from '../../services/wordpress';
import { useNewsStore } from '../../store/newsStore';
import { useRouter } from 'expo-router';
import { FlatList as RNFlatList } from 'react-native';

// TypeScript interfaces
import type { WordPressPost } from '../../services/wordpress';

type Post = WordPressPost;

interface Category {
  id: number;
  name: string;
  count: number;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CAROUSEL_ITEM_WIDTH = SCREEN_WIDTH * 0.85;
const CAROUSEL_SPACING = 16;

const AnimatedScrollView = Animated.createAnimatedComponent(FlatList);
const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

// Enhanced Animated Post Card Component
const AnimatedPostCard = ({ post, index, variant }: { post: Post; index: number; variant?: string }) => {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(30);
  const scale = useSharedValue(0.95);

  useEffect(() => {
    opacity.value = withDelay(
      index * 100,
      withTiming(1, { duration: 800 })
    );
    translateY.value = withDelay(
      index * 100,
      withSpring(0, { damping: 15, stiffness: 100 })
    );
    scale.value = withDelay(
      index * 100,
      withSpring(1, { damping: 15, stiffness: 100 })
    );
  }, [index]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateY: translateY.value },
      { scale: scale.value }
    ],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <PostCard post={post} variant={variant} index={index} />
    </Animated.View>
  );
};

// Enhanced Category Chip with Animations
const AnimatedCategoryChip = ({ item, index, theme }: { item: Category; index: number; theme: any }) => {
  const router = useRouter();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withDelay(
      index * 50,
      withTiming(1, { duration: 600 })
    );
  }, [index]);

  const onPressIn = () => {
    scale.value = withSpring(0.95, { damping: 15 });
  };

  const onPressOut = () => {
    scale.value = withSpring(1, { damping: 15 });
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <AnimatedTouchableOpacity
      style={[animatedStyle]}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      onPress={() => router.push(`/category/${item.id}`)}
    >
      <BlurView
        intensity={20}
        tint={theme.isDark ? 'dark' : 'light'}
        style={[
          styles.categoryChip,
          {
            backgroundColor: Platform.OS === 'web' ? theme.chipBackground : 'transparent',
          },
        ]}
      >
        <Text style={[styles.categoryChipText, { color: theme.chipText }]}>
          {item.name}
        </Text>
        <View style={[styles.categoryCount, { backgroundColor: theme.accent }]}>
          <Text style={styles.categoryCountText}>{item.count}</Text>
        </View>
      </BlurView>
    </AnimatedTouchableOpacity>
  );
};

export default function HomeScreen() {
  const router = useRouter();
  const systemColorScheme = useColorScheme();
  const {
    posts,
    featuredPosts,
    personalizedFeed,
    categories,
    loading,
    refreshing,
    darkMode,
    user,
    isAuthenticated,
    onboardingCompleted,
    setPosts,
    setFeaturedPosts,
    setPersonalizedFeed,
    setCategories,
    setLoading,
    setRefreshing,
    loadPersistedData,
  } = useNewsStore();

  const isDark = darkMode !== undefined ? darkMode : systemColorScheme === 'dark';

  const themes = {
    light: {
      background: '#F8FAFC',
      text: '#0F172A',
      primary: '#1E40AF',
      secondary: '#64748B',
      accent: '#3B82F6',
      gradientStart: '#FFFFFF',
      gradientEnd: '#F1F5F9',
      chipBackground: 'rgba(255, 255, 255, 0.8)',
      chipText: '#374151',
      cardBackground: '#FFFFFF',
      shadowColor: '#000000',
      isDark: false,
    },
    dark: {
      background: '#0F172A',
      text: '#F8FAFC',
      primary: '#60A5FA',
      secondary: '#94A3B8',
      accent: '#3B82F6',
      gradientStart: '#1E293B',
      gradientEnd: '#0F172A',
      chipBackground: 'rgba(30, 41, 59, 0.8)',
      chipText: '#F8FAFC',
      cardBackground: '#1E293B',
      shadowColor: '#000000',
      isDark: true,
    },
  };

  const theme = isDark ? themes.dark : themes.light;

  // Ref for featured posts carousel
  const featuredCarouselRef = useRef<RNFlatList>(null);
  
  // Track current index for indicators
  const [currentFeaturedIndex, setCurrentFeaturedIndex] = useState(0);

  // Fixed scroll handler for carousel
  const handleFeaturedScroll = useCallback((event: any) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const currentIndex = Math.round(contentOffsetX / (CAROUSEL_ITEM_WIDTH + CAROUSEL_SPACING));
    
    if (currentIndex >= 0 && currentIndex < featuredPosts.length && currentIndex !== currentFeaturedIndex) {
      setCurrentFeaturedIndex(currentIndex);
    }
  }, [featuredPosts.length, currentFeaturedIndex]);

  // Fixed render function for featured posts
  const renderFeaturedPost = useCallback(({ item, index }) => (
    <View style={styles.featuredItem}>
      <AnimatedPostCard post={item} variant="featured" index={index} />
    </View>
  ), []);

  // Fixed getItemLayout function
  const getItemLayout = useCallback((data: any, index: number) => ({
    length: CAROUSEL_ITEM_WIDTH + CAROUSEL_SPACING,
    offset: (CAROUSEL_ITEM_WIDTH + CAROUSEL_SPACING) * index,
    index,
  }), []);

  useEffect(() => {
    loadInitialData();
    loadPersistedData();
    if (!onboardingCompleted) {
      router.replace('/onboarding');
    }
  }, [loadInitialData, loadPersistedData, onboardingCompleted, router]);

  const generatePersonalizedFeed = useCallback(async (allPosts: Post[]) => {
    if (!user?.preferences?.interests?.length) return [];
    const userInterestsSet = new Set(
      user.preferences.interests.map(interest => interest.toLowerCase())
    );
    const personalizedPosts = allPosts.filter(post => {
      const postCategories = post._embedded?.['wp:term']?.[0] || [];
      return postCategories.some((cat: { name: string }) =>
        userInterestsSet.has(cat.name.toLowerCase())
      );
    });
    return personalizedPosts.slice(0, 10);
  }, [user?.preferences?.interests]);

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    try {
      const [postsResult, featuredResult, categoriesResult] = await Promise.all([
        WordPressService.getPosts({ per_page: 20 }),
        WordPressService.getPosts({ per_page: 5, orderby: 'date' }),
        WordPressService.getCategories(),
      ]);
      setPosts(postsResult.posts);
      setFeaturedPosts(featuredResult.posts);
      setCategories(categoriesResult.filter(cat => cat.count > 5).slice(0, 8));
      
      // Reset featured index when new data loads
      setCurrentFeaturedIndex(0);
      
      if (user?.preferences?.interests?.length) {
        const personalizedPosts = await generatePersonalizedFeed(postsResult.posts);
        setPersonalizedFeed(personalizedPosts);
      }
    } catch (error) {
      console.error('Error loading initial data:', error);
    } finally {
      setLoading(false);
    }
  }, [setLoading, setPosts, setFeaturedPosts, setCategories, setPersonalizedFeed, user?.preferences?.interests, generatePersonalizedFeed]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadInitialData();
    setRefreshing(false);
  };

  // Fixed ListHeader with proper carousel configuration
  const ListHeader = useCallback(() => (
    <>
      <View style={[styles.header, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }]}>
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <View style={styles.userSection}>
              {isAuthenticated ? (
                <View style={[styles.userAvatar, { backgroundColor: theme.accent }]}>
                  <User size={20} color="#FFFFFF" />
                </View>
              ) : (
                <View style={{ width: 40, height: 40, marginRight: 12 }} />
              )}
              <View>
                <Text style={[styles.appName, { color: theme.text }]}>
                  <Text style={{ color: '#10B981' }}>The</Text>
                  <Text style={{ color: '#EF4444' }}>PodiumMedia</Text>
                </Text>
                <Text style={[styles.appSubtitle, { color: theme.secondary, fontSize: 10, marginTop: 2, maxWidth: 160 }]}>
                  Celebrating People, Places & Events
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={[styles.notificationButton, { backgroundColor: `${theme.chipBackground}CC` }]}>
              <Bell size={18} color={theme.text} />
              <View style={styles.notificationDot} />
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.settingsButton, { backgroundColor: `${theme.chipBackground}CC` }]}
              onPress={() => router.push('/profile')}
            >
              <Settings size={18} color={theme.text} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Personalized Feed Section */}
      {personalizedFeed.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <LinearGradient
              colors={['#EC4899', '#F97316']}
              style={styles.iconGradient}
            >
              <Sparkles size={16} color="#FFFFFF" />
            </LinearGradient>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              For You
            </Text>
          </View>
          <Text style={[styles.sectionSubtitle, { color: theme.secondary }]}>
            Curated based on your interests
          </Text>
          <View style={styles.postsList}>
            {personalizedFeed.slice(0, 3).map((post: Post, index: number) => (
              <AnimatedPostCard key={post.id} post={post} index={index} />
            ))}
          </View>
        </View>
      )}

      {/* Top Stories Section - Fixed Carousel */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <LinearGradient
            colors={['#F97316', '#EF4444']}
            style={styles.iconGradient}
          >
            <Flame size={16} color="#FFFFFF" />
          </LinearGradient>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Top Stories
          </Text>
        </View>
        
        {featuredPosts.length > 0 && (
          <>
            <RNFlatList
              ref={featuredCarouselRef}
              data={featuredPosts}
              renderItem={renderFeaturedPost}
              keyExtractor={(item) => `featured-${item.id}`}
              horizontal
              pagingEnabled={false}
              decelerationRate="fast"
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.featuredList}
              onMomentumScrollEnd={handleFeaturedScroll}
              snapToInterval={CAROUSEL_ITEM_WIDTH + CAROUSEL_SPACING}
              snapToAlignment="start"
              scrollEventThrottle={16}
              getItemLayout={getItemLayout}
              removeClippedSubviews={false}
              scrollEnabled={true}
              nestedScrollEnabled={false}
              bounces={true}
              bouncesZoom={false}
            />
            
            {/* Carousel indicators */}
            {featuredPosts.length > 1 && (
              <View style={styles.indicatorContainer}>
                {featuredPosts.map((_, index) => (
                  <View
                    key={`indicator-${index}`}
                    style={[
                      styles.indicator,
                      {
                        backgroundColor: theme.accent,
                        opacity: index === currentFeaturedIndex ? 1 : 0.3,
                        transform: [{ scale: index === currentFeaturedIndex ? 1.2 : 1 }],
                      },
                    ]}
                  />
                ))}
              </View>
            )}
          </>
        )}
      </View>
    </>
  ), [
    isDark, 
    theme, 
    isAuthenticated, 
    personalizedFeed, 
    featuredPosts, 
    currentFeaturedIndex, 
    router, 
    renderFeaturedPost, 
    handleFeaturedScroll,
    getItemLayout
  ]);

  if (loading && posts.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <LinearGradient
          colors={[theme.gradientStart, theme.gradientEnd]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.skeletonContainer}>
          {[1, 2, 3, 4, 5].map((_, index) => (
            <View key={index} style={styles.skeletonItem}>
              <PostCardSkeleton />
            </View>
          ))}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <LinearGradient
        colors={[theme.gradientStart, theme.gradientEnd]}
        style={StyleSheet.absoluteFill}
      />
      
      <AnimatedScrollView
        data={personalizedFeed.length > 0 ? personalizedFeed : posts}
        renderItem={({ item, index }: { item: Post; index: number }) => (
          <AnimatedPostCard post={item} index={index + 10} />
        )}
        keyExtractor={(item: Post) => `main-${item.id}`}
        ListHeaderComponent={ListHeader}
        contentContainerStyle={{ paddingBottom: 80 }}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            tintColor={theme.accent}
            colors={[theme.accent]}
          />
        }
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(229, 231, 235, 0.3)',
    overflow: 'hidden',
  },
  headerBlur: {
    borderRadius: 0,
  },
  headerGradient: {
    paddingVertical: 20,
    paddingHorizontal: 24,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flex: 1,
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  appName: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  appSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  notificationDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#EF4444',
    position: 'absolute',
    top: 6,
    right: 6,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  section: {
    marginBottom: 40,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 12,
  },
  iconGradient: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  sectionSubtitle: {
    fontSize: 14,
    paddingHorizontal: 24,
    marginBottom: 20,
    fontWeight: '500',
  },
  featuredList: {
    paddingHorizontal: 24,
  },
  featuredItem: {
    width: CAROUSEL_ITEM_WIDTH,
    marginRight: CAROUSEL_SPACING,
  },
  indicatorContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    gap: 8,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  categoriesList: {
    paddingHorizontal: 24,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 25,
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '700',
    marginRight: 8,
  },
  categoryCount: {
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 24,
    alignItems: 'center',
  },
  categoryCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  postsList: {
    paddingHorizontal: 24,
  },
  skeletonContainer: {
    flex: 1,
    padding: 24,
  },
  skeletonItem: {
    marginBottom: 16,
  },
});