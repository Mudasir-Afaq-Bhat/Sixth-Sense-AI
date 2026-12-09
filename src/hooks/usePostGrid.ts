import { useMemo } from 'react'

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

interface GridCalculation {
  columns: number
  rows: number
  postSize: number
  spacing: number
  postsPerGrid: number
  totalGrids: number
  gridStartX: number
  gridStartY: number
}

interface GridOffset {
  x: number
  y: number
}

export const usePostGrid = (
  posts: Post[],
  scale: number,
  gridOffset: GridOffset,
  screenWidth: number,
  screenHeight: number
) => {
  // Calculate grid parameters based on zoom level
  const gridCalc = useMemo((): GridCalculation => {
    const topBarHeight = 80
    const bottomSpacing = 80
    const availableHeight = screenHeight - topBarHeight - bottomSpacing
    const availableWidth = screenWidth
    
    // Determine columns and rows based on zoom level - FIXED GRID SIZES
    let columns: number, rows: number
    if (scale >= 2.5) {
      columns = 1
      rows = 1  // Single post view
    } else if (scale >= 1.8) {
      columns = 2
      rows = 4  // 2x4 grid (8 posts)
    } else if (scale >= 1.2) {
      columns = 3
      rows = 4  // 3x4 grid (12 posts)
    } else if (scale >= 0.8) {
      columns = 4
      rows = 5  // 4x5 grid (20 posts)
    } else {
      columns = 5
      rows = 8  // 5x8 grid (40 posts) - MAX ZOOM OUT
    }
    
    // Compact grid spacing
    const spacing = columns === 1 ? 20 : 2
    const horizontalPadding = columns === 1 ? 20 : 8
    
    // Calculate post size to fit perfectly
    const postSize = Math.floor((availableWidth - horizontalPadding * 2 - spacing * (columns - 1)) / columns)
    
    // Use fixed rows - no dynamic calculation
    const postsPerGrid = columns * rows
    const totalGrids = Math.ceil(posts.length / postsPerGrid)
    
    // Calculate grid starting position to fill the screen perfectly
    const totalGridWidth = columns * postSize + (columns - 1) * spacing
    const totalGridHeight = rows * postSize + (rows - 1) * spacing
    
    // Center the grid
    const gridStartX = Math.floor((availableWidth - totalGridWidth) / 2)
    const gridStartY = topBarHeight + Math.floor((availableHeight - totalGridHeight) / 2)
    
    return {
      columns,
      rows,
      postSize,
      spacing,
      postsPerGrid,
      totalGrids,
      gridStartX,
      gridStartY
    }
  }, [posts.length, scale, screenWidth, screenHeight])
  
  // Get posts for current grid section based on offset
  const currentGridPosts = useMemo(() => {
    if (gridCalc.columns === 1) {
      // Single post mode - return all posts for navigation
      return posts
    }
    
    // Calculate which posts to show based on grid offset
    const startCol = gridOffset.x
    const startRow = gridOffset.y
    const endCol = startCol + gridCalc.columns
    const endRow = startRow + gridCalc.rows
    
    // Filter posts that fall within the current grid section
    const visiblePosts: Post[] = []
    
    for (let row = startRow; row < endRow; row++) {
      for (let col = startCol; col < endCol; col++) {
        const postIndex = row * Math.max(gridCalc.columns, 5) + col // Use max columns for indexing
        if (postIndex < posts.length) {
          visiblePosts.push(posts[postIndex])
        }
      }
    }
    
    return visiblePosts
  }, [posts, gridOffset, gridCalc.columns, gridCalc.rows])
  
  // Calculate post positions for current grid section with reel support
  const postPositions = useMemo(() => {
    if (gridCalc.columns === 1) {
      // Single post mode - calculate positions for all posts
      return currentGridPosts.map((post, index) => {
        const postWidth = Math.min(screenWidth * 0.9, 500)
        const postHeight = postWidth * (post.video_url ? 1.6 : 1.3) // Reels are taller
        return {
          x: Math.round(screenWidth / 2 - postWidth / 2),
          y: Math.round(screenHeight / 2 - postHeight / 2),
          width: Math.round(postWidth),
          height: Math.round(postHeight)
        }
      })
    }
    
    // Grid layout with reel support - use occupancy map to prevent overlaps
    const occupancyMap = new Map<string, boolean>()
    const positions: Array<{ x: number; y: number; width: number; height: number }> = []
    
    let currentRow = 0
    let currentCol = 0
    
    for (let i = 0; i < currentGridPosts.length; i++) {
      const post = currentGridPosts[i]
      const isReel = !!post.video_url
      
      // Find next available position
      while (occupancyMap.get(`${currentRow}-${currentCol}`)) {
        currentCol++
        if (currentCol >= gridCalc.columns) {
          currentCol = 0
          currentRow++
        }
      }
      
      const x = Math.round(gridCalc.gridStartX + currentCol * (gridCalc.postSize + gridCalc.spacing))
      const y = Math.round(gridCalc.gridStartY + currentRow * (gridCalc.postSize + gridCalc.spacing))
      
      if (isReel && currentRow + 1 < gridCalc.rows) {
        // Reel takes 2 vertical spaces
        const reelHeight = Math.round(gridCalc.postSize * 2 + gridCalc.spacing)
        positions.push({
          x,
          y,
          width: Math.round(gridCalc.postSize),
          height: reelHeight
        })
        
        // Mark both positions as occupied
        occupancyMap.set(`${currentRow}-${currentCol}`, true)
        occupancyMap.set(`${currentRow + 1}-${currentCol}`, true)
      } else {
        // Regular post takes 1 space
        positions.push({
          x,
          y,
          width: Math.round(gridCalc.postSize),
          height: Math.round(gridCalc.postSize)
        })
        
        // Mark position as occupied
        occupancyMap.set(`${currentRow}-${currentCol}`, true)
      }
      
      // Move to next position
      currentCol++
      if (currentCol >= gridCalc.columns) {
        currentCol = 0
        currentRow++
      }
    }
    
    return positions
  }, [currentGridPosts, gridCalc, screenWidth, screenHeight, gridOffset])
  
  return {
    gridCalc,
    currentGridPosts,
    postPositions,
    isGridMode: gridCalc.columns > 1,
    isSinglePostMode: gridCalc.columns === 1
  }
}