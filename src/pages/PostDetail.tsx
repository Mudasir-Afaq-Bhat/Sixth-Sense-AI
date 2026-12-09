import { useParams, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import PostDetailModal from '@/components/PostDetailModal'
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
  video_url?: string
  product_name?: string
  product_price?: number
  category: string
  likes_count: number
  comments_count: number
  created_at: string
  author: Profile
  user_liked?: boolean
}

export default function PostDetail() {
  const { postId } = useParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [post, setPost] = useState<Post | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (postId) {
      loadPost()
    }
  }, [postId])

  const loadPost = async () => {
    try {
      const { data, error } = await supabase
        .from('posts')
        .select(`
          *,
          author:profiles!posts_author_id_fkey(id, username, display_name, user_type, avatar_url, bio, website)
        `)
        .eq('id', postId)
        .maybeSingle()

      if (error) throw error

      if (!data) {
        toast({
          title: "Post not found",
          description: "The post you're looking for doesn't exist.",
          variant: "destructive"
        })
        navigate('/')
        return
      }

      setPost(data)
    } catch (error) {
      console.error('Error loading post:', error)
      toast({
        title: "Error",
        description: "Failed to load post.",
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

  if (!post) {
    return null
  }

  const handleClose = () => {
    navigate('/')
  }

  const handleProfileClick = (profile: Profile) => {
    navigate(`/profile/${profile.username}`)
  }

  return (
    <div className="min-h-screen bg-background/90">
      <PostDetailModal
        post={post}
        open={true}
        onClose={handleClose}
        onProfileClick={handleProfileClick}
      />
    </div>
  )
}