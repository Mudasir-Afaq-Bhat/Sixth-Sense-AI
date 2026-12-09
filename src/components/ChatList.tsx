import React, { useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { motion, PanInfo, useMotionValue, useTransform } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import { Trash2, Eraser } from 'lucide-react';

interface Conversation {
  id: string;
  participant1_id: string;
  participant2_id: string;
  last_message_at: string;
  otherUser?: {
    id: string;
    username: string;
    display_name: string;
    avatar_url?: string;
  };
}

interface ChatListProps {
  conversations: Conversation[];
  onChatSelect: (conversationId: string) => void;
  onDelete?: (conversationId: string) => void;
  onClear?: (conversationId: string) => void;
}

export const ChatList: React.FC<ChatListProps> = ({ conversations, onChatSelect, onDelete, onClear }) => {
  const [swipedId, setSwipedId] = useState<string | null>(null);

  const handleDelete = (e: React.MouseEvent, conversationId: string) => {
    e.stopPropagation();
    if (onDelete) {
      onDelete(conversationId);
    }
  };

  const handleClear = (e: React.MouseEvent, conversationId: string) => {
    e.stopPropagation();
    if (onClear) {
      onClear(conversationId);
    }
  };

  const handleDragEnd = (conversationId: string, info: PanInfo) => {
    // If dragged more than 80px to the left, reveal actions
    if (info.offset.x < -80) {
      setSwipedId(conversationId);
    } else if (info.offset.x > 20) {
      // Swipe right to close
      setSwipedId(null);
    }
  };

  const handleChatSelect = (conversationId: string) => {
    if (swipedId === conversationId) {
      // If this chat is swiped, close it instead of selecting
      setSwipedId(null);
    } else {
      onChatSelect(conversationId);
    }
  };

  return (
    <div className="space-y-2">
      {conversations.map((conversation, index) => {
        const isOpen = swipedId === conversation.id;
        
        return (
          <div key={conversation.id} className="relative overflow-hidden rounded-xl">
            {/* Action buttons background */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: isOpen ? 1 : 0 }}
              className="absolute inset-0 bg-gradient-to-r from-destructive/20 to-orange-500/20 flex items-center justify-end gap-2 pr-4"
            >
              {onClear && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => handleClear(e, conversation.id)}
                  className="bg-orange-500/80 hover:bg-orange-500 text-white rounded-full h-12 w-12"
                >
                  <Eraser className="w-5 h-5" />
                </Button>
              )}
              {onDelete && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => handleDelete(e, conversation.id)}
                  className="bg-destructive/80 hover:bg-destructive text-white rounded-full h-12 w-12"
                >
                  <Trash2 className="w-5 h-5" />
                </Button>
              )}
            </motion.div>

            {/* Draggable conversation item */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ 
                opacity: 1, 
                x: isOpen ? -140 : 0 
              }}
              transition={{ 
                delay: isOpen ? 0 : index * 0.05,
                type: "spring",
                stiffness: 300,
                damping: 30
              }}
              drag="x"
              dragConstraints={{ left: -200, right: 0 }}
              dragElastic={0.2}
              onDragEnd={(_, info) => handleDragEnd(conversation.id, info)}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleChatSelect(conversation.id)}
              className="flex items-center gap-4 p-4 rounded-xl bg-background/60 hover:bg-background/80 border border-border/30 cursor-pointer transition-colors backdrop-blur-sm group"
              style={{ touchAction: 'pan-y' }}
            >
              <Avatar className="w-12 h-12 ring-2 ring-primary/20 group-hover:ring-primary/40 transition-all">
                <AvatarImage 
                  src={conversation.otherUser?.avatar_url} 
                  alt={conversation.otherUser?.display_name} 
                />
                <AvatarFallback className="bg-primary/10 text-primary font-medium">
                  {conversation.otherUser?.display_name?.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium truncate group-hover:text-primary transition-colors">
                    {conversation.otherUser?.display_name}
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(conversation.last_message_at), { addSuffix: true })}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground truncate">
                  @{conversation.otherUser?.username}
                </p>
              </div>
            </motion.div>
          </div>
        );
      })}
    </div>
  );
};