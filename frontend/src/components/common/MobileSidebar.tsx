import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import Sidebar from '../dashboard/Sidebar';

interface MobileSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onCreatePost: () => void;
  onLogout: () => void;
}

const MobileSidebar: React.FC<MobileSidebarProps> = ({
  isOpen,
  onClose,
  activeTab,
  onTabChange,
  onCreatePost,
  onLogout
}) => {
  return (
    <div className="lg:hidden">
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black bg-opacity-50 z-40"
              onClick={onClose}
            />
            
            {/* Sidebar */}
            <motion.div
              initial={{ x: -280, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -280, opacity: 0 }}
              transition={{ type: "spring", damping: 20, stiffness: 300 }}
              className="fixed top-16 left-0 w-64 h-[calc(100vh-4rem)] bg-white shadow-xl z-50 overflow-y-auto"
            >
              {/* Sidebar Content */}
              <div className="flex-1 py-4">
                <Sidebar
                  activeTab={activeTab}
                  onTabChange={(tab) => {
                    onTabChange(tab);
                    onClose();
                  }}
                  onCreatePost={() => {
                    onCreatePost();
                    onClose();
                  }}
                  onLogout={() => {
                    onLogout();
                    onClose();
                  }}
                  isMobile={true}
                />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MobileSidebar;
