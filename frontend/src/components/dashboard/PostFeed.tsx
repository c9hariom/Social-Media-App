import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Heart, MessageCircle, Share2, MoreHorizontal, Music, Video, MapPin, Car, Users, Utensils } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { apiService } from '../../services/api';
import { useAuthStore } from '../../store/auth';
import { Post } from '../../types';

const PostFeed: React.FC = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuthStore();

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const postsData = await apiService.getPosts();
      // Ensure postsData is an array and handle any unexpected data
      if (Array.isArray(postsData)) {
        setPosts(postsData);
      } else {
        console.error('Expected array of posts, got:', postsData);
        setPosts([]);
      }
    } catch (error: any) {
      toast.error('Failed to load posts');
      console.error('Error fetching posts:', error);
      setPosts([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLike = async (postId: string) => {
    try {
      await apiService.likePost(postId);
      // Update the post in the list
      setPosts(posts.map(post => 
        post.id === postId 
          ? { ...post, is_liked: !post.is_liked, likes_count: post.is_liked ? post.likes_count - 1 : post.likes_count + 1 }
          : post
      ));
    } catch (error: any) {
      toast.error('Failed to like post');
    }
  };

  const getActivityIcon = (activityType: string) => {
    switch (activityType) {
      case 'music':
        return <Music className="w-4 h-4" />;
      case 'video':
        return <Video className="w-4 h-4" />;
      case 'location':
        return <MapPin className="w-4 h-4" />;
      case 'car':
        return <Car className="w-4 h-4" />;
      case 'meeting':
        return <Users className="w-4 h-4" />;
      case 'food':
        return <Utensils className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const getActivityColor = (activityType: string) => {
    switch (activityType) {
      case 'music':
        return 'bg-purple-500';
      case 'video':
        return 'bg-red-500';
      case 'location':
        return 'bg-green-500';
      case 'car':
        return 'bg-blue-500';
      case 'meeting':
        return 'bg-indigo-500';
      case 'food':
        return 'bg-orange-500';
      default:
        return 'bg-gray-500';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <MessageCircle className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No posts yet</h3>
        <p className="text-gray-600">Be the first to share your daily activities!</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {posts.map((post, index) => (
        <motion.div
          key={post.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="bg-white rounded-xl shadow-lg p-6"
        >
          {/* Post Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <img
                src={post.user_profile_picture || 'https://via.placeholder.com/40'}
                alt={post.full_name}
                className="w-10 h-10 rounded-full"
              />
              <div>
                <h4 className="font-semibold text-gray-900">{post.full_name}</h4>
                <p className="text-sm text-gray-600">@{post.username}</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              {getActivityIcon(post.activity_type) && (
                <div className={`p-1 rounded-full ${getActivityColor(post.activity_type)} text-white`}>
                  {getActivityIcon(post.activity_type)}
                </div>
              )}
              <button className="text-gray-400 hover:text-gray-600">
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Post Content */}
          <div className="mb-4">
            <p className="text-gray-800 mb-3">{post.content}</p>
            
            {/* Media Embed */}
            {post.media_embed && (
              <div className="bg-gray-50 rounded-lg p-3 mb-3">
                <div className="flex items-center space-x-2">
                  {getActivityIcon(post.media_embed.type)}
                  <div>
                    <p className="font-medium text-gray-900">{post.media_embed.title}</p>
                    {post.media_embed.artist && (
                      <p className="text-sm text-gray-600">{post.media_embed.artist}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Images */}
            {post.images && post.images.length > 0 && (
              <div className="grid grid-cols-2 gap-2 mb-3">
                {post.images.slice(0, 4).map((image, idx) => (
                  <img
                    key={idx}
                    src={image}
                    alt={`Post image ${idx + 1}`}
                    className="w-full h-32 object-cover rounded-lg"
                  />
                ))}
              </div>
            )}

            {/* Location */}
            {post.location && (
              <div className="flex items-center space-x-2 text-gray-600 mb-3">
                <MapPin className="w-4 h-4" />
                <span className="text-sm">{post.location.address}</span>
              </div>
            )}

            {/* Tagged Users */}
            {post.tagged_users && post.tagged_users.length > 0 && (
              <div className="flex items-center space-x-2 mb-3">
                <Users className="w-4 h-4 text-gray-400" />
                <div className="flex space-x-1">
                  {post.tagged_users.map((taggedUser, idx) => (
                    <span key={taggedUser.user_id} className="text-sm text-blue-600">
                      @{taggedUser.username}
                      {idx < (post.tagged_users?.length || 0) - 1 && ', '}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Tags */}
            {post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {post.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Post Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-200">
            <div className="flex items-center space-x-6">
              <button
                onClick={() => handleLike(post.id)}
                className={`flex items-center space-x-2 transition-colors ${
                  post.is_liked ? 'text-red-500' : 'text-gray-400 hover:text-red-500'
                }`}
              >
                <Heart className={`w-5 h-5 ${post.is_liked ? 'fill-current' : ''}`} />
                <span className="text-sm">{post.likes_count}</span>
              </button>
              
              <button className="flex items-center space-x-2 text-gray-400 hover:text-blue-500 transition-colors">
                <MessageCircle className="w-5 h-5" />
                <span className="text-sm">{post.comments_count}</span>
              </button>
              
              <button className="flex items-center space-x-2 text-gray-400 hover:text-green-500 transition-colors">
                <Share2 className="w-5 h-5" />
                <span className="text-sm">{post.shares_count}</span>
              </button>
            </div>
            
            <span className="text-xs text-gray-500">
              {new Date(post.created_at).toLocaleDateString()}
            </span>
          </div>
        </motion.div>
      ))}
    </div>
  );
};

export default PostFeed;
