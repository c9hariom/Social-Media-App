import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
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
import { getMediaUrl } from '../../utils/mediaUtils';
import Header from '../dashboard/Header';
import Sidebar from '../dashboard/Sidebar';
import ProfilePanel from '../dashboard/ProfilePanel';
import MobileBottomNav from '../common/MobileBottomNav';
import MobileSidebar from '../common/MobileSidebar';

const PublicProfile: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const { user: currentUser, logout } = useAuthStore();
  const [user, setUser] = useState<UserType | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [postsCount, setPostsCount] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);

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
      navigate('/login');
      return;
    }

    try {
      if (isFollowing) {
        await apiService.unfollowUser(user!.id);
        setIsFollowing(false);
        setFollowersCount(prev => prev - 1);
        toast.success(`Unfollowed ${user!.full_name}`);
      } else {
        await apiService.followUser(user!.id);
        setIsFollowing(true);
        setFollowersCount(prev => prev + 1);
        toast.success(`Following ${user!.full_name}`);
      }
    } catch (error) {
      toast.error('Failed to update follow status');
    }
  };

  // Helper function to check if user needs to login for actions
  const requireAuth = (action: () => void) => {
    if (!currentUser) {
      toast.error('Please login to continue');
      navigate('/login');
      return;
    }
    action();
  };

  // Handle post like functionality
  const handlePostLike = async (postId: string) => {
    if (!currentUser) {
      toast.error('Please login to like posts');
      navigate('/login');
      return;
    }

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
    } catch (error) {
      console.error('Error toggling like:', error);
      toast.error('Failed to update like status');
    }
  };

  const handlePostClick = (post: Post) => {
    navigate(`/post/${post.id}`);
  };

  const handleSharePost = async (post: Post) => {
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
  };

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const handleHomeClick = () => {
    navigate('/');
  };

  const handleCreatePost = () => {
    requireAuth(() => {
      console.log('Create post');
    });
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

  const renderPublicProfileContent = () => (
    <div className="space-y-6">
      {/* Public Profile Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-xl shadow-lg p-6"
      >
        <div className="flex items-center space-x-4 mb-6">
            <button
            onClick={() => navigate('/')}
              className="p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">@{user.username}</h1>
              <p className="text-sm text-gray-600">Public Profile</p>
        </div>
      </div>

        {/* Profile Info */}
        <div className="flex flex-col space-y-6 max-w-4xl mx-auto">
          {/* Profile Picture and Basic Info */}
          <div className="flex flex-col items-center space-y-4">
            <div className="flex-shrink-0">
              <img
                src={user.profile_picture || 'https://via.placeholder.com/100'}
                  alt={user.full_name}
                className="w-28 h-28 md:w-32 md:h-32 rounded-full object-cover border-4 border-gray-200"
              />
            </div>
            
            <div className="text-center">
              <div className="space-y-3">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900">{user.full_name}</h2>
                <p className="text-lg text-gray-600">@{user.username}</p>
                
                {user.is_verified && (
                  <div className="inline-flex items-center mt-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                    <span>✓ Verified</span>
                  </div>
                )}
              </div>
                </div>
              </div>

              {/* Follow Button */}
              {currentUser && currentUser.id !== user.id && (
            <div className="flex justify-center">
                <button
                onClick={() => requireAuth(handleFollow)}
                disabled={isLoading}
                className={`px-8 py-3 rounded-lg font-semibold text-base transition-colors ${
                    isFollowing
                    ? 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                } disabled:opacity-50 min-w-[120px]`}
                >
                <div className="flex items-center justify-center space-x-2">
                  {isFollowing ? (
                    <>
                      <UserCheck className="w-5 h-5" />
                      <span>Following</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-5 h-5" />
                      <span>Follow</span>
                    </>
                  )}
                </div>
                </button>
            </div>
          )}

          {/* Bio */}
          {user.bio && (
            <div className="text-center">
              <p className="text-gray-700 leading-relaxed text-base max-w-2xl mx-auto">{user.bio}</p>
                  </div>
                )}
                
          {/* User Details */}
          <div className="flex flex-wrap items-center justify-center gap-6 text-base text-gray-600">
                {user.location && (
                <div className="flex items-center space-x-1">
                    <MapPin className="w-4 h-4" />
                  <span>{user.location}</span>
                  </div>
                )}
                
                {user.website && (
                <div className="flex items-center space-x-1">
                    <Globe className="w-4 h-4" />
                    <a 
                      href={user.website} 
                      target="_blank" 
                      rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                    >
                      {user.website}
                    </a>
                  </div>
                )}
                
              {user.birth_date && (
                <div className="flex items-center space-x-1">
                  <Calendar className="w-4 h-4" />
                  <span>Born {new Date(user.birth_date).toLocaleDateString()}</span>
                </div>
              )}
            </div>

          {/* Stats */}
          <div className="flex items-center justify-center space-x-10 md:space-x-12 pt-8 border-t border-gray-200">
            <div className="text-center">
              <div className="text-2xl md:text-3xl font-bold text-gray-900">{postsCount}</div>
              <div className="text-sm md:text-base text-gray-600">Posts</div>
            </div>
            <div className="text-center">
              <div className="text-2xl md:text-3xl font-bold text-gray-900">{followersCount}</div>
              <div className="text-sm md:text-base text-gray-600">Followers</div>
            </div>
            <div className="text-center">
              <div className="text-2xl md:text-3xl font-bold text-gray-900">{followingCount}</div>
              <div className="text-sm md:text-base text-gray-600">Following</div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Posts Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-xl shadow-lg p-6"
      >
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
                  <div className="relative">
                    {post.profile_picture ? (
                      <img
                        src={getMediaUrl(post.profile_picture)}
                        alt={post.full_name}
                        className="w-8 h-8 rounded-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                          const fallback = (e.target as HTMLElement).nextElementSibling as HTMLElement;
                          if (fallback) fallback.style.display = 'flex';
                        }}
                        onLoad={(e) => {
                          const fallback = (e.target as HTMLElement).nextElementSibling as HTMLElement;
                          if (fallback) fallback.style.display = 'none';
                        }}
                      />
                    ) : null}
                    <div 
                      className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-xs"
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
                
                <p 
                  className="text-gray-800 mb-3 cursor-pointer hover:text-gray-900 transition-colors"
                  onClick={() => handlePostClick(post)}
                >
                  {post.content}
                </p>
                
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
                
                <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                  <div className="flex items-center space-x-4 text-gray-500">
                    <button
                      onClick={() => handlePostLike(post.id)}
                      className={`flex items-center space-x-1 transition-colors ${
                        post.is_liked ? 'text-red-500' : 'text-gray-500 hover:text-red-500'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${post.is_liked ? 'fill-current' : ''}`} />
                      <span className="text-sm">{post.likes_count}</span>
                    </button>
                    <button
                      onClick={() => navigate(`/post/${post.id}`)}
                      className="flex items-center space-x-1 hover:text-blue-500 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span className="text-sm">{post.comments_count}</span>
                    </button>
                    <button
                      onClick={() => handleSharePost(post)}
                      className="flex items-center space-x-1 hover:text-green-500 transition-colors"
                    >
                      <Share2 className="w-4 h-4" />
                      <span className="text-sm">Share</span>
                    </button>
                  </div>
                  <div className="text-xs text-gray-500">
                    {new Date(post.created_at).toLocaleDateString()}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );

  // Render different layouts based on authentication status
  if (!currentUser) {
    // Guest/Not logged in user layout - Simple standalone view
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Simple Header for Guests */}
        <div className="fixed top-0 left-0 right-0 z-50 bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              {/* Logo - Clickable to go home */}
              <button
                onClick={() => navigate('/')}
                className="flex items-center space-x-3"
              >
                <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">S</span>
                </div>
                <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  SocialApp
                </span>
              </button>

              {/* Login/Register buttons */}
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => navigate('/login')}
                  className="px-4 py-2 text-blue-600 hover:text-blue-700 font-medium transition-colors"
                >
                  Login
                </button>
                <button
                  onClick={() => navigate('/register')}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
                >
                  Sign Up
                </button>
              </div>
            </div>
          </div>
          </div>

        {/* Guest Layout - Centered content */}
        <div className="pt-16">
          <div className="max-w-6xl mx-auto px-4 py-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Posts Feed - Takes 2 columns on desktop */}
          <div className="lg:col-span-2">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
                >
                  <div className="bg-white rounded-xl shadow-lg p-6 w-full">
                    <div className="flex items-center space-x-4 mb-6">
                      <button
                        onClick={() => navigate('/')}
                        className="p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
                      >
                        <ArrowLeft className="w-5 h-5" />
                      </button>
                      <div>
                        <h1 className="text-xl font-semibold text-gray-900">@{user.username}</h1>
                        <p className="text-sm text-gray-600">Public Profile</p>
                      </div>
                    </div>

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
                        
                            <p 
                  className="text-gray-800 mb-3 cursor-pointer hover:text-gray-900 transition-colors"
                  onClick={() => handlePostClick(post)}
                >
                  {post.content}
                </p>
                        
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
                        
                        <div className="flex items-center justify-between pt-3 border-t border-gray-200">
                          <div className="flex items-center space-x-4 text-gray-500">
                            <div className="flex items-center space-x-1">
                              <Heart className="w-4 h-4" />
                              <span className="text-sm">{post.likes_count}</span>
                            </div>
                            <button
                              onClick={() => navigate(`/post/${post.id}`)}
                              className="flex items-center space-x-1 hover:text-blue-500 transition-colors"
                            >
                              <MessageCircle className="w-4 h-4" />
                              <span className="text-sm">{post.comments_count}</span>
                            </button>
                                <button
                                  onClick={() => handleSharePost(post)}
                                  className="flex items-center space-x-1 hover:text-green-500 transition-colors"
                                >
                              <Share2 className="w-4 h-4" />
                              <span className="text-sm">Share</span>
                                </button>
                            </div>
                              <div className="text-xs text-gray-500">
                                {new Date(post.created_at).toLocaleDateString()}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </div>

              {/* Profile Info Panel - Right side */}
              <div className="lg:col-span-1">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="bg-white rounded-xl shadow-lg p-6 sticky top-20"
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
                      <h3 className="text-sm font-semibold text-gray-900 mb-2">About</h3>
                      <p className="text-gray-700 text-sm">{user.bio}</p>
                    </div>
                  )}

                  {/* User Stats */}
                  <div className="grid grid-cols-3 gap-4 mb-6 text-center">
                    <div>
                      <div className="text-xl font-bold text-gray-900">{postsCount}</div>
                      <div className="text-xs text-gray-600">Posts</div>
                    </div>
                    <div>
                      <div className="text-xl font-bold text-gray-900">{followersCount}</div>
                      <div className="text-xs text-gray-600">Followers</div>
                    </div>
                    <div>
                      <div className="text-xl font-bold text-gray-900">{followingCount}</div>
                      <div className="text-xs text-gray-600">Following</div>
                    </div>
                  </div>

                  {/* User Info */}
                  <div className="space-y-3 mb-6">
                    {user.location && (
                      <div className="flex items-center space-x-2 text-gray-600">
                        <MapPin className="w-4 h-4" />
                        <span className="text-sm">{user.location}</span>
                      </div>
                    )}
                    
                    {user.website && (
                      <div className="flex items-center space-x-2 text-gray-600">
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
                    
                    {/* Hide DOB for non-logged-in users */}
                  </div>

                  {/* Login to Follow CTA */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
                    <h4 className="font-semibold text-blue-900 mb-2">Join SocialApp</h4>
                    <p className="text-blue-700 text-sm mb-3">Follow {user.full_name} and discover amazing content</p>
                    <div className="space-y-2">
                      <button
                        onClick={() => navigate('/register')}
                        className="w-full py-2 px-4 bg-blue-600 text-white rounded-lg font-semibold text-sm hover:bg-blue-700 transition-colors"
                      >
                        Sign Up
                      </button>
                      <button
                        onClick={() => navigate('/login')}
                        className="w-full py-2 px-4 bg-gray-100 text-gray-800 rounded-lg font-semibold text-sm hover:bg-gray-200 transition-colors"
                      >
                        Login
                      </button>
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Logged in user layout - Full dashboard layout
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile Header - Always visible for consistent experience */}
      <div className="lg:hidden">
        <Header 
          user={currentUser}
          onHomeClick={handleHomeClick}
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
          sidebarOpen={sidebarOpen}
          isMobile={true}
        />
      </div>

      {/* Desktop Header */}
      <Header
        user={currentUser}
        onHomeClick={handleHomeClick}
        isMobile={false}
      />

      {/* Desktop Layout Container - Same as Dashboard */}
      <div className="hidden lg:block max-w-6xl mx-auto">
        <div className="flex">
          {/* Desktop Sidebar - Same as Dashboard */}
          <motion.aside
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="w-64 bg-white shadow-sm border-r border-gray-200 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto"
          >
            <Sidebar
              activeTab="profile"
              onTabChange={(tab) => {
                if (tab === 'home') navigate('/');
                else if (tab === 'search') navigate('/search');
                else if (tab === 'suggestions') navigate('/suggestions');
                else if (tab === 'profile') navigate('/profile');
              }}
              onCreatePost={handleCreatePost}
              onLogout={handleLogout}
            />
          </motion.aside>

          {/* Main Content - Same structure as Dashboard */}
          <motion.main
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex-1 min-h-screen"
          >
            <div className="p-4 lg:p-6">
              {renderPublicProfileContent()}
            </div>
          </motion.main>

          {/* Desktop Right Profile Section - Same as Dashboard */}
          <motion.aside
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="w-72 bg-white shadow-sm border-l border-gray-200 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto"
          >
            <ProfilePanel user={currentUser} />
          </motion.aside>
        </div>
      </div>

      {/* Mobile Sidebar Overlay */}
      <div className="lg:hidden">
        <MobileSidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activeTab="profile"
          onTabChange={(tab) => {
            if (tab === 'home') navigate('/');
            else if (tab === 'search') navigate('/search');
            else if (tab === 'suggestions') navigate('/suggestions');
            else if (tab === 'profile') navigate('/profile');
          }}
          onCreatePost={() => {
            requireAuth(() => console.log('Create post'));
          }}
          onLogout={() => {
            requireAuth(() => {
              logout();
              navigate('/login');
            });
          }}
        />
      </div>

      {/* Mobile Layout - Same as Dashboard */}
      <div className="lg:hidden">
        <main className="px-4 pt-20 pb-20">
          {renderPublicProfileContent()}
        </main>

        {/* Mobile Bottom Navigation */}
        <div className="lg:hidden">
          <MobileBottomNav
            activeTab="profile"
            onTabChange={(tab) => {
              if (tab === 'home') navigate('/');
              else if (tab === 'search') navigate('/search');
              else if (tab === 'suggestions') navigate('/suggestions');
              else if (tab === 'profile') navigate('/profile');
            }}
            onCreatePost={() => requireAuth(() => console.log('Create post'))}
          />
        </div>
      </div>
    </div>
  );
};

export default PublicProfile;
