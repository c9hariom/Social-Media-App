import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  User, 
  Mail, 
  MapPin, 
  Globe, 
  Calendar, 
  Users, 
  MessageCircle, 
  Heart, 
  Share2,
  ArrowLeft,
  UserPlus,
  UserCheck
} from 'lucide-react';
import { apiService } from '../../services/api';
import { useAuthStore } from '../../store/auth';
import { toast } from 'react-hot-toast';
import { User as UserType, Post } from '../../types';
import PostFeed from '../dashboard/PostFeed';

const PublicProfile: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuthStore();
  const [user, setUser] = useState<UserType | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [postsCount, setPostsCount] = useState(0);

  useEffect(() => {
    if (username) {
      fetchUserProfile();
    }
  }, [username]);

  const fetchUserProfile = async () => {
    try {
      setIsLoading(true);
      const userData = await apiService.getUserByUsername(username!);
      setUser(userData);
      setIsFollowing(userData.is_following || false);
      setFollowersCount(userData.followers_count || 0);
      setFollowingCount(userData.following_count || 0);
      setPostsCount(userData.posts_count || 0);

      // Try to fetch user's posts, but don't fail if endpoint doesn't exist
      try {
        const userPosts = await apiService.getUserPosts(userData.id);
        setPosts(userPosts);
      } catch (postsError) {
        console.log('User posts endpoint not available, skipping posts fetch');
        setPosts([]);
      }
    } catch (error: any) {
      console.error('Error fetching user profile:', error);
      if (error.response?.status === 404) {
        toast.error('User not found');
      } else {
        toast.error('Failed to load user profile');
      }
      navigate('/');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFollow = async () => {
    if (!currentUser) {
      toast.error('Please login to follow users');
      return;
    }

    try {
      if (isFollowing) {
        await apiService.unfollowUser(user!.id);
        setIsFollowing(false);
        setFollowersCount(prev => prev - 1);
        toast.success('Unfollowed successfully');
      } else {
        await apiService.followUser(user!.id);
        setIsFollowing(true);
        setFollowersCount(prev => prev + 1);
        toast.success('Followed successfully');
      }
    } catch (error: any) {
      toast.error('Failed to follow/unfollow user');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">User Not Found</h2>
          <p className="text-gray-600 mb-4">The user you're looking for doesn't exist.</p>
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">@{user.username}</h1>
              <p className="text-sm text-gray-600">Public Profile</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Card */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-lg p-6 sticky top-6"
            >
              {/* Profile Picture */}
              <div className="text-center mb-6">
                <img
                  src={user.profile_picture || 'https://via.placeholder.com/120'}
                  alt={user.full_name}
                  className="w-24 h-24 rounded-full object-cover mx-auto border-4 border-gray-200"
                />
                <h2 className="text-xl font-bold text-gray-900 mt-4">{user.full_name}</h2>
                <p className="text-gray-600">@{user.username}</p>
                
                {user.is_verified && (
                  <div className="inline-flex items-center mt-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                    <span>✓ Verified</span>
                  </div>
                )}
              </div>

              {/* Bio */}
              {user.bio && (
                <div className="mb-6">
                  <p className="text-gray-700 text-center">{user.bio}</p>
                </div>
              )}

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{postsCount}</div>
                  <div className="text-sm text-gray-600">Posts</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{followersCount}</div>
                  <div className="text-sm text-gray-600">Followers</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{followingCount}</div>
                  <div className="text-sm text-gray-600">Following</div>
                </div>
              </div>

              {/* Follow Button */}
              {currentUser && currentUser.id !== user.id && (
                <button
                  onClick={handleFollow}
                  className={`w-full py-2 px-4 rounded-lg font-medium transition-colors ${
                    isFollowing
                      ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  {isFollowing ? (
                    <div className="flex items-center justify-center space-x-2">
                      <UserCheck className="w-4 h-4" />
                      <span>Following</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center space-x-2">
                      <UserPlus className="w-4 h-4" />
                      <span>Follow</span>
                    </div>
                  )}
                </button>
              )}

              {/* Profile Info */}
              <div className="mt-6 space-y-3">
                {user.email && (
                  <div className="flex items-center space-x-3 text-gray-600">
                    <Mail className="w-4 h-4" />
                    <span className="text-sm">{user.email}</span>
                  </div>
                )}
                
                {user.location && (
                  <div className="flex items-center space-x-3 text-gray-600">
                    <MapPin className="w-4 h-4" />
                    <span className="text-sm">{user.location}</span>
                  </div>
                )}
                
                {user.website && (
                  <div className="flex items-center space-x-3 text-gray-600">
                    <Globe className="w-4 h-4" />
                    <a 
                      href={user.website} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:underline"
                    >
                      {user.website}
                    </a>
                  </div>
                )}
                
                <div className="flex items-center space-x-3 text-gray-600">
                  <Calendar className="w-4 h-4" />
                  <span className="text-sm">
                    Joined {new Date(user.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Posts Feed */}
          <div className="lg:col-span-2">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Posts by {user.full_name}
                </h3>
                
                {posts.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <MessageCircle className="w-8 h-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No posts yet</h3>
                    <p className="text-gray-600">This user hasn't shared any posts yet.</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {posts.map((post, index) => (
                      <motion.div
                        key={post.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="border border-gray-200 rounded-lg p-4"
                      >
                        <div className="flex items-center space-x-3 mb-3">
                          <img
                            src={post.profile_picture || 'https://via.placeholder.com/32'}
                            alt={post.full_name}
                            className="w-8 h-8 rounded-full object-cover"
                          />
                          <div>
                            <h4 className="font-semibold text-gray-900">{post.full_name}</h4>
                            <p className="text-sm text-gray-600">@{post.username}</p>
                          </div>
                        </div>
                        
                        <p className="text-gray-800 mb-3">{post.content}</p>
                        
                        {/* Media */}
                        {post.media_url && (
                          <div className="mb-3">
                            {post.media_type === 'image' ? (
                              <img
                                src={post.media_url}
                                alt="Post media"
                                className="w-full max-h-96 object-cover rounded-lg"
                              />
                            ) : post.media_type === 'video' ? (
                              <video
                                src={post.media_url}
                                controls
                                className="w-full max-h-96 rounded-lg"
                              />
                            ) : null}
                          </div>
                        )}

                        {/* Location */}
                        {post.location && (
                          <div className="flex items-center space-x-2 text-gray-600 mb-3">
                            <MapPin className="w-4 h-4" />
                            <span className="text-sm">{post.location}</span>
                          </div>
                        )}

                        {/* Tags */}
                        {post.tags && post.tags.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-3">
                            {post.tags.map((tag, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                        
                        <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                          <div className="flex items-center space-x-4 text-gray-500">
                            <div className="flex items-center space-x-1">
                              <Heart className="w-4 h-4" />
                              <span className="text-sm">{post.likes_count}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <MessageCircle className="w-4 h-4" />
                              <span className="text-sm">{post.comments_count}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Share2 className="w-4 h-4" />
                              <span className="text-sm">Share</span>
                            </div>
                          </div>
                          <span className="text-xs text-gray-500">
                            {new Date(post.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublicProfile;
