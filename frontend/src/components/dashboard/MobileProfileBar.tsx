import React from 'react';
import { motion } from 'framer-motion';
import { Bell } from 'lucide-react';
import { User } from '../../types';

interface MobileProfileBarProps {
  user: User | null;
}

const MobileProfileBar: React.FC<MobileProfileBarProps> = ({ user }) => {
  return (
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
  );
};

export default MobileProfileBar;
