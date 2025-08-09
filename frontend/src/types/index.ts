export interface User {
  id: string;
  username: string;
  email: string;
  full_name: string;
  bio?: string;
  profile_picture?: string;
  cover_picture?: string;
  location?: string;
  website?: string;
  birth_date?: string;
  is_private: boolean;
  is_verified: boolean;
  followers_count: number;
  following_count: number;
  posts_count: number;
  created_at: string;
  is_following?: boolean;
  is_followed_by?: boolean;
  is_myself?: boolean;
}

export interface MediaEmbed {
  type: string;
  url: string;
  title?: string;
  artist?: string;
  platform?: string;
}

export interface Location {
  latitude: number;
  longitude: number;
  address?: string;
  city?: string;
  country?: string;
}

export interface TaggedUser {
  user_id: string;
  username: string;
  full_name: string;
}

export interface Post {
  id: string;
  content: string;
  media_url?: string;
  media_type?: string;
  location?: string;
  tags?: string[];
  is_public: boolean;
  user_id: string;
  username: string;
  full_name: string;
  profile_picture?: string;
  likes_count: number;
  comments_count: number;
  created_at: string;
  updated_at: string;
  is_liked?: boolean;
}

export interface Story {
  id: string;
  content: string;
  image_url?: string;
  background_color: string;
  text_color: string;
  font_size: number;
  is_public: boolean;
  user_id: string;
  username: string;
  full_name: string;
  user_profile_picture?: string;
  views_count: number;
  created_at: string;
  expires_at: string;
  is_viewed?: boolean;
  is_owned?: boolean;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: {
    id: string;
    username: string;
    email: string;
    full_name: string;
    profile_picture?: string;
    is_verified?: boolean;
  };
}

export interface LoginForm {
  username: string;
  password: string;
}

export interface RegisterForm {
  username: string;
  email: string;
  full_name: string;
  password: string;
  confirmPassword: string;
}

export interface CreatePostForm {
  content: string;
  media_url?: string;
  media_type?: string;
  location?: string;
  tags?: string[];
  is_public: boolean;
}

export interface CreateStoryForm {
  content: string;
  image_url?: string;
  background_color: string;
  text_color: string;
  font_size: number;
  is_public: boolean;
}

export interface ApiResponse<T> {
  data?: T;
  message?: string;
  error?: string;
}

export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  username: string;
  full_name: string;
  profile_picture?: string;
  content: string;
  parent_id?: string;
  replies_count: number;
  likes_count: number;
  is_liked: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateCommentForm {
  content: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasNext: boolean;
  hasPrev: boolean;
}
