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
  const [followingUsers, setFollowingUsers] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadSuggestions();
  }, []);

  const loadSuggestions = async () => {
    try {
      const suggestions = await apiService.getSuggestions(0, 20);
      setSuggestions(suggestions || []);
    } catch (error) {
      console.error('Failed to load suggestions:', error);
      toast.error('Failed to load suggestions');
    } finally {
      setLoading(false);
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
      <div className="bg-white border-b border-gray-200 p-4 sticky top-0 z-10">
        <h1 className="text-xl font-bold text-gray-900">Suggested for you</h1>
        <p className="text-sm text-gray-500 mt-1">People you might know</p>
      </div>

      {/* Suggestions List */}
      <div className="flex-1 overflow-y-auto bg-white">
        {suggestions.map((user) => (
          <div key={user.id} className="flex items-center justify-between p-4 border-b border-gray-100">
            <div className="flex items-center space-x-3 flex-1">
              <div onClick={() => handleProfileClick(user.username)} className="cursor-pointer">
                <ProfileImage
                  src={user.profile_picture}
                  alt={user.full_name}
                  size="md"
                />
              </div>
              <div className="flex-1 min-w-0">
                <h3 
                  className="text-sm font-medium text-gray-900 truncate cursor-pointer hover:text-blue-600 transition-colors"
                  onClick={() => handleProfileClick(user.username)}
                >
                  {user.full_name}
                </h3>
                <p className="text-sm text-gray-500 truncate">@{user.username}</p>
                {user.mutualFriends && user.mutualFriends > 0 && (
                  <p className="text-xs text-gray-400">
                    {user.mutualFriends} mutual connection{user.mutualFriends !== 1 ? 's' : ''}
                  </p>
                )}
              </div>
            </div>
            
            <button
              onClick={() => handleFollow(user.id)}
              disabled={followingUsers.has(user.id)}
              className={`ml-3 flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                followingUsers.has(user.id)
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {followingUsers.has(user.id) ? (
                <>
                  <span>Following</span>
                </>
              ) : (
                <>
                  <UserPlusIcon className="h-4 w-4 mr-1" />
                  <span>Follow</span>
                </>
              )}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MobileSuggestionsView;
