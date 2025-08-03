import React, { useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  useColorScheme,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import { Clock, User } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useNewsStore } from '../../store/newsStore';
import type { WordPressPost } from '../../services/wordpress';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

interface PostCardProps {
  post: WordPressPost;
  variant?: 'default' | 'featured' | 'compact';
  index?: number;
}

export default function PostCard({ post, variant = 'default', index = 0 }: PostCardProps) {
  const router = useRouter();
  const systemColorScheme = useColorScheme();
  const { darkMode } = useNewsStore();
  const isDark = darkMode !== undefined ? darkMode : systemColorScheme === 'dark';

  // Animation values
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(20);
  const shadowOpacity = useSharedValue(0);

  // Theme
  const theme = {
    background: isDark ? '#1E293B' : '#FFFFFF',
    text: isDark ? '#F8FAFC' : '#0F172A',
    secondary: isDark ? '#94A3B8' : '#64748B',
    accent: '#3B82F6',
    shadow: isDark ? '#000000' : '#000000',
  };

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 600 });
    translateY.value = withSpring(0, { damping: 15, stiffness: 100 });
    shadowOpacity.value = withTiming(0.1, { duration: 600 });
  }, []);

  const onPressIn = () => {
    scale.value = withSpring(0.98, { damping: 15 });
    shadowOpacity.value = withTiming(0.15, { duration: 150 });
  };

  const onPressOut = () => {
    scale.value = withSpring(1, { damping: 15 });
    shadowOpacity.value = withTiming(0.1, { duration: 150 });
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { translateY: translateY.value }
    ],
    opacity: opacity.value,
    shadowOpacity: shadowOpacity.value,
  }));

  const getImageUrl = (post: WordPressPost) => {
    const featuredMedia = post._embedded?.['wp:featuredmedia']?.[0];
    if (featuredMedia?.source_url) {
      return featuredMedia.source_url;
    }
    // Fallback to a beautiful stock photo
    return `https://images.pexels.com/photos/158651/news-newsletter-newspaper-information-158651.jpeg?auto=compress&cs=tinysrgb&w=800`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMs = now.getTime() - date.getTime();
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 48) return 'Yesterday';
    return date.toLocaleDateString();
  };

  const stripHtml = (html: string) => {
    return html.replace(/<[^>]*>/g, '').replace(/&[^;]*;/g, '');
  };

  const getExcerpt = (content: string, length: number = 120) => {
    const stripped = stripHtml(content);
    return stripped.length > length ? stripped.substring(0, length) + '...' : stripped;
  };

  // Utility function for reading time (average 200 words per minute)
  const getReadingTime = (content: string) => {
    const stripped = stripHtml(content);
    const wordCount = stripped.trim().split(/\s+/).length;
    const minutes = Math.max(1, Math.round(wordCount / 200));
    return minutes;
  };

  const handlePress = () => {
    router.push(`/post/${post.id}`);
  };

  if (variant === 'featured') {
    return (
      <AnimatedTouchableOpacity
        style={[styles.featuredCard, animatedStyle]}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        onPress={handlePress}
      >
        <View style={styles.featuredImageContainer}>
          <Image
            source={{ uri: getImageUrl(post) }}
            style={styles.featuredImage}
            contentFit="cover"
            transition={300}
          />
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.8)']}
            style={styles.featuredGradient}
          />
          <BlurView
            intensity={Platform.OS === 'web' ? 0 : 60}
            tint="dark"
            style={[styles.featuredContent, { backgroundColor: Platform.OS === 'web' ? 'rgba(0,0,0,0.7)' : 'transparent' }]}
          >
            <Text style={styles.featuredTitle} numberOfLines={3}>
              {stripHtml(post.title.rendered)}
            </Text>
            <Text style={styles.featuredExcerpt} numberOfLines={2}>
              {getExcerpt(post.content.rendered, 100)}
            </Text>
          </BlurView>
        </View>
      </AnimatedTouchableOpacity>
    );
  }

  return (
    <AnimatedTouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: theme.background,
          shadowColor: theme.shadow,
        },
        animatedStyle,
      ]}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      onPress={handlePress}
    >
      <View style={styles.cardContent}>
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: getImageUrl(post) }}
            style={styles.cardImage}
            contentFit="cover"
            transition={300}
          />
        </View>
        
        <View style={styles.textContent}>
          <View style={styles.metaContainer}>
            <View style={styles.metaItem}>
              <Clock size={12} color={theme.secondary} />
              <Text style={[styles.metaText, { color: theme.secondary }]}>
                {formatDate(post.date)}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <User size={12} color={theme.secondary} />
              <Text style={[styles.metaText, { color: theme.secondary }]}>
                {post._embedded?.author?.[0]?.name || 'Editorial'}
              </Text>
            </View>
          </View>
          
          <Text style={[styles.title, { color: theme.text }]} numberOfLines={3}>
            {stripHtml(post.title.rendered)}
          </Text>
          
          <Text style={[styles.excerpt, { color: theme.secondary }]} numberOfLines={2}>
            {getExcerpt(post.excerpt.rendered || post.content.rendered)}
          </Text>
          
          <View style={styles.cardFooter}>
            <View style={styles.readTime}>
              <Text style={[styles.readTimeText, { color: theme.accent }]}>
                {getReadingTime(post.content.rendered)} min read
              </Text>
            </View>
          </View>
        </View>
      </View>
    </AnimatedTouchableOpacity>
  );
}

const styles = StyleSheet.create({
  // Featured Card Styles
  featuredCard: {
    height: 280,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  featuredImageContainer: {
    flex: 1,
    position: 'relative',
  },
  featuredImage: {
    width: '100%',
    height: '100%',
  },
  featuredGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '70%',
  },
  featuredContent: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 20,
    borderRadius: 20,
  },
  featuredMeta: {
    flexDirection: 'row',
    marginBottom: 12,
    gap: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  featuredMetaText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.9,
  },
  featuredTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 24,
    marginBottom: 8,
  },
  featuredExcerpt: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
    opacity: 0.9,
  },
  
  // Regular Card Styles
  card: {
    marginHorizontal: 24,
    marginBottom: 20,
    borderRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    overflow: 'hidden',
  },
  cardContent: {
    flexDirection: 'row',
  },
  imageContainer: {
    width: 120,
    height: 120,
    position: 'relative',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  textContent: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
  },
  metaContainer: {
    flexDirection: 'row',
    marginBottom: 8,
    gap: 12,
  },
  metaText: {
    fontSize: 11,
    fontWeight: '600',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
    marginBottom: 6,
  },
  excerpt: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
    fontWeight: '500',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  readTime: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  readTimeText: {
    fontSize: 11,
    fontWeight: '700',
  },
});