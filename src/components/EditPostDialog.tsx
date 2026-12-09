import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { supabase } from '@/integrations/supabase/client'
import { useToast } from '@/hooks/use-toast'

interface EditPostDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  post: {
    id: string
    content: string
    product_name?: string
    product_price?: number
  }
  onPostUpdated?: () => void
}

export function EditPostDialog({ open, onOpenChange, post, onPostUpdated }: EditPostDialogProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [content, setContent] = useState(post.content)
  const [productName, setProductName] = useState(post.product_name || '')
  const [productPrice, setProductPrice] = useState(post.product_price?.toString() || '')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!content.trim()) {
      toast({
        title: "Content required",
        description: "Post content cannot be empty.",
        variant: "destructive"
      })
      return
    }

    setLoading(true)

    try {
      const updateData = {
        content: content.trim(),
        product_name: productName.trim() || null,
        product_price: productPrice ? parseFloat(productPrice) : null,
        updated_at: new Date().toISOString()
      }

      const { error } = await supabase
        .from('posts')
        .update(updateData)
        .eq('id', post.id)

      if (error) throw error

      toast({
        title: "Post updated",
        description: "Your changes have been saved successfully"
      })

      onOpenChange(false)
      onPostUpdated?.()
    } catch (error) {
      console.error('Error updating post:', error)
      toast({
        title: "Error",
        description: "Failed to update post. Please try again.",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Post</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Content</label>
            <Textarea
              placeholder="What's on your mind?"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="min-h-[100px]"
              required
            />
          </div>

          <div className="border-t pt-4">
            <p className="text-sm font-medium mb-2">Product Info (Optional)</p>
            <div className="space-y-2">
              <Input
                placeholder="Product name"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
              />
              <Input
                placeholder="Price (e.g., 29.99)"
                value={productPrice}
                onChange={(e) => setProductPrice(e.target.value)}
                type="number"
                step="0.01"
                min="0"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="flex-1"
            >
              {loading ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
