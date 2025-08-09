import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X } from 'lucide-react';
import { useAuthStore } from '../../store/auth';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import PostFeed from './PostFeed';
import CreatePost from './CreatePost';
import Profile from '../profile/Profile';
import SearchUsers from './SearchUsers';
import Header from './Header';
import Sidebar from './Sidebar';
import ProfilePanel from './ProfilePanel';
import MobileBottomNav from '../common/MobileBottomNav';
import MobileSearchView from './MobileSearchView';
import MobileSuggestionsView from './MobileSuggestionsView';
import ChatList from '../chat/ChatList';
import PostDetail from '../post/PostDetail';

interface DashboardProps {
  activeTab?: string;
}

const Dashboard: React.FC<DashboardProps> = ({ activeTab: initialActiveTab = 'home' }) => {
  const [activeTab, setActiveTab] = useState(initialActiveTab);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Check if we're on a chat conversation route
  const isChatConversation = location.pathname.startsWith('/chat/') && location.pathname !== '/chat';

  // Update activeTab when the route changes
  useEffect(() => {
    setActiveTab(initialActiveTab);
  }, [initialActiveTab]);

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
    navigate('/');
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
      case 'suggestions':
        return <MobileSuggestionsView />;
      case 'chat':
        return <ChatList />;
      case 'post':
        return <PostDetail />;
      default:
        return <PostFeed />;
    }
  };

  const renderMobileContent = () => {
    switch (activeTab) {
      case 'home':
        return <PostFeed />;
      case 'profile':
        return <Profile />;
      case 'search':
        return <MobileSearchView />;
      case 'suggestions':
        return <MobileSuggestionsView />;
      case 'chat':
        return <ChatList />;
      case 'post':
        return <PostDetail />;
      default:
        return <PostFeed />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 relative">
      {/* Mobile Header - Hidden on chat conversations */}
      {!isChatConversation && (
        <div className="lg:hidden">
      <Header 
        user={user}
        onHomeClick={handleHomeClick}
        onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
        sidebarOpen={sidebarOpen}
        isMobile={true}
      />
        </div>
      )}



      {/* Desktop Header */}
      <Header 
        user={user}
        onHomeClick={handleHomeClick}
        isMobile={false}
      />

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
            <Sidebar
              activeTab={activeTab}
              onTabChange={setActiveTab}
              onCreatePost={handleCreatePost}
              onLogout={handleLogout}
            />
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
            className="w-72 bg-white shadow-sm border-l border-gray-200 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto"
          >
            <ProfilePanel user={user} />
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
                  <div className="flex-1 overflow-y-auto">
                    <Sidebar
                      activeTab={activeTab}
                      onTabChange={setActiveTab}
                      onCreatePost={handleCreatePost}
                      onLogout={handleLogout}
                      isMobile={true}
                      onClose={() => setSidebarOpen(false)}
                    />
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
          transition={{ duration: 0.3 }}
          className={`min-h-screen pb-20 ${!isChatConversation ? 'pt-16' : ''}`} // Add padding top for sticky header and bottom for mobile nav
        >
          {activeTab === 'search' || activeTab === 'suggestions' ? (
            // Full screen mobile views (header always visible now)
            <div className="min-h-screen">
              {renderMobileContent()}
            </div>
          ) : (
            // Regular content with padding
          <div className="p-4">
              {renderMobileContent()}
          </div>
          )}
        </motion.main>

        {/* Mobile Bottom Navigation - Always visible on mobile */}
        <div className="lg:hidden">
          <MobileBottomNav
            activeTab={activeTab as 'home' | 'search' | 'create' | 'profile'}
            onTabChange={(tab) => {
              if (tab === 'home') {
                navigate('/');
              } else if (tab === 'search') {
                navigate('/search');
              } else if (tab === 'profile') {
                navigate('/profile');
              } else if (tab === 'suggestions') {
                navigate('/suggestions');
              } else {
                setActiveTab(tab);
              }
            }}
            onCreatePost={handleCreatePost}
          />
        </div>
      </div>

      {/* Desktop Floating Action Button (hidden on mobile) */}
      <motion.button
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={handleCreatePost}
        className="fixed bottom-6 right-6 w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-full shadow-lg items-center justify-center transition-all duration-200 z-40 hidden lg:flex"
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


