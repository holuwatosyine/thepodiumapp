import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  useColorScheme,
  Share,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import RenderHtml from 'react-native-render-html';
import { 
  ArrowLeft, 
  Bookmark, 
  BookmarkCheck, 
  Share2, 
  Clock, 
  User,
  Eye,
  Volume2,
} from 'lucide-react-native';
import { WordPressService } from '../../services/wordpress';
import { useNewsStore } from '../../store/newsStore';
import { WordPressPost } from '../../types/wordpress';
import PostCard from '../../components/ui/PostCard';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import {AISummaryCard } from '../../components/ui/AISummaryCard';
import TTSControls from '../../components/ui/TTSControls';

const { width } = Dimensions.get('window');

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const systemColorScheme = useColorScheme();
  const { darkMode, isBookmarked, addBookmark, removeBookmark } = useNewsStore();
  const isDark = darkMode !== undefined ? darkMode : systemColorScheme === 'dark';

  const [post, setPost] = useState<WordPressPost | null>(null);
  const [relatedPosts, setRelatedPosts] = useState<WordPressPost[]>([]);
  const [loading, setLoading] = useState(true);

  // TTS modal state
  const [showTTS, setShowTTS] = useState(false);

  useEffect(() => {
    if (id) {
      loadPost();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadPost = async () => {
    setLoading(true);
    try {
      const postData = await WordPressService.getPostById(Number(id));
      if (postData) {
        setPost(postData);
        // Load related posts
        const related = await WordPressService.getRelatedPosts(postData);
        setRelatedPosts(related.posts);
      }
    } catch (error) {
      console.error('Error loading post:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBookmark = () => {
    if (post) {
      if (isBookmarked(post.id)) {
        removeBookmark(post.id);
      } else {
        addBookmark(post);
      }
    }
  };

  const handleShare = async () => {
    if (post) {
      try {
        await Share.share({
          message: `${stripHtml(post.title?.rendered ?? '')}\n\n${post.link ?? ''}`,
          title: stripHtml(post.title?.rendered ?? ''),
        });
      } catch (error) {
        console.error('Error sharing post:', error);
      }
    }
  };

  const stripHtml = (html: string) => {
    return html ? html.replace(/<[^>]*>/g, '').trim() : '';
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getReadingTime = (content: string) => {
    const wordsPerMinute = 200;
    const words = stripHtml(content).split(/\s+/).length;
    const minutes = Math.ceil(words / wordsPerMinute);
    return `${minutes} min read`;
  };

  if (loading || !post) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#111827' : '#FFFFFF' }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ArrowLeft size={24} color={isDark ? '#FFFFFF' : '#111827'} />
          </TouchableOpacity>
          <View style={styles.headerActions}>
            <LoadingSkeleton width={24} height={24} borderRadius={12} style={{ marginRight: 16 }} />
            <LoadingSkeleton width={24} height={24} borderRadius={12} />
          </View>
        </View>
        <ScrollView style={styles.content}>
          <LoadingSkeleton width="100%" height={250} style={{ marginBottom: 20 }} />
          <LoadingSkeleton width="80%" height={24} style={{ marginBottom: 16 }} />
          <LoadingSkeleton width="100%" height={20} style={{ marginBottom: 8 }} />
          <LoadingSkeleton width="60%" height={20} style={{ marginBottom: 20 }} />
          <LoadingSkeleton width="100%" height={100} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  const featuredImage = post._embedded?.['wp:featuredmedia']?.[0]?.source_url;
  const author = post._embedded?.author?.[0];
  const category = post._embedded?.['wp:term']?.[0]?.[0];

  const htmlStyle = {
    body: {
      fontFamily: 'Inter',
      fontSize: 16,
      lineHeight: 26,
      color: isDark ? '#FFFFFF' : '#374151',
      backgroundColor: 'transparent',
    },
    p: {
      marginBottom: 16,
    },
    h1: {
      fontSize: 24,
      fontWeight: '700',
      color: isDark ? '#FFFFFF' : '#111827',
      marginBottom: 16,
    },
    h2: {
      fontSize: 20,
      fontWeight: '600',
      color: isDark ? '#F3F4F6' : '#1F2937',
      marginBottom: 12,
    },
    h3: {
      fontSize: 18,
      fontWeight: '600',
      color: isDark ? '#F3F4F6' : '#1F2937',
      marginBottom: 8,
    },
    a: {
      color: '#1E40AF',
      textDecorationLine: 'none',
    },
    blockquote: {
      borderLeftWidth: 4,
      borderLeftColor: '#1E40AF',
      paddingLeft: 16,
      marginLeft: 0,
      marginBottom: 16,
      fontStyle: 'italic',
    },
  };

  // Defensive: fallback values if post fields are missing
  const postContent = post.content?.rendered ?? '';
  const postTitle = post.title?.rendered ?? '';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#111827' : '#FFFFFF' }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={[styles.header, { backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color={isDark ? '#FFFFFF' : '#111827'} />
        </TouchableOpacity>
      </View>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {featuredImage ? (
          <Image
            source={{ uri: featuredImage }}
            style={styles.featuredImage}
            resizeMode="cover"
          />
        ) : null}
        <View style={styles.articleContent}>
          {category && (
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{category.name}</Text>
            </View>
          )}
          <Text style={[styles.title, { color: isDark ? '#FFFFFF' : '#111827' }]}>
            {stripHtml(postTitle)}
          </Text>
          <View style={styles.metaSection}>
            <View style={styles.authorSection}>
              <View style={[styles.authorAvatar, { backgroundColor: isDark ? '#374151' : '#F3F4F6' }]}>
                <User size={16} color={isDark ? '#FFFFFF' : '#6B7280'} />
              </View>
              <View>
                <Text style={[styles.authorName, { color: isDark ? '#FFFFFF' : '#111827' }]}>
                  {author?.name || 'Anonymous'}
                </Text>
                <View style={styles.metaRow}>
                  <Clock size={12} color={isDark ? '#9CA3AF' : '#6B7280'} />
                  <Text style={[styles.metaText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                    {formatDate(post.date)} • {getReadingTime(postContent)}
                  </Text>
                </View>
              </View>
            </View>
            <View style={styles.engagementStats}>
              <View style={styles.statItem}>
                <Eye size={14} color={isDark ? '#9CA3AF' : '#6B7280'} />
                <Text style={[styles.statText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                  1.2k
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.htmlContent}>
            <RenderHtml
              contentWidth={width - 40}
              source={{ html: postContent }}
              tagsStyles={htmlStyle}
            />
          </View>
          <View style={styles.actionBar}>
            <TouchableOpacity style={styles.actionButton} onPress={handleBookmark}>
              {isBookmarked(post.id) ? (
                <BookmarkCheck size={24} color="#F97316" />
              ) : (
                <Bookmark size={24} color={isDark ? '#FFFFFF' : '#111827'} />
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
              <Share2 size={24} color={isDark ? '#FFFFFF' : '#111827'} />
            </TouchableOpacity>
          </View>
          {/* Listen button at the bottom of the post */}
          <TouchableOpacity
            style={{
              alignSelf: 'center',
              marginVertical: 16,
              backgroundColor: '#3B82F6',
              borderRadius: 8,
              paddingVertical: 12,
              paddingHorizontal: 28,
            }}
            onPress={() => setShowTTS(true)}
          >
            <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16 }}>
              Listen to Article
            </Text>
          </TouchableOpacity>
          <TTSControls
            visible={showTTS}
            onClose={() => setShowTTS(false)}
            content={stripHtml(postContent)}
            title={stripHtml(postTitle)}
          />
          <AISummaryCard
            postId={post.id}
            title={stripHtml(postTitle)}
            content={postContent}
          />
          {relatedPosts.length > 0 && (
            <View style={styles.relatedSection}>
              <Text style={[styles.relatedTitle, { color: isDark ? '#FFFFFF' : '#111827' }]}>
                Related Articles
              </Text>
              {relatedPosts.map((relatedPost) => (
                <PostCard key={relatedPost.id} post={relatedPost} variant="compact" />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 4,
  },
  headerActions: {
    flexDirection: 'row',
  },
  actionButton: {
    padding: 8,
    marginLeft: 8,
  },
  content: {
    flex: 1,
  },
  featuredImage: {
    width: '100%',
    height: 250,
    resizeMode: 'cover',
  },
  articleContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  categoryBadge: {
    backgroundColor: '#1E40AF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    lineHeight: 36,
    marginBottom: 20,
  },
  metaSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  authorSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  authorAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  authorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
  engagementStats: {
    flexDirection: 'row',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 16,
  },
  statText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
  htmlContent: {
    marginBottom: 32,
  },
  relatedSection: {
    paddingHorizontal: 20,
    paddingVertical: 24,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  relatedTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginTop: 24,
    marginBottom: 24,
    gap: 16,
  },
});