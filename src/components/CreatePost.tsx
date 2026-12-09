import { useState, useRef } from 'react'
import { Plus, Image, Video, X, Camera, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/use-toast'

interface CreatePostProps {
  onPostCreated?: () => void
}

export default function CreatePost({ onPostCreated }: CreatePostProps) {
  const { profile } = useAuth()
  const { toast } = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [aiTagging, setAiTagging] = useState(false)
  const [loadingStep, setLoadingStep] = useState('')
  const [content, setContent] = useState('')
  const [category, setCategory] = useState<'streetwear' | 'beauty' | 'accessories' | 'casual' | 'discovery'>('discovery')
  const [productName, setProductName] = useState('')
  const [productPrice, setProductPrice] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [mediaPreview, setMediaPreview] = useState<string>('')
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image')

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file type
    const isImage = file.type.startsWith('image/')
    const isVideo = file.type.startsWith('video/')
    
    if (!isImage && !isVideo) {
      toast({
        title: "Invalid file type",
        description: "Please select an image or video file.",
        variant: "destructive"
      })
      return
    }

    // Update media type based on file
    setMediaType(isImage ? 'image' : 'video')
    setSelectedFile(file)
    
    // Create preview URL
    const previewUrl = URL.createObjectURL(file)
    setMediaPreview(previewUrl)
  }

  const handleMediaUpload = () => {
    if (fileInputRef.current) {
      fileInputRef.current.accept = mediaType === 'image' ? 'image/*' : 'video/*'
      fileInputRef.current.click()
    }
  }

  const handleCameraCapture = () => {
    if (fileInputRef.current) {
      fileInputRef.current.accept = mediaType === 'image' ? 'image/*' : 'video/*'
      fileInputRef.current.capture = 'environment'
      fileInputRef.current.click()
    }
  }

  const removeMedia = () => {
    setSelectedFile(null)
    setMediaPreview('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const uploadFileToStorage = async (file: File): Promise<string> => {
    const fileExt = file.name.split('.').pop()
    const fileName = `${Date.now()}.${fileExt}`
    const filePath = `${profile?.user_id}/${fileName}`

    const { error: uploadError } = await supabase.storage
      .from('posts-media')
      .upload(filePath, file)

    if (uploadError) throw uploadError

    const { data } = supabase.storage
      .from('posts-media')
      .getPublicUrl(filePath)

    return data.publicUrl
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!profile) {
      toast({
        title: "Please sign in",
        description: "You need to be signed in to create posts.",
        variant: "destructive"
      })
      return
    }

    if (!content.trim() || !category) {
      toast({
        title: "Missing required fields",
        description: "Please fill in content and category.",
        variant: "destructive"
      })
      return
    }

    setLoading(true)
    setLoadingStep('Checking content safety...')

    try {
      let mediaUrl = ''
      let moderationStatus = 'approved'
      let moderationReason = null
      
      // Check text content for profanity
      console.log('Checking text for profanity:', content.trim())
      const { data: hasProfanity, error: profanityError } = await supabase
        .rpc('check_profanity', { content_text: content.trim() })

      console.log('Profanity check result:', { hasProfanity, profanityError })

      if (profanityError) {
        console.error('Profanity check failed:', profanityError)
        // Flag for review if check fails - safer than auto-approving
        moderationStatus = 'pending_review'
        moderationReason = 'Unable to verify content safety'
      } else if (hasProfanity) {
        moderationStatus = 'pending_review'
        moderationReason = 'Content contains inappropriate language'
        toast({
          title: "Post flagged for review",
          description: "Your post contains language that requires admin review",
        })
      } else {
        console.log('Content passed profanity check')
      }
      
      // Upload and moderate file if selected
      if (selectedFile) {
        setUploading(true)
        setLoadingStep('Uploading and moderating media...')
        
        // Convert file to base64 for AI moderation
        const reader = new FileReader()
        const base64Promise = new Promise<string>((resolve) => {
          reader.onloadend = () => resolve(reader.result as string)
          reader.readAsDataURL(selectedFile)
        })
        const base64Data = await base64Promise

        // Check content with AI moderation
        toast({
          title: "Checking content...",
          description: "AI is analyzing your image for safety",
        })

        const { data: moderationResult, error: moderationError } = await supabase.functions.invoke(
          'moderate-content',
          { body: { imageBase64: base64Data } }
        )

        if (moderationError) {
          console.error('Moderation check failed:', moderationError)
          // Continue with post but flag for review
          moderationStatus = 'pending_review'
          moderationReason = 'Unable to verify content safety'
        } else if (!moderationResult.safe) {
          setLoading(false)
          setUploading(false)
          toast({
            title: "Content Blocked",
            description: moderationResult.reason || "This content violates our community guidelines",
            variant: "destructive",
          })
          return
        } else if (moderationResult.flagForReview) {
          moderationStatus = 'pending_review'
          moderationReason = moderationResult.reason || 'Flagged by AI for admin review'
          toast({
            title: "Post will be reviewed",
            description: "Your post has been flagged for admin review and will be visible once approved",
          })
        }
        
        mediaUrl = await uploadFileToStorage(selectedFile)
        setUploading(false)
      }

      setLoadingStep('Creating post...')

      const postData = {
        content: content.trim(),
        category,
        author_id: profile.id,
        position_x: 0,
        position_y: 0,
        moderation_status: moderationStatus,
        moderation_reason: moderationReason,
        moderated_at: moderationStatus !== 'approved' ? new Date().toISOString() : null,
        ...(productName && { product_name: productName }),
        ...(productPrice && { product_price: parseFloat(productPrice) }),
        ...(mediaUrl && mediaType === 'image' && { image_url: mediaUrl }),
        ...(mediaUrl && mediaType === 'video' && { video_url: mediaUrl })
      }

      const { data: newPost, error } = await supabase
        .from('posts')
        .insert(postData)
        .select('id')
        .single()

      if (error) throw error

      // Trigger AI tagging in the background
      if (newPost?.id) {
        setAiTagging(true)
        setLoadingStep('AI is generating tags...')
        
        // Invoke the function and wait briefly to show the tagging status
        supabase.functions.invoke('ai-tag-post', {
          body: { postId: newPost.id }
        }).then(() => {
          setAiTagging(false)
        }).catch(err => {
          console.error('Error triggering AI tagging:', err)
          setAiTagging(false)
        })
      }

      toast({
        title: "Post created successfully!",
        description: aiTagging ? "AI is generating tags for your post..." : "Your post has been shared with the community"
      })

      // Reset form
      setContent('')
      setCategory('discovery')
      setProductName('')
      setProductPrice('')
      setSelectedFile(null)
      setMediaPreview('')
      setOpen(false)
      
      // Notify parent component
      onPostCreated?.()

    } catch (error) {
      console.error('Error creating post:', error)
      toast({
        title: "Error creating post",
        description: "Please try again later.",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
      setUploading(false)
      setLoadingStep('')
      // Keep aiTagging state until it completes naturally
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="fixed bottom-6 right-6 rounded-full w-14 h-14 shadow-lg hover:shadow-xl transition-shadow z-50">
          <Plus className="h-6 w-6" />
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-md mx-auto">
        <DialogHeader>
          <DialogTitle>Create New Post</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Textarea
              placeholder="What's on your mind?"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="min-h-[100px]"
              required
            />
          </div>

          <div>
            <Select value={category} onValueChange={(value: 'streetwear' | 'beauty' | 'accessories' | 'casual' | 'discovery') => setCategory(value)} required>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="discovery">🔍 Discovery</SelectItem>
                <SelectItem value="streetwear">👕 Streetwear</SelectItem>
                <SelectItem value="beauty">💄 Beauty</SelectItem>
                <SelectItem value="accessories">👜 Accessories</SelectItem>
                <SelectItem value="casual">👟 Casual</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              variant={mediaType === 'image' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setMediaType('image')}
            >
              <Image className="h-4 w-4 mr-1" />
              Image
            </Button>
            <Button
              type="button"
              variant={mediaType === 'video' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setMediaType('video')}
            >
              <Video className="h-4 w-4 mr-1" />
              Video
            </Button>
          </div>

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileSelect}
            className="hidden"
            accept={mediaType === 'image' ? 'image/*' : 'video/*'}
          />

          {/* Media upload section */}
          <div className="space-y-3">
            {!selectedFile ? (
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCameraCapture}
                  className="flex-1"
                >
                  <Camera className="h-4 w-4 mr-1" />
                  Camera
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleMediaUpload}
                  className="flex-1"
                >
                  <Upload className="h-4 w-4 mr-1" />
                  Gallery
                </Button>
              </div>
            ) : (
              <div className="relative">
                <div className="border rounded-lg p-2 bg-muted">
                  {mediaType === 'image' ? (
                    <img
                      src={mediaPreview}
                      alt="Preview"
                      className="w-full h-32 object-cover rounded"
                    />
                  ) : (
                    <video
                      src={mediaPreview}
                      className="w-full h-32 object-cover rounded"
                      controls
                    />
                  )}
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={removeMedia}
                    className="absolute top-1 right-1 w-6 h-6 p-0"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {selectedFile.name}
                </p>
              </div>
            )}
          </div>

          <div className="border-t pt-4">
            <p className="text-sm font-medium mb-2">Product Info (Optional)</p>
            <div className="space-y-2">
              <Input
                id="product-name"
                name="product-name"
                placeholder="Product name"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
              />
              <Input
                id="product-price"
                name="product-price"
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
              onClick={() => setOpen(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading || uploading || aiTagging}
              className="flex-1"
            >
              {loadingStep || (loading ? 'Creating...' : 'Create Post')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}