import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, MoreHorizontal, Send, Edit3, Trash2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/auth';
import { apiService } from '../../services/api';
import { Comment, Post } from '../../types';
import { getMediaUrl } from '../../utils/mediaUtils';

interface InstagramCommentSectionProps {
  postId: string;
  isOnPostDetailPage?: boolean;
}

const InstagramCommentSection: React.FC<InstagramCommentSectionProps> = ({ 
  postId, 
  isOnPostDetailPage = false 
}) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [replies, setReplies] = useState<Record<string, Comment[]>>({});
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [openMenuCommentId, setOpenMenuCommentId] = useState<string | null>(null);
  const [expandedReplies, setExpandedReplies] = useState<Set<string>>(new Set());
  const [loadingReplies, setLoadingReplies] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMoreComments, setHasMoreComments] = useState(true);
  const [currentPost, setCurrentPost] = useState<Post | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const replyTextareaRef = useRef<HTMLTextAreaElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { user } = useAuthStore();

  // Set up intersection observer for infinite scrolling
  const setupInfiniteScroll = useCallback(() => {
    if (observerRef.current) observerRef.current.disconnect();

    observerRef.current = new IntersectionObserver(
      (entries) => {
        const target = entries[0];
        if (target.isIntersecting && hasMoreComments && !isLoadingMore && !isLoading) {
          loadMoreComments();
        }
      },
      { threshold: 0.1 }
    );

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }
  }, [hasMoreComments, isLoadingMore, isLoading]);

  useEffect(() => {
    fetchComments();
    fetchPost();
  }, [postId]);

  useEffect(() => {
    setupInfiniteScroll();
    return () => {
      if (observerRef.current) observerRef.current.disconnect();
    };
  }, [setupInfiniteScroll]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (openMenuCommentId) {
        setOpenMenuCommentId(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openMenuCommentId]);

  const fetchPost = async () => {
    try {
      const postData = await apiService.getPost(postId);
      setCurrentPost(postData);
    } catch (error) {
      console.error('Error fetching post:', error);
    }
  };

  const fetchComments = async (page: number = 1, reset: boolean = true) => {
    try {
      if (reset) {
        setIsLoading(true);
        setCurrentPage(1);
      } else {
        setIsLoadingMore(true);
      }

      const commentsData = await apiService.getComments(postId, page, 7);
      
      if (reset) {
        setComments(commentsData);
      } else {
        setComments(prev => [...prev, ...commentsData]);
      }
      
      // Check if we have more comments
      setHasMoreComments(commentsData.length === 7);
      
      if (!reset) {
        setCurrentPage(page);
      }
    } catch (error: any) {
      console.error('Error fetching comments:', error);
      if (error.response?.status !== 401) {
        toast.error('Failed to load comments');
      }
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  const loadMoreComments = () => {
    if (!hasMoreComments || isLoadingMore) return;
    fetchComments(currentPage + 1, false);
  };

  const fetchReplies = async (commentId: string) => {
    if (loadingReplies.has(commentId)) return;
    
    try {
      setLoadingReplies(prev => new Set([...Array.from(prev), commentId]));
      console.log('Fetching replies for comment:', commentId);
      console.log('API URL will be:', `${process.env.REACT_APP_API_URL}/comments/${commentId}/replies`);
      
      const repliesData = await apiService.getCommentReplies(commentId, 1, 7);
      console.log('Replies data received:', repliesData);
      
      setReplies(prev => ({ ...prev, [commentId]: repliesData }));
      setExpandedReplies(prev => new Set([...Array.from(prev), commentId]));
    } catch (error: any) {
      console.error('Error fetching replies:', error);
      console.error('Error status:', error.response?.status);
      console.error('Error details:', error.response?.data);
      console.error('Full error:', error);
      
      // More specific error messages
      if (error.response?.status === 400) {
        toast.error('Invalid comment ID');
      } else if (error.response?.status === 404) {
        toast.error('Comment not found');
      } else if (error.response?.status === 500) {
        toast.error('Server error loading replies');
      } else {
        toast.error(`Failed to load replies: ${error.message || 'Unknown error'}`);
      }
    } finally {
      setLoadingReplies(prev => {
        const newSet = new Set(prev);
        newSet.delete(commentId);
        return newSet;
      });
    }
  };

  const handleSubmitComment = async (e: React.FormEvent, parentId?: string) => {
    e.preventDefault();
    
    if (!user) {
      toast.error('Please login to comment');
      navigate('/login');
      return;
    }

    const content = parentId ? replyContent : newComment;
    if (!content.trim()) {
      toast.error('Please enter a comment');
      return;
    }

    setIsSubmitting(true);
    try {
      const comment = await apiService.createComment(postId, content.trim(), parentId);
      
      if (parentId) {
        // Add reply to existing replies
        setReplies(prev => ({
          ...prev,
          [parentId]: [...(prev[parentId] || []), comment]
        }));
        // Update parent comment replies count
        setComments(prev => prev.map(c => 
          c.id === parentId 
            ? { ...c, replies_count: c.replies_count + 1 }
            : c
        ));
        setReplyContent('');
        setReplyingTo(null);
      } else {
        // Add new top-level comment
        setComments(prev => [comment, ...prev]);
        setNewComment('');
      }
      
      toast.success('Comment added!');
    } catch (error) {
      console.error('Error creating comment:', error);
      toast.error('Failed to add comment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLikeComment = async (comment: Comment) => {
    if (!user) {
      toast.error('Please login to like comments');
      navigate('/login');
      return;
    }

    try {
      if (comment.is_liked) {
        await apiService.unlikeComment(comment.id);
      } else {
        await apiService.likeComment(comment.id);
      }

      // Update comment in main list or replies
      if (!comment.parent_id) {
        setComments(prev => prev.map(c => 
          c.id === comment.id 
            ? { 
                ...c, 
                is_liked: !c.is_liked, 
                likes_count: c.is_liked ? c.likes_count - 1 : c.likes_count + 1 
              }
            : c
        ));
      } else {
        setReplies(prev => ({
          ...prev,
          [comment.parent_id!]: prev[comment.parent_id!]?.map(r => 
            r.id === comment.id 
              ? { 
                  ...r, 
                  is_liked: !r.is_liked, 
                  likes_count: r.is_liked ? r.likes_count - 1 : r.likes_count + 1 
                }
              : r
          ) || []
        }));
      }
    } catch (error) {
      console.error('Error toggling comment like:', error);
      toast.error('Failed to update like');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) {
      return;
    }

    try {
      await apiService.deleteComment(commentId);
      
      // Find the comment to determine if it's a main comment or reply
      const comment = comments.find(c => c.id === commentId);

      
      if (comment && !comment.parent_id) {

        setComments(prev => prev.filter(c => c.id !== commentId));
        
        // Remove any replies from the replies state
        setReplies(prev => {
          const newReplies = { ...prev };
          delete newReplies[commentId];

          return newReplies;
        });
      } else {

        let found = false;
        
        // Find and remove from replies
        Object.keys(replies).forEach(parentId => {
          const parentReplies = replies[parentId];
          if (parentReplies?.some(r => r.id === commentId)) {

            found = true;
            
            setReplies(prev => ({
              ...prev,
              [parentId]: prev[parentId]?.filter(r => r.id !== commentId) || []
            }));
            
            // Update parent comment replies count
            setComments(prev => prev.map(c => 
              c.id === parentId 
                ? { ...c, replies_count: Math.max(0, c.replies_count - 1) }
                : c
            ));
          }
        });
        

      }
      
      setOpenMenuCommentId(null);
      toast.success('Comment deleted successfully!');

      
    } catch (error: any) {
      console.error('Delete comment error:', error);
      
      if (error.response?.status === 403) {
        toast.error('You cannot delete this comment');
      } else if (error.response?.status === 404) {
        toast.error('Comment not found');
      } else {
        toast.error('Failed to delete comment');
      }
    }
  };

  const handleProfileClick = (comment: Comment) => {
    if (comment.user_id === user?.id) {
      navigate('/profile');
    } else {
      navigate(`/user/${comment.username}`);
    }
  };

  const formatTimeAgo = (dateString: string) => {
    try {
      console.log('🕒 formatTimeAgo input:', dateString);
      
      // Simple direct approach
      const commentDate = new Date(dateString);
      const now = new Date();
      
      console.log('📅 Parsed comment date:', commentDate.toISOString());
      console.log('📅 Current time:', now.toISOString());
      
      // Calculate difference in milliseconds
      const diffMs = now.getTime() - commentDate.getTime();
      
      // Convert to different units
      const seconds = Math.floor(diffMs / 1000);
      const minutes = Math.floor(seconds / 60);
      const hours = Math.floor(minutes / 60);
      const days = Math.floor(hours / 24);
      const weeks = Math.floor(days / 7);
      
      console.log('⏱️ Time calculations:', {
        diffMs,
        seconds,
        minutes,
        hours,
        days,
        weeks
      });
      
      // Return appropriate format
      let result;
      if (seconds < 30) result = 'now';
      else if (seconds < 60) result = `${seconds}s`;
      else if (minutes < 60) result = `${minutes}m`;
      else if (hours < 24) result = `${hours}h`;
      else if (days < 7) result = `${days}d`;
      else if (weeks < 52) result = `${weeks}w`;
      else result = `${Math.floor(weeks / 52)}y`;
      
      console.log('🎯 Final result:', result);
      return result;
    } catch (error) {
      console.error('❌ Error formatting time:', error);
      return 'unknown';
    }
  };

  const toggleReplies = (commentId: string) => {
    if (expandedReplies.has(commentId)) {
      setExpandedReplies(prev => {
        const newSet = new Set(prev);
        newSet.delete(commentId);
        return newSet;
      });
    } else {
      if (!replies[commentId]) {
        fetchReplies(commentId);
      } else {
        setExpandedReplies(prev => new Set([...Array.from(prev), commentId]));
      }
    }
  };

  const canDeleteComment = useCallback((comment: Comment) => {
    if (!user) return false;
    const isCommentOwner = comment.user_id === user.id;
    const isPostOwner = currentPost?.user_id === user.id;
    return isCommentOwner || isPostOwner;
  }, [user, currentPost?.user_id]);

  const renderComment = (comment: Comment, isReply = false) => (
    <motion.div
      key={comment.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`${isReply ? 'ml-10 border-l border-gray-100 pl-4' : ''} py-3`}
    >
      <div className="flex items-start space-x-3">
        {/* Profile Picture */}
        <button
          onClick={() => handleProfileClick(comment)}
          className="flex-shrink-0"
        >
          {comment.profile_picture ? (
            <img
              src={getMediaUrl(comment.profile_picture)}
              alt={comment.full_name}
              className="w-8 h-8 rounded-full object-cover hover:opacity-80 transition-opacity"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-xs hover:bg-blue-700 transition-colors">
              {comment.full_name[0]?.toUpperCase() || '?'}
            </div>
          )}
        </button>

        {/* Comment Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start space-x-2">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <button
                  onClick={() => handleProfileClick(comment)}
                  className="font-semibold text-sm text-gray-900 hover:underline"
                >
                  {comment.username}
                </button>
                <span className="text-xs text-gray-400" title={`Created: ${comment.created_at}`}>
                  {(() => {
                    // Inline time calculation to avoid caching
                    const now = new Date();
                    const commentDate = new Date(comment.created_at);
                    const diffMs = now.getTime() - commentDate.getTime();
                    const hours = Math.floor(diffMs / (1000 * 60 * 60));
                    const minutes = Math.floor(diffMs / (1000 * 60));
                    const seconds = Math.floor(diffMs / 1000);
                    
                    if (seconds < 60) return `${seconds}s`;
                    if (minutes < 60) return `${minutes}m`;
                    if (hours < 24) return `${hours}h`;
                    return `${Math.floor(hours / 24)}d`;
                  })()}
                </span>
              </div>
              
              <p className="text-sm text-gray-800 leading-relaxed break-words mb-2">
                {comment.content}
              </p>

              {/* Comment Actions */}
              <div className="flex items-center space-x-4 text-xs text-gray-500">
                <button
                  onClick={() => handleLikeComment(comment)}
                  className={`font-semibold hover:text-gray-700 ${comment.is_liked ? 'text-red-500' : ''}`}
                >
                  {comment.likes_count > 0 ? `${comment.likes_count} likes` : 'Like'}
                </button>
                
                {!isReply && (
                  <button
                    onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
                    className="font-semibold hover:text-gray-700"
                  >
                    Reply
                  </button>
                )}

                {!isReply && comment.replies_count > 0 && (
                  <button
                    onClick={() => toggleReplies(comment.id)}
                    className="font-semibold hover:text-gray-700 flex items-center space-x-1"
                  >
                    <span>
                      {expandedReplies.has(comment.id) ? 'Hide' : 'View'} replies ({comment.replies_count})
                    </span>
                  </button>
                )}

                {canDeleteComment(comment) && (
                  <div className="relative">
                    <button
                      onClick={() => setOpenMenuCommentId(
                        openMenuCommentId === comment.id ? null : comment.id
                      )}
                      className="hover:text-gray-700"
                    >
                      <MoreHorizontal className="w-3 h-3" />
                    </button>

                    {openMenuCommentId === comment.id && (
                      <>
                        <div 
                          className="fixed inset-0 z-40"
                          onClick={() => setOpenMenuCommentId(null)}
                        />
                        <div className="absolute right-0 top-6 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-50 min-w-[100px]">
                          <button
                            onClick={() => {
                              setOpenMenuCommentId(null);
                              handleDeleteComment(comment.id);
                            }}
                            className="w-full px-3 py-2 text-xs text-left text-red-600 hover:bg-gray-50 flex items-center space-x-2"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Like Heart */}
            <button
              onClick={() => handleLikeComment(comment)}
              className={`p-1 ${comment.is_liked ? 'text-red-500' : 'text-gray-400 hover:text-red-500'}`}
            >
              <Heart className={`w-3 h-3 ${comment.is_liked ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Reply Form */}
          {replyingTo === comment.id && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-2"
            >
              <form onSubmit={(e) => handleSubmitComment(e, comment.id)} className="flex items-center space-x-2">
                <div className="flex-1 relative">
                  <textarea
                    ref={replyTextareaRef}
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    placeholder={`Reply to ${comment.username}...`}
                    className="w-full p-2 border border-gray-200 rounded-lg resize-none text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                    rows={1}
                    maxLength={1000}
                  />
                </div>
                <button
                  type="submit"
                  disabled={!replyContent.trim() || isSubmitting}
                  className="p-2 text-blue-600 hover:text-blue-700 disabled:text-gray-300 disabled:cursor-not-allowed transition-colors"
                >
                  <Send className="w-3 h-3" />
                </button>
              </form>
            </motion.div>
          )}
        </div>
      </div>

      {/* Replies */}
      <AnimatePresence>
        {expandedReplies.has(comment.id) && replies[comment.id] && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-2"
          >
            {replies[comment.id].map(reply => renderComment(reply, true))}
          </motion.div>
        )}
      </AnimatePresence>

      {loadingReplies.has(comment.id) && (
        <div className="ml-10 mt-2 text-xs text-gray-500">Loading replies...</div>
      )}
    </motion.div>
  );

  if (isLoading) {
    return (
      <div className="px-4 py-6">
        <div className="animate-pulse space-y-4">
          {[...Array(3)].map((_, index) => (
            <div key={index} className="flex space-x-3">
              <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
              <div className="flex-1 space-y-2">
                <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="border-t border-gray-200">
      {/* Comment Form */}
      {user && (
        <div className="px-4 py-4 border-b border-gray-100">
          <form onSubmit={(e) => handleSubmitComment(e)} className="flex items-start space-x-3">
            <div className="relative">
              {user.profile_picture ? (
                <img
                  src={getMediaUrl(user.profile_picture)}
                  alt={user.full_name}
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-xs">
                  {user.full_name[0]?.toUpperCase() || '?'}
                </div>
              )}
            </div>
            <div className="flex-1 relative">
              <textarea
                ref={textareaRef}
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Add a comment..."
                className="w-full p-3 border border-gray-200 rounded-lg resize-none text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                rows={1}
                maxLength={1000}
              />
              <button
                type="submit"
                disabled={!newComment.trim() || isSubmitting}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 p-2 text-blue-600 hover:text-blue-700 disabled:text-gray-300 disabled:cursor-not-allowed transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Comments List - No scroll box, flows naturally */}
      <div className="px-4">
        <AnimatePresence>
          {comments.map(comment => renderComment(comment))}
        </AnimatePresence>

        {/* Load More Trigger */}
        {hasMoreComments && (
          <div ref={loadMoreRef} className="py-4">
            {isLoadingMore ? (
              <div className="flex justify-center">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
              </div>
            ) : (
              <button
                onClick={loadMoreComments}
                className="w-full py-2 text-sm text-gray-500 hover:text-gray-700 font-medium"
              >
                Load more comments
              </button>
            )}
          </div>
        )}

        {/* Empty State */}
        {comments.length === 0 && !isLoading && (
          <div className="py-8 text-center">
            <div className="text-gray-400 mb-2">💬</div>
            <p className="text-gray-500 text-sm">
              {user ? 'Be the first to comment!' : 'No comments yet'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default InstagramCommentSection;