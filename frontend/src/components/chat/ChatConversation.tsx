import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Send, 
  Smile, 
  Paperclip, 
  MoreVertical,
  Phone,
  Video,
  Check,
  CheckCheck,
  Clock
} from 'lucide-react';
import { useAuthStore } from '../../store/auth';
import ProfileImage from '../common/ProfileImage';

interface Message {
  id: string;
  content: string;
  sender_id: string;
  timestamp: string;
  is_read: boolean;
  type: 'text' | 'image' | 'file';
}

interface ChatUser {
  id: string;
  username: string;
  full_name: string;
  profile_picture: string;
  is_online: boolean;
  last_seen?: string;
}

const ChatConversation: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatUser, setChatUser] = useState<ChatUser | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Mock data for development
  useEffect(() => {
    if (!username) return;
    
    setTimeout(() => {
      setChatUser({
        id: '1',
        username: username,
        full_name: username === 'testuser' ? 'Test User' : 'John Doe',
        profile_picture: '/uploads/profile_images/test.jpg',
        is_online: Math.random() > 0.5,
        last_seen: new Date(Date.now() - 15 * 60 * 1000).toISOString()
      });

      setMessages([
        {
          id: '1',
          content: 'Hey! How are you doing?',
          sender_id: '1',
          timestamp: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
          is_read: true,
          type: 'text'
        },
        {
          id: '2',
          content: 'I\'m doing great! Thanks for asking 😊',
          sender_id: user?.id || '',
          timestamp: new Date(Date.now() - 55 * 60 * 1000).toISOString(),
          is_read: true,
          type: 'text'
        },
        {
          id: '3',
          content: 'That\'s awesome! What have you been up to lately?',
          sender_id: '1',
          timestamp: new Date(Date.now() - 50 * 60 * 1000).toISOString(),
          is_read: true,
          type: 'text'
        },
        {
          id: '4',
          content: 'Just working on some exciting new projects. I\'ll share more details soon!',
          sender_id: user?.id || '',
          timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
          is_read: false,
          type: 'text'
        }
      ]);
      setLoading(false);
    }, 800);
  }, [username, user]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [newMessage]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || sending) return;

    setSending(true);
    const messageToSend = newMessage.trim();
    setNewMessage('');

    // Add message optimistically
    const tempMessage: Message = {
      id: Date.now().toString(),
      content: messageToSend,
      sender_id: user?.id || '',
      timestamp: new Date().toISOString(),
      is_read: false,
      type: 'text'
    };

    setMessages(prev => [...prev, tempMessage]);

    // Simulate API call
    setTimeout(() => {
      setSending(false);
    }, 500);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatLastSeen = (lastSeen: string) => {
    const date = new Date(lastSeen);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins} minutes ago`;
    if (diffHours < 24) return `${diffHours} hours ago`;
    return date.toLocaleDateString();
  };

  const renderMessageStatus = (message: Message) => {
    if (message.sender_id !== user?.id) return null;
    
    return (
      <span className="ml-1 flex-shrink-0">
        {message.is_read ? (
          <CheckCheck className="w-3 h-3 text-blue-500" />
        ) : (
          <Check className="w-3 h-3 text-gray-400" />
        )}
      </span>
    );
  };

  if (!user) {
    navigate('/login');
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-500">Loading conversation...</p>
        </div>
      </div>
    );
  }

  if (!chatUser) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500">User not found</p>
          <button 
            onClick={() => navigate('/chat')}
            className="mt-4 text-blue-500 hover:text-blue-600"
          >
            Back to chats
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 flex flex-col h-full">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => navigate('/chat')}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </motion.button>

              <div className="relative">
                <ProfileImage 
                  src={chatUser.profile_picture} 
                  alt={chatUser.full_name} 
                  size="md" 
                />
                {chatUser.is_online && (
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                )}
              </div>

              <div>
                <h1 className="font-semibold text-gray-900">{chatUser.full_name}</h1>
                <p className="text-sm text-gray-500">
                  {chatUser.is_online ? 'Online' : `Last seen ${formatLastSeen(chatUser.last_seen || '')}`}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Phone className="w-5 h-5" />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Video className="w-5 h-5" />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <MoreVertical className="w-5 h-5" />
              </motion.button>
            </div>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <AnimatePresence>
            {messages.map((message, index) => {
              const isOwn = message.sender_id === user?.id;
              const showTime = index === 0 || 
                new Date(message.timestamp).getTime() - new Date(messages[index - 1].timestamp).getTime() > 5 * 60 * 1000;

              return (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className={`flex mb-4 ${isOwn ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-xs lg:max-w-md ${isOwn ? 'order-2' : 'order-1'}`}>
                    {showTime && (
                      <div className="text-center text-xs text-gray-500 mb-2">
                        {formatTime(message.timestamp)}
                      </div>
                    )}
                    <div
                      className={`px-4 py-2 rounded-2xl ${
                        isOwn
                          ? 'bg-blue-500 text-white rounded-br-md'
                          : 'bg-white border border-gray-200 text-gray-900 rounded-bl-md'
                      }`}
                    >
                      <p className="text-sm leading-relaxed">{message.content}</p>
                      <div className={`flex items-center justify-end mt-1 ${isOwn ? 'text-blue-100' : 'text-gray-400'}`}>
                        <span className="text-xs">
                          {formatTime(message.timestamp)}
                        </span>
                        {renderMessageStatus(message)}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Message Input */}
      <div className="bg-white border-t border-gray-200 sticky bottom-0">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-end space-x-3">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <Paperclip className="w-5 h-5" />
            </motion.button>

            <div className="flex-1 relative">
              <textarea
                ref={textareaRef}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type a message..."
                className="w-full px-4 py-3 bg-gray-100 rounded-2xl border-0 focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all resize-none max-h-32"
                rows={1}
              />
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="absolute right-2 bottom-2 p-1 text-gray-600 hover:text-gray-900 rounded-lg transition-colors"
              >
                <Smile className="w-5 h-5" />
              </motion.button>
            </div>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleSendMessage}
              disabled={!newMessage.trim() || sending}
              className={`p-3 rounded-lg transition-all ${
                newMessage.trim() && !sending
                  ? 'bg-blue-500 text-white hover:bg-blue-600'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }`}
            >
              {sending ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-current"></div>
              ) : (
                <Send className="w-5 h-5" />
              )}
            </motion.button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatConversation;
