import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  StyleSheet,
  useColorScheme,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, FolderOpen, SlidersHorizontal } from 'lucide-react-native';
import { PostCard } from '../../components/ui/PostCard';
import { PostCardSkeleton } from '../../components/ui/LoadingSkeleton';
import { WordPressService } from '../../services/wordpress';
import { useNewsStore } from '../../store/newsStore';
import { WordPressPost } from '../../types/wordpress';

export default function CategoryDetailScreen() {
  const { id, name } = useLocalSearchParams();
  const router = useRouter();
  const systemColorScheme = useColorScheme();
  const { darkMode, categoryPosts, setCategoryPosts } = useNewsStore();
  const isDark = darkMode !== undefined ? darkMode : systemColorScheme === 'dark';

  const [posts, setPosts] = useState<WordPressPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState<'date' | 'title'>('date');

  const categoryId = Number(id);
  const categoryName = name ? decodeURIComponent(name as string) : 'Category';

  useEffect(() => {
    loadCategoryPosts();
    // Reset posts and page when category changes
    return () => {
      setPosts([]);
      setPage(1);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId, sortBy]);

  const loadCategoryPosts = async (pageNumber = 1, refresh = false) => {
    if (refresh) {
      setRefreshing(true);
    } else if (pageNumber === 1) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }

    try {
      const result = await WordPressService.getPosts({
        categories: [categoryId],
        page: pageNumber,
        per_page: 15,
        orderby: sortBy,
        order: 'desc',
      });

      if (pageNumber === 1) {
        setPosts(result.posts);
        setCategoryPosts(categoryId, result.posts);
      } else {
        setPosts(prevPosts => [...prevPosts, ...result.posts]);
      }

      setTotalPages(result.totalPages || 1);
      setPage(pageNumber);
    } catch (error) {
      console.error('Error loading category posts:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  };

  const onRefresh = () => {
    loadCategoryPosts(1, true);
  };

  const loadMore = () => {
    if (!loadingMore && page < totalPages) {
      loadCategoryPosts(page + 1);
    }
  };

  const toggleSort = () => {
    const newSort = sortBy === 'date' ? 'title' : 'date';
    setSortBy(newSort);
  };

  const renderPost = ({ item }: { item: WordPressPost }) => (
    <PostCard post={item} />
  );

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.loadingFooter}>
        <PostCardSkeleton />
      </View>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyState}>
      <FolderOpen size={48} color={isDark ? '#6B7280' : '#9CA3AF'} />
      <Text style={[styles.emptyTitle, { color: isDark ? '#FFFFFF' : '#111827' }]}>
        No articles found
      </Text>
      <Text style={[styles.emptySubtitle, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
        This category doesn't have any articles yet
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#111827' : '#F9FAFB' }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      
      {/* Header */}
      <View style={[styles.header, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()} accessibilityLabel="Go back">
          <ArrowLeft size={24} color={isDark ? '#FFFFFF' : '#111827'} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={[styles.headerTitle, { color: isDark ? '#FFFFFF' : '#111827' }]} numberOfLines={1}>
            {categoryName}
          </Text>
          <Text style={[styles.headerSubtitle, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
            {posts.length} {posts.length === 1 ? 'article' : 'articles'}
          </Text>
        </View>
        <TouchableOpacity style={styles.sortButton} onPress={toggleSort} accessibilityLabel="Toggle sort">
          <SlidersHorizontal size={20} color={isDark ? '#FFFFFF' : '#111827'} />
        </TouchableOpacity>
      </View>

      {/* Sort Indicator */}
      <View style={[styles.sortIndicator, { backgroundColor: isDark ? '#374151' : '#F3F4F6' }]}>
        <Text style={[styles.sortText, { color: isDark ? '#FFFFFF' : '#6B7280' }]}>
          Sorted by {sortBy === 'date' ? 'Latest' : 'Title'}
        </Text>
      </View>

      {loading && posts.length === 0 ? (
        <View style={styles.loadingContainer}>
          <PostCardSkeleton />
          <PostCardSkeleton />
          <PostCardSkeleton />
        </View>
      ) : (
        <FlatList
          data={posts}
          renderItem={renderPost}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          onEndReached={loadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={renderEmpty}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 4,
    marginRight: 16,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  sortButton: {
    padding: 8,
    marginLeft: 8,
  },
  sortIndicator: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    backgroundColor: '#F3F4F6',
  },
  sortText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  loadingContainer: {
    padding: 20,
  },
  listContent: {
    padding: 20,
    paddingBottom: 40,
  },
  loadingFooter: {
    paddingVertical: 20,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 80,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
});