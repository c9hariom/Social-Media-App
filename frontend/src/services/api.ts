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
    const apiUrl = process.env.REACT_APP_API_URL;
    if (!apiUrl) {
      throw new Error('REACT_APP_API_URL environment variable is required');
    }

    this.api = axios.create({
      baseURL: apiUrl,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('access_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle token refresh
    this.api.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            const refreshToken = localStorage.getItem('refresh_token');
            if (refreshToken) {
              const response = await this.refreshToken(refreshToken);
              localStorage.setItem('access_token', response.access_token);
              
              originalRequest.headers.Authorization = `Bearer ${response.access_token}`;
              return this.api(originalRequest);
            }
          } catch (refreshError) {
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            localStorage.removeItem('user');
            window.location.href = '/login';
          }
        }

        return Promise.reject(error);
      }
    );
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

  async refreshToken(refreshToken: string): Promise<{ access_token: string; token_type: string }> {
    const response = await this.api.post('/auth/refresh', { refresh_token: refreshToken });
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

  async logout(): Promise<ApiResponse<{ message: string }>> {
    const response = await this.api.post('/auth/logout');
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

  async uploadProfileImage(formData: FormData): Promise<{ url: string }> {
    const response = await this.api.post('/users/upload-profile-image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    // Convert relative URL to absolute URL
    const baseUrl = process.env.REACT_APP_API_URL;
    const imageUrl = response.data.url.startsWith('http') 
      ? response.data.url 
      : `${baseUrl}${response.data.url}`;
    
    return { url: imageUrl };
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
    const response = await this.api.get('/posts', {
      params: { page, limit, activity_type: activityType },
    });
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
