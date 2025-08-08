import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
  Share2,
  Menu,
  X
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
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const handleCreatePost = () => {
    setShowCreatePost(true);
    setSidebarOpen(false); // Close sidebar on mobile
  };

  const handleHomeClick = () => {
    setActiveTab('home');
    setSidebarOpen(false); // Close sidebar on mobile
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

  const navigationItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'search', label: 'Search', icon: Search },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="lg:hidden bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40"
      >
        <div className="flex items-center justify-between px-4 py-3">
          {/* Logo - Clickable to go home */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleHomeClick}
            className="flex items-center space-x-3"
          >
            <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">S</span>
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              SocialApp
            </span>
          </motion.button>

          {/* Mobile Menu Button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
          >
            {sidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </motion.button>
        </div>
      </motion.header>

      {/* Mobile Profile Bar */}
      <motion.div
        initial={{ y: -10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="lg:hidden bg-white border-b border-gray-200 px-4 py-3"
      >
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center">
            <span className="text-white font-bold text-lg">
              {user?.username?.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900">{user?.full_name}</h3>
            <p className="text-sm text-gray-600">@{user?.username}</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <Bell className="h-5 w-5" />
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
              3
            </span>
          </motion.button>
        </div>
      </motion.div>

      {/* Desktop Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="hidden lg:block bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo - Clickable to go home */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleHomeClick}
              className="flex items-center space-x-3"
            >
              <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">S</span>
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                SocialApp
              </span>
            </motion.button>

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
                    className="w-8 h-8 rounded-full object-cover border-2 border-gray-200"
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

      {/* Desktop Layout Container - Constrained Width */}
      <div className="hidden lg:block max-w-6xl mx-auto">
        <div className="flex">
          {/* Desktop Sidebar - Compact */}
          <motion.aside
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="w-64 bg-white shadow-sm border-r border-gray-200 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto"
          >
            <div className="p-6 space-y-6">
              {/* Navigation */}
              <nav className="space-y-2">
                {navigationItems.map((item) => (
                  <motion.button
                    key={item.id}
                    whileHover={{ x: 5 }}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                      activeTab === item.id
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <item.icon className="h-5 w-5" />
                    <span className="font-medium">{item.label}</span>
                  </motion.button>
                ))}
              </nav>

              {/* Quick Actions */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Quick Actions</h3>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleCreatePost}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg flex items-center justify-center space-x-2 transition-colors"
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
            className="flex-1 min-h-screen"
          >
            <div className="p-4 lg:p-6">
              {renderContent()}
            </div>
          </motion.main>

          {/* Desktop Right Profile Section */}
          <motion.aside
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="w-80 bg-white shadow-sm border-l border-gray-200 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto"
          >
            <div className="p-6">
              {/* Profile Section */}
              <div className="text-center mb-8">
                <div className="w-24 h-24 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-white font-bold text-2xl">
                    {user?.username?.charAt(0).toUpperCase()}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-1">{user?.full_name}</h2>
                <p className="text-gray-600 mb-4">@{user?.username}</p>
                
                {/* Stats */}
                <div className="flex justify-center space-x-8 mb-6">
                  <div className="text-center">
                    <div className="text-xl font-bold text-gray-900">1.2K</div>
                    <div className="text-sm text-gray-600">Followers</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xl font-bold text-gray-900">890</div>
                    <div className="text-sm text-gray-600">Following</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xl font-bold text-gray-900">156</div>
                    <div className="text-sm text-gray-600">Posts</div>
                  </div>
                </div>

                {/* Bio */}
                {user?.bio && (
                  <p className="text-gray-700 text-sm mb-6">{user.bio}</p>
                )}

                {/* Quick Stats */}
                <div className="bg-gray-50 rounded-lg p-4 mb-6">
                  <h3 className="text-sm font-semibold text-gray-900 mb-3">Recent Activity</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Posts this week</span>
                      <span className="font-medium text-gray-900">12</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Likes received</span>
                      <span className="font-medium text-gray-900">89</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Comments</span>
                      <span className="font-medium text-gray-900">23</span>
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="space-y-3">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
                  >
                    Edit Profile
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full border border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2 rounded-lg transition-colors"
                  >
                    View Profile
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.aside>
        </div>
      </div>

      {/* Mobile Layout */}
      <div className="lg:hidden">
        {/* Mobile Sidebar Overlay */}
        <AnimatePresence>
          {sidebarOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSidebarOpen(false)}
                className="fixed inset-0 bg-black bg-opacity-50 z-50 lg:hidden"
              />
              
              {/* Mobile Sidebar */}
              <motion.aside
                initial={{ x: -300 }}
                animate={{ x: 0 }}
                exit={{ x: -300 }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="fixed left-0 top-0 h-full w-80 bg-white shadow-xl z-50 lg:hidden"
              >
                <div className="flex flex-col h-full">
                  {/* Sidebar Header */}
                  <div className="flex items-center justify-between p-6 border-b border-gray-200">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                        <span className="text-white font-bold text-sm">S</span>
                      </div>
                      <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                        SocialApp
                      </span>
                    </div>
                    <button
                      onClick={() => setSidebarOpen(false)}
                      className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <X className="h-6 w-6" />
                    </button>
                  </div>

                  {/* Sidebar Content */}
                  <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {/* Navigation */}
                    <nav className="space-y-2">
                      {navigationItems.map((item) => (
                        <motion.button
                          key={item.id}
                          whileHover={{ x: 5 }}
                          onClick={() => {
                            setActiveTab(item.id);
                            setSidebarOpen(false);
                          }}
                          className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                            activeTab === item.id
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'text-gray-600 hover:bg-gray-50'
                          }`}
                        >
                          <item.icon className="h-5 w-5" />
                          <span className="font-medium">{item.label}</span>
                        </motion.button>
                      ))}
                    </nav>

                    {/* Quick Actions - Hidden on mobile since we have floating button */}
                    <div className="hidden lg:block">
                      <h3 className="text-sm font-semibold text-gray-900 mb-3">Quick Actions</h3>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleCreatePost}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-lg flex items-center justify-center space-x-2 transition-colors"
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
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Mobile Main Content */}
        <motion.main
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="min-h-screen"
        >
          <div className="p-4">
            {renderContent()}
          </div>
        </motion.main>
      </div>

      {/* Always Visible Floating Action Button */}
      <motion.button
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={handleCreatePost}
        className="fixed bottom-6 right-6 w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-full shadow-lg flex items-center justify-center transition-all duration-200 z-50"
      >
        <Plus className="w-8 h-8" />
      </motion.button>

      {/* Create Post Modal */}
      {showCreatePost && (
        <CreatePost 
          isOpen={showCreatePost} 
          onClose={() => setShowCreatePost(false)} 
        />
      )}
    </div>
  );
};

export default Dashboard;


