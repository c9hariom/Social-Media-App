import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Search, UserPlus, UserCheck, User } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { apiService } from '../../services/api';
import { useAuthStore } from '../../store/auth';
import { User as UserType } from '../../types';

interface SearchUsersProps {
  searchQuery?: string;
  hideSearchInput?: boolean;
}

const SearchUsers: React.FC<SearchUsersProps> = ({ searchQuery, hideSearchInput = false }) => {
  const [searchTerm, setSearchTerm] = useState(searchQuery || '');
  const [users, setUsers] = useState<UserType[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(0);
  const { user } = useAuthStore();
  const navigate = useNavigate();

  // Update search term when searchQuery prop changes
  useEffect(() => {
    if (searchQuery !== undefined) {
      setSearchTerm(searchQuery);
    }
  }, [searchQuery]);

  const searchUsers = async (query: string, page: number = 0, append: boolean = false) => {
    if (!query.trim()) {
      setUsers([]);
      setHasMore(true);
      setCurrentPage(0);
      return;
    }

    if (page === 0) {
      setIsLoading(true);
    } else {
      setIsLoadingMore(true);
    }

    try {
      console.log('SearchUsers: Searching for:', query, 'page:', page);
      const skip = page * 20;
      const newUsers = await apiService.searchUsers(query, skip, 20);
      console.log('SearchUsers: Found users:', newUsers);
      
      if (append) {
        setUsers(prev => [...prev, ...newUsers]);
      } else {
        setUsers(newUsers);
      }
      
      setHasMore(newUsers.length === 20);
      setCurrentPage(page);
    } catch (error: any) {
      console.error('SearchUsers: Search error:', error);
      toast.error('Failed to search users');
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  // Reset search when search term changes
  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      setCurrentPage(0);
      searchUsers(searchTerm, 0, false);
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchTerm]);

  // Load more users
  const loadMore = useCallback(() => {
    if (!isLoadingMore && hasMore && searchTerm.trim()) {
      searchUsers(searchTerm, currentPage + 1, true);
    }
  }, [isLoadingMore, hasMore, searchTerm, currentPage]);

  const handleFollowToggle = async (userId: string, isFollowing: boolean) => {
    try {
      if (isFollowing) {
        await apiService.unfollowUser(userId);
        toast.success('User unfollowed successfully!');
      } else {
        await apiService.followUser(userId);
        toast.success('User followed successfully!');
      }
      // Refresh the user list to update follow status
      searchUsers(searchTerm, currentPage, false);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to follow/unfollow user');
    }
  };

  const handleProfileClick = (username: string) => {
    navigate(`/user/${username}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl shadow-lg p-6"
    >
      {!hideSearchInput && (
        <>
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
        </>
      )}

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
                className="w-10 h-10 rounded-full object-cover cursor-pointer hover:opacity-80 transition-opacity"
                onClick={() => handleProfileClick(userItem.username)}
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
                <div className="flex items-center space-x-4 text-xs text-gray-500 mt-1">
                  <span>{userItem.posts_count || 0} posts</span>
                  <span>{userItem.followers_count} followers</span>
                  <span>{userItem.following_count} following</span>
                </div>
              </div>

              {user && user.id !== userItem.id && !userItem.is_myself && (
                <button
                  onClick={() => handleFollowToggle(userItem.id, userItem.is_following || false)}
                  className={`flex items-center space-x-1 px-3 py-1 rounded-lg transition-colors text-sm ${
                    userItem.is_following
                      ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  {userItem.is_following ? (
                    <>
                      <UserCheck className="w-4 h-4" />
                      <span>Following</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>Follow</span>
                    </>
                  )}
                </button>
              )}

              {userItem.is_myself && (
                <span className="px-3 py-1 bg-green-100 text-green-700 rounded-lg text-sm font-medium">
                  Myself
                </span>
              )}
            </motion.div>
          ))}
          
          {/* Load More Button */}
          {hasMore && !isLoadingMore && (
            <div className="flex justify-center pt-4">
              <button
                onClick={loadMore}
                className="px-4 py-2 text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                Load More
              </button>
            </div>
          )}
          
          {/* Loading More Indicator */}
          {isLoadingMore && (
            <div className="flex justify-center py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            </div>
          )}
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
