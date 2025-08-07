import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, UserPlus, UserCheck, User } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { apiService } from '../../services/api';
import { useAuthStore } from '../../store/auth';

interface User {
  id: string;
  username: string;
  full_name: string;
  profile_picture?: string;
  bio?: string;
  followers_count: number;
  following_count: number;
  is_verified: boolean;
}

const SearchUsers: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuthStore();

  const searchUsers = async (query: string) => {
    if (!query.trim()) {
      setUsers([]);
      return;
    }

    setIsLoading(true);
    try {
      const users = await apiService.searchUsers(query);
      setUsers(users);
    } catch (error: any) {
      toast.error('Failed to search users');
      console.error('Search error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      searchUsers(searchTerm);
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchTerm]);

  const handleFollow = async (userId: string) => {
    try {
      await apiService.followUser(userId);
      toast.success('User followed successfully!');
      // Refresh the user list to update follow status
      searchUsers(searchTerm);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to follow user');
    }
  };

  const handleUnfollow = async (userId: string) => {
    try {
      await apiService.unfollowUser(userId);
      toast.success('User unfollowed successfully!');
      // Refresh the user list to update follow status
      searchUsers(searchTerm);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to unfollow user');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl shadow-lg p-6"
    >
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Search Users</h3>
      
      {/* Search Input */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input
          type="text"
          placeholder="Search users..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      )}

      {/* Users List */}
      {!isLoading && users.length > 0 && (
        <div className="space-y-3">
          {users.map((userItem) => (
            <motion.div
              key={userItem.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <img
                src={userItem.profile_picture || 'https://via.placeholder.com/40'}
                alt={userItem.full_name}
                className="w-10 h-10 rounded-full"
              />
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <h4 className="font-semibold text-gray-800 truncate">
                    {userItem.full_name}
                  </h4>
                  {userItem.is_verified && (
                    <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                      <svg className="w-2 h-2 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                </div>
                <p className="text-sm text-gray-600 truncate">@{userItem.username}</p>
                {userItem.bio && (
                  <p className="text-xs text-gray-500 truncate">{userItem.bio}</p>
                )}
              </div>

              {user && user.id !== userItem.id && (
                <button
                  onClick={() => handleFollow(userItem.id)}
                  className="flex items-center space-x-1 px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Follow</span>
                </button>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && searchTerm && users.length === 0 && (
        <div className="text-center py-8">
          <User className="w-12 h-12 text-gray-400 mx-auto mb-2" />
          <p className="text-gray-500">No users found</p>
        </div>
      )}

      {/* Initial State */}
      {!isLoading && !searchTerm && (
        <div className="text-center py-8">
          <Search className="w-12 h-12 text-gray-400 mx-auto mb-2" />
          <p className="text-gray-500">Search for users to follow</p>
        </div>
      )}
    </motion.div>
  );
};

export default SearchUsers;
