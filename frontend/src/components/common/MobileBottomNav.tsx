import React from 'react';
import { 
  HomeIcon, 
  MagnifyingGlassIcon, 
  PlusIcon, 
  UserGroupIcon,
  UserCircleIcon 
} from '@heroicons/react/24/outline';
import {
  HomeIcon as HomeIconSolid,
  MagnifyingGlassIcon as MagnifyingGlassIconSolid,
  UserGroupIcon as UserGroupIconSolid,
  UserCircleIcon as UserCircleIconSolid
} from '@heroicons/react/24/solid';

interface MobileBottomNavProps {
  activeTab: 'home' | 'search' | 'create' | 'suggestions' | 'profile';
  onTabChange: (tab: 'home' | 'search' | 'create' | 'suggestions' | 'profile') => void;
  onCreatePost: () => void;
}

const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onTabChange,
  onCreatePost
}) => {
  const handleTabClick = (tab: 'home' | 'search' | 'create' | 'suggestions' | 'profile') => {
    if (tab === 'create') {
      onCreatePost();
    } else {
      onTabChange(tab);
    }
  };

  const iconSize = "w-6 h-6";

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 lg:hidden">
      <div className="flex justify-around items-center py-2">
        {/* Home */}
        <button
          onClick={() => handleTabClick('home')}
          className={`flex items-center justify-center p-3 rounded-lg transition-colors ${
            activeTab === 'home' 
              ? 'text-blue-600' 
              : 'text-gray-600 hover:text-blue-600'
          }`}
        >
          {activeTab === 'home' ? (
            <HomeIconSolid className={iconSize} />
          ) : (
            <HomeIcon className={iconSize} />
          )}
        </button>

        {/* Search */}
        <button
          onClick={() => handleTabClick('search')}
          className={`flex items-center justify-center p-3 rounded-lg transition-colors ${
            activeTab === 'search' 
              ? 'text-blue-600' 
              : 'text-gray-600 hover:text-blue-600'
          }`}
        >
          {activeTab === 'search' ? (
            <MagnifyingGlassIconSolid className={iconSize} />
          ) : (
            <MagnifyingGlassIcon className={iconSize} />
          )}
        </button>

        {/* Create Post */}
        <button
          onClick={() => handleTabClick('create')}
          className="flex items-center justify-center p-3 rounded-lg transition-colors text-gray-600 hover:text-blue-600"
        >
          <div className="bg-blue-600 rounded-lg p-2">
            <PlusIcon className={`${iconSize} text-white`} />
          </div>
        </button>

        {/* Suggestions */}
        <button
          onClick={() => handleTabClick('suggestions')}
          className={`flex items-center justify-center p-3 rounded-lg transition-colors ${
            activeTab === 'suggestions' 
              ? 'text-blue-600' 
              : 'text-gray-600 hover:text-blue-600'
          }`}
        >
          {activeTab === 'suggestions' ? (
            <UserGroupIconSolid className={iconSize} />
          ) : (
            <UserGroupIcon className={iconSize} />
          )}
        </button>

        {/* Profile */}
        <button
          onClick={() => handleTabClick('profile')}
          className={`flex items-center justify-center p-3 rounded-lg transition-colors ${
            activeTab === 'profile' 
              ? 'text-blue-600' 
              : 'text-gray-600 hover:text-blue-600'
          }`}
        >
          {activeTab === 'profile' ? (
            <UserCircleIconSolid className={iconSize} />
          ) : (
            <UserCircleIcon className={iconSize} />
          )}
        </button>
      </div>
    </div>
  );
};

export default MobileBottomNav;
