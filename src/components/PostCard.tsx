import { useState, useMemo } from 'react'
import { Heart, MessageCircle, Share, ShoppingBag, Trash2, Flag, Edit } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/use-toast'
import { SharePostModal } from './SharePostModal'
import { ReportDialog } from './ReportDialog'
import { EditPostDialog } from './EditPostDialog'
import { useAdmin } from '@/hooks/useAdmin'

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
  author: {
    id: string
    username: string
    display_name: string
    user_type: 'customer' | 'brand'
    avatar_url?: string
  }
  user_liked?: boolean
}

interface PostCardProps {
  post: Post
  onPostClick: (post: Post) => void
  onProfileClick: (profile: any) => void
  style?: React.CSSProperties
}

export default function PostCard({ post, onPostClick, onProfileClick, style }: PostCardProps) {
  const { profile } = useAuth()
  const { toast } = useToast()
  const { isAdmin } = useAdmin()
  const [isLiked, setIsLiked] = useState(post.user_liked || false)
  const [likesCount, setLikesCount] = useState(post.likes_count)
  const [isLiking, setIsLiking] = useState(false)
  const [showShareModal, setShowShareModal] = useState(false)
  const [showReportDialog, setShowReportDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)

  // Check if post can be edited (within 5 minutes of creation)
  const canEdit = useMemo(() => {
    if (!profile) return false
    const isAuthor = profile.id === post.author.id
    if (!isAuthor) return false

    const postDate = new Date(post.created_at)
    const now = new Date()
    const diffMinutes = (now.getTime() - postDate.getTime()) / (1000 * 60)
    return diffMinutes <= 5
  }, [profile, post.author.id, post.created_at])

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation()
    
    if (!profile) {
      toast({
        title: "Please sign in",
        description: "You need to be signed in to like posts.",
        variant: "destructive"
      })
      return
    }

    if (isLiking) return
    setIsLiking(true)

    try {
      if (isLiked) {
        // Remove like
        const { error } = await supabase
          .from('likes')
          .delete()
          .eq('user_id', profile.id)
          .eq('post_id', post.id)
        
        if (!error) {
          setIsLiked(false)
          setLikesCount(prev => prev - 1)
        }
      } else {
        // Add like
        const { error } = await supabase
          .from('likes')
          .insert({ user_id: profile.id, post_id: post.id })
        
        if (!error) {
          setIsLiked(true)
          setLikesCount(prev => prev + 1)
        }
      }
    } catch (error) {
      console.error('Error toggling like:', error)
    } finally {
      setIsLiking(false)
    }
  }

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation()
    console.log('Share button clicked for post:', post.id)
    setShowShareModal(true)
  }

  const handleComment = (e: React.MouseEvent) => {
    e.stopPropagation()
    console.log('💬 Comment button clicked for post:', post.id)
    console.log('💬 onPostClick function exists:', typeof onPostClick)
    
    // Check if we're already in a detailed view (SwipeablePostView)
    // by checking if the card is full width
    const isInDetailView = window.innerWidth <= 768 || document.querySelector('[data-swipeable-post-view="true"]')
    
    console.log('💬 Is in detail view:', isInDetailView)
    
    if (isInDetailView) {
      // If we're already in detailed view, scroll to comments section
      const commentsSection = document.querySelector('[data-comments-section="true"]')
      if (commentsSection) {
        commentsSection.scrollIntoView({ behavior: 'smooth' })
      } else {
        console.log('💬 Comments section not found, triggering onPostClick')
        onPostClick(post)
      }
    } else {
      // If we're in grid view, open the post
      console.log('💬 In grid view, opening post')
      onPostClick(post)
    }
  }

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation()
    
    if (!confirm('Are you sure you want to delete this post?')) {
      return
    }

    try {
      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', post.id)

      if (error) throw error

      toast({
        title: 'Post deleted',
        description: 'The post has been removed successfully'
      })

      // Refresh the page to update the feed
      window.location.reload()
    } catch (error) {
      console.error('Error deleting post:', error)
      toast({
        title: 'Error',
        description: 'Failed to delete post',
        variant: 'destructive'
      })
    }
  }

  return (
    <>
      <Card 
        className="glass-card hover:glow-soft transition-glow cursor-pointer group"
        style={style}
        onClick={() => onPostClick(post)}
      >
        <div className="p-4">
          {/* Header */}
          <div 
            className="flex items-center gap-3 mb-3"
            onClick={(e) => {
              e.stopPropagation()
              onProfileClick(post.author)
            }}
          >
            <Avatar className="h-8 w-8 hover:scale-105 transition-transform">
              <AvatarImage src={post.author.avatar_url} />
              <AvatarFallback>{post.author.display_name.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-medium text-sm truncate">{post.author.display_name}</p>
                <Badge 
                  variant={post.author.user_type === 'brand' ? 'default' : 'secondary'} 
                  className="text-xs"
                >
                  {post.author.user_type}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">@{post.author.username}</p>
            </div>
            <Badge variant="outline" className="text-xs">
              {post.category}
            </Badge>
          </div>

          {/* Media */}
          {post.image_url && (
            <div className="mb-3 rounded-lg overflow-hidden">
              <img 
                src={post.image_url} 
                alt={post.product_name || 'Post image'}
                className="w-full h-48 object-cover hover:scale-105 transition-transform duration-300"
              />
            </div>
          )}
          
          {post.video_url && (
            <div className="mb-3 rounded-lg overflow-hidden">
              <video 
                src={post.video_url}
                autoPlay
                muted
                loop
                playsInline
                controls
                className="w-full h-48 object-cover"
                preload="metadata"
              >
                Your browser does not support the video tag.
              </video>
            </div>
          )}

          {/* Content */}
          <p className="text-sm mb-3 line-clamp-3">{post.content}</p>

          {/* Product Info */}
          {post.product_name && (
            <div className="flex items-center gap-2 mb-3 p-2 rounded-lg bg-accent/50">
              <ShoppingBag className="h-4 w-4 text-primary" />
              <span className="font-medium text-sm">{post.product_name}</span>
              {post.product_price && (
                <span className="text-sm text-primary font-bold">
                  ${post.product_price.toFixed(2)}
                </span>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between pt-2 border-t border-border" data-comments-section="true">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLike}
                disabled={isLiking}
                className={`gap-1 ${isLiked ? 'text-red-500' : ''} hover:text-red-500 transition-colors`}
              >
                <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                <span className="text-xs">{likesCount}</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleComment}
                className="gap-1 hover:text-primary transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                <span className="text-xs">{post.comments_count}</span>
              </Button>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowReportDialog(true);
                }}
                className="gap-1 hover:text-orange-500 transition-colors"
              >
                <Flag className="h-4 w-4" />
              </Button>
              {canEdit && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowEditDialog(true);
                  }}
                  className="gap-1 hover:text-blue-500 transition-colors"
                  title="Edit post (available for 5 minutes after posting)"
                >
                  <Edit className="h-4 w-4" />
                </Button>
              )}
              {(isAdmin || profile?.id === post.author.id) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDelete}
                  className="gap-1 hover:text-destructive transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleShare}
                className="gap-1 hover:text-primary transition-colors"
              >
                <Share className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Share Post Modal */}
      <SharePostModal
        open={showShareModal}
        onClose={() => setShowShareModal(false)}
        post={post}
      />

      {/* Report Dialog */}
      <ReportDialog
        open={showReportDialog}
        onOpenChange={setShowReportDialog}
        postId={post.id}
        type="post"
      />

      {/* Edit Dialog */}
      <EditPostDialog
        open={showEditDialog}
        onOpenChange={setShowEditDialog}
        post={post}
        onPostUpdated={() => window.location.reload()}
      />
    </>
  )
}