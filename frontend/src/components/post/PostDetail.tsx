import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, MessageCircle, Share2, MoreHorizontal, MapPin, Eye, X, Trash2, Flag, Share, ArrowLeft } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { apiService } from '../../services/api';
import { useAuthStore } from '../../store/auth';
import { Post } from '../../types';
import { getMediaUrl } from '../../utils/mediaUtils';
import InstagramCommentSection from '../common/InstagramCommentSection';

const PostDetail: React.FC = () => {
  const { postId } = useParams<{ postId: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<Post | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState(false);
  const { user } = useAuthStore();

  useEffect(() => {
    if (postId) {
      fetchPost(postId);
    }
  }, [postId]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (openMenu) {
        setOpenMenu(false);
      }
    };

    if (openMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openMenu]);

  const fetchPost = async (id: string) => {
    try {
      setIsLoading(true);
      const postData = await apiService.getPost(id);
      console.log('PostDetail - Fetched post data:', postData); // Debug log
      console.log('PostDetail - Profile picture URL:', postData.profile_picture); // Debug profile pic
      setPost(postData);
    } catch (error) {
      console.error('Error fetching post:', error);
      toast.error('Failed to load post');
      navigate('/'); // Redirect to home if post not found
    } finally {
      setIsLoading(false);
    }
  };

  const handleProfileClick = () => {
    if (!post) return;
    if (post.user_id === user?.id) {
      navigate('/profile');
    } else {
      navigate(`/user/${post.username}`);
    }
  };

  const handleLike = async () => {
    if (!post) return;
    
    // Redirect to login if not authenticated
    if (!user) {
      toast.error('Please login to like posts');
      navigate('/login');
      return;
    }
    
    try {
      if (post.is_liked) {
        await apiService.unlikePost(post.id);
        setPost({ ...post, is_liked: false, likes_count: post.likes_count - 1 });
        toast.success('Post unliked');
      } else {
        await apiService.likePost(post.id);
        setPost({ ...post, is_liked: true, likes_count: post.likes_count + 1 });
        toast.success('Post liked');
      }
    } catch (error) {
      console.error('Error toggling like:', error);
      toast.error('Failed to update like status');
    }
  };

  const handleDeletePost = async () => {
    if (!post) return;
    
    // Redirect to login if not authenticated
    if (!user) {
      toast.error('Please login to delete posts');
      navigate('/login');
      return;
    }
    
    if (!window.confirm('Are you sure you want to delete this post?')) {
      return;
    }

    try {
      await apiService.deletePost(post.id);
      setOpenMenu(false);
      toast.success('Post deleted successfully!');
      navigate('/'); // Redirect to home after deletion
    } catch (error) {
      console.error('Error deleting post:', error);
      toast.error('Failed to delete post');
    }
  };

  const handleSharePost = async () => {
    if (!post) return;
    
    const shareUrl = `${window.location.origin}/post/${post.id}`;
    const shareTitle = `${post.full_name} on SocialApp`;
    
    // Create rich description with post preview
    const postPreview = post.content.length > 150 ? 
      post.content.slice(0, 150) + '...' : 
      post.content;
    
    const shareText = `📝 "${postPreview}"\n\n👤 By ${post.full_name} (@${post.username})\n💬 ${post.comments_count} comments • ❤️ ${post.likes_count} likes\n\n🔗 Read more:`;
    
    // For rich sharing with image metadata
    const shareData: any = {
      title: shareTitle,
      text: shareText,
      url: shareUrl,
    };
    
    // Add image if available (for apps that support it)
    if (post.media_url && post.media_type === 'image') {
      shareData.files = [{
        name: 'post-image.jpg',
        type: 'image/jpeg',
        // Note: files property is experimental and not widely supported
      }];
    }
    
    // Check if Web Share API is supported (mobile browsers)
    if ('share' in navigator && navigator.share) {
      try {
        // Combine text and URL for more reliable sharing
        const fullShareText = `${shareText}\n\n${shareUrl}`;
        
        await navigator.share({
          title: shareTitle,
          text: fullShareText,
        });
        toast.success('Post shared successfully!');
      } catch (error) {
        // User cancelled sharing or error occurred
        if ((error as Error).name !== 'AbortError') {
          // Fallback to rich clipboard text
          const clipboardText = `${shareText}\n${shareUrl}${post.media_url ? `\n\n📸 Image: ${window.location.origin}${getMediaUrl(post.media_url)}` : ''}`;
          await navigator.clipboard.writeText(clipboardText);
          toast.success('Rich post content copied to clipboard!');
        }
      }
    } else {
      // Fallback for desktop browsers with rich content
      try {
        const clipboardText = `${shareText}\n${shareUrl}${post.media_url ? `\n\n📸 Image: ${window.location.origin}${getMediaUrl(post.media_url)}` : ''}`;
        await navigator.clipboard.writeText(clipboardText);
        toast.success('Rich post content copied to clipboard!');
      } catch (error) {
        // If clipboard API fails, show the link
        toast.error('Unable to copy. Share this link: ' + shareUrl);
      }
    }
    
    setOpenMenu(false);
  };

  const handleCopyLink = async () => {
    if (!post) return;
    
    const shareUrl = `${window.location.origin}/post/${post.id}`;
    
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Link copied to clipboard!');
    } catch (error) {
      // If clipboard API fails, show the link
      toast.error('Unable to copy. Share this link: ' + shareUrl);
    }
    
    setOpenMenu(false);
  };

  const handleReportPost = () => {
    toast.success('Report functionality coming soon');
    setOpenMenu(false);
  };

  const handleImageClick = (imageUrl: string) => {
    setSelectedImage(imageUrl);
  };

  const closeImageModal = () => {
    setSelectedImage(null);
  };

  const isOwnPost = () => {
    return post?.user_id === user?.id;
  };

  const handleComment = () => {
    if (!user) {
      toast.error('Please login to comment on posts');
      navigate('/login');
      return;
    }
    // TODO: Implement comment functionality
    toast.success('Comment functionality coming soon');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Post not found</h2>
        <p className="text-gray-600 mb-4">The post you're looking for doesn't exist or has been deleted.</p>
        <button
          onClick={() => navigate('/')}
          className="text-blue-600 hover:text-blue-700"
        >
          Go back to home
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="max-w-2xl mx-auto">
        {/* Header with back button */}
        <div className="flex items-center space-x-4 mb-6">
          <button
            onClick={() => navigate(-1)}
            className="text-gray-600 hover:text-gray-900 p-2 rounded-full hover:bg-gray-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-semibold text-gray-900">Post</h1>
        </div>

        {/* Post Content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl shadow-sm border border-gray-200 p-6"
        >
          {/* Post Header */}
          <div className="flex items-center justify-between mb-4">
            <div 
              className="flex items-center space-x-3 cursor-pointer hover:opacity-80 transition-opacity"
              onClick={handleProfileClick}
            >
              <div className="relative">
                {post.profile_picture ? (
                  <img
                    src={getMediaUrl(post.profile_picture)}
                    alt={post.full_name}
                    className="w-12 h-12 rounded-full object-cover"
                    onError={(e) => {
                      console.log('PostDetail - Profile picture failed to load:', post.profile_picture);
                      (e.target as HTMLImageElement).style.display = 'none';
                      const fallback = (e.target as HTMLElement).nextElementSibling as HTMLElement;
                      if (fallback) fallback.style.display = 'flex';
                    }}
                    onLoad={(e) => {
                      console.log('PostDetail - Profile picture loaded successfully');
                      const fallback = (e.target as HTMLElement).nextElementSibling as HTMLElement;
                      if (fallback) fallback.style.display = 'none';
                    }}
                  />
                ) : null}
                <div 
                  className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-lg"
                  style={{ display: post.profile_picture ? 'none' : 'flex' }}
                >
                  {(post.full_name?.[0] || post.username?.[0] || 'U').toUpperCase()}
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">{post.full_name}</h4>
                <p className="text-sm text-gray-600">@{post.username}</p>
              </div>
            </div>
            
            <div className="relative">
              <button 
                className="text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100 transition-colors"
                onClick={() => setOpenMenu(!openMenu)}
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>

              {/* Dropdown Menu */}
              <AnimatePresence>
                {openMenu && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -10 }}
                    transition={{ duration: 0.1 }}
                    className="absolute right-0 top-full mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50"
                  >
                    {isOwnPost() ? (
                      // Menu for own posts
                      <>
                        <button
                          onClick={handleDeletePost}
                          className="w-full px-4 py-2 text-left text-red-600 hover:bg-red-50 flex items-center space-x-2 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Delete Post</span>
                        </button>
                        <button
                          onClick={handleCopyLink}
                          className="w-full px-4 py-2 text-left text-gray-700 hover:bg-gray-50 flex items-center space-x-2 transition-colors"
                        >
                          <Share className="w-4 h-4" />
                          <span>Copy Link</span>
                        </button>
                      </>
                    ) : (
                      // Menu for other users' posts
                      <>
                        <button
                          onClick={handleCopyLink}
                          className="w-full px-4 py-2 text-left text-gray-700 hover:bg-gray-50 flex items-center space-x-2 transition-colors"
                        >
                          <Share className="w-4 h-4" />
                          <span>Copy Link</span>
                        </button>
                        <button
                          onClick={handleReportPost}
                          className="w-full px-4 py-2 text-left text-red-600 hover:bg-red-50 flex items-center space-x-2 transition-colors"
                        >
                          <Flag className="w-4 h-4" />
                          <span>Report Post</span>
                        </button>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Post Content */}
          <div className="mb-6">
            <p className="text-gray-800 mb-4 leading-relaxed">{post.content}</p>
            
            {/* Media */}
            {post.media_url && (
              <div className="mb-4">
                {post.media_type === 'image' ? (
                  <div className="relative group cursor-pointer" onClick={() => handleImageClick(post.media_url!)}>
                    <img
                      src={post.media_url}
                      alt="Post media"
                      className="w-full max-h-96 object-cover rounded-lg hover:opacity-95 transition-opacity duration-200"
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all duration-200 rounded-lg flex items-center justify-center">
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center space-x-2 text-white">
                        <Eye className="w-5 h-5" />
                        <span className="text-sm font-medium">View full image</span>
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
              <div className="flex items-center space-x-2 text-gray-600 mb-4">
                <MapPin className="w-4 h-4" />
                <span className="text-sm">{post.location}</span>
              </div>
            )}

            {/* Tags */}
            {post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {post.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* Post timestamp */}
            <div className="text-sm text-gray-500 mb-4">
              {new Date(post.created_at).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </div>
          </div>

          {/* Post Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-200">
            <div className="flex items-center space-x-8">
              <button
                onClick={handleLike}
                className={`flex items-center space-x-2 transition-colors ${
                  post.is_liked ? 'text-red-500' : 'text-gray-400 hover:text-red-500'
                }`}
              >
                <Heart className={`w-5 h-5 ${post.is_liked ? 'fill-current' : ''}`} />
                <span className="font-medium">{post.likes_count}</span>
              </button>
              
              <button 
                className="flex items-center space-x-2 text-gray-400 cursor-default"
                title="Comments are shown below"
              >
                <MessageCircle className="w-5 h-5" />
                <span className="font-medium">{post.comments_count}</span>
              </button>
              
              <button 
                onClick={handleSharePost}
                className="flex items-center space-x-2 text-gray-400 hover:text-green-500 transition-colors"
              >
                <Share2 className="w-5 h-5" />
                <span>Share</span>
              </button>
            </div>
          </div>
        </motion.div>
        
        {/* Comment Section */}
        {post && (
          <div className="bg-white">
            <InstagramCommentSection postId={post.id} isOnPostDetailPage={true} />
          </div>
        )}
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

export default PostDetail;
