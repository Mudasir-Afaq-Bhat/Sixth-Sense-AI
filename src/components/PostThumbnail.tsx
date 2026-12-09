import { memo } from 'react'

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
  position_x: number
  position_y: number
  author: {
    id: string
    username: string
    display_name: string
    user_type: 'customer' | 'brand'
    avatar_url?: string
  }
  user_liked?: boolean
}

interface PostThumbnailProps {
  post: Post
  onPostClick: (post: Post) => void
}

const PostThumbnail = memo(({ post, onPostClick }: PostThumbnailProps) => {
  const handleClick = (e: React.MouseEvent) => {
    console.log('🎯 PostThumbnail click detected:', post.id)
    e.preventDefault()
    e.stopPropagation()
    onPostClick(post)
  }

  return (
    <div 
      className="w-full h-full cursor-pointer group relative overflow-hidden bg-muted"
      onClick={handleClick}
    >
      {/* Media Content */}
      {post.image_url ? (
        <img
          src={post.image_url}
          alt={post.content}
          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
          loading="lazy"
        />
      ) : post.video_url ? (
        <video
          src={post.video_url}
          className="w-full h-full object-cover"
          autoPlay
          muted
          loop
          playsInline
        />
      ) : (
        // Fallback for text-only posts
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20 p-3">
          <p className="text-xs text-center text-foreground/80 line-clamp-4">
            {post.content}
          </p>
        </div>
      )}

      {/* Hover overlay with engagement stats */}
      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-4">
        <div className="flex items-center gap-1 text-white">
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
          </svg>
          <span className="text-sm font-medium">{post.likes_count}</span>
        </div>
        <div className="flex items-center gap-1 text-white">
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
            <path d="M21,6H3A1,1 0 0,0 2,7V17A1,1 0 0,0 3,18H21A1,1 0 0,0 22,17V7A1,1 0 0,0 21,6M20,16H4V8H20V16Z"/>
          </svg>
          <span className="text-sm font-medium">{post.comments_count}</span>
        </div>
      </div>

      {/* Video indicator */}
      {post.video_url && (
        <div className="absolute top-2 right-2">
          <svg className="w-4 h-4 text-white drop-shadow-lg" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z"/>
          </svg>
        </div>
      )}
    </div>
  )
})

PostThumbnail.displayName = 'PostThumbnail'

export default PostThumbnail