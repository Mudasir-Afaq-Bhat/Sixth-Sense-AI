import { useState, useEffect } from 'react'
import { getStoreAgentId } from "@/config/storeAssistants"
import { ArrowLeft, MessageCircle, UserPlus, UserMinus, ExternalLink, Send, Ban, Volume2, VolumeX } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/use-toast'
import PostCard from './PostCard'
import ElevenLabsAssistant from './ElevenLabsAssistant'
import FollowersModal from './FollowersModal'

interface Profile {
  id: string
  username: string
  display_name: string
  user_type: 'customer' | 'brand'
  bio?: string
  avatar_url?: string
  website?: string
}

interface Post {
  id: string
  content: string
  image_url?: string
  product_name?: string
  product_price?: number
  category: string
  likes_count: number
  comments_count: number
  created_at: string
  author: Profile
  user_liked?: boolean
}

interface ProfilePageProps {
  profile: Profile
  onBack: () => void
  onPostClick: (post: Post) => void
  onProfileClick: (profile: Profile) => void
}

export default function ProfilePage({ profile: viewedProfile, onBack, onPostClick, onProfileClick }: ProfilePageProps) {
  const { profile: currentProfile } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [isFollowing, setIsFollowing] = useState(false)
  const [followersCount, setFollowersCount] = useState(0)
  const [followingCount, setFollowingCount] = useState(0)
  const [showAssistant, setShowAssistant] = useState(false)
  const [showFollowersModal, setShowFollowersModal] = useState(false)
  const [followersModalTab, setFollowersModalTab] = useState<'followers' | 'following'>('followers')
  const [isBlocked, setIsBlocked] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [showBlockDialog, setShowBlockDialog] = useState(false)
  const [showMuteDialog, setShowMuteDialog] = useState(false)

  useEffect(() => {
    loadProfileData()
  }, [viewedProfile.id, currentProfile?.id])

  const loadProfileData = async () => {
    setLoading(true)
    
    // Load posts
    const { data: postsData } = await supabase
      .from('posts')
      .select(`
        *,
        author:profiles!posts_author_id_fkey(id, username, display_name, user_type, avatar_url, bio, website)
      `)
      .eq('author_id', viewedProfile.id)
      .order('created_at', { ascending: false })

    if (postsData) {
      // Check if current user liked each post
      const postsWithLikes = await Promise.all(
        postsData.map(async (post) => {
          let user_liked = false
          if (currentProfile) {
            const { data: likeData } = await supabase
              .from('likes')
              .select('id')
              .eq('user_id', currentProfile.id)
              .eq('post_id', post.id)
              .maybeSingle()
            
            user_liked = !!likeData
          }
          
          return { ...post, user_liked }
        })
      )
      
      setPosts(postsWithLikes)
    }

    // Load follow data and block/mute status
    if (currentProfile && currentProfile.id !== viewedProfile.id) {
      const { data: followData } = await supabase
        .from('follows')
        .select('id')
        .eq('follower_id', currentProfile.id)
        .eq('following_id', viewedProfile.id)
        .maybeSingle()
      
      setIsFollowing(!!followData)

      // Check if blocked
      const { data: blockData } = await supabase
        .from('blocked_users')
        .select('id')
        .eq('blocker_id', currentProfile.id)
        .eq('blocked_id', viewedProfile.id)
        .maybeSingle()
      
      setIsBlocked(!!blockData)

      // Check if muted
      const { data: muteData } = await supabase
        .from('muted_users')
        .select('id')
        .eq('muter_id', currentProfile.id)
        .eq('muted_id', viewedProfile.id)
        .maybeSingle()
      
      setIsMuted(!!muteData)
    }

    // Load followers/following counts
    const { count: followers } = await supabase
      .from('follows')
      .select('*', { count: 'exact', head: true })
      .eq('following_id', viewedProfile.id)

    const { count: following } = await supabase
      .from('follows')
      .select('*', { count: 'exact', head: true })
      .eq('follower_id', viewedProfile.id)

    setFollowersCount(followers || 0)
    setFollowingCount(following || 0)
    setLoading(false)
  }

  const handleFollow = async () => {
    if (!currentProfile) {
      toast({
        title: "Please sign in",
        description: "You need to be signed in to follow profiles.",
        variant: "destructive"
      })
      return
    }

    try {
      if (isFollowing) {
        // Unfollow
        const { error } = await supabase
          .from('follows')
          .delete()
          .eq('follower_id', currentProfile.id)
          .eq('following_id', viewedProfile.id)
        
        if (!error) {
          setIsFollowing(false)
          setFollowersCount(prev => prev - 1)
        }
      } else {
        // Follow
        const { error } = await supabase
          .from('follows')
          .insert({
            follower_id: currentProfile.id,
            following_id: viewedProfile.id
          })
        
        if (!error) {
          setIsFollowing(true)
          setFollowersCount(prev => prev + 1)
        }
      }
    } catch (error) {
      console.error('Error toggling follow:', error)
      toast({
        title: "Error",
        description: "Failed to update follow status.",
        variant: "destructive"
      })
    }
  }

  const handleMessage = async () => {
    if (!currentProfile) {
      toast({
        title: "Please sign in",
        description: "You need to be signed in to send messages.",
        variant: "destructive"
      })
      return
    }

    try {
      // Check if conversation already exists
      const { data: existingConversation } = await supabase
        .from('conversations')
        .select('id')
        .or(`and(participant1_id.eq.${currentProfile.id},participant2_id.eq.${viewedProfile.id}),and(participant1_id.eq.${viewedProfile.id},participant2_id.eq.${currentProfile.id})`)
        .maybeSingle()

      let conversationId = existingConversation?.id

      if (!conversationId) {
        // Create new conversation
        const { data: newConversation, error } = await supabase
          .from('conversations')
          .insert({
            participant1_id: currentProfile.id,
            participant2_id: viewedProfile.id,
          })
          .select('id')
          .single()

        if (error) throw error
        conversationId = newConversation.id
      }

      // Navigate to messages with the conversation
      navigate('/messages', { state: { openConversationId: conversationId } })
    } catch (error) {
      console.error('Error creating/finding conversation:', error)
      toast({
        title: "Error",
        description: "Failed to start conversation.",
        variant: "destructive"
      })
    }
  }

  const handleBlock = async () => {
    if (!currentProfile) return

    try {
      if (isBlocked) {
        // Unblock
        const { error } = await supabase
          .from('blocked_users')
          .delete()
          .eq('blocker_id', currentProfile.id)
          .eq('blocked_id', viewedProfile.id)
        
        if (!error) {
          setIsBlocked(false)
          toast({ title: "User unblocked" })
        }
      } else {
        // Block
        const { error } = await supabase
          .from('blocked_users')
          .insert({
            blocker_id: currentProfile.id,
            blocked_id: viewedProfile.id
          })
        
        if (!error) {
          setIsBlocked(true)
          setIsFollowing(false) // Auto-unfollow when blocking
          toast({ title: "User blocked" })
        }
      }
    } catch (error) {
      console.error('Error toggling block:', error)
      toast({
        title: "Error",
        description: "Failed to update block status.",
        variant: "destructive"
      })
    }
    setShowBlockDialog(false)
  }

  const handleMute = async () => {
    if (!currentProfile) return

    try {
      if (isMuted) {
        // Unmute
        const { error } = await supabase
          .from('muted_users')
          .delete()
          .eq('muter_id', currentProfile.id)
          .eq('muted_id', viewedProfile.id)
        
        if (!error) {
          setIsMuted(false)
          toast({ title: "User unmuted" })
        }
      } else {
        // Mute
        const { error } = await supabase
          .from('muted_users')
          .insert({
            muter_id: currentProfile.id,
            muted_id: viewedProfile.id
          })
        
        if (!error) {
          setIsMuted(true)
          toast({ title: "User muted" })
        }
      }
    } catch (error) {
      console.error('Error toggling mute:', error)
      toast({
        title: "Error",
        description: "Failed to update mute status.",
        variant: "destructive"
      })
    }
    setShowMuteDialog(false)
  }

  const isOwnProfile = currentProfile?.id === viewedProfile.id

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="flex items-center gap-4 p-4">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="font-bold">{viewedProfile.display_name}</h1>
            <p className="text-sm text-muted-foreground">@{viewedProfile.username}</p>
          </div>
        </div>
      </div>

      {/* Profile Header */}
      <div className="p-6">
        <div className="flex items-start gap-4 mb-6">
          <Avatar className="h-20 w-20">
            <AvatarImage src={viewedProfile.avatar_url} />
            <AvatarFallback className="text-2xl">
              {viewedProfile.display_name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <h2 className="text-xl font-bold">{viewedProfile.display_name}</h2>
              <Badge variant={viewedProfile.user_type === 'brand' ? 'default' : 'secondary'}>
                {viewedProfile.user_type}
              </Badge>
            </div>
            
            <p className="text-muted-foreground mb-3">@{viewedProfile.username}</p>
            
            {viewedProfile.bio && (
              <p className="mb-4">{viewedProfile.bio}</p>
            )}
            
            {viewedProfile.website && (
              <a 
                href={viewedProfile.website} 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-primary hover:underline mb-4"
              >
                <ExternalLink className="h-4 w-4" />
                {viewedProfile.website}
              </a>
            )}
            
            <div className="flex items-center gap-6 mb-4">
              <button 
                className="text-sm hover:underline"
                onClick={() => {
                  setFollowersModalTab('following')
                  setShowFollowersModal(true)
                }}
              >
                <span className="font-bold">{followingCount}</span>
                <span className="text-muted-foreground ml-1">Following</span>
              </button>
              <button 
                className="text-sm hover:underline"
                onClick={() => {
                  setFollowersModalTab('followers')
                  setShowFollowersModal(true)
                }}
              >
                <span className="font-bold">{followersCount}</span>
                <span className="text-muted-foreground ml-1">Followers</span>
              </button>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        {!isOwnProfile && (
          <div className="space-y-3 mb-6">
            {/* Main AI Assistant Button - Hero Action */}
            {viewedProfile.user_type === 'brand' && (
              <Button
                onClick={() => {
                  setShowAssistant(true)
                  window.dispatchEvent(new Event('onboarding:ai-assistant-clicked'))
                }}
                size="lg"
                className="w-full h-12 text-base font-medium bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
                data-onboarding="brand-ai-button"
              >
                <MessageCircle className="h-5 w-5 mr-3" />
                Talk to AI Assistant
              </Button>
            )}
            
            {/* Secondary Action Buttons */}
            <div className="flex gap-3">
              <Button
                onClick={handleFollow}
                variant={isFollowing ? "outline" : "secondary"}
                size="sm"
                className="flex-1 h-9"
              >
                {isFollowing ? (
                  <>
                    <UserMinus className="h-4 w-4 mr-2" />
                    Following
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Follow
                  </>
                )}
              </Button>
              
              <Button
                onClick={handleMessage}
                variant="outline"
                size="sm"
                className="flex-1 h-9"
              >
                <Send className="h-4 w-4 mr-2" />
                Message
              </Button>
            </div>

            {/* Block & Mute Options */}
            <div className="flex gap-3 pt-2">
              <Button
                onClick={() => setShowMuteDialog(true)}
                variant="ghost"
                size="sm"
                className="flex-1 h-9"
              >
                {isMuted ? (
                  <>
                    <Volume2 className="h-4 w-4 mr-2" />
                    Unmute
                  </>
                ) : (
                  <>
                    <VolumeX className="h-4 w-4 mr-2" />
                    Mute
                  </>
                )}
              </Button>
              
              <Button
                onClick={() => setShowBlockDialog(true)}
                variant="ghost"
                size="sm"
                className="flex-1 h-9 text-destructive hover:text-destructive"
              >
                {isBlocked ? (
                  <>
                    <Ban className="h-4 w-4 mr-2" />
                    Unblock
                  </>
                ) : (
                  <>
                    <Ban className="h-4 w-4 mr-2" />
                    Block
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      <Tabs defaultValue="posts" className="px-6">
        <TabsList className="grid w-full grid-cols-1">
          <TabsTrigger value="posts">Posts</TabsTrigger>
        </TabsList>
        
        <TabsContent value="posts" className="mt-6">
          {loading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Loading posts...</p>
            </div>
          ) : posts.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No posts yet</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  onPostClick={onPostClick}
                  onProfileClick={onProfileClick}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* ElevenLabs AI Assistant Modal */}
      {showAssistant && (
        <ElevenLabsAssistant
          agentId={getStoreAgentId(viewedProfile.display_name)}
          storeName={viewedProfile.display_name}
          onClose={() => {
            setShowAssistant(false)
            window.dispatchEvent(new Event('onboarding:ai-conversation-ended'))
            // Navigate back to feed after a short delay to allow event to process
            setTimeout(() => {
              onBack()
            }, 100)
          }}
        />
      )}

      {/* Followers Modal */}
      <FollowersModal
        open={showFollowersModal}
        onOpenChange={setShowFollowersModal}
        profileId={viewedProfile.id}
        initialTab={followersModalTab}
        onProfileClick={(profile) => {
          setShowFollowersModal(false)
          onProfileClick(profile)
        }}
      />

      {/* Block Confirmation Dialog */}
      <AlertDialog open={showBlockDialog} onOpenChange={setShowBlockDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isBlocked ? 'Unblock User?' : 'Block User?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isBlocked 
                ? `${viewedProfile.display_name} will be able to see your posts again.`
                : `${viewedProfile.display_name} will not be able to see your posts or interact with you. You will automatically unfollow them.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBlock}>
              {isBlocked ? 'Unblock' : 'Block'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Mute Confirmation Dialog */}
      <AlertDialog open={showMuteDialog} onOpenChange={setShowMuteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isMuted ? 'Unmute User?' : 'Mute User?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isMuted 
                ? `You will start seeing posts from ${viewedProfile.display_name} again.`
                : `You won't see posts from ${viewedProfile.display_name} in your feed, but they can still see and interact with your posts.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleMute}>
              {isMuted ? 'Unmute' : 'Mute'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}