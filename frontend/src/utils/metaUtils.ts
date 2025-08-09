/**
 * Utility functions for dynamically updating meta tags for rich link previews
 */

export interface MetaData {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  type?: string;
}

/**
 * Update meta tags for rich social media previews
 */
export const updateMetaTags = (meta: MetaData) => {
  // Update title
  if (meta.title) {
    document.title = meta.title;
    updateMetaTag('og:title', meta.title);
    updateMetaTag('twitter:title', meta.title);
  }

  // Update description
  if (meta.description) {
    updateMetaTag('description', meta.description);
    updateMetaTag('og:description', meta.description);
    updateMetaTag('twitter:description', meta.description);
  }

  // Update image
  if (meta.image) {
    updateMetaTag('og:image', meta.image);
    updateMetaTag('twitter:image', meta.image);
  }

  // Update URL
  if (meta.url) {
    updateMetaTag('og:url', meta.url);
    updateMetaTag('twitter:url', meta.url);
  }

  // Update type
  if (meta.type) {
    updateMetaTag('og:type', meta.type);
  }
};

/**
 * Update or create a meta tag
 */
const updateMetaTag = (property: string, content: string) => {
  // Try property attribute first (for og: tags)
  let element = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement;
  
  // If not found, try name attribute (for description, etc.)
  if (!element) {
    element = document.querySelector(`meta[name="${property}"]`) as HTMLMetaElement;
  }

  if (element) {
    element.content = content;
  } else {
    // Create new meta tag
    const meta = document.createElement('meta');
    
    // Use property for og: and twitter: tags, name for others
    if (property.startsWith('og:') || property.startsWith('twitter:')) {
      meta.setAttribute('property', property);
    } else {
      meta.setAttribute('name', property);
    }
    
    meta.content = content;
    document.head.appendChild(meta);
  }
};

/**
 * Generate meta data for a post
 */
export const generatePostMetaData = (post: any): MetaData => {
  const baseUrl = window.location.origin;
  const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';
  
  // Truncate content for description
  const description = post.content.length > 160 
    ? post.content.slice(0, 157) + '...' 
    : post.content;

  // Build image URL
  let imageUrl = `${baseUrl}/logo192.png`; // Default image
  if (post.media_url && post.media_type === 'image') {
    if (post.media_url.startsWith('http')) {
      imageUrl = post.media_url;
    } else {
      imageUrl = `${apiUrl}${post.media_url.startsWith('/') ? '' : '/'}${post.media_url}`;
    }
  }

  return {
    title: `${post.full_name} on SocialApp - "${description}"`,
    description: `📝 "${description}"\n\n👤 By ${post.full_name} (@${post.username})\n💬 ${post.comments_count} comments • ❤️ ${post.likes_count} likes`,
    image: imageUrl,
    url: `${baseUrl}/post/${post.id}`,
    type: 'article'
  };
};

/**
 * Reset meta tags to default values
 */
export const resetMetaTags = () => {
  updateMetaTags({
    title: 'SocialApp - Share Your Daily Activities',
    description: 'A modern social media app for sharing daily activities',
    image: `${window.location.origin}/logo192.png`,
    url: window.location.href,
    type: 'website'
  });
};
