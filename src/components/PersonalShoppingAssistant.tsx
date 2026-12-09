import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { X, Sparkles, ShoppingBag, Zap, MessageSquare } from 'lucide-react'
import { useConversation } from '@11labs/react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/use-toast'
import { Card } from '@/components/ui/card'
import { LiveProductViewer } from './LiveProductViewer'

interface Product {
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
}

interface PersonalShoppingAssistantProps {
  onClose?: () => void
  isExpanded: boolean
  onToggleExpand: () => void
}

const PersonalShoppingAssistant = ({ onClose, isExpanded, onToggleExpand }: PersonalShoppingAssistantProps) => {
  const [isConnecting, setIsConnecting] = useState(false)
  const [currentProducts, setCurrentProducts] = useState<Product[]>([])
  const [isLoadingProducts, setIsLoadingProducts] = useState(false)
  const { user } = useAuth()
  const { toast } = useToast()

// Track shown product IDs per brand to avoid repeats
const shownByBrandRef = useRef<Map<string, Set<string>>>(new Map())

// Simple Fisher-Yates shuffle
const shuffleArray = <T,>(array: T[]): T[] => {
  const arr = [...array]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

// Client tools for the AI to interact with products
  const clientTools = {
    showProductsByCategory: async ({ category, limit = 6 }: { category: string, limit?: number }) => {
      console.log(`AI requested products for category: ${category}`)
      setIsLoadingProducts(true)
      
      try {
        const { data, error } = await supabase
          .from('posts')
          .select(`
            *,
            author:profiles!posts_author_id_fkey(
              id, username, display_name, user_type, avatar_url
            )
          `)
          .eq('category', category)
          .not('product_name', 'is', null)
          .order('created_at', { ascending: false })
          .limit(limit)

        if (error) throw error

        const products = data?.map(post => ({
          ...post,
          author: Array.isArray(post.author) ? post.author[0] : post.author
        })) || []

        setCurrentProducts(products)
        return `Successfully showing ${products.length} ${category} products`
      } catch (error) {
        console.error('Error fetching products:', error)
        return `Error fetching ${category} products`
      } finally {
        setIsLoadingProducts(false)
      }
    },

    showProductsByBrand: async ({ brandName, limit = 6 }: { brandName: string, limit?: number }) => {
      console.log(`AI requested products from brand: ${brandName}`)
      setIsLoadingProducts(true)

      try {
        const normalized = brandName.trim()

        // 1) Find matching brand profiles by display name or username
        const { data: brandProfiles, error: brandErr } = await supabase
          .from('profiles')
          .select('id')
          .eq('user_type', 'brand')
          .or(`display_name.ilike.%${normalized}%,username.ilike.%${normalized}%`)

        if (brandErr) throw brandErr

        const authorIds = (brandProfiles ?? []).map((p: { id: string }) => p.id)
        if (authorIds.length === 0) {
          setCurrentProducts([])
          return `No products found from ${brandName}`
        }

        // 2) Fetch posts authored by those brand profiles
        const fetchLimit = Math.max(limit ?? 6, 20)
        const { data: posts, error: postsErr } = await supabase
          .from('posts')
          .select(`
            *,
            author:profiles!posts_author_id_fkey(
              id, username, display_name, user_type, avatar_url
            )
          `)
          .in('author_id', authorIds)
          .order('created_at', { ascending: false })
          .limit(fetchLimit)

        if (postsErr) throw postsErr

        // Exclude products already shown for this brand and randomize selection
        const brandKey = normalized.toLowerCase()
        const history = shownByBrandRef.current.get(brandKey) ?? new Set<string>()
        shownByBrandRef.current.set(brandKey, history)

        const available = (posts ?? []).filter((p: any) => !history.has(p.id))
        const pool = available.length > 0 ? available : (posts ?? [])

        // If we had to reuse pool, reset history so rotation can start over
        if (available.length === 0 && (posts?.length ?? 0) > 0) {
          history.clear()
        }

        const selectedPosts = shuffleArray(pool).slice(0, limit)
        selectedPosts.forEach((p: any) => history.add(p.id))

        const products = (selectedPosts ?? []).map((post: any) => ({
          ...post,
          author: Array.isArray(post.author) ? post.author[0] : post.author
        })) || []

        setCurrentProducts(products)
        return `Successfully showing ${products.length} products from ${brandName}`
      } catch (error) {
        console.error('Error fetching brand products:', error)
        return `Error fetching products from ${brandName}`
      } finally {
        setIsLoadingProducts(false)
      }
    },

    searchProducts: async ({ query, limit = 6 }: { query: string, limit?: number }) => {
      console.log(`AI searching for products: ${query}`)
      setIsLoadingProducts(true)

      try {
        const { data, error } = await supabase
          .from('posts')
          .select(`
            *,
            author:profiles!posts_author_id_fkey(
              id, username, display_name, user_type, avatar_url
            )
          `)
          .or(`product_name.ilike.%${query}%,content.ilike.%${query}%`)
          .not('product_name', 'is', null)
          .order('created_at', { ascending: false })
          .limit(limit)

        if (error) throw error

        const products = data?.map(post => ({
          ...post,
          author: Array.isArray(post.author) ? post.author[0] : post.author
        })) || []

        setCurrentProducts(products)
        return `Found ${products.length} products matching "${query}"`
      } catch (error) {
        console.error('Error searching products:', error)
        return `Error searching for "${query}"`
      } finally {
        setIsLoadingProducts(false)
      }
    },

    filterByPriceRange: async ({ minPrice, maxPrice, category, limit = 6 }: { 
      minPrice?: number, maxPrice?: number, category?: string, limit?: number 
    }) => {
      console.log(`AI filtering by price range: $${minPrice}-$${maxPrice}`)
      setIsLoadingProducts(true)

      try {
        let query = supabase
          .from('posts')
          .select(`
            *,
            author:profiles!posts_author_id_fkey(
              id, username, display_name, user_type, avatar_url
            )
          `)
          .not('product_price', 'is', null)

        if (minPrice !== undefined) query = query.gte('product_price', minPrice)
        if (maxPrice !== undefined) query = query.lte('product_price', maxPrice)
        if (category) query = query.eq('category', category)

        const { data, error } = await query
          .order('created_at', { ascending: false })
          .limit(limit)

        if (error) throw error

        const products = data?.map(post => ({
          ...post,
          author: Array.isArray(post.author) ? post.author[0] : post.author
        })) || []

        setCurrentProducts(products)
        return `Found ${products.length} products in price range $${minPrice}-$${maxPrice}`
      } catch (error) {
        console.error('Error filtering by price:', error)
        return `Error filtering by price range`
      } finally {
        setIsLoadingProducts(false)
      }
    },

    clearProducts: () => {
      setCurrentProducts([])
      shownByBrandRef.current.clear()
      return "Product display cleared"
    }
  }

  const conversation = useConversation({
    clientTools,
    onConnect: () => {
      console.log('Connected to Personal Shopping Assistant')
      setIsConnecting(false)
      toast({
        title: "Connected",
        description: "Your personal shopping assistant is ready",
      })
    },
    onDisconnect: () => {
      console.log('Disconnected from Personal Shopping Assistant')
    },
    onMessage: (message) => {
      console.log('Shopping Assistant Message:', message)
    },
    onError: (error) => {
      console.error('Shopping Assistant error:', error)
      setIsConnecting(false)
      toast({
        title: "Connection Error",
        description: "Failed to connect to your assistant. Please try again.",
        variant: "destructive"
      })
    }
  })

  const startConversation = async () => {
    try {
      setIsConnecting(true)
      // Request microphone access first
      await navigator.mediaDevices.getUserMedia({ audio: true })
      
      // Get signed URL from our edge function
      const { data, error } = await supabase.functions.invoke('elevenlabs-signed-url', {
        body: { 
          agentId: 'personal-shopping-assistant' // You'll need to create this agent in ElevenLabs
        }
      })
      
      if (error) {
        throw new Error(`Failed to get signed URL: ${error.message}`)
      }
      
      if (!data.signed_url) {
        throw new Error('No signed URL received')
      }
      
      // Start the conversation with the signed URL
      await conversation.startSession({ 
        signedUrl: data.signed_url 
      })
    } catch (error) {
      console.error('Failed to start conversation:', error)
      setIsConnecting(false)
    }
  }

  const endConversation = async () => {
    try {
      await conversation.endSession()
      onToggleExpand()
    } catch (error) {
      console.error('Failed to end conversation:', error)
      onToggleExpand()
    }
  }

  if (!isExpanded) {
    // Floating orb in the center
    return (
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none">
        <div 
          className="relative pointer-events-auto cursor-pointer group"
          onClick={onToggleExpand}
          data-onboarding="ai-orb"
        >
          {/* Pulsating glow rings */}
          <div className="absolute inset-0 w-20 h-20 rounded-full bg-gradient-to-r from-primary/30 to-accent/30 blur-xl shopping-orb-pulse"></div>
          <div className="absolute inset-0 w-16 h-16 rounded-full bg-gradient-to-r from-primary/20 to-accent/20 blur-lg shopping-orb-pulse" style={{ animationDelay: '0.5s' }}></div>
          
          {/* Light shadow rings */}
          <div className="absolute inset-0 w-24 h-24 rounded-full border border-primary/10 animate-spin opacity-30" style={{ animationDuration: '20s' }}></div>
          <div className="absolute inset-0 w-20 h-20 rounded-full border border-accent/10 animate-spin opacity-20" style={{ animationDuration: '15s', animationDirection: 'reverse' }}></div>
          
          {/* Main orb */}
          <div className="relative w-16 h-16 rounded-full glass-card flex items-center justify-center group-hover:scale-110 transition-all duration-500 shopping-orb-glow">
            <div className="absolute inset-1 rounded-full bg-gradient-to-br from-primary/50 to-accent/50 blur-sm shopping-orb-pulse"></div>
            
            {/* Central icon */}
            <div className="relative z-10 flex items-center justify-center">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center animate-pulse">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
            </div>
            
            {/* Floating icons around the orb */}
            <div className="absolute inset-0 animate-spin" style={{ animationDuration: '10s' }}>
              <ShoppingBag className="absolute -top-1 left-1/2 -translate-x-1/2 w-4 h-4 text-foreground drop-shadow-lg" />
              <Zap className="absolute top-1/2 -right-1 -translate-y-1/2 w-4 h-4 text-foreground drop-shadow-lg" />
            </div>
          </div>
          
          {/* Hover tooltip */}
          <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 bg-background/95 backdrop-blur-xl border border-border rounded-lg px-3 py-1 text-xs text-foreground-muted opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none whitespace-nowrap">
            Personal Shopping AI
          </div>
        </div>
      </div>
    )
  }

  // Expanded assistant view
  return (
    <div 
      className="fixed inset-0 bg-background/98 backdrop-blur-xl z-50 flex items-center justify-center"
      data-onboarding="ai-panel"
    >
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/3 via-background to-accent/3"></div>
      
      {/* Main Container */}
      <div className="relative w-full max-w-lg mx-auto px-6">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse"></div>
            <span className="text-lg font-semibold text-foreground">Personal Shopping AI</span>
          </div>
          <Button 
            variant="ghost" 
            size="icon"
            onClick={conversation.status === 'connected' ? endConversation : onToggleExpand}
            className="hover:bg-primary/10 rounded-full transition-all duration-300"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        <Card className="glass-card p-6 space-y-6">
          {/* Central Voice Interface */}
          <div className="flex flex-col items-center gap-6">
            
            {/* Voice Widget Container */}
            <div className="relative flex items-center justify-center">
              
              {/* Animated background rings when active */}
              {conversation.status === 'connected' && (
                <>
                  <div className="absolute inset-0 w-32 h-32 rounded-full bg-gradient-to-r from-primary/20 to-accent/20 blur-xl animate-pulse"></div>
                  <div className="absolute inset-0 w-28 h-28 rounded-full border border-primary/30 animate-spin" style={{ animationDuration: '20s' }}></div>
                  <div className="absolute inset-0 w-24 h-24 rounded-full border border-accent/20 animate-spin" style={{ animationDuration: '15s', animationDirection: 'reverse' }}></div>
                </>
              )}
              
              {/* Main Voice Interface */}
              <div 
                className={`relative w-20 h-20 rounded-full glass-card flex items-center justify-center group cursor-pointer transition-all duration-500 hover:scale-110 ${
                  conversation.status === 'connected' ? 'glow-primary' : 'hover:glow-primary'
                }`}
                onClick={conversation.status === 'connected' ? endConversation : startConversation}
              >
                <div className="absolute inset-1 rounded-full bg-gradient-to-br from-primary/40 to-accent/40 blur-sm"></div>
                
                {/* Visual Content */}
                <div className="relative z-10 flex items-center justify-center w-full h-full">
                  {conversation.status === 'connected' ? (
                    <div className="flex flex-col items-center">
                      {conversation.isSpeaking ? (
                        <div className="flex items-center justify-center">
                          <Sparkles className="w-6 h-6 text-primary animate-pulse" />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <ShoppingBag className="w-3 h-3 text-accent animate-bounce" />
                          </div>
                        </div>
                      ) : (
                        <Sparkles className="w-6 h-6 text-primary-glow animate-pulse" />
                      )}
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent animate-pulse shadow-lg glow-primary">
                      <div className="w-full h-full rounded-full bg-gradient-to-tr from-white/20 to-transparent flex items-center justify-center">
                        <Sparkles className="w-4 h-4 text-white/90" />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Status Text & Action Button */}
            <div className="text-center space-y-4">
              <div className="space-y-2">
                <h3 className="text-lg font-semibold gradient-text">Your Personal Shopping AI</h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  {conversation.status === 'connected' ? 
                    (conversation.isSpeaking ? 
                      "I'm speaking... Ask me about products!" : 
                      "I'm listening... Ask about products, brands, or recommendations") :
                    (isConnecting ? 
                      "Connecting..." :
                      "Start a voice conversation to discover products and get personalized recommendations")
                  }
                </p>
              </div>
              
              <Button
                onClick={conversation.status === 'connected' ? endConversation : startConversation}
                variant={conversation.status === 'connected' ? "secondary" : "default"}
                disabled={isConnecting}
                className="px-8"
              >
                {conversation.status === 'connected' ? 'End Conversation' : 'Start Shopping'}
              </Button>
            </div>
          </div>

          {/* Live Product Showcase */}
          {(currentProducts.length > 0 || isLoadingProducts) && (
            <div className="space-y-3">
              <div className="text-center">
                <h3 className="text-sm font-medium text-foreground">Recommended Products</h3>
                <p className="text-xs text-muted-foreground">Live suggestions from your assistant</p>
              </div>
              <LiveProductViewer 
                products={currentProducts}
                isLoading={isLoadingProducts}
              />
            </div>
          )}

          {/* Features Section */}
          <div className="grid grid-cols-2 gap-4 text-center">
            <div className="p-3 rounded-lg bg-accent/30">
              <Sparkles className="h-5 w-5 mx-auto mb-2 text-primary" />
              <p className="text-xs font-medium">AI Recommendations</p>
            </div>
            <div className="p-3 rounded-lg bg-accent/30">
              <MessageSquare className="h-5 w-5 mx-auto mb-2 text-primary" />
              <p className="text-xs font-medium">Voice Chat</p>
            </div>
            <div className="p-3 rounded-lg bg-accent/30">
              <ShoppingBag className="h-5 w-5 mx-auto mb-2 text-primary" />
              <p className="text-xs font-medium">Product Search</p>
            </div>
            <div className="p-3 rounded-lg bg-accent/30">
              <Zap className="h-5 w-5 mx-auto mb-2 text-primary" />
              <p className="text-xs font-medium">Live Results</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

export default PersonalShoppingAssistant