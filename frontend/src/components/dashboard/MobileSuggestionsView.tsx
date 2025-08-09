import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserGroupIcon, UserPlusIcon } from '@heroicons/react/24/outline';
import ProfileImage from '../common/ProfileImage';
import { apiService } from '../../services/api';
import { User } from '../../types';
import { toast } from 'react-hot-toast';

interface SuggestedUser extends User {
  mutualFriends?: number;
}

const MobileSuggestionsView: React.FC = () => {
  const navigate = useNavigate();
  const [suggestions, setSuggestions] = useState<SuggestedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [followingUsers, setFollowingUsers] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    loadSuggestions(true);
  }, []);

  const loadSuggestions = async (isInitial = false) => {
    try {
      if (isInitial) {
        setLoading(true);
        setPage(0);
      } else {
        setLoadingMore(true);
      }

      const currentPage = isInitial ? 1 : page + 1;
      const newSuggestions = await apiService.getSuggestions(currentPage, 20);
      
      if (newSuggestions && newSuggestions.length > 0) {
        if (isInitial) {
          setSuggestions(newSuggestions);
        } else {
          setSuggestions(prev => [...prev, ...newSuggestions]);
        }
        setPage(currentPage + 1);
        setHasMore(newSuggestions.length === 20);
      } else {
        setHasMore(false);
      }
    } catch (error) {
      console.error('Failed to load suggestions:', error);
      toast.error('Failed to load suggestions');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const handleProfileClick = (username: string) => {
    navigate(`/user/${username}`);
  };

  const handleFollow = async (userId: string) => {
    try {
      await apiService.followUser(userId);
      setFollowingUsers(prev => new Set(prev).add(userId));
      
      // Remove from suggestions after following
      setSuggestions(prev => prev.filter(user => user.id !== userId));
      
      toast.success('User followed successfully!');
    } catch (error) {
      console.error('Failed to follow user:', error);
      toast.error('Failed to follow user');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col h-full bg-gray-50">
        <div className="bg-white border-b border-gray-200 p-4">
          <h1 className="text-xl font-bold text-gray-900">Suggested for you</h1>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (suggestions.length === 0) {
    return (
      <div className="flex flex-col h-full bg-gray-50">
        <div className="bg-white border-b border-gray-200 p-4">
          <h1 className="text-xl font-bold text-gray-900">Suggested for you</h1>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-gray-500">
          <UserGroupIcon className="h-12 w-12 mb-4" />
          <h3 className="text-lg font-medium mb-2">No suggestions</h3>
          <p className="text-center text-gray-400">
            We'll suggest people for you to follow when they join
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <h1 className="text-xl font-bold text-gray-900">Suggested for you</h1>
        <p className="text-sm text-gray-500 mt-1">People you might know</p>
      </div>

      {/* Suggestions Grid */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {suggestions.map((user) => (
            <div key={user.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 flex flex-col items-center space-y-3">
              {/* Profile Picture */}
              <div onClick={() => handleProfileClick(user.username)} className="cursor-pointer">
                <div className="relative">
                  <ProfileImage
                    src={user.profile_picture}
                    alt={user.full_name}
                    size="lg"
                  />
                  {user.is_verified && (
                    <div className="absolute -bottom-1 -right-1 bg-blue-500 rounded-full p-0.5">
                      <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                </div>
              </div>

              {/* User Info */}
              <div className="text-center space-y-1 min-h-[3rem] flex flex-col justify-center">
                <h3 
                  className="text-sm font-semibold text-gray-900 truncate cursor-pointer hover:text-blue-600 transition-colors max-w-full"
                  onClick={() => handleProfileClick(user.username)}
                  title={user.full_name}
                >
                  {user.full_name}
                </h3>
                <p className="text-xs text-gray-500 truncate max-w-full" title={`@${user.username}`}>
                  @{user.username}
                </p>
                {user.mutualFriends && user.mutualFriends > 0 && (
                  <p className="text-xs text-gray-400">
                    {user.mutualFriends} mutual
                  </p>
                )}
              </div>

              {/* Follow Button */}
              <button
                onClick={() => handleFollow(user.id)}
                disabled={followingUsers.has(user.id)}
                className={`w-full flex items-center justify-center px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                  followingUsers.has(user.id)
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {followingUsers.has(user.id) ? (
                  <span>Following</span>
                ) : (
                  <>
                    <UserPlusIcon className="h-3 w-3 mr-1" />
                    <span>Follow</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>

        {/* Load More Button */}
        {hasMore && (
          <div className="flex justify-center mt-6">
            <button
              onClick={() => loadSuggestions(false)}
              disabled={loadingMore}
              className="bg-white border border-gray-200 text-gray-700 px-6 py-3 rounded-lg font-medium hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              {loadingMore ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                  <span>Loading...</span>
                </>
              ) : (
                <>
                  <UserGroupIcon className="h-4 w-4" />
                  <span>Load More</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* End Message */}
        {!hasMore && suggestions.length > 0 && (
          <div className="text-center mt-6 text-gray-500 text-sm">
            <p>You've seen all suggestions</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MobileSuggestionsView;
