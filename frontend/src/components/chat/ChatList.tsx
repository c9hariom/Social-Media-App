import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  Search, 
  MessageCircle, 
  Plus, 
  MoreVertical,
  Check,
  CheckCheck,
  Clock
} from 'lucide-react';
import { useAuthStore } from '../../store/auth';
import ProfileImage from '../common/ProfileImage';
import ChatConversation from './ChatConversation';

interface ChatUser {
  id: string;
  username: string;
  full_name: string;
  profile_picture: string;
  is_online: boolean;
  last_message?: {
    content: string;
    timestamp: string;
    is_read: boolean;
    sender_id: string;
  };
  unread_count: number;
}

const ChatList: React.FC = () => {
  const navigate = useNavigate();
  const { username } = useParams<{ username: string }>();
  const { user } = useAuthStore();
  
  // All hooks must be called before any conditional returns
  const [searchQuery, setSearchQuery] = useState('');
  const [chats, setChats] = useState<ChatUser[]>([]);
  const [searchResults, setSearchResults] = useState<ChatUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);

  // Mock data for development
  useEffect(() => {
    // Simulate loading chat data
    setTimeout(() => {
      setChats([
        {
          id: '1',
          username: 'testuser',
          full_name: 'Test User',
          profile_picture: '/uploads/profile_images/test.jpg',
          is_online: true,
          last_message: {
            content: 'Hey! How are you doing?',
            timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
            is_read: false,
            sender_id: '1'
          },
          unread_count: 2
        },
        {
          id: '2',
          username: 'johndoe',
          full_name: 'John Doe',
          profile_picture: '/uploads/profile_images/john.jpg',
          is_online: false,
          last_message: {
            content: 'Thanks for sharing that article!',
            timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
            is_read: true,
            sender_id: '2'
          },
          unread_count: 0
        },
        {
          id: '3',
          username: 'alice',
          full_name: 'Alice Johnson',
          profile_picture: '/uploads/profile_images/alice.jpg',
          is_online: true,
          last_message: {
            content: 'Let\'s meet up tomorrow!',
            timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
            is_read: true,
            sender_id: user?.id || ''
          },
          unread_count: 0
        }
      ]);
      setLoading(false);
    }, 1000);
  }, [user]);

  // Search functionality
  useEffect(() => {
    if (searchQuery.trim()) {
      setIsSearching(true);
      // Simulate search API call
      setTimeout(() => {
        const filtered = chats.filter(chat => 
          chat.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          chat.username.toLowerCase().includes(searchQuery.toLowerCase())
        );
        setSearchResults(filtered);
        setIsSearching(false);
      }, 300);
    } else {
      setSearchResults([]);
      setIsSearching(false);
    }
  }, [searchQuery, chats]);

  // If we have a username parameter, render the conversation instead
  if (username) {
    return <ChatConversation />;
  }

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'now';
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;
    return date.toLocaleDateString();
  };

  const handleChatClick = (username: string) => {
    navigate(`/chat/${username}`);
  };

  const renderMessageStatus = (message: ChatUser['last_message'], senderId: string) => {
    if (!message || senderId !== user?.id) return null;
    
    return (
      <span className="ml-1">
        {message.is_read ? (
          <CheckCheck className="w-3 h-3 text-blue-500" />
        ) : (
          <Check className="w-3 h-3 text-gray-400" />
        )}
      </span>
    );
  };

  const ChatItem = ({ chat }: { chat: ChatUser }) => (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      whileHover={{ backgroundColor: '#f9fafb' }}
      onClick={() => handleChatClick(chat.username)}
      className="flex items-center p-4 cursor-pointer border-b border-gray-100 last:border-b-0 transition-colors"
    >
      <div className="relative mr-3">
        <ProfileImage 
          src={chat.profile_picture} 
          alt={chat.full_name} 
          size="md" 
        />
        {chat.is_online && (
          <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-gray-900 truncate">
            {chat.full_name}
          </h3>
          <div className="flex items-center space-x-1">
            <span className="text-xs text-gray-500">
              {chat.last_message && formatTime(chat.last_message.timestamp)}
            </span>
            {chat.unread_count > 0 && (
              <div className="bg-blue-500 text-white text-xs rounded-full min-w-[20px] h-5 flex items-center justify-center px-1">
                {chat.unread_count}
              </div>
            )}
          </div>
        </div>
        
        <div className="flex items-center mt-1">
          <p className="text-sm text-gray-600 truncate flex-1">
            {chat.last_message?.content || 'No messages yet'}
          </p>
          {chat.last_message && renderMessageStatus(chat.last_message, chat.last_message.sender_id)}
        </div>
      </div>
    </motion.div>
  );

  if (!user) {
    navigate('/login');
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <Plus className="w-6 h-6" />
            </motion.button>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-gray-100 rounded-xl border-0 focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
            />
            {isSearching && (
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Chat List */}
      <div className="max-w-2xl mx-auto bg-white">
        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-20"
            >
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
              <p className="text-gray-500">Loading conversations...</p>
            </motion.div>
          ) : searchQuery ? (
            <motion.div
              key="search-results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {searchResults.length > 0 ? (
                <>
                  <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
                    <p className="text-sm text-gray-600">
                      {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} for "{searchQuery}"
                    </p>
                  </div>
                  {searchResults.map((chat) => (
                    <ChatItem key={chat.id} chat={chat} />
                  ))}
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-20">
                  <MessageCircle className="w-16 h-16 text-gray-300 mb-4" />
                  <p className="text-gray-500">No conversations found</p>
                  <p className="text-sm text-gray-400 mt-1">Try a different search term</p>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="chat-list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {chats.length > 0 ? (
                chats.map((chat) => (
                  <ChatItem key={chat.id} chat={chat} />
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-20">
                  <MessageCircle className="w-16 h-16 text-gray-300 mb-4" />
                  <p className="text-gray-500">No conversations yet</p>
                  <p className="text-sm text-gray-400 mt-1">Start a conversation with someone!</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ChatList;
