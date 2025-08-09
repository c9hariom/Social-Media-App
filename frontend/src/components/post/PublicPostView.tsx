import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, MessageCircle, Share2, MoreHorizontal, MapPin, Eye, X, Trash2, Flag, Share, ArrowLeft, Home, MessageSquare } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { apiService } from '../../services/api';
import { useAuthStore } from '../../store/auth';
import { Post } from '../../types';
import { getMediaUrl } from '../../utils/mediaUtils';
import { updateMetaTags, generatePostMetaData, resetMetaTags } from '../../utils/metaUtils';
import InstagramCommentSection from '../common/InstagramCommentSection';
import Header from '../dashboard/Header';
import Sidebar from '../dashboard/Sidebar';
import ProfilePanel from '../dashboard/ProfilePanel';
import MobileBottomNav from '../common/MobileBottomNav';
import MobileSidebar from '../common/MobileSidebar';
import Dashboard from '../dashboard/Dashboard';

const PublicPostView: React.FC = () => {
  const { postId } = useParams<{ postId: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<Post | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user: currentUser, logout } = useAuthStore();

  useEffect(() => {
    if (postId) {
      fetchPost(postId);
    }
    
    // Cleanup meta tags when component unmounts
    return () => {
      resetMetaTags();
    };
  }, [postId]);

  // Update meta tags when post loads
  useEffect(() => {
    if (post) {
      const metaData = generatePostMetaData(post);
      updateMetaTags(metaData);
    }
  }, [post]);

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
      console.log('PublicPostView - Fetching post with ID:', id);
      const postData = await apiService.getPost(id);
      console.log('PublicPostView - Fetched post data:', postData);
      console.log('PublicPostView - Setting post data to state');
      setPost(postData);
      console.log('PublicPostView - Post data set successfully');
    } catch (error: any) {
      console.error('PublicPostView - Error fetching post:', error);
      console.error('PublicPostView - Error status:', error.response?.status);
      console.error('PublicPostView - Error data:', error.response?.data);
      
      if (error.response?.status === 404) {
        console.log('PublicPostView - Post not found (404)');
        toast.error('Post not found');
      } else if (error.response?.status === 401) {
        console.log('PublicPostView - Post not available (401)');
        toast.error('This post is not available');
      } else if (error.response?.status === 500) {
        console.log('PublicPostView - Server error (500):', error.response?.data);
        toast.error('Server error loading post. Please try again.');
      } else {
        console.log('PublicPostView - Other error:', error.message);
        toast.error('Failed to load post');
      }
      
      // Set post to null to show "not found" message instead of navigating away
      console.log('PublicPostView - Setting post to null due to error');
      setPost(null);
    } finally {
      console.log('PublicPostView - Setting loading to false');
      setIsLoading(false);
    }
  };

  const requireAuth = (action: () => void) => {
    if (!currentUser) {
      toast.error('Please login to continue');
      navigate('/login');
      return;
    }
    action();
  };

  const handleProfileClick = () => {
    if (!post) return;
    if (post.user_id === currentUser?.id) {
      navigate('/profile');
    } else {
      navigate(`/user/${post.username}`);
    }
  };

  const handleLike = async () => {
    if (!post) return;
    requireAuth(async () => {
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
    });
  };

  const handleComment = () => {
    requireAuth(() => {
      toast.success('Comment functionality coming soon');
    });
  };

  const handleDeletePost = async () => {
    if (!post) return;
    requireAuth(async () => {
      if (!window.confirm('Are you sure you want to delete this post?')) {
        return;
      }

      try {
        await apiService.deletePost(post.id);
        setOpenMenu(false);
        toast.success('Post deleted successfully!');
        navigate('/');
      } catch (error) {
        console.error('Error deleting post:', error);
        toast.error('Failed to delete post');
      }
    });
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
        if ((error as Error).name !== 'AbortError') {
          // Fallback to rich clipboard text
          const clipboardText = `${shareText}\n${shareUrl}${post.media_url ? `\n\n📸 Image: ${window.location.origin}${getMediaUrl(post.media_url)}` : ''}`;
          await navigator.clipboard.writeText(clipboardText);
          toast.success('Rich post content copied to clipboard!');
        }
      }
    } else {
      try {
        // Fallback for desktop browsers with rich content
        const clipboardText = `${shareText}\n${shareUrl}${post.media_url ? `\n\n📸 Image: ${window.location.origin}${getMediaUrl(post.media_url)}` : ''}`;
        await navigator.clipboard.writeText(clipboardText);
        toast.success('Rich post content copied to clipboard!');
      } catch (error) {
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
      toast.error('Unable to copy. Share this link: ' + shareUrl);
    }
    
    setOpenMenu(false);
  };

  const handleReportPost = () => {
    requireAuth(() => {
      toast.success('Report functionality coming soon');
      setOpenMenu(false);
    });
  };

  const handleImageClick = (imageUrl: string) => {
    setSelectedImage(imageUrl);
  };

  const closeImageModal = () => {
    setSelectedImage(null);
  };

  const isOwnPost = () => {
    return post?.user_id === currentUser?.id;
  };

  const handleHomeClick = () => {
    navigate('/');
    setSidebarOpen(false);
  };

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  console.log('PublicPostView - Render state:', { isLoading, post: !!post, currentUser: !!currentUser });

  if (isLoading) {
    console.log('PublicPostView - Showing loading state');
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!post) {
    console.log('PublicPostView - Showing post not found state');
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Post not found</h2>
          <p className="text-gray-600 mb-4">The post you're looking for doesn't exist or has been deleted.</p>
          <button
            onClick={() => navigate('/')}
            className="text-blue-600 hover:text-blue-700"
          >
            Go back to home
          </button>
        </div>
      </div>
    );
  }

  // If user is logged in, use the dashboard layout
  if (currentUser) {
    console.log('PublicPostView - User is logged in, rendering Dashboard');
    return <Dashboard activeTab="post" />;
  }

  console.log('PublicPostView - No user logged in, rendering guest layout');

  // Guest layout - similar to PublicProfile guest layout
  return (
    <>
      <div className="min-h-screen bg-gray-50">
        {/* Guest Header */}
        <div className="fixed top-0 left-0 right-0 z-50 bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => navigate(-1)}
                  className="text-gray-600 hover:text-gray-900 p-2 rounded-full hover:bg-gray-100 transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold text-sm">S</span>
                  </div>
                  <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    SocialApp
                  </span>
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <button
                  onClick={() => navigate('/')}
                  className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Home"
                >
                  <Home className="w-5 h-5" />
                </button>
                <button
                  onClick={() => navigate('/login')}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  Login
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="pt-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-lg p-6"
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
                          console.log('PublicPostView - Profile picture failed to load:', post.profile_picture);
                          (e.target as HTMLImageElement).style.display = 'none';
                          const fallback = (e.target as HTMLElement).nextElementSibling as HTMLElement;
                          if (fallback) fallback.style.display = 'flex';
                        }}
                        onLoad={(e) => {
                          console.log('PublicPostView - Profile picture loaded successfully');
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
                          src={getMediaUrl(post.media_url)}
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
                        src={getMediaUrl(post.media_url)}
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
        </div>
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

export default PublicPostView;
