import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useColorScheme,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { 
  Brain, 
  Sparkles, 
  Clock, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  ChevronUp,
  ChevronDown,
  Loader
} from 'lucide-react-native';
import { useNewsStore } from '../../store/newsStore';
import { aiService, ArticleSummary } from '../../services/aiService';

interface AISummaryCardProps {
  postId: number;
  title: string;
  content: string;
}

export function AISummaryCard({ postId, title, content }: AISummaryCardProps) {
  const systemColorScheme = useColorScheme();
  const isDark = systemColorScheme === 'dark';
  
  const {
    getSummary,
    setSummary,
    isLoadingSummary,
    setLoadingSummary
  } = useNewsStore();

  const [summary, setSummaryState] = useState<ArticleSummary | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [hasError, setHasError] = useState(false);

  const scaleAnim = useSharedValue(0);
  const opacityAnim = useSharedValue(0);
  const heightAnim = useSharedValue(0);
  const rotateAnim = useSharedValue(0);

  useEffect(() => {
    // Check if summary already exists
    const existingSummary = getSummary(postId);
    if (existingSummary) {
      setSummaryState(existingSummary);
      scaleAnim.value = withSpring(1, { damping: 15, stiffness: 300 });
      opacityAnim.value = withTiming(1, { duration: 300 });
    }
  }, [postId]);

  const generateSummary = async () => {
    if (isLoadingSummary(postId) || summary) return;

    try {
      setLoadingSummary(postId, true);
      setHasError(false);
      
      // Animate the loading state
      scaleAnim.value = withSequence(
        withSpring(1.05, { damping: 10 }),
        withSpring(1, { damping: 15 })
      );
      opacityAnim.value = withTiming(1, { duration: 300 });

      const generatedSummary = await aiService.generateSummary(postId, content, title);
      
      setSummaryState(generatedSummary);
      setSummary(postId, generatedSummary);
      
      // Success animation
      scaleAnim.value = withSequence(
        withSpring(1.1, { damping: 10 }),
        withSpring(1, { damping: 15 })
      );
      
    } catch (error) {
      console.error('Error generating summary:', error);
      setHasError(true);
      
      // Error shake animation
      scaleAnim.value = withSequence(
        withSpring(0.95, { damping: 10 }),
        withSpring(1.05, { damping: 10 }),
        withSpring(1, { damping: 15 })
      );
    } finally {
      setLoadingSummary(postId, false);
    }
  };

  const toggleExpanded = () => {
    setExpanded(!expanded);
    heightAnim.value = withSpring(expanded ? 0 : 1, { damping: 15, stiffness: 300 });
    rotateAnim.value = withSpring(expanded ? 0 : 180, { damping: 15, stiffness: 300 });
  };

  const animatedCardStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scaleAnim.value }],
      opacity: opacityAnim.value,
    };
  });

  const animatedExpandStyle = useAnimatedStyle(() => {
    const height = interpolate(heightAnim.value, [0, 1], [0, 200]);
    return {
      height,
      opacity: heightAnim.value,
    };
  });

  const animatedChevronStyle = useAnimatedStyle(() => {
    return {
      transform: [{ rotate: `${rotateAnim.value}deg` }],
    };
  });

  const getSentimentIcon = (sentiment: string) => {
    switch (sentiment) {
      case 'positive':
        return <TrendingUp size={16} color="#10B981" />;
      case 'negative':
        return <TrendingDown size={16} color="#EF4444" />;
      default:
        return <Minus size={16} color="#6B7280" />;
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive':
        return '#10B981';
      case 'negative':
        return '#EF4444';
      default:
        return '#6B7280';
    }
  };

  const isLoading = isLoadingSummary(postId);

  if (!summary && !isLoading && !hasError) {
    return (
      <TouchableOpacity
        style={[styles.generateButton, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }]}
        onPress={generateSummary}
      >
        <LinearGradient
          colors={['#8B5CF6', '#A78BFA', '#C084FC']}
          style={styles.generateGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Brain size={20} color="#FFFFFF" />
          <Text style={styles.generateButtonText}>Generate AI Summary</Text>
          <Sparkles size={16} color="#FFFFFF" />
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  return (
    <Animated.View style={[styles.container, animatedCardStyle]}>
      <LinearGradient
        colors={isDark 
          ? ['#1F2937', '#111827', '#0F172A']
          : ['#FFFFFF', '#F8FAFC', '#F1F5F9']
        }
        style={styles.card}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={[styles.iconContainer, { backgroundColor: '#8B5CF6' }]}>
              {isLoading ? (
                <Animated.View
                  style={{
                    transform: [{ rotate: '360deg' }],
                  }}
                >
                  <Loader size={16} color="#FFFFFF" />
                </Animated.View>
              ) : (
                <Brain size={16} color="#FFFFFF" />
              )}
            </View>
            <View>
              <Text style={[styles.headerTitle, { color: isDark ? '#FFFFFF' : '#111827' }]}>
                AI Summary
              </Text>
              <Text style={[styles.headerSubtitle, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                {isLoading ? 'Generating...' : 'Smart insights'}
              </Text>
            </View>
          </View>
          
          {summary && (
            <View style={styles.headerRight}>
              <View style={[styles.sentimentBadge, { backgroundColor: getSentimentColor(summary.sentiment) + '20' }]}>
                {getSentimentIcon(summary.sentiment)}
                <Text style={[styles.sentimentText, { color: getSentimentColor(summary.sentiment) }]}>
                  {summary.sentiment}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Loading State */}
        {isLoading && (
          <View style={styles.loadingContainer}>
            <View style={styles.loadingBar}>
              <Animated.View
                style={[
                  styles.loadingProgress,
                  {
                    backgroundColor: '#8B5CF6',
                  }
                ]}
              />
            </View>
            <Text style={[styles.loadingText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              Analyzing content with AI...
            </Text>
          </View>
        )}

        {/* Error State */}
        {hasError && (
          <View style={styles.errorContainer}>
            <Text style={[styles.errorText, { color: '#EF4444' }]}>
              Failed to generate summary. Tap to try again.
            </Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={generateSummary}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Summary Content */}
        {summary && !isLoading && (
          <>
            <View style={styles.content}>
              <Text style={[styles.summaryText, { color: isDark ? '#E5E7EB' : '#374151' }]}>
                {summary.summary}
              </Text>
              
              <View style={styles.metaInfo}>
                <View style={styles.metaItem}>
                  <Clock size={14} color={isDark ? '#9CA3AF' : '#6B7280'} />
                  <Text style={[styles.metaText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                    {summary.readingTime} min read
                  </Text>
                </View>
                <View style={styles.metaItem}>
                  <Sparkles size={14} color="#8B5CF6" />
                  <Text style={[styles.metaText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                    {Math.round(summary.confidence * 100)}% confidence
                  </Text>
                </View>
              </View>
            </View>

            {/* Expandable Key Points */}
            {summary.keyPoints.length > 0 && (
              <>
                <TouchableOpacity
                  style={styles.expandButton}
                  onPress={toggleExpanded}
                >
                  <Text style={[styles.expandButtonText, { color: '#8B5CF6' }]}>
                    Key Points ({summary.keyPoints.length})
                  </Text>
                  <Animated.View style={animatedChevronStyle}>
                    <ChevronDown size={16} color="#8B5CF6" />
                  </Animated.View>
                </TouchableOpacity>

                <Animated.View style={[styles.keyPointsContainer, animatedExpandStyle]}>
                  {summary.keyPoints.map((point, index) => (
                    <View key={index} style={styles.keyPoint}>
                      <View style={[styles.keyPointBullet, { backgroundColor: '#8B5CF6' }]} />
                      <Text style={[styles.keyPointText, { color: isDark ? '#D1D5DB' : '#4B5563' }]}>
                        {point}
                      </Text>
                    </View>
                  ))}
                </Animated.View>
              </>
            )}
          </>
        )}
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  generateButton: {
    borderRadius: 16,
    overflow: 'hidden',
    marginVertical: 8,
  },
  generateGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  generateButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginHorizontal: 8,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  sentimentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  sentimentText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
    textTransform: 'capitalize',
  },
  loadingContainer: {
    paddingVertical: 16,
  },
  loadingBar: {
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 8,
  },
  loadingProgress: {
    height: '100%',
    width: '60%',
    borderRadius: 2,
  },
  loadingText: {
    fontSize: 14,
    textAlign: 'center',
  },
  errorContainer: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 12,
  },
  retryButton: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  content: {
    marginBottom: 12,
  },
  summaryText: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 12,
  },
  metaInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 12,
    marginLeft: 4,
  },
  expandButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(139, 92, 246, 0.2)',
  },
  expandButtonText: {
    fontSize: 14,
    fontWeight: '600',
    marginRight: 4,
  },
  keyPointsContainer: {
    overflow: 'hidden',
  },
  keyPoint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    paddingHorizontal: 8,
  },
  keyPointBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 8,
    marginRight: 12,
  },
  keyPointText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});