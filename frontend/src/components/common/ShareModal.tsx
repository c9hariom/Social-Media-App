import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Copy, Share, ExternalLink, Twitter, Facebook, MessageSquare } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { getMediaUrl } from '../../utils/mediaUtils';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  post: {
    id: string;
    content: string;
    full_name: string;
    username: string;
    likes_count: number;
    comments_count: number;
    media_url?: string;
    media_type?: string;
  };
}

const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose, post }) => {
  const [copied, setCopied] = useState(false);
  
  const shareUrl = `${window.location.origin}/post/${post.id}`;
  const postPreview = post.content.length > 150 ? 
    post.content.slice(0, 150) + '...' : 
    post.content;
  
  const shareText = `📝 "${postPreview}"\n\n👤 By ${post.full_name} (@${post.username})\n💬 ${post.comments_count} comments • ❤️ ${post.likes_count} likes\n\n🔗 Read more:`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success('Link copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error('Failed to copy link');
    }
  };

  const handleCopyRichContent = async () => {
    try {
      const clipboardText = `${shareText}\n${shareUrl}${post.media_url ? `\n\n📸 Image: ${window.location.origin}${getMediaUrl(post.media_url)}` : ''}`;
      await navigator.clipboard.writeText(clipboardText);
      setCopied(true);
      toast.success('Rich content copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error('Failed to copy content');
    }
  };

  const handleTwitterShare = () => {
    const twitterText = `${shareText.replace('\n\n👤', ' by').replace('\n💬', ' •').replace('\n\n🔗 Read more:', '')}`;
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(twitterText)}&url=${encodeURIComponent(shareUrl)}`;
    window.open(twitterUrl, '_blank');
  };

  const handleFacebookShare = () => {
    const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
    window.open(facebookUrl, '_blank');
  };

  const handleWhatsAppShare = () => {
    const whatsappText = `${shareText}\n${shareUrl}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleNativeShare = async () => {
    if ('share' in navigator && navigator.share) {
      try {
        // Combine text and URL for more reliable sharing
        const fullShareText = `${shareText}\n\n${shareUrl}`;
        
        await navigator.share({
          title: `${post.full_name} on SocialApp`,
          text: fullShareText,
        });
        toast.success('Post shared successfully!');
        onClose();
      } catch (error) {
        if ((error as Error).name !== 'AbortError') {
          toast.error('Failed to share');
        }
      }
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
            onClick={onClose}
          >
            {/* Modal */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-gray-900">Share Post</h3>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X className="h-5 w-5 text-gray-500" />
                </button>
              </div>

              {/* Post Preview */}
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <div className="flex items-start space-x-3">
                  <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-sm">
                    {post.full_name[0].toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <h4 className="font-semibold text-gray-900 truncate">{post.full_name}</h4>
                      <span className="text-gray-500 text-sm">@{post.username}</span>
                    </div>
                    <p className="text-gray-700 text-sm mt-1 line-clamp-3">{postPreview}</p>
                    {post.media_url && post.media_type === 'image' && (
                      <div className="mt-3">
                        <img
                          src={getMediaUrl(post.media_url)}
                          alt="Post image"
                          className="rounded-lg max-h-32 w-auto object-cover"
                        />
                      </div>
                    )}
                    <div className="flex items-center space-x-4 mt-3 text-gray-500 text-sm">
                      <span>💬 {post.comments_count}</span>
                      <span>❤️ {post.likes_count}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Share Options */}
              <div className="space-y-3">
                {/* Native Share (if supported) */}
                {'share' in navigator && (
                  <button
                    onClick={handleNativeShare}
                    className="w-full flex items-center space-x-3 p-3 hover:bg-gray-50 rounded-lg transition-colors"
                  >
                    <Share className="h-5 w-5 text-blue-600" />
                    <span className="text-gray-900 font-medium">Share via apps</span>
                  </button>
                )}

                {/* Social Media Shares */}
                <button
                  onClick={handleTwitterShare}
                  className="w-full flex items-center space-x-3 p-3 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  <Twitter className="h-5 w-5 text-blue-400" />
                  <span className="text-gray-900 font-medium">Share on Twitter</span>
                </button>

                <button
                  onClick={handleFacebookShare}
                  className="w-full flex items-center space-x-3 p-3 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  <Facebook className="h-5 w-5 text-blue-600" />
                  <span className="text-gray-900 font-medium">Share on Facebook</span>
                </button>

                <button
                  onClick={handleWhatsAppShare}
                  className="w-full flex items-center space-x-3 p-3 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  <MessageSquare className="h-5 w-5 text-green-600" />
                  <span className="text-gray-900 font-medium">Share on WhatsApp</span>
                </button>

                {/* Copy Options */}
                <div className="border-t pt-3 mt-3">
                  <button
                    onClick={handleCopyLink}
                    className="w-full flex items-center space-x-3 p-3 hover:bg-gray-50 rounded-lg transition-colors"
                  >
                    <Copy className="h-5 w-5 text-gray-600" />
                    <span className="text-gray-900 font-medium">
                      {copied ? 'Copied!' : 'Copy link'}
                    </span>
                  </button>

                  <button
                    onClick={handleCopyRichContent}
                    className="w-full flex items-center space-x-3 p-3 hover:bg-gray-50 rounded-lg transition-colors"
                  >
                    <ExternalLink className="h-5 w-5 text-gray-600" />
                    <span className="text-gray-900 font-medium">Copy rich content</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default ShareModal;
