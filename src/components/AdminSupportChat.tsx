import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ChatInterface } from './ChatInterface';
import { MessageSquare, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface SupportConversation {
  id: string;
  participant1_id: string;
  participant2_id: string;
  last_message_at: string;
  user?: {
    id: string;
    username: string;
    display_name: string;
    avatar_url?: string;
  };
  unreadCount?: number;
}

export const AdminSupportChat = () => {
  const { profile } = useAuth();
  const [conversations, setConversations] = useState<SupportConversation[]>([]);
  const [activeChat, setActiveChat] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.id) {
      fetchSupportConversations();
    }
  }, [profile?.id]);

  // Real-time updates
  useEffect(() => {
    if (!profile?.id) return;

    const channel = supabase
      .channel('admin-support-channel')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'conversations',
        filter: `or(participant1_id.eq.${profile.id},participant2_id.eq.${profile.id})`
      }, () => {
        fetchSupportConversations();
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'messages'
      }, () => {
        fetchSupportConversations();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id]);

  const fetchSupportConversations = async () => {
    if (!profile?.id) return;

    try {
      // Fetch only support conversations where the admin is a participant
      const { data: conversations, error } = await supabase
        .from('conversations')
        .select('*')
        .or(`participant1_id.eq.${profile.id},participant2_id.eq.${profile.id}`)
        .eq('is_support', true)
        .order('last_message_at', { ascending: false });

      if (error) throw error;

      // Get all non-admin participant IDs
      const userIds = conversations?.map(conv => 
        conv.participant1_id === profile.id ? conv.participant2_id : conv.participant1_id
      ) || [];

      if (userIds.length === 0) {
        setConversations([]);
        setLoading(false);
        return;
      }

      // Fetch user profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url')
        .in('id', userIds);

      if (profilesError) throw profilesError;

      // Get unread counts for each conversation
      const conversationsWithUnread = await Promise.all(
        conversations?.map(async (conv) => {
          const { count } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('conversation_id', conv.id)
            .eq('recipient_id', profile.id)
            .is('read_at', null);

          const userId = conv.participant1_id === profile.id 
            ? conv.participant2_id 
            : conv.participant1_id;
          
          return {
            ...conv,
            user: profiles?.find(p => p.id === userId),
            unreadCount: count || 0
          };
        }) || []
      );

      setConversations(conversationsWithUnread);
    } catch (error) {
      console.error('Error fetching support conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  if (activeChat) {
    const conversation = conversations.find(c => c.id === activeChat);
    return (
      <ChatInterface
        conversationId={activeChat}
        otherUser={conversation?.user}
        onBack={() => {
          setActiveChat(null);
          fetchSupportConversations();
        }}
      />
    );
  }

  return (
    <Card className="p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-full bg-primary/10">
          <MessageSquare className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h2 className="text-2xl font-bold">Support Messages</h2>
          <p className="text-sm text-muted-foreground">Manage user support requests</p>
        </div>
      </div>

      <ScrollArea className="h-[600px]">
        <AnimatePresence mode="popLayout">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="p-4 rounded-full bg-muted/50 mb-4">
                <MessageSquare className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">No support requests</h3>
              <p className="text-muted-foreground">Support conversations will appear here</p>
            </div>
          ) : (
            <div className="space-y-2">
              {conversations.map((conversation, index) => (
                <motion.div
                  key={conversation.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveChat(conversation.id)}
                  className="flex items-center gap-4 p-4 rounded-xl bg-background hover:bg-muted/50 border border-border/30 cursor-pointer transition-all group"
                >
                  <Avatar className="w-12 h-12 ring-2 ring-primary/20 group-hover:ring-primary/40 transition-all">
                    <AvatarImage 
                      src={conversation.user?.avatar_url} 
                      alt={conversation.user?.display_name} 
                    />
                    <AvatarFallback className="bg-primary/10 text-primary font-medium">
                      {conversation.user?.display_name?.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-medium truncate group-hover:text-primary transition-colors">
                        {conversation.user?.display_name}
                      </h3>
                      <div className="flex items-center gap-2">
                        {conversation.unreadCount! > 0 && (
                          <Badge variant="destructive" className="text-xs">
                            {conversation.unreadCount}
                          </Badge>
                        )}
                        <Clock className="w-3 h-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">
                          {new Date(conversation.last_message_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground truncate">
                      @{conversation.user?.username}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </AnimatePresence>
      </ScrollArea>
    </Card>
  );
};
