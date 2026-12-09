import { useState, useRef, useCallback, useEffect, useMemo } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import PostCard from './PostCard'
import { useIsMobile } from '@/hooks/use-mobile'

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

interface Profile {
  id: string
  username: string
  display_name: string
  user_type: 'customer' | 'brand'
  bio?: string
  avatar_url?: string
  website?: string
}

interface GridLayout {
  columns: number
  rows: number
  postsPerGrid: number
}

interface SwipeablePostViewProps {
  currentPost: Post
  allPosts: Post[]
  gridLayout?: GridLayout  // Grid information for spatial navigation
  onClose: () => void
  onPostClick: (post: Post) => void
  onProfileClick: (profile: Profile) => void
}

export default function SwipeablePostView({
  currentPost,
  allPosts,
  gridLayout,
  onClose,
  onPostClick,
  onProfileClick
}: SwipeablePostViewProps) {
  const [currentIndex, setCurrentIndex] = useState(
    allPosts.findIndex(p => p.id === currentPost.id)
  )
  const [displayIndex, setDisplayIndex] = useState(
    allPosts.findIndex(p => p.id === currentPost.id)
  )
  const [swipeOffset, setSwipeOffset] = useState({ x: 0, y: 0 })
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  
  // Use displayIndex during transitions to prevent flickering
  const activeIndex = isTransitioning ? displayIndex : currentIndex
  
  // Calculate adjacent posts using spatial grid layout if available
  const adjacentPosts = useMemo(() => {
    const current = allPosts[activeIndex]
    
    if (!gridLayout || gridLayout.columns === 1) {
      // Single column or no grid layout - use simple array navigation
      return {
        current,
        left: allPosts[activeIndex - 1],
        right: allPosts[activeIndex + 1],
        up: allPosts[activeIndex - 1],
        down: allPosts[activeIndex + 1]
      }
    }
    
    // Multi-column grid layout - calculate spatial adjacency
    const { columns } = gridLayout
    const maxColumns = 5 // Use the maximum grid size for consistent indexing
    
    // Calculate current post's position in the logical grid
    const logicalRow = Math.floor(activeIndex / maxColumns)
    const logicalCol = activeIndex % maxColumns
    
    // Calculate adjacent positions in the logical grid
    const leftIndex = logicalCol > 0 ? activeIndex - 1 : -1
    const rightIndex = logicalCol < maxColumns - 1 ? activeIndex + 1 : -1
    const upIndex = logicalRow > 0 ? activeIndex - maxColumns : -1
    const downIndex = activeIndex + maxColumns < allPosts.length ? activeIndex + maxColumns : -1
    
    return {
      current,
      left: leftIndex >= 0 ? allPosts[leftIndex] : undefined,
      right: rightIndex >= 0 && rightIndex < allPosts.length ? allPosts[rightIndex] : undefined,
      up: upIndex >= 0 ? allPosts[upIndex] : undefined,
      down: downIndex >= 0 ? allPosts[downIndex] : undefined
    }
  }, [activeIndex, allPosts, gridLayout])
  
  const containerRef = useRef<HTMLDivElement>(null)
  const startPos = useRef({ x: 0, y: 0 })
  const isMobile = useIsMobile()

  const screenWidth = window.innerWidth
  const screenHeight = window.innerHeight
  
  // Calculate post dimensions - responsive design
  const postWidth = isMobile ? screenWidth * 0.95 : Math.min(screenWidth * 0.4, 400)
  const postHeight = isMobile ? screenHeight * 0.8 : postWidth * 1.4
  
  // Base position (centered)
  const baseX = screenWidth / 2 - postWidth / 2
  const baseY = screenHeight / 2 - postHeight / 2

  const handleStart = useCallback((clientX: number, clientY: number) => {
    if (isTransitioning) return
    setIsDragging(true)
    startPos.current = { x: clientX, y: clientY }
  }, [isTransitioning])

  const handleMove = useCallback((clientX: number, clientY: number) => {
    if (!isDragging || isTransitioning) return
    
    const deltaX = clientX - startPos.current.x
    const deltaY = clientY - startPos.current.y
    
    // More responsive with better resistance curve
    const maxOffset = screenWidth * 0.3
    const resistance = 0.6 // More responsive
    
    setSwipeOffset({
      x: deltaX * resistance,
      y: deltaY * resistance
    })
  }, [isDragging, isTransitioning, screenWidth])

  const handleEnd = useCallback(() => {
    if (!isDragging) return
    setIsDragging(false)
    
    // More responsive thresholds
    const threshold = Math.min(screenWidth * 0.15, 60) // Lower threshold for better responsiveness
    const verticalThreshold = Math.min(screenHeight * 0.1, 80)
    
    const absX = Math.abs(swipeOffset.x)
    const absY = Math.abs(swipeOffset.y)
    
    console.log('Swipe end:', { absX, absY, threshold, verticalThreshold, swipeOffset })
    
    // Determine swipe direction with improved logic
    if (absX > threshold || absY > verticalThreshold) {
      setIsTransitioning(true)
      let newIndex = currentIndex
      
      // Prioritize the dominant direction
      if (absX > absY) {
        // Horizontal swipe
        if (swipeOffset.x > 0 && adjacentPosts.left) {
          newIndex = allPosts.findIndex(p => p.id === adjacentPosts.left.id)
          console.log('Swipe right to left post:', adjacentPosts.left.id)
        } else if (swipeOffset.x < 0 && adjacentPosts.right) {
          newIndex = allPosts.findIndex(p => p.id === adjacentPosts.right.id)
          console.log('Swipe left to right post:', adjacentPosts.right.id)
        }
      } else {
        // Vertical swipe
        if (swipeOffset.y > verticalThreshold * 2) {
          // Strong upward swipe - close
          console.log('Strong upward swipe - closing')
          onClose()
          return
        } else if (swipeOffset.y > 0 && adjacentPosts.up) {
          newIndex = allPosts.findIndex(p => p.id === adjacentPosts.up.id)
          console.log('Swipe down to up post:', adjacentPosts.up.id)
        } else if (swipeOffset.y < 0 && adjacentPosts.down) {
          newIndex = allPosts.findIndex(p => p.id === adjacentPosts.down.id)
          console.log('Swipe up to down post:', adjacentPosts.down.id)
        }
      }
      
      if (newIndex !== currentIndex && newIndex >= 0) {
        console.log('Starting transition to index:', newIndex)
        // Start transition but don't update display until transition completes
        setCurrentIndex(newIndex)
      }
      
      setTimeout(() => {
        // Update display index after transition completes
        if (newIndex !== currentIndex && newIndex >= 0) {
          setDisplayIndex(newIndex)
        }
        setIsTransitioning(false)
        setSwipeOffset({ x: 0, y: 0 })
      }, 300)
      
    } else {
      // Snap back
      setIsTransitioning(true)
      setSwipeOffset({ x: 0, y: 0 })
      setTimeout(() => setIsTransitioning(false), 200)
    }
  }, [isDragging, swipeOffset, screenWidth, screenHeight, currentIndex, adjacentPosts, allPosts, onClose])

  // Event handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()
    handleStart(e.clientX, e.clientY)
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    handleMove(e.clientX, e.clientY)
  }

  const handleMouseUp = () => {
    handleEnd()
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    e.preventDefault()
    const touch = e.touches[0]
    handleStart(touch.clientX, touch.clientY)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    e.preventDefault()
    const touch = e.touches[0]
    handleMove(touch.clientX, touch.clientY)
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    e.preventDefault()
    handleEnd()
  }

  // Keyboard navigation with proper display index management
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTransitioning) return
      
      let newIndex = currentIndex
      
      switch (e.key) {
        case 'ArrowLeft':
          if (adjacentPosts.left) {
            newIndex = allPosts.findIndex(p => p.id === adjacentPosts.left.id)
          }
          break
        case 'ArrowRight':
          if (adjacentPosts.right) {
            newIndex = allPosts.findIndex(p => p.id === adjacentPosts.right.id)
          }
          break
        case 'ArrowUp':
          if (adjacentPosts.up) {
            newIndex = allPosts.findIndex(p => p.id === adjacentPosts.up.id)
          }
          break
        case 'ArrowDown':
          if (adjacentPosts.down) {
            newIndex = allPosts.findIndex(p => p.id === adjacentPosts.down.id)
          }
          break
        case 'Escape':
          onClose()
          return
      }
      
      if (newIndex !== currentIndex && newIndex >= 0) {
        setCurrentIndex(newIndex)
        setDisplayIndex(newIndex) // Update display immediately for keyboard nav
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [currentIndex, adjacentPosts, allPosts, onClose, isTransitioning])

  // Premium animation parameters
  const swipeFactor = 0.7
  const pullDistance = screenWidth * 0.9
  const scaleEffect = 0.05
  const opacityEffect = 0.4

  // Calculate positions for adjacent posts with smooth transitions
  const getPostStyle = (post: Post | undefined, direction: string) => {
    if (!post) return { display: 'none' }
    
    let offsetX = 0
    let offsetY = 0
    let opacity = 0
    let scale = 0.85
    
    // Calculate base positions based on direction
    switch (direction) {
      case 'left':
        offsetX = -pullDistance + (swipeOffset.x * swipeFactor)
        opacity = Math.min(0.9, Math.max(0, swipeOffset.x / 120))
        scale = 0.85 + (Math.max(0, swipeOffset.x) / 800)
        break
      case 'right':
        offsetX = pullDistance + (swipeOffset.x * swipeFactor)
        opacity = Math.min(0.9, Math.max(0, -swipeOffset.x / 120))
        scale = 0.85 + (Math.max(0, -swipeOffset.x) / 800)
        break
      case 'up':
        offsetY = -pullDistance * 0.8 + (swipeOffset.y * swipeFactor)
        opacity = Math.min(0.9, Math.max(0, swipeOffset.y / 120))
        scale = 0.85 + (Math.max(0, swipeOffset.y) / 800)
        break
      case 'down':
        offsetY = pullDistance * 0.8 + (swipeOffset.y * swipeFactor)
        opacity = Math.min(0.9, Math.max(0, -swipeOffset.y / 120))
        scale = 0.85 + (Math.max(0, -swipeOffset.y) / 800)
        break
      case 'upLeft':
        offsetX = -pullDistance * 0.7 + (swipeOffset.x * swipeFactor)
        offsetY = -pullDistance * 0.7 + (swipeOffset.y * swipeFactor)
        opacity = Math.min(0.8, Math.max(0, (swipeOffset.x + swipeOffset.y) / 200))
        scale = 0.8 + (Math.max(0, swipeOffset.x + swipeOffset.y) / 1000)
        break
      case 'upRight':
        offsetX = pullDistance * 0.7 + (swipeOffset.x * swipeFactor)
        offsetY = -pullDistance * 0.7 + (swipeOffset.y * swipeFactor)
        opacity = Math.min(0.8, Math.max(0, (-swipeOffset.x + swipeOffset.y) / 200))
        scale = 0.8 + (Math.max(0, -swipeOffset.x + swipeOffset.y) / 1000)
        break
      case 'downLeft':
        offsetX = -pullDistance * 0.7 + (swipeOffset.x * swipeFactor)
        offsetY = pullDistance * 0.7 + (swipeOffset.y * swipeFactor)
        opacity = Math.min(0.8, Math.max(0, (swipeOffset.x - swipeOffset.y) / 200))
        scale = 0.8 + (Math.max(0, swipeOffset.x - swipeOffset.y) / 1000)
        break
      case 'downRight':
        offsetX = pullDistance * 0.7 + (swipeOffset.x * swipeFactor)
        offsetY = pullDistance * 0.7 + (swipeOffset.y * swipeFactor)
        opacity = Math.min(0.8, Math.max(0, (-swipeOffset.x - swipeOffset.y) / 200))
        scale = 0.8 + (Math.max(0, -swipeOffset.x - swipeOffset.y) / 1000)
        break
    }
    
    return {
      position: 'absolute' as const,
      left: baseX + offsetX,
      top: baseY + offsetY,
      width: postWidth,
      height: postHeight,
      opacity,
      transform: `scale(${Math.min(1, scale)})`,
      transition: isTransitioning ? 'all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)' : 'none',
      zIndex: 5,
      pointerEvents: 'none' as const
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-background" data-swipeable-post-view="true">
      {/* Close button with better positioning and event handling */}
      <Button
        variant="ghost"
        size="icon"
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          console.log('Close button clicked')
          onClose()
        }}
        className="absolute top-4 right-4 z-[60] text-foreground hover:bg-accent/50 transition-all duration-200 bg-background/80 backdrop-blur-sm rounded-full"
      >
        <X className="h-6 w-6" />
      </Button>

      {/* Navigation indicators using activeIndex for consistency */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-[60]">
        {allPosts.length > 1 && (
          <div className="flex items-center gap-3 bg-background/90 backdrop-blur-sm rounded-full px-4 py-2 border border-border">
            <span className="font-medium text-sm text-foreground">{activeIndex + 1} of {allPosts.length}</span>
            <div className="flex gap-1">
              {allPosts.slice(Math.max(0, activeIndex - 2), Math.min(allPosts.length, activeIndex + 3)).map((_, idx) => {
                const actualIndex = Math.max(0, activeIndex - 2) + idx
                return (
                  <div
                    key={actualIndex}
                    className={`w-2 h-2 rounded-full transition-all duration-300 ${
                      actualIndex === activeIndex ? 'bg-primary scale-125' : 'bg-muted-foreground/30'
                    }`}
                  />
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Swipe area with cleaner interaction */}
      <div
        ref={containerRef}
        className="absolute inset-0 cursor-grab active:cursor-grabbing select-none"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ touchAction: 'none' }}
      >
        {/* Only render current post and one adjacent post based on swipe direction */}
        {swipeOffset.x > 20 && adjacentPosts.left && (
          <div
            style={{
              position: 'absolute',
              left: baseX - pullDistance + (swipeOffset.x * swipeFactor),
              top: baseY + (swipeOffset.y * swipeFactor * 0.3),
              width: postWidth,
              height: postHeight,
              opacity: Math.min(0.9, swipeOffset.x / 120),
              transform: `scale(${0.85 + (swipeOffset.x / 800)})`,
              transition: isTransitioning ? 'all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)' : 'none',
              zIndex: 5,
              pointerEvents: 'none'
            }}
          >
            <PostCard
              post={adjacentPosts.left}
              onPostClick={onPostClick}
              onProfileClick={onProfileClick}
            />
          </div>
        )}
        
        {swipeOffset.x < -20 && adjacentPosts.right && (
          <div
            style={{
              position: 'absolute',
              left: baseX + pullDistance + (swipeOffset.x * swipeFactor),
              top: baseY + (swipeOffset.y * swipeFactor * 0.3),
              width: postWidth,
              height: postHeight,
              opacity: Math.min(0.9, -swipeOffset.x / 120),
              transform: `scale(${0.85 + (-swipeOffset.x / 800)})`,
              transition: isTransitioning ? 'all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)' : 'none',
              zIndex: 5,
              pointerEvents: 'none'
            }}
          >
            <PostCard
              post={adjacentPosts.right}
              onPostClick={onPostClick}
              onProfileClick={onProfileClick}
            />
          </div>
        )}
        
        {swipeOffset.y > 20 && adjacentPosts.up && (
          <div
            style={{
              position: 'absolute',
              left: baseX + (swipeOffset.x * swipeFactor * 0.3),
              top: baseY - pullDistance * 0.8 + (swipeOffset.y * swipeFactor),
              width: postWidth,
              height: postHeight,
              opacity: Math.min(0.9, swipeOffset.y / 120),
              transform: `scale(${0.85 + (swipeOffset.y / 800)})`,
              transition: isTransitioning ? 'all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)' : 'none',
              zIndex: 5,
              pointerEvents: 'none'
            }}
          >
            <PostCard
              post={adjacentPosts.up}
              onPostClick={onPostClick}
              onProfileClick={onProfileClick}
            />
          </div>
        )}
        
        {swipeOffset.y < -20 && adjacentPosts.down && (
          <div
            style={{
              position: 'absolute',
              left: baseX + (swipeOffset.x * swipeFactor * 0.3),
              top: baseY + pullDistance * 0.8 + (swipeOffset.y * swipeFactor),
              width: postWidth,
              height: postHeight,
              opacity: Math.min(0.9, -swipeOffset.y / 120),
              transform: `scale(${0.85 + (-swipeOffset.y / 800)})`,
              transition: isTransitioning ? 'all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)' : 'none',
              zIndex: 5,
              pointerEvents: 'none'
            }}
          >
            <PostCard
              post={adjacentPosts.down}
              onPostClick={onPostClick}
              onProfileClick={onProfileClick}
            />
          </div>
        )}
        
        {/* Current post - always rendered on top */}
        <div
          style={{
            position: 'absolute',
            left: baseX + (swipeOffset.x * swipeFactor),
            top: baseY + (swipeOffset.y * swipeFactor),
            width: postWidth,
            height: postHeight,
            opacity: 1 - (Math.abs(swipeOffset.x) + Math.abs(swipeOffset.y)) / 400,
            transform: `scale(${1 - ((Math.abs(swipeOffset.x) + Math.abs(swipeOffset.y)) / 2000)})`,
            transition: isTransitioning ? 'all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)' : 'none',
            zIndex: 10
          }}
        >
          {adjacentPosts.current && (
            <PostCard
              key={adjacentPosts.current.id}
              post={adjacentPosts.current}
              onPostClick={onPostClick}
              onProfileClick={onProfileClick}
            />
          )}
        </div>
      </div>

      {/* Swipe instructions with better styling */}
      {!isDragging && !isTransitioning && (
        <div className="absolute bottom-20 left-1/2 transform -translate-x-1/2 z-[60] animate-fade-in">
          <div className="bg-background/70 backdrop-blur-sm rounded-lg px-3 py-2 border border-border">
            <p className="text-sm text-muted-foreground text-center">↕ ↔ Swipe to navigate</p>
            <p className="text-xs text-muted-foreground/60 text-center mt-1">↑ Strong swipe up to close</p>
          </div>
        </div>
      )}
    </div>
  )
}