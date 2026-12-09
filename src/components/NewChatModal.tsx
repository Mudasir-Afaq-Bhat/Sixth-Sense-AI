import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Search, MessageCircle, Users } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

interface Profile {
  id: string;
  username: string;
  display_name: string;
  avatar_url?: string;
  user_type: string;
}

interface NewChatModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChatCreated: (conversationId: string) => void;
}

export const NewChatModal: React.FC<NewChatModalProps> = ({
  open,
  onOpenChange,
  onChatCreated
}) => {
  const { profile } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Profile[]>([]);
  const [following, setFollowing] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      fetchFollowing();
      setSearchQuery('');
      setSearchResults([]);
    }
  }, [open, profile?.id]);

  useEffect(() => {
    if (searchQuery.length > 0) {
      searchUsers();
    } else {
      setSearchResults([]);
    }
  }, [searchQuery]);

  const fetchFollowing = async () => {
    if (!profile?.id) return;

    try {
      // Fetch follows first
      const { data: follows, error } = await supabase
        .from('follows')
        .select('following_id')
        .eq('follower_id', profile.id);

      if (error) throw error;

      if (follows && follows.length > 0) {
        // Get the profiles of people being followed
        const followingIds = follows.map(f => f.following_id);
        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('id, username, display_name, avatar_url, user_type')
          .in('id', followingIds);

        if (profilesError) throw profilesError;
        setFollowing(profiles || []);
      } else {
        setFollowing([]);
      }
    } catch (error) {
      console.error('Error fetching following:', error);
    }
  };

  const searchUsers = async () => {
    if (!searchQuery.trim() || searchQuery.length < 2) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url, user_type')
        .or(`username.ilike.%${searchQuery}%,display_name.ilike.%${searchQuery}%`)
        .neq('id', profile?.id)
        .limit(10);

      if (error) throw error;
      setSearchResults(data || []);
    } catch (error) {
      console.error('Error searching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const createConversation = async (otherUserId: string) => {
    if (!profile?.id) return;

    setCreating(otherUserId);
    try {
      // Check if conversation already exists
      const { data: existingConv, error: checkError } = await supabase
        .from('conversations')
        .select('id')
        .or(`and(participant1_id.eq.${profile.id},participant2_id.eq.${otherUserId}),and(participant1_id.eq.${otherUserId},participant2_id.eq.${profile.id})`)
        .maybeSingle();

      if (checkError && checkError.code !== 'PGRST116') throw checkError;

      if (existingConv) {
        onChatCreated(existingConv.id);
        return;
      }

      // Create new conversation
      const { data, error } = await supabase
        .from('conversations')
        .insert({
          participant1_id: profile.id,
          participant2_id: otherUserId
        })
        .select('id')
        .single();

      if (error) throw error;

      onChatCreated(data.id);
      toast.success('Chat started!');
    } catch (error) {
      console.error('Error creating conversation:', error);
      toast.error('Failed to start chat');
    } finally {
      setCreating(null);
    }
  };

  const UserCard = ({ user, index }: { user: Profile; index: number }) => (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="flex items-center justify-between p-4 rounded-xl bg-background/60 hover:bg-background/80 border border-border/30 cursor-pointer transition-all backdrop-blur-sm group"
      onClick={() => createConversation(user.id)}
    >
      <div className="flex items-center gap-3">
        <Avatar className="w-12 h-12 ring-2 ring-primary/20 group-hover:ring-primary/40 transition-all">
          <AvatarImage src={user.avatar_url} alt={user.display_name} />
          <AvatarFallback className="bg-primary/10 text-primary font-medium">
            {user.display_name.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div>
          <h3 className="font-medium group-hover:text-primary transition-colors">
            {user.display_name}
          </h3>
          <p className="text-sm text-muted-foreground">@{user.username}</p>
        </div>
      </div>
      <Button
        size="sm"
        variant="outline"
        disabled={creating === user.id}
        className="rounded-full"
      >
        {creating === user.id ? (
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
        ) : (
          <MessageCircle className="w-4 h-4" />
        )}
      </Button>
    </motion.div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-background/95 backdrop-blur-lg border-border/50">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <MessageCircle className="w-6 h-6 text-primary" />
            New Chat
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 rounded-xl bg-background/60 border-border/50"
            />
          </div>

          <ScrollArea className="h-80">
            {searchQuery.length > 0 ? (
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-muted-foreground px-2 flex items-center gap-2">
                  <Search className="w-4 h-4" />
                  Search Results
                </h3>
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                  </div>
                ) : searchResults.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    No users found
                  </p>
                ) : (
                  <AnimatePresence>
                    {searchResults.map((user, index) => (
                      <UserCard key={user.id} user={user} index={index} />
                    ))}
                  </AnimatePresence>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-muted-foreground px-2 flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  People You Follow
                </h3>
                {following.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    You're not following anyone yet
                  </p>
                ) : (
                  <AnimatePresence>
                    {following.map((user, index) => (
                      <UserCard key={user.id} user={user} index={index} />
                    ))}
                  </AnimatePresence>
                )}
              </div>
            )}
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
};