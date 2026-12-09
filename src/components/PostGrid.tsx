import { memo } from 'react'
import PostThumbnail from './PostThumbnail'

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

interface Profile {
  id: string
  username: string
  display_name: string
  user_type: 'customer' | 'brand'
  bio?: string
  avatar_url?: string
  website?: string
}

interface PostPosition {
  x: number
  y: number
  width: number
  height: number
}

interface PostGridProps {
  posts: Post[]
  postPositions: PostPosition[]
  isDragging: boolean
  isTransitioning: boolean
  swipeOffset?: { x: number; y: number }
  swipeDirection?: { x: number; y: number }
  onPostClick: (post: Post) => void
  onProfileClick: (profile: Profile) => void
}

const PostGrid = memo(({ 
  posts, 
  postPositions, 
  isDragging, 
  isTransitioning,
  swipeOffset = { x: 0, y: 0 },
  swipeDirection = { x: 0, y: 0 },
  onPostClick, 
  onProfileClick 
}: PostGridProps) => {
  return (
    <>
      {posts.map((post, index) => {
        const position = postPositions[index]
        if (!position) return null
        
        // Optimize rendering - skip posts that are way off screen
        const margin = 100
        if (
          position.x < -position.width - margin ||
          position.x > window.innerWidth + margin ||
          position.y < -position.height - margin ||
          position.y > window.innerHeight + margin
        ) {
          return null
        }
        
        // Calculate position with swipe animation
        let finalX = Math.round(position.x)
        let finalY = Math.round(position.y)
        
        // Apply swipe offset for live feedback
        if (!isTransitioning) {
          finalX += swipeOffset.x * 0.2 // Reduced follow-finger movement
          finalY += swipeOffset.y * 0.2
        }
        
        // Apply pull-in animation during transition
        if (isTransitioning && (swipeDirection.x !== 0 || swipeDirection.y !== 0)) {
          const screenWidth = window.innerWidth
          const screenHeight = window.innerHeight
          
          // Optimized pull effect - content slides in from the direction of swipe
          let startOffsetX = 0
          let startOffsetY = 0
          
          // Horizontal pull
          if (swipeDirection.x !== 0) {
            startOffsetX = swipeDirection.x * screenWidth * 0.12 // Smooth horizontal slide
          }
          
          // Vertical pull  
          if (swipeDirection.y !== 0) {
            startOffsetY = swipeDirection.y * screenHeight * 0.12 // Smooth vertical slide
          }
          
          finalX += startOffsetX
          finalY += startOffsetY
        }
        
        return (
          <div
            key={`grid-post-${post.id}`}
            style={{
              position: 'absolute',
              left: finalX,
              top: finalY,
              width: Math.round(position.width),
              height: Math.round(position.height),
              pointerEvents: 'auto', // Always allow clicks
              transition: isTransitioning 
                ? 'all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)' // Shorter, snappier with slight bounce
                : 'all 0.1s ease-out',
              zIndex: 1,
              touchAction: 'none',
              overflow: 'hidden',
              boxSizing: 'border-box'
            }}
          >
            <PostThumbnail
              post={post}
              onPostClick={onPostClick}
            />
          </div>
        )
      })}
    </>
  )
})

PostGrid.displayName = 'PostGrid'

export default PostGrid