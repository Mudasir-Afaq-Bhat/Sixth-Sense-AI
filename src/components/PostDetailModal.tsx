import { useState, useEffect } from 'react'
import { X, Heart, MessageCircle, Share, Send, ShoppingBag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/use-toast'
import { SharePostModal } from './SharePostModal'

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
  author: {
    id: string
    username: string
    display_name: string
    user_type: 'customer' | 'brand'
    avatar_url?: string
  }
  user_liked?: boolean
}

interface Comment {
  id: string
  content: string
  created_at: string
  user: {
    id: string
    username: string
    display_name: string
    avatar_url?: string
  }
}

interface PostDetailModalProps {
  post: Post
  open: boolean
  onClose: () => void
  onProfileClick: (profile: any) => void
}

export default function PostDetailModal({ post, open, onClose, onProfileClick }: PostDetailModalProps) {
  const { profile } = useAuth()
  const { toast } = useToast()
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')
  const [isLiked, setIsLiked] = useState(post.user_liked || false)
  const [likesCount, setLikesCount] = useState(post.likes_count)
  const [commentsCount, setCommentsCount] = useState(post.comments_count)
  const [loading, setLoading] = useState(false)
  const [submittingComment, setSubmittingComment] = useState(false)
  const [showShareModal, setShowShareModal] = useState(false)

  useEffect(() => {
    if (open) {
      loadComments()
    }
  }, [open, post.id])

  const loadComments = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('comments')
      .select(`
        *,
        user:profiles(id, username, display_name, avatar_url)
      `)
      .eq('post_id', post.id)
      .order('created_at', { ascending: true })

    if (data && !error) {
      setComments(data)
    }
    setLoading(false)
  }

  const handleLike = async () => {
    if (!profile) {
      toast({
        title: "Please sign in",
        description: "You need to be signed in to like posts.",
        variant: "destructive"
      })
      return
    }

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
    }
  }

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!profile) {
      toast({
        title: "Please sign in",
        description: "You need to be signed in to comment.",
        variant: "destructive"
      })
      return
    }

    if (!newComment.trim()) return

    setSubmittingComment(true)
    
    try {
      console.log('Attempting to submit comment:', {
        user_id: profile.id,
        post_id: post.id,
        content: newComment.trim()
      });
      
      const { data, error } = await supabase
        .from('comments')
        .insert({
          user_id: profile.id,
          post_id: post.id,
          content: newComment.trim()
        })
        .select(`
          *,
          user:profiles(id, username, display_name, avatar_url)
        `)
        .single()

      console.log('Comment submission result:', { data, error });

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      if (data) {
        setComments(prev => [...prev, data])
        setCommentsCount(prev => prev + 1)
        setNewComment('')
        toast({
          title: "Comment added!",
          description: "Your comment has been posted."
        })
      }
    } catch (error) {
      console.error('Error submitting comment:', error)
      toast({
        title: "Error",
        description: "Failed to post comment.",
        variant: "destructive"
      })
    } finally {
      setSubmittingComment(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] p-0 glass-card">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <h2 className="font-semibold">Post Details</h2>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          <ScrollArea className="flex-1 p-4">
            {/* Post Content */}
            <div className="mb-6">
              {/* Author */}
              <div 
                className="flex items-center gap-3 mb-4 cursor-pointer hover:bg-accent/50 p-2 rounded-lg transition-colors"
                onClick={() => onProfileClick(post.author)}
              >
                <Avatar className="h-10 w-10">
                  <AvatarImage src={post.author.avatar_url} />
                  <AvatarFallback>
                    {post.author.display_name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{post.author.display_name}</p>
                    <Badge variant={post.author.user_type === 'brand' ? 'default' : 'secondary'}>
                      {post.author.user_type}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    @{post.author.username} • {formatDate(post.created_at)}
                  </p>
                </div>
                <Badge variant="outline" className="text-xs">
                  {post.category}
                </Badge>
              </div>

              {/* Image */}
              {post.image_url && (
                <div className="mb-4 rounded-lg overflow-hidden">
                  <img 
                    src={post.image_url} 
                    alt={post.product_name || 'Post image'}
                    className="w-full h-64 object-cover"
                  />
                </div>
              )}

              {/* Content */}
              <p className="mb-4 text-lg">{post.content}</p>

              {/* Product Info */}
              {post.product_name && (
                <Card className="p-3 mb-4 bg-accent/50">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="h-5 w-5 text-primary" />
                    <span className="font-medium">{post.product_name}</span>
                    {post.product_price && (
                      <span className="text-primary font-bold ml-auto">
                        ${post.product_price.toFixed(2)}
                      </span>
                    )}
                  </div>
                </Card>
              )}

              {/* Actions */}
              <div className="flex items-center gap-6 py-2 border-t border-border">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLike}
                  className={`gap-2 ${isLiked ? 'text-red-500' : ''} hover:text-red-500`}
                >
                  <Heart className={`h-5 w-5 ${isLiked ? 'fill-current' : ''}`} />
                  <span>{likesCount}</span>
                </Button>
                <Button variant="ghost" size="sm" className="gap-2">
                  <MessageCircle className="h-5 w-5" />
                  <span>{commentsCount}</span>
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setShowShareModal(true)} className="gap-2">
                  <Share className="h-5 w-5" />
                  Share
                </Button>
              </div>
            </div>

            {/* Comments */}
            <div className="border-t border-border pt-4">
              <h3 className="font-semibold mb-4">Comments</h3>
              
              {loading ? (
                <p className="text-center text-muted-foreground">Loading comments...</p>
              ) : comments.length === 0 ? (
                <p className="text-center text-muted-foreground">No comments yet. Be the first to comment!</p>
              ) : (
                <div className="space-y-4 mb-4">
                  {comments.map((comment) => (
                    <div key={comment.id} className="flex gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={comment.user.avatar_url} />
                        <AvatarFallback>
                          {comment.user.display_name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="bg-accent/50 rounded-lg p-3">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-medium text-sm">{comment.user.display_name}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(comment.created_at)}
                            </p>
                          </div>
                          <p className="text-sm">{comment.content}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </ScrollArea>

          {/* Comment Input */}
          {profile && (
            <div className="border-t border-border p-4">
              <form onSubmit={handleSubmitComment} className="flex gap-2">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={profile.avatar_url} />
                  <AvatarFallback>
                    {profile.display_name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 flex gap-2">
                  <Input
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Write a comment..."
                    className="flex-1"
                    disabled={submittingComment}
                  />
                  <Button
                    type="submit"
                    disabled={!newComment.trim() || submittingComment}
                    size="sm"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Share Post Modal */}
        <SharePostModal
          open={showShareModal}
          onClose={() => setShowShareModal(false)}
          post={post}
        />
      </DialogContent>
    </Dialog>
  )
}