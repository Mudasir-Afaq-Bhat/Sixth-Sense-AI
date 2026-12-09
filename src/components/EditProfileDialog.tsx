import { useState } from 'react'
import { Camera, User, Globe, FileText, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/integrations/supabase/client'
import AvatarCropDialog from './AvatarCropDialog'
import PasswordChangeDialog from './PasswordChangeDialog'

interface EditProfileDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function EditProfileDialog({ open, onOpenChange }: EditProfileDialogProps) {
  const { profile, refreshProfile } = useAuth()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [cropDialogOpen, setCropDialogOpen] = useState(false)
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null)
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false)
  
  const [formData, setFormData] = useState({
    display_name: profile?.display_name || '',
    username: profile?.username || '',
    bio: profile?.bio || '',
    website: profile?.website || '',
    avatar_url: profile?.avatar_url || ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!profile) return

    setLoading(true)
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: formData.display_name,
          username: formData.username,
          bio: formData.bio || null,
          website: formData.website || null,
          avatar_url: formData.avatar_url || null
        })
        .eq('user_id', profile.user_id)

      if (error) throw error

      await refreshProfile()
      toast({
        title: "Profile updated",
        description: "Your profile has been successfully updated."
      })
      onOpenChange(false)
    } catch (error) {
      console.error('Error updating profile:', error)
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Check if it's an image
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file.",
        variant: "destructive"
      })
      return
    }

    setSelectedImageFile(file)
    setCropDialogOpen(true)
    
    // Reset the input so the same file can be selected again
    e.target.value = ''
  }

  const handleCroppedImage = async (croppedBlob: Blob) => {
    if (!profile) return

    setLoading(true)
    try {
      const fileName = `${profile.user_id}.png`
      const filePath = `avatars/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('posts-media')
        .upload(filePath, croppedBlob, { upsert: true })

      if (uploadError) throw uploadError

      const { data } = supabase.storage
        .from('posts-media')
        .getPublicUrl(filePath)

      // Add cache-busting timestamp to force browser to reload the image
      const newAvatarUrl = `${data.publicUrl}?t=${Date.now()}`

      // Update the profile in the database immediately
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: newAvatarUrl })
        .eq('user_id', profile.user_id)

      if (updateError) throw updateError

      // Update form data
      setFormData(prev => ({ ...prev, avatar_url: newAvatarUrl }))
      
      // Refresh the profile to get the updated avatar
      await refreshProfile()
      
      toast({
        title: "Avatar updated",
        description: "Your profile picture has been uploaded and saved successfully."
      })
    } catch (error) {
      console.error('Error uploading cropped image:', error)
      toast({
        title: "Upload failed",
        description: "Failed to upload avatar. Please try again.",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  if (!profile) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Profile</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Avatar Section */}
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={formData.avatar_url} />
              <AvatarFallback className="text-xl">
                {formData.display_name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <Label className="text-sm font-medium">
                Profile Picture
              </Label>
              <div className="flex gap-2 mt-1">
                <Button 
                  type="button" 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => document.getElementById('avatar-upload')?.click()}
                  disabled={loading}
                >
                  <Camera className="h-4 w-4 mr-2" />
                  Upload Photo
                </Button>
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
            </div>
          </div>

          {/* Display Name */}
          <div className="space-y-2">
            <Label htmlFor="display_name" className="text-sm font-medium flex items-center gap-2">
              <User className="h-4 w-4" />
              Display Name
            </Label>
            <Input
              id="display_name"
              placeholder="Enter your display name"
              value={formData.display_name}
              onChange={(e) => handleChange('display_name', e.target.value)}
              required
            />
          </div>

          {/* Username */}
          <div className="space-y-2">
            <Label htmlFor="username" className="text-sm font-medium">
              Username
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">@</span>
              <Input
                id="username"
                placeholder="username"
                className="pl-8"
                value={formData.username}
                onChange={(e) => handleChange('username', e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                required
              />
            </div>
          </div>

          {/* Bio */}
          <div className="space-y-2">
            <Label htmlFor="bio" className="text-sm font-medium flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Bio
            </Label>
            <Textarea
              id="bio"
              placeholder="Tell us about yourself and your sixth sense experiences..."
              value={formData.bio}
              onChange={(e) => handleChange('bio', e.target.value)}
              className="min-h-[80px] resize-none"
              maxLength={160}
            />
            <p className="text-xs text-muted-foreground text-right">
              {formData.bio.length}/160
            </p>
          </div>

          {/* Website */}
          <div className="space-y-2">
            <Label htmlFor="website" className="text-sm font-medium flex items-center gap-2">
              <Globe className="h-4 w-4" />
              Website
            </Label>
            <Input
              id="website"
              type="url"
              placeholder="https://your-website.com"
              value={formData.website}
              onChange={(e) => handleChange('website', e.target.value)}
            />
          </div>

          {/* Password Change Section */}
          <div className="space-y-2 pt-4 border-t">
            <Label className="text-sm font-medium flex items-center gap-2">
              <Lock className="h-4 w-4" />
              Change Password
            </Label>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPasswordDialogOpen(true)}
              className="w-full"
            >
              Change Password
            </Button>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>

      <AvatarCropDialog
        open={cropDialogOpen}
        onOpenChange={setCropDialogOpen}
        imageFile={selectedImageFile}
        onCrop={handleCroppedImage}
      />

      <PasswordChangeDialog
        open={passwordDialogOpen}
        onOpenChange={setPasswordDialogOpen}
      />
    </Dialog>
  )
}