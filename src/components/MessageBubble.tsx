import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';

interface Message {
  id: string;
  content: string;
  sender_id: string;
  recipient_id: string;
  media_url?: string;
  media_type?: string;
  message_type: string;
  created_at: string;
  read_at?: string;
}

interface SharedPost {
  id: string;
  content: string;
  image_url?: string;
  product_name?: string;
  author: {
    id: string;
    username: string;
    display_name: string;
    user_type: 'customer' | 'brand';
    avatar_url?: string;
  };
}

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  showAvatar: boolean;
  otherUser?: {
    id: string;
    username: string;
    display_name: string;
    avatar_url?: string;
  };
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isOwn,
  showAvatar,
  otherUser
}) => {
  // Parse shared post data if it's a shared post
  let sharedPost: SharedPost | null = null;
  if (message.message_type === 'shared_post') {
    try {
      sharedPost = JSON.parse(message.content);
    } catch (e) {
      console.error('Failed to parse shared post:', e);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.8, y: -20 }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
      className={`flex items-end gap-2 ${isOwn ? 'flex-row-reverse' : ''}`}
    >
      {/* Avatar */}
      <div className="w-8 h-8 flex-shrink-0">
        {!isOwn && showAvatar && (
          <Avatar className="w-8 h-8 ring-1 ring-border/20">
            <AvatarImage src={otherUser?.avatar_url} alt={otherUser?.display_name} />
            <AvatarFallback className="bg-primary/10 text-primary text-xs">
              {otherUser?.display_name?.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        )}
      </div>

      {/* Message Content */}
      <div className={`max-w-xs lg:max-w-md ${isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
        {message.message_type === 'shared_post' && sharedPost ? (
          // Shared post preview
          <motion.div
            whileHover={{ scale: 1.02 }}
            className={`
              rounded-2xl relative backdrop-blur-sm border overflow-hidden
              ${isOwn 
                ? 'border-primary/20 rounded-br-md' 
                : 'border-border/40 rounded-bl-md'
              }
            `}
          >
            <Card className="border-0 bg-background/95">
              {/* Post Image */}
              {sharedPost.image_url && (
                <div className="aspect-square w-full max-w-[240px] overflow-hidden">
                  <img 
                    src={sharedPost.image_url} 
                    alt="Shared post" 
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              
              {/* Post Content */}
              <div className="p-3">
                {/* Author info */}
                <div className="flex items-center gap-2 mb-2">
                  <Avatar className="w-6 h-6">
                    <AvatarImage src={sharedPost.author.avatar_url} />
                    <AvatarFallback className="text-xs">
                      {sharedPost.author.display_name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-medium">{sharedPost.author.display_name}</span>
                    <Badge 
                      variant={sharedPost.author.user_type === 'brand' ? 'default' : 'secondary'}
                      className="text-xs h-4"
                    >
                      {sharedPost.author.user_type}
                    </Badge>
                  </div>
                </div>

                {/* Post text */}
                <p className="text-sm text-foreground/90 line-clamp-3 mb-2">
                  {sharedPost.content}
                </p>

                {/* Product info if available */}
                {sharedPost.product_name && (
                  <div className="text-xs text-muted-foreground">
                    Product: {sharedPost.product_name}
                  </div>
                )}
              </div>
            </Card>

            {/* Timestamp */}
            <div className={`px-3 pb-2 ${isOwn ? 'text-right' : 'text-left'}`}>
              <span className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(message.created_at), { addSuffix: false })}
              </span>
              {isOwn && (
                <div className="inline-flex items-center ml-2">
                  <div className={`w-2 h-2 rounded-full ${message.read_at ? 'bg-green-400' : 'bg-muted-foreground/40'}`} />
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          // Regular message
          <motion.div
            whileHover={{ scale: 1.02 }}
            className={`
              px-4 py-2 rounded-2xl relative backdrop-blur-sm border
              ${isOwn 
                ? 'bg-primary text-primary-foreground border-primary/20 rounded-br-md' 
                : 'bg-background/80 text-foreground border-border/40 rounded-bl-md'
              }
            `}
          >
            {/* Message Text */}
            <p className="text-sm leading-relaxed">{message.content}</p>
            
            {/* Media Content */}
            {message.media_url && message.media_type && (
              <div className="mt-2">
                {message.media_type === 'image' ? (
                  <img 
                    src={message.media_url} 
                    alt="Shared image" 
                    className="rounded-lg max-w-full h-auto"
                  />
                ) : message.media_type === 'video' ? (
                  <video 
                    src={message.media_url} 
                    controls 
                    className="rounded-lg max-w-full h-auto"
                  />
                ) : null}
              </div>
            )}

            {/* Message Status Indicators */}
            <div className="flex items-center justify-end gap-1 mt-1">
              <span className={`text-xs ${isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                {formatDistanceToNow(new Date(message.created_at), { addSuffix: false })}
              </span>
              {isOwn && (
                <div className="flex items-center">
                  <div className={`w-2 h-2 rounded-full ml-1 ${message.read_at ? 'bg-green-400' : 'bg-primary-foreground/40'}`} />
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Delivery Status */}
        {isOwn && message.message_type !== 'shared_post' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-xs text-muted-foreground mt-1 px-2"
          >
            {message.read_at ? 'Read' : 'Delivered'}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};