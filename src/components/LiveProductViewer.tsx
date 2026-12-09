import React from 'react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ShoppingBag, Loader2 } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'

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
  author?: {
    id: string
    username: string
    display_name: string
    user_type: 'customer' | 'brand'
    avatar_url?: string
  }
}

interface LiveProductViewerProps {
  products: Product[]
  isLoading?: boolean
}

export const LiveProductViewer: React.FC<LiveProductViewerProps> = ({ 
  products, 
  isLoading = false 
}) => {
  if (isLoading) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Finding products...
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-3 space-y-2">
              <Skeleton className="w-full h-24 rounded-lg" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (products.length === 0) {
    return (
      <div className="text-center py-8">
        <ShoppingBag className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">No products to show</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 max-h-64 overflow-y-auto">
        {products.map((product) => (
          <Card 
            key={product.id} 
            className="p-3 hover:shadow-lg transition-shadow cursor-pointer group animate-fade-in"
          >
            {/* Product Image */}
            {product.image_url && (
              <div className="relative mb-2 rounded-lg overflow-hidden">
                <img 
                  src={product.image_url} 
                  alt={product.product_name || 'Product'}
                  className="w-full h-20 object-cover group-hover:scale-105 transition-transform"
                />
                <Badge 
                  variant="secondary" 
                  className="absolute top-1 right-1 text-xs"
                >
                  {product.category}
                </Badge>
              </div>
            )}

            {/* Product Info */}
            <div className="space-y-1">
              {product.product_name && (
                <h4 className="font-medium text-sm line-clamp-1">
                  {product.product_name}
                </h4>
              )}
              
              {product.product_price && (
                <p className="text-primary font-bold text-sm">
                  ${product.product_price.toFixed(2)}
                </p>
              )}

              {/* Brand Info */}
              {product.author && (
                <div className="flex items-center gap-1 pt-1">
                  <Avatar className="h-4 w-4">
                    <AvatarImage src={product.author.avatar_url} />
                    <AvatarFallback className="text-xs">
                      {product.author.display_name?.charAt(0).toUpperCase() || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-xs text-muted-foreground truncate">
                    {product.author.display_name}
                  </span>
                  {product.author.user_type === 'brand' && (
                    <Badge variant="outline" className="text-xs px-1 py-0">
                      brand
                    </Badge>
                  )}
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>

      {products.length > 4 && (
        <div className="text-center">
          <p className="text-xs text-muted-foreground">
            Showing {Math.min(4, products.length)} of {products.length} products
          </p>
        </div>
      )}
    </div>
  )
}