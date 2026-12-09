import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { ChatInterface } from '@/components/ChatInterface';
import { toast } from 'sonner';

export default function SupportChat() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [adminProfileId, setAdminProfileId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.id) {
      initializeSupportChat();
    }
  }, [profile?.id]);

  const initializeSupportChat = async () => {
    try {
      console.log('Initializing support chat...');
      
      // Use secure RPC to get support admin profile ID (bypasses RLS)
      const { data: adminProfileId, error: adminError } = await supabase
        .rpc('get_support_admin_profile_id');

      console.log('Admin profile ID result:', { adminProfileId, adminError });

      if (adminError) {
        console.error('Error fetching admin profile:', adminError);
        throw adminError;
      }

      if (!adminProfileId) {
        console.error('No admin users found in the system');
        toast.error('Support is currently unavailable. Please try again later.');
        navigate('/');
        return;
      }

      console.log('Found admin profile ID:', adminProfileId);

      // Get or create conversation with admin (marked as support chat)
      const { data: conversationData, error: conversationError } = await supabase
        .rpc('get_or_create_conversation', {
          user1_id: profile!.id,
          user2_id: adminProfileId,
          support_chat: true
        });

      console.log('Conversation result:', { conversationData, conversationError });

      if (conversationError) {
        console.error('Error creating conversation:', conversationError);
        throw conversationError;
      }

      setConversationId(conversationData);
      setAdminProfileId(adminProfileId);
      console.log('Support chat initialized successfully');
    } catch (error) {
      console.error('Error initializing support chat:', error);
      toast.error('Failed to connect to support. Please try again.');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!conversationId || !adminProfileId) {
    return null;
  }

  // Show admin as "Support Team" instead of their real name
  const supportUser = {
    id: adminProfileId,
    username: 'support',
    display_name: 'Support Team',
    avatar_url: undefined
  };

  return (
    <ChatInterface
      conversationId={conversationId}
      otherUser={supportUser}
      onBack={() => navigate('/')}
    />
  );
}
