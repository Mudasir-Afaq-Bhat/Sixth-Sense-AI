import { useParams, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import ProfilePage from '@/components/ProfilePage'
import { useToast } from '@/hooks/use-toast'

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

export default function Profile() {
  const { username } = useParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (username) {
      loadProfile()
    }
  }, [username])

  const loadProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, display_name, user_type, avatar_url, bio, website')
        .eq('username', username)
        .maybeSingle()

      if (error) throw error

      if (!data) {
        toast({
          title: "Profile not found",
          description: "The user you're looking for doesn't exist.",
          variant: "destructive"
        })
        navigate('/')
        return
      }

      setProfile(data)
    } catch (error) {
      console.error('Error loading profile:', error)
      toast({
        title: "Error",
        description: "Failed to load profile.",
        variant: "destructive"
      })
      navigate('/')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!profile) {
    return null
  }

  const handleBack = () => {
    navigate('/')
  }

  const handlePostClick = (post: Post) => {
    navigate(`/post/${post.id}`)
  }

  const handleProfileClick = (clickedProfile: Profile) => {
    navigate(`/profile/${clickedProfile.username}`)
  }

  return (
    <ProfilePage
      profile={profile}
      onBack={handleBack}
      onPostClick={handlePostClick}
      onProfileClick={handleProfileClick}
    />
  )
}