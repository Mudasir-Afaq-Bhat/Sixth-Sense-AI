import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageCircle, Search, Plus, ArrowLeft } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { ChatList } from './ChatList';
import { ChatInterface } from './ChatInterface';
import { NewChatModal } from './NewChatModal';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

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

export const Messages = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeChat, setActiveChat] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChat, setShowNewChat] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deleteConversationId, setDeleteConversationId] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.id) {
      fetchConversations();
    }
  }, [profile?.id]);

  // Real-time subscription for new conversations
  useEffect(() => {
    if (!profile?.id) return;

    const channel = supabase
      .channel('conversations-channel')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'conversations',
        filter: `or(participant1_id.eq.${profile.id},participant2_id.eq.${profile.id})`
      }, () => {
        fetchConversations(); // Refresh conversations when new one is created
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'conversations',
        filter: `or(participant1_id.eq.${profile.id},participant2_id.eq.${profile.id})`
      }, () => {
        fetchConversations(); // Refresh when conversation is updated (new messages)
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id]);

  // Check for navigation state to auto-open specific conversation
  useEffect(() => {
    const state = location.state as { openConversationId?: string } | null;
    if (state?.openConversationId && !loading) {
      setActiveChat(state.openConversationId);
      // Clear the state to prevent reopening on refresh
      navigate(location.pathname, { replace: true });
    }
  }, [location.state, loading, navigate, location.pathname]);

  const fetchConversations = async () => {
    if (!profile?.id) return;

    try {
      // Fetch conversations and manually join with profiles (exclude support conversations)
      const { data: conversations, error } = await supabase
        .from('conversations')
        .select('*')
        .or(`participant1_id.eq.${profile.id},participant2_id.eq.${profile.id}`)
        .eq('is_support', false)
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
          ...conv,
          otherUser: profileMap.get(otherUserId)
        };
      }) || [];

      setConversations(conversationsWithOtherUser);
    } catch (error) {
      console.error('Error fetching conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredConversations = conversations.filter(conv =>
    conv.otherUser?.display_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.otherUser?.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDeleteConversation = async () => {
    if (!deleteConversationId) return;
    
    try {
      const { error } = await supabase
        .from('conversations')
        .delete()
        .eq('id', deleteConversationId);

      if (error) throw error;

      // Remove from local state
      setConversations(prev => prev.filter(c => c.id !== deleteConversationId));
      setDeleteConversationId(null);
      toast.success('Conversation deleted');
    } catch (error) {
      console.error('Error deleting conversation:', error);
      toast.error('Failed to delete conversation');
    }
  };

  const handleClearConversation = async (conversationId: string) => {
    try {
      const { error } = await supabase.rpc('clear_conversation', {
        conversation_uuid: conversationId
      });

      if (error) throw error;

      toast.success('Conversation cleared');
      fetchConversations(); // Refresh to show updated state
    } catch (error) {
      console.error('Error clearing conversation:', error);
      toast.error('Failed to clear conversation');
    }
  };

  if (activeChat) {
    const conversation = conversations.find(c => c.id === activeChat);
    return (
      <ChatInterface
        conversationId={activeChat}
        otherUser={conversation?.otherUser}
        onBack={() => {
          setActiveChat(null);
          // Refresh conversations to ensure up-to-date read status
          fetchConversations();
        }}
      />
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-background via-background/95 to-background/90">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between p-6 border-b border-border/50 bg-background/80 backdrop-blur-sm"
      >
        <div className="flex items-center gap-3">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => {
              // Ensure onboarding advances correctly after returning
              try {
                sessionStorage.setItem('onboardingJumpStep', '9')
              } catch {}
              navigate('/');
              // Force refresh of unread count when returning to main feed
              setTimeout(() => {
                window.dispatchEvent(new CustomEvent('refreshUnreadCount'));
              }, 100);
              // Fallback event (in case sessionStorage isn't available)
              setTimeout(() => {
                window.dispatchEvent(new Event('onboarding:messages-visited'));
              }, 0);
            }}
            className="rounded-full hover:scale-105 transition-transform"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="p-2 rounded-full bg-primary/10">
            <MessageCircle className="w-6 h-6 text-primary" />
          </div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Messages
          </h1>
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={() => setShowNewChat(true)}
          className="rounded-full hover:scale-105 transition-transform"
        >
          <Plus className="w-5 h-5" />
        </Button>
      </motion.div>

      {/* Search Bar */}
      <motion.div 
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.1 }}
        className="p-4"
      >
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 rounded-xl bg-background/60 border-border/50 backdrop-blur-sm"
          />
        </div>
      </motion.div>

      {/* Chat List */}
      <ScrollArea className="flex-1 px-4">
        <AnimatePresence mode="popLayout">
          {loading ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center justify-center py-12"
            >
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </motion.div>
          ) : filteredConversations.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center py-12 text-center"
            >
              <div className="p-4 rounded-full bg-muted/50 mb-4">
                <MessageCircle className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">No conversations yet</h3>
              <p className="text-muted-foreground mb-4">Start chatting with people you follow</p>
              <Button onClick={() => setShowNewChat(true)} className="rounded-full">
                Start a new chat
              </Button>
            </motion.div>
          ) : (
            <ChatList 
              conversations={filteredConversations}
              onChatSelect={setActiveChat}
              onDelete={setDeleteConversationId}
              onClear={handleClearConversation}
            />
          )}
        </AnimatePresence>
      </ScrollArea>

      <NewChatModal 
        open={showNewChat} 
        onOpenChange={setShowNewChat}
        onChatCreated={(conversationId) => {
          setActiveChat(conversationId);
          setShowNewChat(false);
          fetchConversations();
        }}
      />

      {/* Delete Conversation Dialog */}
      <AlertDialog open={!!deleteConversationId} onOpenChange={() => setDeleteConversationId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete conversation?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this conversation and all its messages. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConversation} className="bg-destructive hover:bg-destructive/90">
              Delete Conversation
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};