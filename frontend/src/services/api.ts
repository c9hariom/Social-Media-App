import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { 
  User, 
  Post, 
  Story, 
  AuthResponse, 
  LoginForm, 
  RegisterForm, 
  CreatePostForm, 
  CreateStoryForm,
  Comment,
  ApiResponse 
} from '../types';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    console.log('API Service: Initializing with base URL:', process.env.REACT_APP_API_URL);
    
    this.api = axios.create({
      baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8000/api',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
      withCredentials: true, // Enable cookies
    });

    // Response interceptor to handle authentication failures
    this.api.interceptors.response.use(
      (response) => response,
      async (error) => {
        // If 401 error, only redirect to login if we're not on a public page
        if (error.response?.status === 401) {
          const currentPath = window.location.pathname;
          const isPublicPage = currentPath.startsWith('/post/') || 
                              currentPath.startsWith('/user/') || 
                              currentPath === '/login' || 
                              currentPath === '/register';
          
          // Only redirect to login if we're not on a public page
          if (!isPublicPage) {
            this.handleAuthFailure();
          }
        }
        return Promise.reject(error);
      }
    );
  }

  private handleAuthFailure() {
    // Clear all possible auth-related localStorage keys
    localStorage.removeItem('user');
    localStorage.removeItem('auth-storage'); // Zustand persist key
    localStorage.removeItem('auth'); // Alternative key
    
    // Clear all auth-related data
    Object.keys(localStorage).forEach(key => {
      if (key.includes('auth') || key.includes('user')) {
        localStorage.removeItem(key);
      }
    });
    
    // Redirect to login
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  }

  // Auth endpoints
  async register(data: RegisterForm): Promise<ApiResponse<{ message: string; email_sent: boolean }>> {
    const response = await this.api.post('/auth/register', data);
    return response.data;
  }

  async login(data: LoginForm): Promise<AuthResponse> {
    const response = await this.api.post('/auth/login', data);
    return response.data;
  }

  async logout(): Promise<ApiResponse<{ message: string }>> {
    const response = await this.api.post('/auth/logout');
    return response.data;
  }

  async refreshToken(): Promise<any> {
    try {
      const response = await this.api.post('/auth/refresh');
      return response.data;
    } catch (error) {
      console.error('API Service: refreshToken error:', error);
      throw error;
    }
  }

  async forgotPassword(email: string): Promise<ApiResponse<{ message: string }>> {
    const response = await this.api.post('/auth/forgot-password', { email });
    return response.data;
  }

  async resetPassword(token: string, newPassword: string): Promise<ApiResponse<{ message: string }>> {
    const response = await this.api.post('/auth/reset-password', { token, new_password: newPassword });
    return response.data;
  }

  async verifyEmail(token: string): Promise<ApiResponse<{ message: string }>> {
    const response = await this.api.post('/auth/verify-email', { token });
    return response.data;
  }

  // Check authentication status
  async checkAuth(): Promise<any> {
    try {
      const response = await this.api.get('/auth/me');
      return response.data;
    } catch (error) {
      console.error('API Service: checkAuth error:', error);
      throw error;
    }
  }



  async uploadMedia(formData: FormData): Promise<{ url: string; media_type: string }> {
    const response = await this.api.post('/posts/upload-media', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    // Convert relative URL to absolute URL
    const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:8000';
    const mediaUrl = response.data.url.startsWith('http') 
      ? response.data.url 
      : `${baseUrl}${response.data.url}`;
    
    return { 
      url: mediaUrl,
      media_type: response.data.media_type 
    };
  }

  async uploadProfileImage(formData: FormData): Promise<{ url: string; large_url?: string; medium_url?: string; small_url?: string }> {
    console.log('API Service: Starting profile image upload...');
    const response = await this.api.post('/users/upload-profile-image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    console.log('API Service: Upload response:', response.data);
    
    // The backend should now return absolute URLs
    return response.data;
  }

  // User endpoints
  async getProfile(): Promise<User> {
    const response = await this.api.get('/users/profile');
    const userData = response.data;
    
    console.log('API Service: getProfile - raw response:', userData);
    console.log('API Service: getProfile - profile_picture field:', userData.profile_picture);
    
    return userData;
  }

  async updateProfile(data: Partial<User>): Promise<User> {
    const response = await this.api.put('/users/profile', data);
    const userData = response.data;
    
    console.log('API Service: updateProfile - profile_picture URL:', userData.profile_picture);
    return userData;
  }

  async getUser(userId: string): Promise<User> {
    const response = await this.api.get(`/users/${userId}`);
    return response.data;
  }

  async getUserByUsername(username: string): Promise<User> {
    const response = await this.api.get(`/users/username/${username}`);
    return response.data;
  }

  async followUser(userId: string): Promise<ApiResponse<{ message: string }>> {
    const response = await this.api.post(`/users/follow/${userId}`);
    return response.data;
  }

  async unfollowUser(userId: string): Promise<ApiResponse<{ message: string }>> {
    const response = await this.api.delete(`/users/follow/${userId}`);
    return response.data;
  }

  async searchUsers(query: string, skip: number = 0, limit: number = 20): Promise<User[]> {
    console.log('API Service: searchUsers called with query:', query, 'skip:', skip, 'limit:', limit);
    const response = await this.api.get('/search-users', {
      params: { search: query, skip, limit }
    });
    console.log('API Service: searchUsers response:', response.data);
    return response.data;
  }

  // Get users that current user is following
  async getFollowing(): Promise<User[]> {
    const response = await this.api.get('/users/following');
    return response.data;
  }

  // Get suggested users (users not followed by current user)
  async getSuggestions(page: number = 1, limit: number = 20): Promise<User[]> {
    const skip = (page - 1) * limit; // Convert page to skip
    const response = await this.api.get(`/users/suggestions?skip=${skip}&limit=${limit}`);
    return response.data;
  }

  // Post endpoints
  async createPost(data: CreatePostForm): Promise<Post> {
    const response = await this.api.post('/posts', data);
    return response.data;
  }

  async getPosts(page: number = 1, limit: number = 20, activityType?: string): Promise<Post[]> {
    console.log('API Service: Fetching posts with params:', { page, limit, activityType });
    const response = await this.api.get('/posts', {
      params: { page, limit, activity_type: activityType },
    });
    console.log('API Service: Posts response:', response.data);
    return response.data;
  }

  async getUserPosts(userId: string, page: number = 1, limit: number = 20): Promise<Post[]> {
    const response = await this.api.get(`/posts/user/${userId}`, {
      params: { page, limit },
    });
    return response.data;
  }

  async getPost(postId: string): Promise<Post> {
    const response = await this.api.get(`/posts/${postId}`);
    return response.data;
  }

  async updatePost(postId: string, data: Partial<CreatePostForm>): Promise<Post> {
    const response = await this.api.put(`/posts/${postId}`, data);
    return response.data;
  }

  async deletePost(postId: string): Promise<ApiResponse<{ message: string }>> {
    const response = await this.api.delete(`/posts/${postId}`);
    return response.data;
  }

  async likePost(postId: string): Promise<ApiResponse<{ message: string }>> {
    const response = await this.api.post(`/posts/${postId}/like`);
    return response.data;
  }

  async unlikePost(postId: string): Promise<ApiResponse<{ message: string }>> {
    const response = await this.api.delete(`/posts/${postId}/like`);
    return response.data;
  }

  // Story endpoints
  async createStory(data: CreateStoryForm): Promise<Story> {
    const response = await this.api.post('/stories', data);
    return response.data;
  }

  async getStories(): Promise<Story[]> {
    const response = await this.api.get('/stories');
    return response.data;
  }

  async getUserStories(userId: string): Promise<Story[]> {
    const response = await this.api.get(`/stories/user/${userId}`);
    return response.data;
  }

  async getStory(storyId: string): Promise<Story> {
    const response = await this.api.get(`/stories/${storyId}`);
    return response.data;
  }

  async viewStory(storyId: string): Promise<ApiResponse<{ message: string }>> {
    const response = await this.api.post(`/stories/${storyId}/view`);
    return response.data;
  }

  async deleteStory(storyId: string): Promise<ApiResponse<{ message: string }>> {
    const response = await this.api.delete(`/stories/${storyId}`);
    return response.data;
  }

  // Chat methods
  async getChatConversations(): Promise<any[]> {
    const response = await this.api.get('/chat/conversations');
    return response.data;
  }

  async getChatConversation(userId: string, page: number = 1, limit: number = 50): Promise<any> {
    const response = await this.api.get(`/chat/conversation/${userId}?page=${page}&limit=${limit}`);
    return response.data;
  }

  async sendMessage(recipientId: string, content: string): Promise<any> {
    const response = await this.api.post('/chat/send', {
      recipient_id: recipientId,
      content: content
    });
    return response.data;
  }

  async markMessagesRead(userId: string): Promise<any> {
    const response = await this.api.put(`/chat/mark-read/${userId}`);
    return response.data;
  }

  // Comment endpoints
  async getComments(postId: string, page: number = 1, limit: number = 20): Promise<Comment[]> {
    const skip = (page - 1) * limit;
    const response = await this.api.get(`/comments/${postId}?skip=${skip}&limit=${limit}`);
    return response.data;
  }

  async createComment(postId: string, content: string, parentId?: string): Promise<Comment> {
    const response = await this.api.post(`/comments/${postId}`, { 
      content, 
      parent_id: parentId 
    });
    return response.data;
  }

  async getCommentReplies(commentId: string, page: number = 1, limit: number = 20): Promise<Comment[]> {
    const skip = (page - 1) * limit;
    const response = await this.api.get(`/comments/${commentId}/replies?skip=${skip}&limit=${limit}`);
    return response.data;
  }

  async updateComment(commentId: string, content: string): Promise<Comment> {
    const response = await this.api.put(`/comments/${commentId}`, { content });
    return response.data;
  }

  async deleteComment(commentId: string): Promise<void> {
    const response = await this.api.delete(`/comments/${commentId}`);
    return response.data;
  }

  async likeComment(commentId: string): Promise<void> {
    await this.api.post(`/comments/${commentId}/like`);
  }

  async unlikeComment(commentId: string): Promise<void> {
    await this.api.delete(`/comments/${commentId}/like`);
  }
}

export const apiService = new ApiService();
