import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Search, Send, X } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';

interface Post {
  id: string;
  content: string;
  image_url?: string;
  product_name?: string;
  author: {
    display_name: string;
    username: string;
  };
}

interface Conversation {
  id: string;
  otherUser: {
    id: string;
    username: string;
    display_name: string;
    avatar_url?: string;
  };
}

interface SharePostModalProps {
  open: boolean;
  onClose: () => void;
  post: Post;
}

export const SharePostModal: React.FC<SharePostModalProps> = ({
  open,
  onClose,
  post
}) => {
  const { profile } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedConversations, setSelectedConversations] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (open && profile?.id) {
      fetchConversations();
    }
  }, [open, profile?.id]);

  const fetchConversations = async () => {
    if (!profile?.id) return;

    try {
      setLoading(true);
      // Fetch conversations and manually join with profiles
      const { data: conversations, error } = await supabase
        .from('conversations')
        .select('*')
        .or(`participant1_id.eq.${profile.id},participant2_id.eq.${profile.id}`)
        .order('last_message_at', { ascending: false });

      if (error) throw error;

      // Get all unique participant IDs
      const participantIds = new Set<string>();
      conversations?.forEach(conv => {
        participantIds.add(conv.participant1_id);
        participantIds.add(conv.participant2_id);
      });

      // Fetch all participant profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url')
        .in('id', Array.from(participantIds));

      if (profilesError) throw profilesError;

      // Create a profile lookup map
      const profileMap = new Map();
      profiles?.forEach(p => profileMap.set(p.id, p));

      // Map conversations with other user info
      const conversationsWithOtherUser = conversations?.map((conv: any) => {
        const otherUserId = conv.participant1_id === profile.id 
          ? conv.participant2_id 
          : conv.participant1_id;
        
        return {
          id: conv.id,
          otherUser: profileMap.get(otherUserId)
        };
      }).filter(conv => conv.otherUser) || [];

      setConversations(conversationsWithOtherUser);
    } catch (error) {
      console.error('Error fetching conversations:', error);
      toast.error('Failed to load conversations');
    } finally {
      setLoading(false);
    }
  };

  const filteredConversations = conversations.filter(conv =>
    conv.otherUser.display_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.otherUser.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleConversationSelection = (conversationId: string) => {
    const newSelected = new Set(selectedConversations);
    if (newSelected.has(conversationId)) {
      newSelected.delete(conversationId);
    } else {
      newSelected.add(conversationId);
    }
    setSelectedConversations(newSelected);
  };

  const handleShare = async () => {
    if (selectedConversations.size === 0) {
      toast.error('Please select at least one conversation');
      return;
    }

    setSending(true);
    
    try {
      // Send post data as a rich message to each selected conversation
      const promises = Array.from(selectedConversations).map(async (conversationId) => {
        const conversation = conversations.find(c => c.id === conversationId);
        if (!conversation || !profile) return;

        // Create rich post data for the message
        const postData = {
          id: post.id,
          content: post.content,
          image_url: post.image_url,
          product_name: post.product_name,
          author: post.author
        };

        return supabase
          .from('messages')
          .insert({
            conversation_id: conversationId,
            sender_id: profile.id,
            recipient_id: conversation.otherUser.id,
            content: JSON.stringify(postData),
            message_type: 'shared_post'
          });
      });

      const results = await Promise.all(promises);
      const failed = results.filter(result => result.error);
      
      if (failed.length === 0) {
        toast.success(`Post shared with ${selectedConversations.size} ${selectedConversations.size === 1 ? 'person' : 'people'}!`);
        onClose();
        setSelectedConversations(new Set());
      } else {
        toast.error('Some messages failed to send');
      }
    } catch (error) {
      console.error('Error sharing post:', error);
      toast.error('Failed to share post');
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[80vh] p-0">
        <DialogHeader className="p-4 border-b">
          <DialogTitle className="text-center">Share Post</DialogTitle>
        </DialogHeader>

        {/* Search */}
        <div className="p-4 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Conversations List */}
        <ScrollArea className="flex-1 max-h-[400px]">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center px-4">
              <p className="text-muted-foreground mb-2">No conversations found</p>
              <p className="text-sm text-muted-foreground">Start chatting with people to share posts</p>
            </div>
          ) : (
            <div className="p-2">
              <AnimatePresence>
                {filteredConversations.map((conversation) => (
                  <motion.div
                    key={conversation.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all hover:bg-accent/50 ${
                      selectedConversations.has(conversation.id) ? 'bg-primary/10 border border-primary/20' : ''
                    }`}
                    onClick={() => toggleConversationSelection(conversation.id)}
                  >
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={conversation.otherUser.avatar_url} />
                      <AvatarFallback>
                        {conversation.otherUser.display_name?.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{conversation.otherUser.display_name}</p>
                      <p className="text-sm text-muted-foreground truncate">@{conversation.otherUser.username}</p>
                    </div>
                    {selectedConversations.has(conversation.id) && (
                      <div className="w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      </div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </ScrollArea>

        {/* Actions */}
        <div className="p-4 border-t flex gap-3">
          <Button variant="outline" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button 
            onClick={handleShare} 
            disabled={selectedConversations.size === 0 || sending}
            className="flex-1"
          >
            {sending ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
            ) : (
              <Send className="w-4 h-4 mr-2" />
            )}
            Share {selectedConversations.size > 0 && `(${selectedConversations.size})`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};