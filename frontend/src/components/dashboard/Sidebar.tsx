import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Home, 
  User, 
  Plus, 
  Search, 
  Settings, 
  LogOut,
  Music,
  Video,
  Utensils,
  MapPin,
  Car,
  Users,
  Heart
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onCreatePost: () => void;
  onLogout: () => void;
  isMobile?: boolean;
  onClose?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  activeTab, 
  onTabChange, 
  onCreatePost, 
  onLogout, 
  isMobile = false,
  onClose 
}) => {
  const navigate = useNavigate();
  const location = useLocation();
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
    { id: 'home', label: 'Home', icon: Home, path: '/' },
    { id: 'profile', label: 'Profile', icon: User, path: '/profile' },
    { id: 'search', label: 'Search', icon: Search, path: '/search' },
    { id: 'suggestions', label: 'Suggestions', icon: Users, path: '/suggestions' },
  ];

  const handleTabClick = (item: { id: string; path: string }) => {
    navigate(item.path);
    if (isMobile && onClose) {
      onClose();
    }
  };

  // Determine active tab based on current location
  const getCurrentTab = () => {
    switch (location.pathname) {
      case '/':
        return 'home';
      case '/profile':
        return 'profile';
      case '/search':
        return 'search';
      case '/suggestions':
        return 'suggestions';
      default:
        return activeTab;
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Navigation */}
      <nav className="space-y-2">
        {navigationItems.map((item) => (
          <motion.button
            key={item.id}
            whileHover={{ x: 5 }}
            onClick={() => handleTabClick(item)}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
              getCurrentTab() === item.id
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
          onClick={onCreatePost}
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
          onClick={onLogout}
          className="w-full flex items-center space-x-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
        >
          <LogOut className="h-5 w-5" />
          <span className="font-medium">Logout</span>
        </motion.button>
      </div>
    </div>
  );
};

export default Sidebar;
