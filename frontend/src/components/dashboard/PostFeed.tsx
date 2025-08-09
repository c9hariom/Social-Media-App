import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Heart, MessageCircle, Share2, MoreHorizontal, MapPin, Eye, X } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { apiService } from '../../services/api';
import { useAuthStore } from '../../store/auth';
import { Post } from '../../types';

const PostFeed: React.FC = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const { user, logout } = useAuthStore();

  useEffect(() => {
    fetchPosts();
    
    // Listen for post creation events to refresh feed
    const handlePostCreated = () => {
      console.log('PostFeed: Post created event received, refreshing feed...');
      fetchPosts();
    };
    
    window.addEventListener('postCreated', handlePostCreated);
    
    return () => {
      window.removeEventListener('postCreated', handlePostCreated);
    };
  }, []);

  const fetchPosts = async () => {
    try {
      console.log('PostFeed: Starting to fetch posts...');
      const postsData = await apiService.getPosts();
      console.log('PostFeed: Received posts data:', postsData);
      
      // Ensure postsData is an array and handle any unexpected data
      if (Array.isArray(postsData)) {
        console.log('PostFeed: Setting posts array with', postsData.length, 'posts');
        setPosts(postsData);
        
        // If no posts exist, create a test post
        if (postsData.length === 0) {
          console.log('PostFeed: No posts found, creating test post...');
          try {
            await apiService.createPost({
              content: "Hello! This is my first post on SocialApp! 🎉",
              location: "",
              tags: ["first-post", "welcome"],
              is_public: true,
              media_url: "",
              media_type: ""
            });
            // Fetch posts again after creating test post
            const newPostsData = await apiService.getPosts();
            if (Array.isArray(newPostsData)) {
              setPosts(newPostsData);
            }
          } catch (error) {
            console.error('PostFeed: Error creating test post:', error);
          }
        }
      } else {
        console.error('PostFeed: Expected array of posts, got:', postsData);
        setPosts([]);
      }
    } catch (error: any) {
      console.error('PostFeed: Error fetching posts:', error);
      
      // Check if it's an authentication error (401)
      if (error.response?.status === 401) {
        console.log('PostFeed: Authentication failed, logging out...');
        toast.error('Session expired. Please login again.');
        await handleLogout();
        return;
      }
      
      // Check if it's a network error (backend not running)
      if (error.message === 'Network Error' || error.code === 'ERR_NETWORK') {
        console.log('PostFeed: Network error - backend may not be running');
        toast.error('Cannot connect to server. Please check if the backend is running.');
        // Don't logout on network errors, just show the error
        setPosts([]);
        return;
      }
      
      toast.error(`Failed to load posts: ${error.message || 'Unknown error'}`);
      setPosts([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      // Call backend logout endpoint
      await apiService.logout();
    } catch (error) {
      console.error('Logout error:', error);
      // Continue with logout even if backend call fails
    } finally {
      // Clear local state
      logout();
      // Redirect to login
      window.location.href = '/login';
    }
  };

  const handleLike = async (postId: string) => {
    try {
      const post = posts.find(p => p.id === postId);
      if (!post) return;

      if (post.is_liked) {
        await apiService.unlikePost(postId);
        // Update local state
        setPosts(prevPosts => 
          prevPosts.map(p => 
            p.id === postId 
              ? { ...p, is_liked: false, likes_count: p.likes_count - 1 }
              : p
          )
        );
        toast.success('Post unliked');
      } else {
        await apiService.likePost(postId);
        // Update local state
        setPosts(prevPosts => 
          prevPosts.map(p => 
            p.id === postId 
              ? { ...p, is_liked: true, likes_count: p.likes_count + 1 }
              : p
          )
        );
        toast.success('Post liked');
      }
    } catch (error: any) {
      console.error('Error toggling like:', error);
      toast.error('Failed to update like status');
    }
  };

  const handleImageClick = (imageUrl: string) => {
    setSelectedImage(imageUrl);
  };

  const closeImageModal = () => {
    setSelectedImage(null);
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
    <>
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
                  src={post.profile_picture || 'https://via.placeholder.com/40'}
                  alt={post.full_name}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div>
                  <h4 className="font-semibold text-gray-900">{post.full_name}</h4>
                  <p className="text-sm text-gray-600">@{post.username}</p>
                </div>
              </div>
              
              <button className="text-gray-400 hover:text-gray-600">
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </div>

            {/* Post Content */}
            <div className="mb-4">
              <p className="text-gray-800 mb-3">{post.content}</p>
              
              {/* Media */}
              {post.media_url && (
                <div className="mb-3">
                                     {post.media_type === 'image' ? (
                     <div className="relative group cursor-pointer" onClick={() => post.media_url && handleImageClick(post.media_url)}>
                      <img
                        src={post.media_url}
                        alt="Post media"
                        className="w-full max-h-96 object-cover rounded-lg hover:opacity-95 transition-opacity duration-200"
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all duration-200 rounded-lg flex items-center justify-center">
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center space-x-2 text-white">
                          <Eye className="w-5 h-5" />
                          <span className="text-sm font-medium">Click to view full image</span>
                        </div>
                      </div>
                    </div>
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
                  <span className="text-sm">Share</span>
                </button>
              </div>
              
              <span className="text-xs text-gray-500">
                {new Date(post.created_at).toLocaleDateString()}
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Image Modal */}
      {selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center p-4 z-50">
          <div className="relative max-w-4xl max-h-full">
            <button
              onClick={closeImageModal}
              className="absolute top-4 right-4 bg-black bg-opacity-50 text-white rounded-full p-2 hover:bg-opacity-70 transition-all duration-200"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={selectedImage}
              alt="Full size image"
              className="max-w-full max-h-full object-contain"
            />
          </div>
        </div>
      )}
    </>
  );
};

export default PostFeed;
