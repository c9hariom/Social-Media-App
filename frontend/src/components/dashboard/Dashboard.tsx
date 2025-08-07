import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Home, 
  User, 
  Plus, 
  Search, 
  Bell, 
  Settings, 
  LogOut,
  Music,
  Video,
  Utensils,
  MapPin,
  Car,
  Users,
  Heart,
  MessageCircle,
  Share2
} from 'lucide-react';
import { useAuthStore } from '../../store/auth';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import PostFeed from './PostFeed';
import CreatePost from './CreatePost';
import Profile from '../profile/Profile';
import SearchUsers from './SearchUsers';

const Dashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('home');
  const [showCreatePost, setShowCreatePost] = useState(false);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return <PostFeed />;
      case 'profile':
        return <Profile />;
      case 'search':
        return <SearchUsers />;
      default:
        return <PostFeed />;
    }
  };

  const activityTypes = [
    { id: 'music', label: 'Music', icon: Music, color: 'bg-purple-500' },
    { id: 'video', label: 'Video', icon: Video, color: 'bg-red-500' },
    { id: 'food', label: 'Food', icon: Utensils, color: 'bg-orange-500' },
    { id: 'location', label: 'Location', icon: MapPin, color: 'bg-green-500' },
    { id: 'car', label: 'Car', icon: Car, color: 'bg-blue-500' },
    { id: 'meeting', label: 'Meeting', icon: Users, color: 'bg-indigo-500' },
    { id: 'thought', label: 'Thought', icon: Heart, color: 'bg-pink-500' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="flex items-center space-x-3"
            >
              <div className="w-8 h-8 bg-gradient-to-r from-primary-600 to-secondary-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">S</span>
              </div>
              <span className="text-xl font-bold text-gradient">SocialApp</span>
            </motion.div>

            {/* Search Bar */}
            <div className="flex-1 max-w-md mx-8">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <input
                  type="text"
                  placeholder="Search users, posts, or activities..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </div>

            {/* User Menu */}
            <div className="flex items-center space-x-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Bell className="h-6 w-6" />
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  3
                </span>
              </motion.button>

              <div className="relative">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <img
                    src={user?.profile_picture || 'https://via.placeholder.com/32x32'}
                    alt={user?.full_name}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                  <span className="hidden md:block text-sm font-medium text-gray-700">
                    {user?.full_name}
                  </span>
                </motion.button>
              </div>
            </div>
          </div>
        </div>
      </motion.header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <motion.aside
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-1"
          >
            <div className="card p-6 space-y-6">
              {/* Navigation */}
              <nav className="space-y-2">
                <motion.button
                  whileHover={{ x: 5 }}
                  onClick={() => setActiveTab('home')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === 'home'
                      ? 'bg-primary-50 text-primary-700 border border-primary-200'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Home className="h-5 w-5" />
                  <span className="font-medium">Home</span>
                </motion.button>

                <motion.button
                  whileHover={{ x: 5 }}
                  onClick={() => setActiveTab('profile')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === 'profile'
                      ? 'bg-primary-50 text-primary-700 border border-primary-200'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <User className="h-5 w-5" />
                  <span className="font-medium">Profile</span>
                </motion.button>

                <motion.button
                  whileHover={{ x: 5 }}
                  onClick={() => setActiveTab('search')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === 'search'
                      ? 'bg-primary-50 text-primary-700 border border-primary-200'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Search className="h-5 w-5" />
                  <span className="font-medium">Search</span>
                </motion.button>
              </nav>

              {/* Quick Actions */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Quick Actions</h3>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowCreatePost(true)}
                  className="w-full btn-primary flex items-center justify-center space-x-2"
                >
                  <Plus className="h-5 w-5" />
                  <span>Create Post</span>
                </motion.button>
              </div>

              {/* Activity Types */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Activity Types</h3>
                <div className="grid grid-cols-2 gap-2">
                  {activityTypes.map((type) => (
                    <motion.button
                      key={type.id}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="flex items-center space-x-2 p-2 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
                    >
                      <div className={`w-4 h-4 rounded-full ${type.color}`}></div>
                      <span className="text-xs font-medium text-gray-700">{type.label}</span>
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Settings & Logout */}
              <div className="pt-4 border-t border-gray-200">
                <motion.button
                  whileHover={{ x: 5 }}
                  className="w-full flex items-center space-x-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  <Settings className="h-5 w-5" />
                  <span className="font-medium">Settings</span>
                </motion.button>

                <motion.button
                  whileHover={{ x: 5 }}
                  onClick={handleLogout}
                  className="w-full flex items-center space-x-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <LogOut className="h-5 w-5" />
                  <span className="font-medium">Logout</span>
                </motion.button>
              </div>
            </div>
          </motion.aside>

          {/* Main Content */}
          <motion.main
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-3"
          >
            {renderContent()}
          </motion.main>
        </div>
      </div>

      {/* Create Post Modal */}
      {showCreatePost && (
        <CreatePost />
      )}
    </div>
  );
};

export default Dashboard;
