import { useState, useRef, useCallback, useEffect, useMemo } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MessageCircle } from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/hooks/useAuth"
import { useNavigate } from "react-router-dom"
import { usePostGrid } from "@/hooks/usePostGrid"

import CompactSearchBar from "./CompactSearchBar"
import PostCard from "./PostCard"
import PostGrid from "./PostGrid"
import SwipeablePostView from "./SwipeablePostView"
import ProfilePage from "./ProfilePage"
import PostDetailModal from "./PostDetailModal"
import CreatePost from "./CreatePost"
import Notifications from "./Notifications"
import Logo from "./ui/Logo"
import AccountSheet from "./AccountSheet"
import PersonalShoppingAssistant from "./PersonalShoppingAssistant"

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

const ZoomableFeed = () => {
  const { profile, user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [posts, setPosts] = useState<Post[]>([])
  const [viewport, setViewport] = useState({ x: 0, y: 0, scale: 1 })
  const [isDragging, setIsDragging] = useState(false)
  const [lastMouse, setLastMouse] = useState({ x: 0, y: 0 })
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null)
  const [selectedPost, setSelectedPost] = useState<Post | null>(null)
  const [swipeablePost, setSwipeablePost] = useState<Post | null>(null)
  const [loading, setLoading] = useState(true)
  const [feedMode, setFeedMode] = useState<'for-you' | 'following'>('for-you')
  const [unreadMessageCount, setUnreadMessageCount] = useState(0)
  const [currentPostIndex, setCurrentPostIndex] = useState(0)
  const [gridOffset, setGridOffset] = useState({ x: 0, y: 0 }) // Track which section of the grid we're viewing
  const [swipeOffset, setSwipeOffset] = useState({ x: 0, y: 0 })
  const [isSwipeTransition, setIsSwipeTransition] = useState(false)
  const [swipeDirection, setSwipeDirection] = useState({ x: 0, y: 0 }) // Track swipe direction for animation
  const [zoomCenter, setZoomCenter] = useState({ x: 0, y: 0 }) // Track zoom center
  const [lastScale, setLastScale] = useState(1.0) // Track scale changes
  const [previewPost, setPreviewPost] = useState<Post | null>(null) // Press and hold preview
  const [pressTimer, setPressTimer] = useState<NodeJS.Timeout | null>(null)
  const [isShoppingAssistantExpanded, setIsShoppingAssistantExpanded] = useState(false) // Shopping assistant state
  const [gestureState, setGestureState] = useState<{
    type: 'none' | 'swipe' | 'pinch'
    startTime: number
    initialDistance: number
    initialCenter: { x: number; y: number }
    totalTranslation: { x: number; y: number }
    anchorPostIndex: number
    hasCommittedToZoom: boolean
  }>({
    type: 'none',
    startTime: 0,
    initialDistance: 0,
    initialCenter: { x: 0, y: 0 },
    totalTranslation: { x: 0, y: 0 },
    anchorPostIndex: -1,
    hasCommittedToZoom: false
  })
  const containerRef = useRef<HTMLDivElement>(null)

  // Define discrete zoom levels - column-based system
  const ZOOM_LEVELS = [
    { scale: 0.6, columns: 5, name: "5 columns" },  // Level 0 - Max zoom out
    { scale: 0.8, columns: 4, name: "4 columns" },  // Level 1
    { scale: 1.2, columns: 3, name: "3 columns" },  // Level 2 - Default
    { scale: 1.8, columns: 2, name: "2 columns" },  // Level 3
    { scale: 2.5, columns: 1, name: "1 column" }    // Level 4 - Max zoom in
  ]
  
  const MIN_SCALE = ZOOM_LEVELS[0].scale  // Max zoom out
  const DEFAULT_SCALE = ZOOM_LEVELS[2].scale // Default (3 columns) - STARTING VIEW
  const MAX_SCALE = ZOOM_LEVELS[4].scale  // Max zoom in

  // Function to get current zoom level from scale
  const getCurrentZoomLevel = useCallback((scale: number) => {
    for (let i = 0; i < ZOOM_LEVELS.length; i++) {
      if (scale <= ZOOM_LEVELS[i].scale + 0.1) { // Small tolerance
        return i
      }
    }
    return ZOOM_LEVELS.length - 1
  }, [])

  // Function to get next zoom level from pinch gesture
  const getNextZoomLevel = useCallback((currentLevel: number, isZoomingIn: boolean) => {
    if (isZoomingIn && currentLevel < ZOOM_LEVELS.length - 1) {
      return currentLevel + 1
    } else if (!isZoomingIn && currentLevel > 0) {
      return currentLevel - 1
    }
    return currentLevel
  }, [])

  // Reset viewport to default scale on mount
  useEffect(() => {
    setViewport({ x: 0, y: 0, scale: DEFAULT_SCALE })
  }, [])

  useEffect(() => {
    loadInitialPosts()
    if (profile?.id) {
      fetchUnreadMessageCount()
    }
  }, [profile?.id, feedMode])

  // Fetch unread message count - count unique conversations with unread messages
  const fetchUnreadMessageCount = useCallback(async () => {
    if (!profile?.id) return

    console.log('Fetching unread message count for profile:', profile.id)

    try {
      // Count conversations where the user has unread messages from others
      const { data, error } = await supabase
        .from('messages')
        .select('conversation_id')
        .eq('recipient_id', profile.id)
        .is('read_at', null)

      if (error) throw error
      
      // Count unique conversations with unread messages
      const uniqueConversations = new Set(data?.map(msg => msg.conversation_id) || [])
      const count = uniqueConversations.size
      console.log('Unread conversations count:', count)
      setUnreadMessageCount(count)
    } catch (error) {
      console.error('Error fetching unread message count:', error)
    }
  }, [profile?.id])

  // Listen for manual refresh events
  useEffect(() => {
    const handleRefresh = () => {
      console.log('Manual refresh triggered');
      fetchUnreadMessageCount();
    };

    window.addEventListener('refreshUnreadCount', handleRefresh);
    return () => window.removeEventListener('refreshUnreadCount', handleRefresh);
  }, [fetchUnreadMessageCount]);

  // Real-time subscription for message updates
  useEffect(() => {
    if (!profile?.id) return

    console.log('Setting up real-time subscription for user:', profile.id)

    const channel = supabase
      .channel('message-updates')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages'
      }, (payload) => {
        console.log('New message received:', payload)
        // Update count if this user is the recipient
        if (payload.new.recipient_id === profile.id) {
          fetchUnreadMessageCount()
        }
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'messages'
      }, (payload) => {
        console.log('Message updated:', payload)
        // Update count if this affects our user's messages
        if (payload.new.recipient_id === profile.id || payload.old.recipient_id === profile.id) {
          fetchUnreadMessageCount()
        }
      })
      .subscribe((status) => {
        console.log('Subscription status:', status)
      })

    return () => {
      console.log('Cleaning up real-time subscription')
      supabase.removeChannel(channel)
    }
  }, [profile?.id, fetchUnreadMessageCount])

  const loadInitialPosts = async () => {
    setLoading(true)
    
    if (!profile) {
      // For non-authenticated users, show recent posts
      const { data, error } = await supabase
        .from('posts')
        .select(`
          *,
          author:profiles!posts_author_id_fkey(id, username, display_name, user_type, avatar_url, bio, website)
        `)
        .eq('moderation_status', 'approved')
        .order('created_at', { ascending: false })
        .limit(150)

      if (data && !error) {
        setPosts(data)
      }
      setLoading(false)
      return
    }

    try {
      // Get blocked and muted users first
      const { data: blockedUsers } = await supabase
        .from('blocked_users')
        .select('blocked_id')
        .eq('blocker_id', profile.id)

      const { data: mutedUsers } = await supabase
        .from('muted_users')
        .select('muted_id')
        .eq('muter_id', profile.id)

      const blockedIds = blockedUsers?.map(b => b.blocked_id) || []
      const mutedIds = mutedUsers?.map(m => m.muted_id) || []
      const excludedIds = [...new Set([...blockedIds, ...mutedIds])]

      // Call the personalized feed edge function
      const { data, error } = await supabase.functions.invoke('personalized-feed', {
        body: { 
          userId: profile.id, 
          limit: 150,
          mode: feedMode
        }
      })

      if (error) throw error

      const postsData = data?.posts || []

      // Filter out blocked/muted posts client-side as well
      const filteredPosts = postsData.filter((post: Post) => 
        !excludedIds.includes(post.author.id)
      )

      // Check which posts the user has liked
      const postsWithLikes = await Promise.all(
        filteredPosts.map(async (post: Post) => {
          const { data: likeData } = await supabase
            .from('likes')
            .select('id')
            .eq('user_id', profile.id)
            .eq('post_id', post.id)
            .maybeSingle()
          
          return { ...post, user_liked: !!likeData }
        })
      )
      
      setPosts(postsWithLikes)
      console.log('POSTS LOADED:', postsWithLikes.length, 'posts')
    } catch (error) {
      console.error('Error loading personalized feed:', error)
      
      // Get blocked and muted users for fallback
      const { data: blockedUsers } = await supabase
        .from('blocked_users')
        .select('blocked_id')
        .eq('blocker_id', profile.id)

      const { data: mutedUsers } = await supabase
        .from('muted_users')
        .select('muted_id')
        .eq('muter_id', profile.id)

      const blockedIds = blockedUsers?.map(b => b.blocked_id) || []
      const mutedIds = mutedUsers?.map(m => m.muted_id) || []
      const excludedIds = [...new Set([...blockedIds, ...mutedIds])]

      // Fallback to basic query
      let query = supabase
        .from('posts')
        .select(`
          *,
          author:profiles!posts_author_id_fkey(id, username, display_name, user_type, avatar_url, bio, website)
        `)
        .eq('moderation_status', 'approved')
        .order('created_at', { ascending: false })
        .limit(150)

      if (excludedIds.length > 0) {
        query = query.not('author_id', 'in', `(${excludedIds.join(',')})`)
      }

      const { data } = await query

      if (data) {
        const postsWithLikes = await Promise.all(
          data.map(async (post) => {
            const { data: likeData } = await supabase
              .from('likes')
              .select('id')
              .eq('user_id', profile.id)
              .eq('post_id', post.id)
              .maybeSingle()
            
            return { ...post, user_liked: !!likeData }
          })
        )
        setPosts(postsWithLikes)
        console.log('POSTS LOADED (FALLBACK):', postsWithLikes.length, 'posts')
      }
    }
    
    setLoading(false)
  }

  // Use post grid hook for layout calculations
  const screenWidth = window.innerWidth
  const screenHeight = window.innerHeight
  
  const {
    gridCalc,
    currentGridPosts,
    postPositions,
    isGridMode,
    isSinglePostMode
  } = usePostGrid(posts, viewport.scale, gridOffset, screenWidth, screenHeight)

  // Update the visible posts count display
  const visiblePostsCount = useMemo(() => {
    if (gridCalc.columns === 1) return "1"
    if (gridCalc.columns === 2) return "2"
    if (gridCalc.columns === 3) return "3"
    if (gridCalc.columns === 4) return "4"
    return "5"
  }, [gridCalc.columns])

  // Function to find which post is at a given container coordinate
  const findPostAtPosition = useCallback((containerX: number, containerY: number) => {
    // Only look for posts in grid mode
    if (!isGridMode || !currentGridPosts.length) return 0
    
    let foundPostIndex = -1
    
    for (let i = 0; i < currentGridPosts.length; i++) {
      const pos = postPositions[i]
      if (!pos) continue
      
      // Check if container coordinates are within this post's bounds
      if (containerX >= pos.x && containerX <= pos.x + pos.width && 
          containerY >= pos.y && containerY <= pos.y + pos.height) {
        
        // Find the actual post index in the global posts array
        const post = currentGridPosts[i]
        const globalIndex = posts.findIndex(p => p.id === post.id)
        foundPostIndex = globalIndex
        break
      }
    }
    
    if (foundPostIndex === -1) {
      // Fallback: find closest post to the container coordinates
      let closestIndex = 0
      let closestDistance = Infinity
      
      for (let i = 0; i < currentGridPosts.length; i++) {
        const pos = postPositions[i]
        if (!pos) continue
        
        const centerX = pos.x + pos.width / 2
        const centerY = pos.y + pos.height / 2
        const distance = Math.sqrt(Math.pow(containerX - centerX, 2) + Math.pow(containerY - centerY, 2))
        
        if (distance < closestDistance) {
          closestDistance = distance
          const post = currentGridPosts[i]
          closestIndex = posts.findIndex(p => p.id === post.id)
        }
      }
      
      foundPostIndex = closestIndex
    }
    
    return Math.min(Math.max(foundPostIndex, 0), posts.length - 1)
  }, [isGridMode, currentGridPosts, postPositions, posts])

  // Function to calculate which grid section should show a specific post
  const calculateGridOffsetForPost = useCallback((targetPostIndex: number, newScale: number) => {
    // Calculate what the new grid layout will be at the target scale
    let columns: number, rows: number
    if (newScale >= 2.5) {
      return { x: 0, y: 0 } // Single post mode
    } else if (newScale >= 1.8) {
      columns = 2
      rows = 4
    } else if (newScale >= 1.2) {
      columns = 3
      rows = 4
    } else if (newScale >= 0.8) {
      columns = 4
      rows = 5
    } else {
      columns = 5
      rows = 8
    }
    
    // Calculate which grid position contains this post
    const maxColumns = 5 // Use max grid size for indexing
    const postRow = Math.floor(targetPostIndex / maxColumns)
    const postCol = targetPostIndex % maxColumns
    
    // Calculate grid offset to center this post in the new layout
    const targetCenterRow = Math.floor(rows / 2)
    const targetCenterCol = Math.floor(columns / 2)
    
    const newGridOffsetX = Math.max(0, postCol - targetCenterCol)
    const newGridOffsetY = Math.max(0, postRow - targetCenterRow)
    
    return { x: newGridOffsetX, y: newGridOffsetY }
  }, [])

  // Function to calculate anchor-based zoom - maintains post position under zoom center
  const calculateAnchoredZoom = useCallback((
    centerX: number, 
    centerY: number, 
    oldScale: number, 
    newScale: number,
    currentGridOffset: { x: number; y: number }
  ) => {
    // Find the post at the zoom center before scaling
    const targetPostIndex = findPostAtPosition(centerX, centerY)
    
    if (targetPostIndex < 0 || !currentGridPosts.length) {
      return { gridOffset: currentGridOffset, postIndex: targetPostIndex }
    }
    
    // Calculate new grid offset to keep the target post centered
    const newGridOffset = calculateGridOffsetForPost(targetPostIndex, newScale)
    
    return { gridOffset: newGridOffset, postIndex: targetPostIndex }
  }, [findPostAtPosition, calculateGridOffsetForPost, currentGridPosts])


  // Effect to handle zoom transitions and target the correct post
  useEffect(() => {
    // Only proceed if scale actually changed significantly
    if (Math.abs(viewport.scale - lastScale) < 0.1) return
    
    // Don't trigger during active swipe transitions
    if (isSwipeTransition) return
    
    const wasGridMode = (lastScale < 2.5) // Was in multi-column grid
    const isNowSingleMode = isSinglePostMode // Now in single column
    const isNowGridMode = !isSinglePostMode // Now in grid mode
    
    if (isNowGridMode) {
      // For grid modes, use anchored zoom calculation for better zoom centering
      const { gridOffset: newGridOffset } = calculateAnchoredZoom(
        zoomCenter.x, 
        zoomCenter.y, 
        lastScale, 
        viewport.scale, 
        gridOffset
      )
      setGridOffset(newGridOffset)
    } else if (wasGridMode && isNowSingleMode) {
      // For single post mode, find the specific post that was touched
      const targetPostIndex = findPostAtPosition(zoomCenter.x, zoomCenter.y)
      if (targetPostIndex >= 0 && targetPostIndex < posts.length) {
        setCurrentPostIndex(targetPostIndex)
      }
    }
    
    setLastScale(viewport.scale)
  }, [viewport.scale, isSwipeTransition, calculateAnchoredZoom, zoomCenter, isSinglePostMode, findPostAtPosition, posts.length, lastScale, gridOffset])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    setIsDragging(true)
    setLastMouse({ x: e.clientX, y: e.clientY })
    
    // Start press and hold timer for preview
    const timer = setTimeout(() => {
      // Find post at cursor position for preview
      const containerRect = containerRef.current?.getBoundingClientRect()
      if (containerRect && !isSinglePostMode) {
        const containerX = e.clientX - containerRect.left
        const containerY = e.clientY - containerRect.top
        
        for (let i = 0; i < currentGridPosts.length; i++) {
          const pos = postPositions[i]
          if (pos && containerX >= pos.x && containerX <= pos.x + pos.width && 
              containerY >= pos.y && containerY <= pos.y + pos.height) {
            setPreviewPost(currentGridPosts[i])
            break
          }
        }
      }
    }, 500) // 500ms hold time
    
    setPressTimer(timer)
  }, [isSinglePostMode, currentGridPosts, postPositions])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging) return
    
    const deltaX = e.clientX - lastMouse.x
    const deltaY = e.clientY - lastMouse.y
    
    // Cancel preview immediately when any movement starts (prevents conflicts)
    if (pressTimer) {
      clearTimeout(pressTimer)
      setPressTimer(null)
      setPreviewPost(null)
    }
    
    if (isSinglePostMode) {
      // Single post mode - animated swipe with preview
      setSwipeOffset({ x: deltaX, y: deltaY })
      
      const threshold = 80
      if (Math.abs(deltaX) > threshold || Math.abs(deltaY) > threshold) {
        setIsSwipeTransition(true)
        if (Math.abs(deltaX) > Math.abs(deltaY)) {
          // Horizontal swipe
          if (deltaX > 0 && currentPostIndex > 0) {
            setCurrentPostIndex(prev => prev - 1)
          } else if (deltaX < 0 && currentPostIndex < posts.length - 1) {
            setCurrentPostIndex(prev => prev + 1)
          }
        } else {
          // Vertical swipe
          if (deltaY > 0 && currentPostIndex > 0) {
            setCurrentPostIndex(prev => prev - 1)
          } else if (deltaY < 0 && currentPostIndex < posts.length - 1) {
            setCurrentPostIndex(prev => prev + 1)
          }
        }
        setTimeout(() => {
          setIsSwipeTransition(false)
          setSwipeOffset({ x: 0, y: 0 })
        }, 300)
        setLastMouse({ x: e.clientX, y: e.clientY })
        return
      }
    } else {
      // Grid mode - ultra-responsive swipe detection
      const minSwipeThreshold = 8  // Ultra-low threshold for immediate feedback
      const confirmSwipeThreshold = 40  // Lower confirmation threshold
      
      // Block any viewport movement during active swipe
      
      // Show immediate visual feedback
      if (Math.abs(deltaX) > minSwipeThreshold || Math.abs(deltaY) > minSwipeThreshold) {
        setSwipeOffset({ x: deltaX * 0.5, y: deltaY * 0.5 }) // Damped feedback
      }
      
      // Confirm and execute swipe when threshold is met
      if (Math.abs(deltaX) > confirmSwipeThreshold || Math.abs(deltaY) > confirmSwipeThreshold) {
        setIsSwipeTransition(true)
        setIsDragging(false) // Stop dragging to prevent grid movement
        
        // Calculate swipe direction for animation
        let directionX = 0
        let directionY = 0
        let newGridOffset = { ...gridOffset }
        
        // Determine primary swipe direction
        const primaryHorizontal = Math.abs(deltaX) >= Math.abs(deltaY)
        
        if (primaryHorizontal) {
          // Horizontal swipe (left/right)
          if (deltaX > 0) {
            directionX = -1 // Content slides from left
            newGridOffset.x = Math.max(0, gridOffset.x - 1)
          } else {
            directionX = 1 // Content slides from right
            newGridOffset.x = gridOffset.x + 1
          }
        } else {
          // Vertical swipe (up/down)
          if (deltaY > 0) {
            directionY = -1 // Content slides from top
            newGridOffset.y = Math.max(0, gridOffset.y - 1)
          } else {
            directionY = 1 // Content slides from bottom
            newGridOffset.y = gridOffset.y + 1
          }
        }
        
        // Handle diagonal swipes when both deltas are significant
        if (Math.abs(deltaX) > confirmSwipeThreshold * 0.6 && Math.abs(deltaY) > confirmSwipeThreshold * 0.6) {
          if (deltaX > 0) {
            directionX = -1
            newGridOffset.x = Math.max(0, gridOffset.x - 1)
          } else {
            directionX = 1
            newGridOffset.x = gridOffset.x + 1
          }
          
          if (deltaY > 0) {
            directionY = -1
            newGridOffset.y = Math.max(0, gridOffset.y - 1)
          } else {
            directionY = 1
            newGridOffset.y = gridOffset.y + 1
          }
        }
        
        setSwipeDirection({ x: directionX, y: directionY })
        setGridOffset(newGridOffset)
        
        // Shorter, snappier animation
        setTimeout(() => {
          setIsSwipeTransition(false)
          setSwipeOffset({ x: 0, y: 0 })
          setSwipeDirection({ x: 0, y: 0 })
        }, 250)
        
        return // Don't update lastMouse to prevent further movement
      }
    }
    
    // Only update mouse position if not in active swipe
    if (!isSwipeTransition) {
      setLastMouse({ x: e.clientX, y: e.clientY })
    }
  }, [isDragging, lastMouse, isSinglePostMode, currentPostIndex, posts.length, pressTimer, gridOffset, isSwipeTransition])

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
    
    // Clear press timer and preview immediately when mouse is released
    if (pressTimer) {
      clearTimeout(pressTimer)
      setPressTimer(null)
    }
    setPreviewPost(null) // Close preview immediately on release
  }, [pressTimer])

  const handleWheel = useCallback((e: React.WheelEvent) => {
    // Get container coordinates for zoom center
    const containerRect = containerRef.current?.getBoundingClientRect()
    const containerCenter = containerRect ? {
      x: e.clientX - containerRect.left,
      y: e.clientY - containerRect.top
    } : { x: e.clientX, y: e.clientY }
    
    // Calculate new scale
    const delta = -e.deltaY * 0.001
    const newScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, viewport.scale + delta))
    
    // Use anchored zoom to maintain post position under cursor
    const { gridOffset: newGridOffset, postIndex } = calculateAnchoredZoom(
      containerCenter.x,
      containerCenter.y,
      viewport.scale,
      newScale,
      gridOffset
    )
    
    setViewport(prev => ({ ...prev, scale: newScale }))
    
    // Update context based on zoom level
    if (newScale < 2.5) { // Grid mode
      setGridOffset(newGridOffset)
    } else { // Single post mode
      if (postIndex >= 0) {
        setCurrentPostIndex(postIndex)
      }
    }
  }, [viewport.scale, gridOffset, calculateAnchoredZoom])

  // Touch events for mobile pinch-to-zoom
  const [pinchStart, setPinchStart] = useState<{ distance: number; scale: number } | null>(null)

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const currentTime = Date.now()
    
    if (e.touches.length === 2) {
      // Two-finger gesture - initialize for potential pinch
      
      const touch1 = e.touches[0]
      const touch2 = e.touches[1]
      const distance = Math.sqrt(
        Math.pow(touch2.clientX - touch1.clientX, 2) + 
        Math.pow(touch2.clientY - touch1.clientY, 2)
      )
      
      const centerX = (touch1.clientX + touch2.clientX) / 2
      const centerY = (touch1.clientY + touch2.clientY) / 2
      
      const containerRect = containerRef.current?.getBoundingClientRect()
      const containerCenter = containerRect ? {
        x: centerX - containerRect.left,
        y: centerY - containerRect.top
      } : { x: centerX, y: centerY }
      
      // Find the post under the pinch center for anchoring
      const anchorPostIndex = findPostAtPosition(containerCenter.x, containerCenter.y)
      
      setGestureState({
        type: 'none', // Don't commit to pinch yet - wait for movement
        startTime: currentTime,
        initialDistance: distance,
        initialCenter: containerCenter,
        totalTranslation: { x: 0, y: 0 },
        anchorPostIndex,
        hasCommittedToZoom: false
      })
      
      setZoomCenter(containerCenter)
      setPinchStart({ distance, scale: viewport.scale })
      
      // Clear any single-finger operations
      setIsDragging(false)
      setIsSwipeTransition(false)
      setSwipeOffset({ x: 0, y: 0 })
      if (pressTimer) {
        clearTimeout(pressTimer)
        setPressTimer(null)
      }
      setPreviewPost(null)
      
      return
    }
    
    if (e.touches.length === 1) {
      // Single finger - only proceed if not in pinch mode
      if (gestureState.type === 'pinch') return
      
      const containerRect = containerRef.current?.getBoundingClientRect()
      const containerPos = containerRect ? {
        x: e.touches[0].clientX - containerRect.left,
        y: e.touches[0].clientY - containerRect.top
      } : { x: e.touches[0].clientX, y: e.touches[0].clientY }
      
      setGestureState({
        type: 'none',
        startTime: currentTime,
        initialDistance: 0,
        initialCenter: containerPos,
        totalTranslation: { x: 0, y: 0 },
        anchorPostIndex: -1,
        hasCommittedToZoom: false
      })
      
      setIsDragging(true)
      setLastMouse({ x: e.touches[0].clientX, y: e.touches[0].clientY })
      
      // Start press and hold timer for preview
      const timer = setTimeout(() => {
        if (!isSinglePostMode && gestureState.type === 'none') {
          for (let i = 0; i < currentGridPosts.length; i++) {
            const pos = postPositions[i]
            if (pos && containerPos.x >= pos.x && containerPos.x <= pos.x + pos.width && 
                containerPos.y >= pos.y && containerPos.y <= pos.y + pos.height) {
              setPreviewPost(currentGridPosts[i])
              if (navigator.vibrate) navigator.vibrate(50)
              break
            }
          }
        }
      }, 500)
      
      setPressTimer(timer)
    }
  }, [viewport.scale, isSinglePostMode, currentGridPosts, postPositions, pressTimer, gestureState])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      // Two-finger movement - check for pinch vs swipe
      
      const touch1 = e.touches[0]
      const touch2 = e.touches[1]
      const distance = Math.sqrt(
        Math.pow(touch2.clientX - touch1.clientX, 2) + 
        Math.pow(touch2.clientY - touch1.clientY, 2)
      )
      
      const centerX = (touch1.clientX + touch2.clientX) / 2
      const centerY = (touch1.clientY + touch2.clientY) / 2
      
      const containerRect = containerRef.current?.getBoundingClientRect()
      const containerCenter = containerRect ? {
        x: centerX - containerRect.left,
        y: centerY - containerRect.top
      } : { x: centerX, y: centerY }
      
      // Calculate translation from initial center (12px dead zone)
      const translationX = containerCenter.x - gestureState.initialCenter.x
      const translationY = containerCenter.y - gestureState.initialCenter.y
      const totalTranslation = Math.sqrt(translationX * translationX + translationY * translationY)
      
      // Calculate scale change
      const scaleChange = Math.abs(distance - gestureState.initialDistance)
      const scaleRatio = distance / gestureState.initialDistance
      
      // Determine gesture type based on thresholds
      if (gestureState.type === 'none') {
        // Dead zone: ignore tiny movements during pinch
        if (totalTranslation < 12) {
          // Within dead zone - check for pinch
          if (scaleChange > 20) {
            // Commit to pinch
            setGestureState(prev => ({ 
              ...prev, 
              type: 'pinch',
              totalTranslation: { x: translationX, y: translationY }
            }))
          }
          return
        }
        
        // Outside dead zone - check what gesture is dominant
        if (scaleChange > 25 && scaleChange > totalTranslation * 0.5) {
          // Scale change is dominant - commit to pinch
          setGestureState(prev => ({ 
            ...prev, 
            type: 'pinch',
            totalTranslation: { x: translationX, y: translationY }
          }))
        } else if (totalTranslation > 20 && scaleChange < 15) {
          // Translation is dominant - commit to swipe
          setGestureState(prev => ({ 
            ...prev, 
            type: 'swipe',
            totalTranslation: { x: translationX, y: translationY }
          }))
        }
        return // Wait for gesture to be determined
      }
      
      if (gestureState.type === 'pinch') {
        // Process discrete one-level pinch zoom
        if (pinchStart && !gestureState.hasCommittedToZoom) {
          const currentLevel = getCurrentZoomLevel(viewport.scale)
          const isZoomingIn = scaleRatio > 1.1
          const isZoomingOut = scaleRatio < 0.9
          
          if (isZoomingIn || isZoomingOut) {
            const targetLevel = getNextZoomLevel(currentLevel, isZoomingIn)
            
            if (targetLevel !== currentLevel) {
              const targetScale = ZOOM_LEVELS[targetLevel].scale
              
              // Use anchored post to maintain position
              if (gestureState.anchorPostIndex >= 0) {
                const newGridOffset = calculateGridOffsetForPost(gestureState.anchorPostIndex, targetScale)
                
                setViewport(prev => ({ ...prev, scale: targetScale }))
                
                // Update context based on zoom level
                if (targetScale < 2.5) { // Grid mode
                  setGridOffset(newGridOffset)
                } else { // Single post mode (1 column)
                  setCurrentPostIndex(gestureState.anchorPostIndex)
                }
              } else {
                setViewport(prev => ({ ...prev, scale: targetScale }))
              }
              
              // Mark as committed to prevent further zoom in this gesture
              setGestureState(prev => ({ ...prev, hasCommittedToZoom: true }))
            }
          }
        }
        return
      }
      
      if (gestureState.type === 'swipe') {
        // Process two-finger swipe for omnidirectional navigation
        const swipeThreshold = 40
        
        if (Math.abs(translationX) > swipeThreshold || Math.abs(translationY) > swipeThreshold) {
          setIsSwipeTransition(true)
          
          let newGridOffset = { ...gridOffset }
          
          // Primary direction based on larger movement
          if (Math.abs(translationX) > Math.abs(translationY)) {
            // Horizontal primary
            if (translationX > 0) {
              newGridOffset.x = Math.max(0, gridOffset.x - 1)
            } else {
              newGridOffset.x = gridOffset.x + 1
            }
          } else {
            // Vertical primary
            if (translationY > 0) {
              newGridOffset.y = Math.max(0, gridOffset.y - 1)
            } else {
              newGridOffset.y = gridOffset.y + 1
            }
          }
          
          // Secondary direction if significant enough
          if (Math.abs(translationX) > swipeThreshold * 0.6 && Math.abs(translationY) > swipeThreshold * 0.6) {
            if (translationX > 0) {
              newGridOffset.x = Math.max(0, gridOffset.x - 1)
            } else {
              newGridOffset.x = gridOffset.x + 1
            }
            
            if (translationY > 0) {
              newGridOffset.y = Math.max(0, gridOffset.y - 1)
            } else {
              newGridOffset.y = gridOffset.y + 1
            }
          }
          
          setGridOffset(newGridOffset)
          
          setTimeout(() => {
            setIsSwipeTransition(false)
          }, 300)
        }
        return
      }
    }
    
    if (e.touches.length === 1 && gestureState.type !== 'pinch') {
      // Single finger movement
      if (!isDragging) return
      
      const deltaX = e.touches[0].clientX - lastMouse.x
      const deltaY = e.touches[0].clientY - lastMouse.y
      
      // Cancel preview on movement
      if (pressTimer && (Math.abs(deltaX) > 5 || Math.abs(deltaY) > 5)) {
        clearTimeout(pressTimer)
        setPressTimer(null)
        setPreviewPost(null)
      }
      
      // Accumulate total translation
      const newTotalTranslation = {
        x: gestureState.totalTranslation.x + deltaX,
        y: gestureState.totalTranslation.y + deltaY
      }
      
      // Commit to swipe if threshold is met
      if (gestureState.type === 'none') {
        const totalMovement = Math.sqrt(
          newTotalTranslation.x * newTotalTranslation.x + 
          newTotalTranslation.y * newTotalTranslation.y
        )
        
        if (totalMovement > 20) { // Use hardcoded threshold since swipeThreshold is removed
          setGestureState(prev => ({ 
            ...prev, 
            type: 'swipe',
            totalTranslation: newTotalTranslation
          }))
        } else {
          setGestureState(prev => ({ 
            ...prev, 
            totalTranslation: newTotalTranslation
          }))
        }
      }
      
      if (gestureState.type === 'swipe' || gestureState.type === 'none') {
        if (isSinglePostMode) {
          // Single post mode - omnidirectional swipe
          setSwipeOffset({ x: deltaX, y: deltaY })
          
          const swipeThreshold = 50
          if (Math.abs(deltaX) > swipeThreshold || Math.abs(deltaY) > swipeThreshold) {
            setIsSwipeTransition(true)
            
            // Navigate based on dominant direction
            if (Math.abs(deltaX) > Math.abs(deltaY)) {
              // Horizontal navigation
              if (deltaX > 0 && currentPostIndex > 0) {
                setCurrentPostIndex(prev => prev - 1)
              } else if (deltaX < 0 && currentPostIndex < posts.length - 1) {
                setCurrentPostIndex(prev => prev + 1)
              }
            } else {
              // Vertical navigation
              if (deltaY > 0 && currentPostIndex > 0) {
                setCurrentPostIndex(prev => prev - 1)
              } else if (deltaY < 0 && currentPostIndex < posts.length - 1) {
                setCurrentPostIndex(prev => prev + 1)
              }
            }
            
            setTimeout(() => {
              setIsSwipeTransition(false)
              setSwipeOffset({ x: 0, y: 0 })
            }, 300)
          }
        } else {
          // Grid mode - omnidirectional swipe with visual feedback
          setSwipeOffset({ x: deltaX * 0.5, y: deltaY * 0.5 })
          
          const swipeThreshold = 30
          if (Math.abs(deltaX) > swipeThreshold || Math.abs(deltaY) > swipeThreshold) {
            setIsSwipeTransition(true)
            setIsDragging(false)
            
            let newGridOffset = { ...gridOffset }
            
            // Primary direction
            if (Math.abs(deltaX) >= Math.abs(deltaY)) {
              if (deltaX > 0) {
                newGridOffset.x = Math.max(0, gridOffset.x - 1)
              } else {
                newGridOffset.x = gridOffset.x + 1
              }
            } else {
              if (deltaY > 0) {
                newGridOffset.y = Math.max(0, gridOffset.y - 1)
              } else {
                newGridOffset.y = gridOffset.y + 1
              }
            }
            
            // Diagonal movement
            if (Math.abs(deltaX) > swipeThreshold * 0.7 && Math.abs(deltaY) > swipeThreshold * 0.7) {
              if (deltaX > 0) {
                newGridOffset.x = Math.max(0, gridOffset.x - 1)
              } else {
                newGridOffset.x = gridOffset.x + 1
              }
              
              if (deltaY > 0) {
                newGridOffset.y = Math.max(0, gridOffset.y - 1)
              } else {
                newGridOffset.y = gridOffset.y + 1
              }
            }
            
            setGridOffset(newGridOffset)
            
            setTimeout(() => {
              setIsSwipeTransition(false)
              setSwipeOffset({ x: 0, y: 0 })
            }, 250)
            
            return
          }
        }
        
        setLastMouse({ x: e.touches[0].clientX, y: e.touches[0].clientY })
      }
    }
  }, [
    isDragging, lastMouse, isSinglePostMode, currentPostIndex, posts.length, 
    pinchStart, pressTimer, gridOffset, isSwipeTransition, gestureState,
    viewport.scale, calculateAnchoredZoom
  ])

  const handleTouchEnd = useCallback(() => {
    setIsDragging(false)
    setPinchStart(null)
    
    // Reset gesture state completely when all touches end
    setGestureState({
      type: 'none',
      startTime: 0,
      initialDistance: 0,
      initialCenter: { x: 0, y: 0 },
      totalTranslation: { x: 0, y: 0 },
      anchorPostIndex: -1,
      hasCommittedToZoom: false
    })
    
    // Clear preview and timer
    if (pressTimer) {
      clearTimeout(pressTimer)
      setPressTimer(null)
    }
    setPreviewPost(null)
    
    // Reset swipe offset
    setTimeout(() => {
      setSwipeOffset({ x: 0, y: 0 })
    }, 100)
  }, [pressTimer])

  const handlePostClick = (post: Post) => {
    console.log('🎯 ZoomableFeed handlePostClick called:', post.id)
    setSwipeablePost(post)
  }

  const handleProfileClick = (profile: Profile) => {
    setSelectedProfile(profile)
  }

  if (selectedProfile) {
    return (
      <ProfilePage
        profile={selectedProfile}
        onBack={() => setSelectedProfile(null)}
        onPostClick={handlePostClick}
        onProfileClick={(profile) => setSelectedProfile(profile)}
      />
    )
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-background overscroll-none">
      {/* Mobile-optimized top bar */}
      {/* Top Bar */}
      <div className="absolute top-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-lg border-b border-border safe-area-inset-top">
        <div className="flex items-center justify-between p-3 min-h-[60px]">
          <div className="flex items-center gap-1">
            <Logo size="md" />
            <h1 className="font-medium text-sm tracking-tight bg-gradient-to-r from-foreground via-foreground to-muted-foreground bg-clip-text text-transparent whitespace-nowrap">Sixth Sense AI</h1>
          </div>
          
          <div className="flex items-center gap-2">
            <div data-onboarding="search-bar">
              <CompactSearchBar 
                onProfileSelect={handleProfileClick}
                
              />
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate('/messages')}
              className="rounded-full hover:scale-105 transition-transform relative"
              title="Messages"
              data-onboarding="messages"
            >
              <MessageCircle className="w-4 h-4" />
              {unreadMessageCount > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 text-xs font-bold min-w-5"
                >
                  {unreadMessageCount > 99 ? '99+' : unreadMessageCount}
                </Badge>
              )}
            </Button>
            <Badge variant="secondary" className="text-xs font-medium px-2 py-1">
              {visiblePostsCount}
            </Badge>
            {/* Always render notifications and account for authenticated users */}
            {user && (
              <>
                <Notifications />
                <AccountSheet onViewProfile={() => profile && setSelectedProfile(profile)} />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Canvas */}
      {loading ? (
        <div className="flex items-center justify-center h-screen">
          <p className="text-muted-foreground">Loading posts...</p>
        </div>
      ) : (
        <div
          ref={containerRef}
          className={`absolute inset-0 pt-16 ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          } select-none touch-none`}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          style={{
            backgroundImage: `
              radial-gradient(circle at 1px 1px, hsl(var(--primary) / 0.15) 1px, transparent 0)
            `,
            backgroundSize: `${50 * viewport.scale}px ${50 * viewport.scale}px`,
            backgroundPosition: `${viewport.x * viewport.scale}px ${viewport.y * viewport.scale}px`,
          }}
        >
          {/* Render posts using new clean components */}
          {isSinglePostMode ? (
            // Single post view with swipe animation
            <SwipeablePostView
              currentPost={posts[currentPostIndex]}
              allPosts={posts}
              gridLayout={{
                columns: gridCalc.columns,
                rows: gridCalc.rows,
                postsPerGrid: gridCalc.postsPerGrid
              }}
              onClose={() => {}} // No close action in single post mode
              onPostClick={handlePostClick}
              onProfileClick={handleProfileClick}
            />
          ) : (
            // Social grid view
            <PostGrid
              posts={currentGridPosts}
              postPositions={postPositions}
              isDragging={isDragging}
              isTransitioning={isSwipeTransition}
              swipeOffset={swipeOffset}
              swipeDirection={swipeDirection}
              onPostClick={handlePostClick}
              onProfileClick={handleProfileClick}
            />
          )}

          {/* Grid Position Indicator */}
          {isGridMode && (
            <div className="absolute bottom-16 left-1/2 transform -translate-x-1/2 z-40">
              <div className="flex items-center gap-2 bg-background/80 backdrop-blur-sm rounded-full px-3 py-1">
                <div className="text-xs text-muted-foreground">
                  {gridCalc.columns}×{gridCalc.rows} | Section ({gridOffset.x}, {gridOffset.y})
                </div>
              </div>
            </div>
          )}

          {/* Feed Mode Toggle */}
          {profile && (
            <div className="absolute bottom-20 left-1/2 transform -translate-x-1/2 z-40">
              <div className="flex items-center gap-1 px-1 py-1 rounded-lg bg-background/95 backdrop-blur-lg border border-border shadow-lg">
                <Button
                  variant={feedMode === 'for-you' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setFeedMode('for-you')}
                  className="h-8 text-xs px-4"
                >
                  For You
                </Button>
                <Button
                  variant={feedMode === 'following' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setFeedMode('following')}
                  className="h-8 text-xs px-4"
                >
                  Following
                </Button>
              </div>
            </div>
          )}

          {/* Mobile-optimized instructions */}
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-40 safe-area-inset-bottom">
            <div className="glass-card p-2 rounded-lg mx-4">
              <p className="text-xs text-muted-foreground text-center">
                {isSinglePostMode 
                  ? "Swipe to navigate posts" 
                  : "Swipe in any direction to explore • Pinch to zoom"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Swipeable Post View */}
      {swipeablePost && (
        <SwipeablePostView
          currentPost={swipeablePost}
          allPosts={posts}
          gridLayout={{
            columns: gridCalc.columns,
            rows: gridCalc.rows,
            postsPerGrid: gridCalc.postsPerGrid
          }}
          onClose={() => setSwipeablePost(null)}
          onPostClick={handlePostClick}
          onProfileClick={handleProfileClick}
        />
      )}

      {/* Post Detail Modal */}
      {selectedPost && (
        <PostDetailModal
          post={selectedPost}
          open={!!selectedPost}
          onClose={() => setSelectedPost(null)}
          onProfileClick={handleProfileClick}
        />
      )}

      {/* Preview Modal for Press and Hold */}
      {previewPost && (
        <div 
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center"
          onClick={() => setPreviewPost(null)}
        >
          <div 
            className="bg-background rounded-lg p-1 max-w-sm max-h-96 m-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full h-64 rounded-lg overflow-hidden">
              {previewPost.image_url ? (
                <img
                  src={previewPost.image_url}
                  alt={previewPost.content}
                  className="w-full h-full object-cover"
                />
              ) : previewPost.video_url ? (
                <video
                  src={previewPost.video_url}
                  className="w-full h-full object-cover"
                  autoPlay
                  muted
                  loop
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-secondary/20 p-4">
                  <p className="text-sm text-center text-foreground line-clamp-6">
                    {previewPost.content}
                  </p>
                </div>
              )}
            </div>
            <div className="p-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="font-medium text-sm">{previewPost.author.display_name}</div>
                <Badge variant="outline" className="text-xs">{previewPost.category}</Badge>
              </div>
              <p className="text-xs text-muted-foreground line-clamp-2">{previewPost.content}</p>
              <div className="flex items-center gap-4 mt-2 pt-2 border-t border-border">
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <span>❤️</span>
                  <span>{previewPost.likes_count}</span>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <span>💬</span>
                  <span>{previewPost.comments_count}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Post FAB */}
      {profile && (
        <CreatePost onPostCreated={loadInitialPosts} />
      )}

      {/* Personal Shopping Assistant */}
      <PersonalShoppingAssistant
        isExpanded={isShoppingAssistantExpanded}
        onToggleExpand={() => setIsShoppingAssistantExpanded(!isShoppingAssistantExpanded)}
      />
    </div>
  )
}

export default ZoomableFeed