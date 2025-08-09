import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { User } from '../../types';
import { apiService } from '../../services/api';
import { toast } from 'react-hot-toast';

interface ProfilePanelProps {
  user: User | null;
}

interface SuggestionUser {
  id: string;
  username: string;
  full_name: string;
  profile_picture?: string;
  bio?: string;
  followers_count: number;
  is_following?: boolean;
}

const ProfilePanel: React.FC<ProfilePanelProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'following' | 'suggestions'>('following');
  const [followingUsers, setFollowingUsers] = useState<User[]>([]);
  const [suggestionUsers, setSuggestionUsers] = useState<SuggestionUser[]>([]);
  const [isLoadingFollowing, setIsLoadingFollowing] = useState(false);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [suggestionsPage, setSuggestionsPage] = useState(1);
  const [hasMoreSuggestions, setHasMoreSuggestions] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const navigate = useNavigate();

  // Check if mobile screen
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Load following users
  const loadFollowingUsers = useCallback(async () => {
    if (!user) return;
    
    setIsLoadingFollowing(true);
    try {
      const following = await apiService.getFollowing();
      console.log('ProfilePanel: Following users loaded:', following);
      setFollowingUsers(following);
    } catch (error) {
      console.error('Failed to load following users:', error);
      toast.error('Failed to load following users');
    } finally {
      setIsLoadingFollowing(false);
    }
  }, [user]);

  // Load suggestion users with infinite scroll
  const loadSuggestionUsers = useCallback(async (page: number = 1, append: boolean = false) => {
    if (!user) return;
    
    if (page === 1) {
      setIsLoadingSuggestions(true);
    }
    
    try {
      const suggestions = await apiService.getSuggestions(page, 20);
      
      if (append) {
        setSuggestionUsers(prev => [...prev, ...suggestions]);
      } else {
        setSuggestionUsers(suggestions);
      }
      
      setHasMoreSuggestions(suggestions.length === 20);
      setSuggestionsPage(page);
    } catch (error) {
      console.error('Failed to load suggestions:', error);
      toast.error('Failed to load suggestions');
    } finally {
      setIsLoadingSuggestions(false);
    }
  }, [user]);

  // Load data when tab changes or component mounts
  useEffect(() => {
    if (activeTab === 'following') {
      loadFollowingUsers();
    } else if (activeTab === 'suggestions') {
      loadSuggestionUsers(1, false);
    }
  }, [activeTab, loadFollowingUsers, loadSuggestionUsers]);

  // Always load following users for compact view display
  useEffect(() => {
    if (user) {
      loadFollowingUsers();
    }
  }, [user, loadFollowingUsers]);

  // Handle follow/unfollow
  const handleFollowToggle = async (userId: string, isFollowing: boolean) => {
    try {
      if (isFollowing) {
        await apiService.unfollowUser(userId);
        toast.success('Unfollowed successfully');
      } else {
        await apiService.followUser(userId);
        toast.success('Followed successfully');
      }
      
      // Refresh the current list
      if (activeTab === 'following') {
        loadFollowingUsers();
      } else {
        loadSuggestionUsers(1, false);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to follow/unfollow user');
    }
  };

  // Handle profile click
  const handleProfileClick = (username: string) => {
    navigate(`/user/${username}`);
  };

  // Infinite scroll handler for suggestions
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollTop + clientHeight >= scrollHeight - 5 && hasMoreSuggestions && !isLoadingSuggestions) {
      loadSuggestionUsers(suggestionsPage + 1, true);
    }
  }, [hasMoreSuggestions, isLoadingSuggestions, suggestionsPage, loadSuggestionUsers]);

  // Mobile view - only show following
  if (isMobile) {
    return (
      <div className="p-4">
        <div className="text-center mb-6">
          <div className="w-16 h-16 mx-auto mb-3">
            <img
              src={user?.profile_picture || 'https://via.placeholder.com/64'}
              alt={user?.full_name || 'User'}
              className="w-16 h-16 rounded-full object-cover"
            />
          </div>
          <h2 className="text-lg font-bold text-gray-900 mb-1">{user?.full_name}</h2>
          <p className="text-gray-600 text-sm">@{user?.username}</p>
        </div>

        {/* Following Users - Vertical Stack */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Following</h3>
          {isLoadingFollowing ? (
            <div className="flex justify-center py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            </div>
          ) : followingUsers.length > 0 ? (
            <div className="flex flex-col items-center space-y-3">
              {followingUsers.map((followUser) => (
                <div key={followUser.id} className="flex flex-col items-center">
                  <img
                    src={followUser.profile_picture || 'https://via.placeholder.com/40'}
                    alt={followUser.full_name}
                    className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-md cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => handleProfileClick(followUser.username)}
                  />
                  <span className="text-xs text-gray-600 mt-1 truncate max-w-[80px] text-center">
                    {followUser.username}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            // Show "Currently following no one" message
            <div className="text-center py-6">
              <p className="text-gray-500 text-sm">Currently following no one</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Desktop view - with toggle
  return (
    <div className="p-6">
      {/* Toggle Buttons */}
      <div className="flex bg-gray-100 rounded-lg p-1 mb-6">
        <button
          onClick={() => setActiveTab('following')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'following'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Following
        </button>
        <button
          onClick={() => setActiveTab('suggestions')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'suggestions'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Suggestions
        </button>
      </div>

      {/* Content */}
      {activeTab === 'following' ? (
        // Following Tab - Vertical Stack of Profile Pictures
        <div>
          {isLoadingFollowing ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : followingUsers.length > 0 ? (
            <div className="flex flex-col items-center space-y-4">
              {followingUsers.map((followUser) => (
                <div key={followUser.id} className="flex flex-col items-center">
                  <img
                    src={followUser.profile_picture || 'https://via.placeholder.com/60'}
                    alt={followUser.full_name}
                    className="w-16 h-16 rounded-full object-cover border-2 border-white shadow-lg cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => handleProfileClick(followUser.username)}
                  />
                  <span className="text-xs text-gray-600 mt-2 text-center truncate w-full">
                    {followUser.username}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            // Show "Currently following no one" message
            <div className="text-center py-8">
              <p className="text-gray-500 text-sm">Currently following no one</p>
            </div>
          )}
        </div>
      ) : (
        // Suggestions Tab - Full Cards with Infinite Scroll
        <div 
          className="max-h-96 overflow-y-auto scrollbar-hide"
          onScroll={handleScroll}
        >
          {isLoadingSuggestions && suggestionUsers.length === 0 ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : suggestionUsers.length > 0 ? (
            <div className="space-y-4">
              {suggestionUsers.map((suggestionUser) => (
                <motion.div
                  key={suggestionUser.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg"
                >
                  <img
                    src={suggestionUser.profile_picture || 'https://via.placeholder.com/40'}
                    alt={suggestionUser.full_name}
                    className="w-10 h-10 rounded-full object-cover cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => handleProfileClick(suggestionUser.username)}
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium text-gray-900 truncate">
                      {suggestionUser.full_name}
                    </h4>
                    <p className="text-xs text-gray-600 truncate">
                      @{suggestionUser.username}
                    </p>
                  </div>
                  <button
                    onClick={() => handleFollowToggle(suggestionUser.id, suggestionUser.is_following || false)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      suggestionUser.is_following
                        ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {suggestionUser.is_following ? 'Following' : 'Follow'}
                  </button>
                </motion.div>
              ))}
              
              {isLoadingSuggestions && suggestionUsers.length > 0 && (
                <div className="flex justify-center py-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500 text-sm">No suggestions available</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProfilePanel;
