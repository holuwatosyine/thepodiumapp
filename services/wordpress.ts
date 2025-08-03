import axios from 'axios';
import { WordPressPost, WordPressCategory, WordPressMedia, WordPressAuthor } from '../types/wordpress';

const BASE_URL = 'https://thepodiummedia.com/wp-json/wp/v2';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
});

export class WordPressService {
  static async getPosts(params?: {
    page?: number;
    per_page?: number;
    categories?: number[];
    search?: string;
    orderby?: string;
    order?: 'asc' | 'desc';
    _embed?: boolean;
  }): Promise<{ posts: WordPressPost[]; totalPages: number }> {
    try {
      const response = await api.get('/posts', {
        params: {
          _embed: true,
          per_page: 10,
          ...params,
        },
      });

      // FIX: Handle both possible header keys for total pages
      const totalPages =
        parseInt(
          response.headers['x-wp-totalpages'] ||
          response.headers['x-wp-totalPages'] ||
          '1'
        );
      return { posts: response.data, totalPages };
    } catch (error) {
      console.error('Error fetching posts:', error);
      throw error;
    }
  }

  static async getPostBySlug(slug: string): Promise<WordPressPost | null> {
    try {
      const response = await api.get('/posts', {
        params: {
          slug,
          _embed: true,
        },
      });

      return response.data[0] || null;
    } catch (error) {
      console.error('Error fetching post by slug:', error);
      throw error;
    }
  }

  static async getPostById(id: number): Promise<WordPressPost | null> {
    try {
      const response = await api.get(`/posts/${id}`, {
        params: {
          _embed: true,
        },
      });

      return response.data;
    } catch (error) {
      console.error('Error fetching post by ID:', error);
      throw error;
    }
  }

  static async getCategories(): Promise<WordPressCategory[]> {
    try {
      const response = await api.get('/categories', {
        params: {
          per_page: 100,
          orderby: 'count',
          order: 'desc',
        },
      });

      return response.data;
    } catch (error) {
      console.error('Error fetching categories:', error);
      throw error;
    }
  }

  static async getAuthors(): Promise<WordPressAuthor[]> {
    try {
      const response = await api.get('/users', {
        params: {
          per_page: 100,
        },
      });

      return response.data;
    } catch (error) {
      console.error('Error fetching authors:', error);
      throw error;
    }
  }

  static async getMedia(id: number): Promise<WordPressMedia | null> {
    try {
      const response = await api.get(`/media/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching media:', error);
      return null;
    }
  }

  static async searchPosts(query: string, page = 1): Promise<{ posts: WordPressPost[]; totalPages: number }> {
    return this.getPosts({
      search: query,
      page,
      _embed: true,
    });
  }

  static getRelatedPosts(post: WordPressPost, limit = 5): Promise<{ posts: WordPressPost[]; totalPages: number }> {
    const categoryIds = post.categories?.slice(0, 2) || [];
    return this.getPosts({
      categories: categoryIds,
      per_page: limit + 1,
      _embed: true,
    }).then(result => ({
      posts: result.posts.filter(p => p.id !== post.id).slice(0, limit),
      totalPages: result.totalPages,
    }));
  }
}

export { WordPressPost };
