import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Edit, Camera, Settings, LogOut, User, Mail, MapPin, Globe, Calendar } from 'lucide-react';
import { useAuthStore } from '../../store/auth';
import { apiService } from '../../services/api';
import { toast } from 'react-hot-toast';

const Profile: React.FC = () => {
  const { user, logout } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogout = async () => {
    try {
      await apiService.logout();
      logout();
      toast.success('Logged out successfully');
    } catch (error) {
      console.error('Logout error:', error);
      logout(); // Logout locally even if API call fails
      toast.success('Logged out successfully');
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <User className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">Please login to view your profile</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl shadow-lg p-6"
    >
      <div className="relative mb-6">
        {/* Cover Photo */}
        <div className="h-32 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg mb-4"></div>
        
        {/* Profile Picture */}
        <div className="absolute -bottom-8 left-6">
          <div className="relative">
            <img
              src={user.profile_picture || 'https://via.placeholder.com/80'}
              alt={user.full_name}
              className="w-20 h-20 rounded-full border-4 border-white shadow-lg"
            />
            <button className="absolute -bottom-1 -right-1 bg-blue-600 text-white p-1 rounded-full hover:bg-blue-700 transition-colors">
              <Camera className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Edit Profile Button */}
        <div className="absolute top-4 right-4">
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="bg-white text-gray-700 px-3 py-1 rounded-lg shadow-md hover:shadow-lg transition-shadow flex items-center space-x-1"
          >
            <Edit className="w-4 h-4" />
            <span className="text-sm">Edit</span>
          </button>
        </div>
      </div>

      {/* Profile Info */}
      <div className="mt-8 space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">{user.full_name}</h2>
          <p className="text-gray-600">@{user.username}</p>
        </div>

        {user.bio && (
          <p className="text-gray-700">{user.bio}</p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center space-x-2 text-gray-600">
            <Mail className="w-4 h-4" />
            <span className="text-sm">{user.email}</span>
          </div>

          {user.location && (
            <div className="flex items-center space-x-2 text-gray-600">
              <MapPin className="w-4 h-4" />
              <span className="text-sm">{user.location}</span>
            </div>
          )}

          {user.website && (
            <div className="flex items-center space-x-2 text-gray-600">
              <Globe className="w-4 h-4" />
              <span className="text-sm">{user.website}</span>
            </div>
          )}

          <div className="flex items-center space-x-2 text-gray-600">
            <Calendar className="w-4 h-4" />
            <span className="text-sm">Joined {new Date(user.created_at).toLocaleDateString()}</span>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 pt-4 border-t border-gray-200">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{user.posts_count || 0}</div>
            <div className="text-sm text-gray-600">Posts</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{user.followers_count || 0}</div>
            <div className="text-sm text-gray-600">Followers</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600">{user.following_count || 0}</div>
            <div className="text-sm text-gray-600">Following</div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex space-x-2 pt-4">
          <button className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2">
            <Settings className="w-4 h-4" />
            <span>Settings</span>
          </button>
          <button
            onClick={handleLogout}
            className="flex-1 bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 transition-colors flex items-center justify-center space-x-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default Profile;
