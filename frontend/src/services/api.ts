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
  ApiResponse 
} from '../types';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    console.log('API Service: Initializing with base URL:', process.env.REACT_APP_API_URL);
    
    this.api = axios.create({
      baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8000',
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
        // If 401 error, simply logout and redirect to login
        if (error.response?.status === 401) {
          this.handleAuthFailure();
        }
        return Promise.reject(error);
      }
    );
  }

  private handleAuthFailure() {
    // Clear user data
    localStorage.removeItem('user');
    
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

  async uploadMedia(formData: FormData): Promise<{ url: string; media_type: string }> {
    const response = await this.api.post('/posts/upload-media', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    // Convert relative URL to absolute URL
    const baseUrl = process.env.REACT_APP_API_URL;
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
    
    // Convert relative URL to absolute URL
    const baseUrl = process.env.REACT_APP_API_URL;
    const imageUrl = response.data.url.startsWith('http') 
      ? response.data.url 
      : `${baseUrl}${response.data.url}`;
    
    console.log('API Service: Final image URL:', imageUrl);
    
    return { 
      url: imageUrl,
      large_url: response.data.large_url ? `${baseUrl}${response.data.large_url}` : undefined,
      medium_url: response.data.medium_url ? `${baseUrl}${response.data.medium_url}` : undefined,
      small_url: response.data.small_url ? `${baseUrl}${response.data.small_url}` : undefined
    };
  }

  // User endpoints
  async getProfile(): Promise<User> {
    const response = await this.api.get('/users/profile');
    return response.data;
  }

  async updateProfile(data: Partial<User>): Promise<User> {
    const response = await this.api.put('/users/profile', data);
    return response.data;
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

  async searchUsers(query: string, limit: number = 20): Promise<User[]> {
    const response = await this.api.get('/users/search', {
      params: { q: query, limit },
    });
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
}

export const apiService = new ApiService();
