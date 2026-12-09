import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { UserPlus, UserMinus } from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/use-toast'

interface Profile {
  id: string
  username: string
  display_name: string
  user_type: 'customer' | 'brand'
  bio?: string
  avatar_url?: string
}

interface FollowersModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  profileId: string
  initialTab?: 'followers' | 'following'
  onProfileClick: (profile: Profile) => void
}

export default function FollowersModal({ 
  open, 
  onOpenChange, 
  profileId, 
  initialTab = 'followers',
  onProfileClick 
}: FollowersModalProps) {
  const { profile: currentProfile } = useAuth()
  const { toast } = useToast()
  const [followers, setFollowers] = useState<Profile[]>([])
  const [following, setFollowing] = useState<Profile[]>([])
  const [followingStatus, setFollowingStatus] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open) {
      loadFollowData()
    }
  }, [open, profileId])

  const loadFollowData = async () => {
    setLoading(true)
    
    // Load followers
    const { data: followersData } = await supabase
      .from('follows')
      .select(`
        follower_id,
        follower:profiles!follows_follower_id_fkey(id, username, display_name, user_type, avatar_url, bio, website)
      `)
      .eq('following_id', profileId)

    if (followersData) {
      setFollowers(followersData.map(f => f.follower).filter(Boolean))
    }

    // Load following
    const { data: followingData } = await supabase
      .from('follows')
      .select(`
        following_id,
        following:profiles!follows_following_id_fkey(id, username, display_name, user_type, avatar_url, bio, website)
      `)
      .eq('follower_id', profileId)

    if (followingData) {
      setFollowing(followingData.map(f => f.following).filter(Boolean))
    }

    // Load current user's following status for all profiles
    if (currentProfile) {
      const allProfiles = [
        ...followersData?.map(f => f.follower).filter(Boolean) || [],
        ...followingData?.map(f => f.following).filter(Boolean) || []
      ]
      
      const { data: userFollowsData } = await supabase
        .from('follows')
        .select('following_id')
        .eq('follower_id', currentProfile.id)
        .in('following_id', allProfiles.map(p => p.id))

      const followingSet = new Set(userFollowsData?.map(f => f.following_id) || [])
      const status: Record<string, boolean> = {}
      allProfiles.forEach(profile => {
        status[profile.id] = followingSet.has(profile.id)
      })
      setFollowingStatus(status)
    }

    setLoading(false)
  }

  const handleToggleFollow = async (targetProfile: Profile) => {
    if (!currentProfile) {
      toast({
        title: "Please sign in",
        description: "You need to be signed in to follow profiles.",
        variant: "destructive"
      })
      return
    }

    if (targetProfile.id === currentProfile.id) return

    try {
      const isFollowing = followingStatus[targetProfile.id]
      
      if (isFollowing) {
        // Unfollow
        await supabase
          .from('follows')
          .delete()
          .eq('follower_id', currentProfile.id)
          .eq('following_id', targetProfile.id)
      } else {
        // Follow
        await supabase
          .from('follows')
          .insert({
            follower_id: currentProfile.id,
            following_id: targetProfile.id
          })
      }

      setFollowingStatus(prev => ({
        ...prev,
        [targetProfile.id]: !isFollowing
      }))
    } catch (error) {
      console.error('Error toggling follow:', error)
      toast({
        title: "Error",
        description: "Failed to update follow status.",
        variant: "destructive"
      })
    }
  }

  const ProfileItem = ({ profile }: { profile: Profile }) => {
    const isOwnProfile = currentProfile?.id === profile.id
    const isFollowing = followingStatus[profile.id]

    return (
      <div className="flex items-center gap-3 p-3 hover:bg-muted/50 rounded-lg">
        <Avatar 
          className="h-12 w-12 cursor-pointer" 
          onClick={() => onProfileClick(profile)}
        >
          <AvatarImage src={profile.avatar_url} />
          <AvatarFallback>
            {profile.display_name.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        
        <div 
          className="flex-1 cursor-pointer" 
          onClick={() => onProfileClick(profile)}
        >
          <div className="flex items-center gap-2">
            <p className="font-medium">{profile.display_name}</p>
            <Badge variant={profile.user_type === 'brand' ? 'default' : 'secondary'} className="text-xs">
              {profile.user_type}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">@{profile.username}</p>
          {profile.bio && (
            <p className="text-sm text-muted-foreground line-clamp-1 mt-1">{profile.bio}</p>
          )}
        </div>

        {!isOwnProfile && (
          <Button
            variant={isFollowing ? "outline" : "default"}
            size="sm"
            onClick={() => handleToggleFollow(profile)}
          >
            {isFollowing ? (
              <>
                <UserMinus className="h-4 w-4 mr-1" />
                Unfollow
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4 mr-1" />
                Follow
              </>
            )}
          </Button>
        )}
      </div>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Connections</DialogTitle>
        </DialogHeader>
        
        <Tabs defaultValue={initialTab} className="flex-1 flex flex-col">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="followers">
              Followers ({followers.length})
            </TabsTrigger>
            <TabsTrigger value="following">
              Following ({following.length})
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="followers" className="flex-1 overflow-hidden">
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {loading ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Loading...</p>
                </div>
              ) : followers.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No followers yet</p>
                </div>
              ) : (
                followers.map(profile => (
                  <ProfileItem key={profile.id} profile={profile} />
                ))
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="following" className="flex-1 overflow-hidden">
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {loading ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Loading...</p>
                </div>
              ) : following.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Not following anyone yet</p>
                </div>
              ) : (
                following.map(profile => (
                  <ProfileItem key={profile.id} profile={profile} />
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}