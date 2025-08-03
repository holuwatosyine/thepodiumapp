import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  useColorScheme,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { FolderOpen, ChevronRight, Hash, AlertCircle } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { WordPressService } from '../../services/wordpress';
import { useNewsStore } from '../../store/newsStore';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';

export default function CategoriesScreen() {
  const router = useRouter();
  const systemColorScheme = useColorScheme();
  const { categories, darkMode, setCategories } = useNewsStore();
  const isDark = darkMode !== undefined ? darkMode : systemColorScheme === 'dark';
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (categories.length === 0) {
      loadCategories();
    }
  }, []);

  const loadCategories = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    
    try {
      const categoriesData = await WordPressService.getCategories();
      console.log('📋 Categories loaded from WordPress:');
      categoriesData.forEach((cat, index) => {
        console.log(`${index + 1}. "${cat.name}" (ID: ${cat.id}, Count: ${cat.count})`);
      });
      setCategories(categoriesData);
    } catch (error) {
      console.error('❌ Error loading categories:', error);
      setError('Failed to load categories');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    loadCategories(true);
  };

  // Enhanced category icon mapping with ThePodiumMedia specific categories
  const getCategoryIcon = (categoryName) => {
    if (!categoryName) {
      console.log('No category name provided, using default');
      return '📰';
    }
    
    const name = categoryName.toLowerCase().trim();
    console.log('🔍 Getting icon for category:', `"${name}"`);
    
    // ThePodiumMedia Specific Categories
    if (name === 'news' || name.includes('news')) {
      console.log('✅ Matched NEWS category:', name);
      return '📰';
    }
    
    if (name === 'opinion' || name.includes('opinion')) {
      console.log('✅ Matched OPINION category:', name);
      return '💬';
    }
    
    if (name === 'special report' || name.includes('special report') || name.includes('report')) {
      console.log('✅ Matched SPECIAL REPORT category:', name);
      return '📊';
    }
    
    if (name === 'executive profiles' || name.includes('executive') || name.includes('profile')) {
      console.log('✅ Matched EXECUTIVE PROFILES category:', name);
      return '🧑‍💼';
    }
    
    if (name === 'interviews' || name.includes('interview')) {
      console.log('✅ Matched INTERVIEWS category:', name);
      return '🎤';
    }
    
    if (name === 'news analysis' || name.includes('analysis')) {
      console.log('✅ Matched NEWS ANALYSIS category:', name);
      return '🔍';
    }
    
    if (name === 'events' || name.includes('event')) {
      console.log('✅ Matched EVENTS category:', name);
      return '🎉';
    }
    
    if (name === 'uncategorized') {
      console.log('✅ Matched UNCATEGORIZED category:', name);
      return '📝';
    }
    
    // Additional General Categories
    // Sports & Recreation
    if (name.includes('sport') || name.includes('football') || name.includes('soccer') || 
        name.includes('basketball') || name.includes('tennis') || name.includes('golf') ||
        name.includes('fitness') || name.includes('olympics') || name.includes('game')) {
      console.log('✅ Matched SPORTS category:', name);
      return '⚽';
    }
    
    // Technology & Digital
    if (name.includes('tech') || name.includes('technology') || name.includes('digital') || 
        name.includes('gadget') || name.includes('software') || name.includes('app') ||
        name.includes('internet') || name.includes('ai') || name.includes('computer')) {
      console.log('✅ Matched TECHNOLOGY category:', name);
      return '💻';
    }
    
    // Business & Finance
    if (name.includes('business') || name.includes('finance') || name.includes('economy') ||
        name.includes('market') || name.includes('money') || name.includes('investment') ||
        name.includes('banking') || name.includes('startup') || name.includes('entrepreneur')) {
      console.log('✅ Matched BUSINESS category:', name);
      return '💼';
    }
    
    // Health & Medical
    if (name.includes('health') || name.includes('medical') || name.includes('medicine') ||
        name.includes('hospital') || name.includes('doctor') || name.includes('wellness') ||
        name.includes('nutrition')) {
      console.log('✅ Matched HEALTH category:', name);
      return '🏥';
    }
    
    // Entertainment & Media
    if (name.includes('entertainment') || name.includes('movie') || name.includes('film') ||
        name.includes('cinema') || name.includes('tv') || name.includes('music') ||
        name.includes('celebrity') || name.includes('show') || name.includes('media')) {
      console.log('✅ Matched ENTERTAINMENT category:', name);
      return '🎬';
    }
    
    // Politics & Government
    if (name.includes('politics') || name.includes('government') || name.includes('election') ||
        name.includes('policy') || name.includes('parliament') || name.includes('senate') ||
        name.includes('president') || name.includes('minister') || name.includes('law')) {
      console.log('✅ Matched POLITICS category:', name);
      return '🏛️';
    }
    
    // Science & Research
    if (name.includes('science') || name.includes('research') || name.includes('study') ||
        name.includes('discovery') || name.includes('experiment') || name.includes('laboratory') ||
        name.includes('climate') || name.includes('environment') || name.includes('space')) {
      console.log('✅ Matched SCIENCE category:', name);
      return '🔬';
    }
    
    // Travel & Tourism
    if (name.includes('travel') || name.includes('tourism') || name.includes('vacation') ||
        name.includes('holiday') || name.includes('destination') || name.includes('trip') ||
        name.includes('airline') || name.includes('hotel')) {
      console.log('✅ Matched TRAVEL category:', name);
      return '✈️';
    }
    
    // Food & Dining
    if (name.includes('food') || name.includes('restaurant') || name.includes('recipe') ||
        name.includes('cooking') || name.includes('chef') || name.includes('dining') ||
        name.includes('cuisine') || name.includes('drink')) {
      console.log('✅ Matched FOOD category:', name);
      return '🍽️';
    }
    
    // Fashion & Lifestyle
    if (name.includes('fashion') || name.includes('lifestyle') || name.includes('style') ||
        name.includes('beauty') || name.includes('design') || name.includes('trend') ||
        name.includes('luxury') || name.includes('brand')) {
      console.log('✅ Matched FASHION category:', name);
      return '👗';
    }
    
    // Education & Learning
    if (name.includes('education') || name.includes('school') || name.includes('university') ||
        name.includes('student') || name.includes('learning') || name.includes('academic') ||
        name.includes('teacher') || name.includes('course')) {
      console.log('✅ Matched EDUCATION category:', name);
      return '🎓';
    }
    
    // Arts & Culture
    if (name.includes('art') || name.includes('culture') || name.includes('museum') ||
        name.includes('gallery') || name.includes('painting') || name.includes('artist') ||
        name.includes('cultural') || name.includes('heritage')) {
      console.log('✅ Matched ARTS category:', name);
      return '🎨';
    }
    
    // World & International
    if (name.includes('world') || name.includes('international') || name.includes('global') ||
        name.includes('country') || name.includes('nation') || name.includes('foreign')) {
      console.log('✅ Matched WORLD category:', name);
      return '🌍';
    }
    
    // Local & Regional
    if (name.includes('local') || name.includes('city') || name.includes('regional') ||
        name.includes('community') || name.includes('neighborhood')) {
      console.log('✅ Matched LOCAL category:', name);
      return '🏘️';
    }
    
    // Default fallback - should rarely be reached now
    console.log('❌ No match found for category:', `"${name}"`, '- using default newspaper icon');
    return '📰';
  };

  // Generate varied skeleton icons instead of all newspaper
  const getSkeletonIcon = (index) => {
    const skeletonIcons = ['📰', '⚽', '💻', '💼', '🏥', '🎬', '🏛️', '🔬'];
    return skeletonIcons[index % skeletonIcons.length];
  };

  const handleCategoryPress = (categoryId, categoryName) => {
    console.log('Navigating to category:', { id: categoryId, name: categoryName });
    router.push(`/category/${categoryId}?name=${encodeURIComponent(categoryName)}`);
  };

  // Error state
  if (error && categories.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#111827' : '#F9FAFB' }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <View style={[styles.header, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }]}>
          <View style={styles.headerContent}>
            <FolderOpen size={28} color="#1E40AF" />
            <View style={styles.headerText}>
              <Text style={[styles.headerTitle, { color: isDark ? '#FFFFFF' : '#111827' }]}>
                Categories
              </Text>
              <Text style={[styles.headerSubtitle, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                Explore news by topic
              </Text>
            </View>
          </View>
        </View>
        
        <View style={styles.errorContainer}>
          <AlertCircle size={48} color={isDark ? '#EF4444' : '#DC2626'} />
          <Text style={[styles.errorText, { color: isDark ? '#FFFFFF' : '#111827' }]}>
            {error}
          </Text>
          <TouchableOpacity 
            style={[styles.retryButton, { backgroundColor: '#1E40AF' }]}
            onPress={() => loadCategories()}
          >
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Loading state with varied skeleton icons
  if (loading && categories.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#111827' : '#F9FAFB' }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <View style={[styles.header, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }]}>
          <View style={styles.headerContent}>
            <FolderOpen size={28} color="#1E40AF" />
            <View style={styles.headerText}>
              <Text style={[styles.headerTitle, { color: isDark ? '#FFFFFF' : '#111827' }]}>
                Categories
              </Text>
              <Text style={[styles.headerSubtitle, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                Explore news by topic
              </Text>
            </View>
          </View>
        </View>
        <ScrollView style={styles.content}>
          <View style={styles.categoriesGrid}>
            {Array.from({ length: 8 }).map((_, index) => (
              <View key={index} style={[styles.categoryCard, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }]}>
                <View style={[styles.categoryIcon, { backgroundColor: isDark ? '#374151' : '#F3F4F6' }]}>
                  <Text style={styles.categoryEmoji}>{getSkeletonIcon(index)}</Text>
                </View>
                <View style={styles.categoryInfo}>
                  <LoadingSkeleton width="60%" height={18} style={{ marginBottom: 8 }} />
                  <LoadingSkeleton width="40%" height={14} />
                </View>
                <LoadingSkeleton width={24} height={24} borderRadius={12} />
              </View>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#111827' : '#F9FAFB' }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      
      {/* Header */}
      <View style={[styles.header, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }]}>
        <View style={styles.headerContent}>
          <FolderOpen size={28} color="#1E40AF" />
          <View style={styles.headerText}>
            <Text style={[styles.headerTitle, { color: isDark ? '#FFFFFF' : '#111827' }]}>
              Categories
            </Text>
            <Text style={[styles.headerSubtitle, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
              Explore news by topic
            </Text>
          </View>
        </View>
      </View>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={isDark ? '#9CA3AF' : '#6B7280'}
          />
        }
      >
        <View style={styles.categoriesGrid}>
          {categories.map((category) => {
            const categoryIcon = getCategoryIcon(category.name);
            return (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryCard,
                  { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }
                ]}
                onPress={() => handleCategoryPress(category.id, category.name)}
                activeOpacity={0.7}
              >
                <View style={[
                  styles.categoryIcon,
                  { backgroundColor: isDark ? '#374151' : '#F3F4F6' }
                ]}>
                  <Text style={styles.categoryEmoji}>{categoryIcon}</Text>
                </View>
                <View style={styles.categoryInfo}>
                  <Text style={[styles.categoryName, { color: isDark ? '#FFFFFF' : '#111827' }]}>
                    {category.name}
                  </Text>
                  <View style={styles.categoryMeta}>
                    <Hash size={12} color={isDark ? '#9CA3AF' : '#6B7280'} />
                    <Text style={[styles.categoryCount, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                      {category.count} {category.count === 1 ? 'article' : 'articles'}
                    </Text>
                  </View>
                  {category.description && (
                    <Text
                      style={[styles.categoryDescription, { color: isDark ? '#D1D5DB' : '#6B7280' }]}
                      numberOfLines={2}
                    >
                      {category.description.replace(/<[^>]*>/g, '')}
                    </Text>
                  )}
                </View>
                <ChevronRight size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Popular Categories Section */}
        {categories.length > 0 && (
          <View style={styles.popularSection}>
            <Text style={[styles.sectionTitle, { color: isDark ? '#FFFFFF' : '#111827' }]}>
              Most Popular
            </Text>
            <View style={styles.popularGrid}>
              {categories
                .filter(cat => cat.count > 5) // Lowered threshold for more categories
                .sort((a, b) => b.count - a.count)
                .slice(0, 4)
                .map((category) => (
                  <TouchableOpacity
                    key={`popular-${category.id}`}
                    style={[
                      styles.popularCard,
                      { backgroundColor: isDark ? '#374151' : '#F9FAFB' }
                    ]}
                    onPress={() => handleCategoryPress(category.id, category.name)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.popularEmoji}>{getCategoryIcon(category.name)}</Text>
                    <Text style={[styles.popularName, { color: isDark ? '#FFFFFF' : '#111827' }]} numberOfLines={1}>
                      {category.name}
                    </Text>
                    <Text style={[styles.popularCount, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                      {category.count}
                    </Text>
                  </TouchableOpacity>
                ))}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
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
  headerText: {
    marginLeft: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#6B7280',
  },
  content: {
    flex: 1,
    paddingTop: 20,
  },
  categoriesGrid: {
    paddingHorizontal: 20,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  categoryIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  categoryEmoji: {
    fontSize: 24,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  categoryMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  categoryCount: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
  categoryDescription: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
  },
  popularSection: {
    paddingHorizontal: 20,
    paddingTop: 32,
    paddingBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  popularGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  popularCard: {
    width: '48%',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  popularEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  popularName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 4,
  },
  popularCount: {
    fontSize: 12,
    color: '#6B7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginVertical: 16,
    color: '#111827',
  },
  retryButton: {
    backgroundColor: '#1E40AF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});