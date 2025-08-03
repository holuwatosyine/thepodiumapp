import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import { WordPressPost } from '../types/wordpress';

export interface CachedArticle {
  id: number;
  post: WordPressPost;
  cachedAt: string;
  imagesCached: string[];
  fullContent: string;
  estimatedSize: number;
}

export interface OfflineSettings {
  enabled: boolean;
  autoCache: boolean;
  maxCacheSize: number; // in MB
  cacheImages: boolean;
  cacheOnWifiOnly: boolean;
  maxAge: number; // in days
}

class OfflineService {
  private cacheDir: string;
  private settings: OfflineSettings = {
    enabled: true,
    autoCache: true,
    maxCacheSize: 500, // 500MB
    cacheImages: true,
    cacheOnWifiOnly: true,
    maxAge: 7, // 7 days
  };

  constructor() {
    this.cacheDir = `${FileSystem.documentDirectory}offline_cache/`;
  }

  async initialize(): Promise<void> {
    // Create cache directory
    const dirInfo = await FileSystem.getInfoAsync(this.cacheDir);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(this.cacheDir, { intermediates: true });
    }

    // Load settings
    await this.loadSettings();

    // Clean up old cache
    await this.cleanupOldCache();
  }

  async cacheArticle(post: WordPressPost, priority: 'high' | 'normal' | 'low' = 'normal'): Promise<void> {
    if (!this.settings.enabled) return;

    try {
      // Check cache size limits
      const currentSize = await this.getCacheSize();
      if (currentSize > this.settings.maxCacheSize * 1024 * 1024) {
        await this.cleanupCache();
      }

      // Extract and cache images
      const cachedImages: string[] = [];
      let fullContent = post.content.rendered;

      if (this.settings.cacheImages) {
        const imageUrls = this.extractImageUrls(fullContent);
        for (const imageUrl of imageUrls) {
          try {
            const cachedImagePath = await this.cacheImage(imageUrl);
            if (cachedImagePath) {
              cachedImages.push(cachedImagePath);
              fullContent = fullContent.replace(imageUrl, cachedImagePath);
            }
          } catch (error) {
            console.warn('Failed to cache image:', imageUrl, error);
          }
        }
      }

      // Cache the article
      const cachedArticle: CachedArticle = {
        id: post.id,
        post,
        cachedAt: new Date().toISOString(),
        imagesCached: cachedImages,
        fullContent,
        estimatedSize: this.estimateSize(post, cachedImages),
      };

      const filePath = `${this.cacheDir}article_${post.id}.json`;
      await FileSystem.writeAsStringAsync(filePath, JSON.stringify(cachedArticle));

      // Update cache index
      await this.updateCacheIndex(post.id, priority);

      console.log(`Article ${post.id} cached successfully`);
    } catch (error) {
      console.error('Error caching article:', error);
    }
  }

  async getCachedArticle(postId: number): Promise<CachedArticle | null> {
    try {
      const filePath = `${this.cacheDir}article_${postId}.json`;
      const fileInfo = await FileSystem.getInfoAsync(filePath);
      
      if (!fileInfo.exists) return null;

      const content = await FileSystem.readAsStringAsync(filePath);
      const cachedArticle: CachedArticle = JSON.parse(content);

      // Check if cache is still valid
      const cacheAge = Date.now() - new Date(cachedArticle.cachedAt).getTime();
      const maxAge = this.settings.maxAge * 24 * 60 * 60 * 1000;

      if (cacheAge > maxAge) {
        await this.removeCachedArticle(postId);
        return null;
      }

      return cachedArticle;
    } catch (error) {
      console.error('Error reading cached article:', error);
      return null;
    }
  }

  async getAllCachedArticles(): Promise<CachedArticle[]> {
    try {
      const files = await FileSystem.readDirectoryAsync(this.cacheDir);
      const articleFiles = files.filter(file => file.startsWith('article_') && file.endsWith('.json'));
      
      const cachedArticles: CachedArticle[] = [];
      
      for (const file of articleFiles) {
        try {
          const content = await FileSystem.readAsStringAsync(`${this.cacheDir}${file}`);
          const cachedArticle: CachedArticle = JSON.parse(content);
          cachedArticles.push(cachedArticle);
        } catch (error) {
          console.warn('Error reading cached article file:', file, error);
        }
      }

      return cachedArticles.sort((a, b) => 
        new Date(b.cachedAt).getTime() - new Date(a.cachedAt).getTime()
      );
    } catch (error) {
      console.error('Error getting cached articles:', error);
      return [];
    }
  }

  async removeCachedArticle(postId: number): Promise<void> {
    try {
      const filePath = `${this.cacheDir}article_${postId}.json`;
      const fileInfo = await FileSystem.getInfoAsync(filePath);
      
      if (fileInfo.exists) {
        // Remove cached images
        const content = await FileSystem.readAsStringAsync(filePath);
        const cachedArticle: CachedArticle = JSON.parse(content);
        
        for (const imagePath of cachedArticle.imagesCached) {
          try {
            await FileSystem.deleteAsync(imagePath, { idempotent: true });
          } catch (error) {
            console.warn('Error deleting cached image:', imagePath, error);
          }
        }

        // Remove article file
        await FileSystem.deleteAsync(filePath);
        
        // Update cache index
        await this.removeFromCacheIndex(postId);
      }
    } catch (error) {
      console.error('Error removing cached article:', error);
    }
  }

  async isArticleCached(postId: number): Promise<boolean> {
    try {
      const filePath = `${this.cacheDir}article_${postId}.json`;
      const fileInfo = await FileSystem.getInfoAsync(filePath);
      return fileInfo.exists;
    } catch (error) {
      return false;
    }
  }

  async getCacheSize(): Promise<number> {
    try {
      const files = await FileSystem.readDirectoryAsync(this.cacheDir);
      let totalSize = 0;

      for (const file of files) {
        const fileInfo = await FileSystem.getInfoAsync(`${this.cacheDir}${file}`);
        if (fileInfo.exists && !fileInfo.isDirectory) {
          totalSize += fileInfo.size || 0;
        }
      }

      return totalSize;
    } catch (error) {
      console.error('Error calculating cache size:', error);
      return 0;
    }
  }

  async getCacheStats(): Promise<{
    articleCount: number;
    totalSize: number;
    oldestCache: string | null;
    newestCache: string | null;
  }> {
    const cachedArticles = await this.getAllCachedArticles();
    const totalSize = await this.getCacheSize();

    return {
      articleCount: cachedArticles.length,
      totalSize,
      oldestCache: cachedArticles.length > 0 
        ? cachedArticles[cachedArticles.length - 1].cachedAt 
        : null,
      newestCache: cachedArticles.length > 0 
        ? cachedArticles[0].cachedAt 
        : null,
    };
  }

  async clearCache(): Promise<void> {
    try {
      const files = await FileSystem.readDirectoryAsync(this.cacheDir);
      
      for (const file of files) {
        await FileSystem.deleteAsync(`${this.cacheDir}${file}`, { idempotent: true });
      }

      // Clear cache index
      await AsyncStorage.removeItem('offlineCacheIndex');
      
      console.log('Cache cleared successfully');
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }

  private async cacheImage(imageUrl: string): Promise<string | null> {
    try {
      const filename = this.getImageFilename(imageUrl);
      const localPath = `${this.cacheDir}${filename}`;
      
      // Check if image already cached
      const fileInfo = await FileSystem.getInfoAsync(localPath);
      if (fileInfo.exists) {
        return localPath;
      }

      // Download and cache image
      const downloadResult = await FileSystem.downloadAsync(imageUrl, localPath);
      
      if (downloadResult.status === 200) {
        return localPath;
      } else {
        console.warn('Failed to download image:', imageUrl, downloadResult.status);
        return null;
      }
    } catch (error) {
      console.error('Error caching image:', imageUrl, error);
      return null;
    }
  }

  private extractImageUrls(html: string): string[] {
    const imageRegex = /<img[^>]+src="([^">]+)"/g;
    const urls: string[] = [];
    let match;

    while ((match = imageRegex.exec(html)) !== null) {
      urls.push(match[1]);
    }

    return urls;
  }

  private getImageFilename(url: string): string {
    const urlParts = url.split('/');
    const filename = urlParts[urlParts.length - 1];
    const timestamp = Date.now();
    return `img_${timestamp}_${filename}`;
  }

  private estimateSize(post: WordPressPost, cachedImages: string[]): number {
    const postJson = JSON.stringify(post);
    // FIX: Blob is not available in React Native, estimate size by string length
    const baseSize = postJson.length * 2; // 2 bytes per char (UTF-16)
    // Estimate image sizes (rough approximation)
    const estimatedImageSize = cachedImages.length * 100 * 1024; // 100KB per image average
    return baseSize + estimatedImageSize;
  }

  private async updateCacheIndex(postId: number, priority: 'high' | 'normal' | 'low'): Promise<void> {
    try {
      const indexStr = await AsyncStorage.getItem('offlineCacheIndex');
      const index = indexStr ? JSON.parse(indexStr) : {};
      
      index[postId] = {
        priority,
        cachedAt: new Date().toISOString(),
      };

      await AsyncStorage.setItem('offlineCacheIndex', JSON.stringify(index));
    } catch (error) {
      console.error('Error updating cache index:', error);
    }
  }

  private async removeFromCacheIndex(postId: number): Promise<void> {
    try {
      const indexStr = await AsyncStorage.getItem('offlineCacheIndex');
      if (!indexStr) return;

      const index = JSON.parse(indexStr);
      delete index[postId];

      await AsyncStorage.setItem('offlineCacheIndex', JSON.stringify(index));
    } catch (error) {
      console.error('Error removing from cache index:', error);
    }
  }

  private async cleanupOldCache(): Promise<void> {
    try {
      const cachedArticles = await this.getAllCachedArticles();
      const maxAge = this.settings.maxAge * 24 * 60 * 60 * 1000;
      const now = Date.now();

      for (const article of cachedArticles) {
        const cacheAge = now - new Date(article.cachedAt).getTime();
        if (cacheAge > maxAge) {
          await this.removeCachedArticle(article.id);
        }
      }
    } catch (error) {
      console.error('Error cleaning up old cache:', error);
    }
  }

  private async cleanupCache(): Promise<void> {
    try {
      const cachedArticles = await this.getAllCachedArticles();
      
      // Remove oldest articles until we're under the size limit
      const targetSize = this.settings.maxCacheSize * 0.8 * 1024 * 1024; // 80% of max size
      let currentSize = await this.getCacheSize();

      const sortedByDate = cachedArticles.sort((a, b) => 
        new Date(a.cachedAt).getTime() - new Date(b.cachedAt).getTime()
      );

      for (const article of sortedByDate) {
        if (currentSize <= targetSize) break;
        
        await this.removeCachedArticle(article.id);
        currentSize -= article.estimatedSize;
      }
    } catch (error) {
      console.error('Error cleaning up cache:', error);
    }
  }

  async updateSettings(newSettings: Partial<OfflineSettings>): Promise<void> {
    this.settings = { ...this.settings, ...newSettings };
    await AsyncStorage.setItem('offlineSettings', JSON.stringify(this.settings));
  }

  private async loadSettings(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem('offlineSettings');
      if (stored) {
        this.settings = { ...this.settings, ...JSON.parse(stored) };
      }
    } catch (error) {
      console.error('Error loading offline settings:', error);
    }
  }

  getSettings(): OfflineSettings {
    return this.settings;
  }

  // Auto-cache popular or bookmarked articles
  async autoCacheRecommended(posts: WordPressPost[], bookmarkedIds: number[]): Promise<void> {
    if (!this.settings.enabled || !this.settings.autoCache) return;

    // Cache bookmarked articles with high priority
    for (const post of posts) {
      if (bookmarkedIds.includes(post.id)) {
        const isCached = await this.isArticleCached(post.id);
        if (!isCached) {
          await this.cacheArticle(post, 'high');
        }
      }
    }

    // Cache recent popular articles with normal priority
    const recentPosts = posts.slice(0, 10);
    for (const post of recentPosts) {
      const isCached = await this.isArticleCached(post.id);
      if (!isCached) {
        await this.cacheArticle(post, 'normal');
      }
    }
  }
}

export const offlineService = new OfflineService();