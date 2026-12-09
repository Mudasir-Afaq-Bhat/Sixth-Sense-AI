import { useState } from 'react'
import { User, Settings, LogOut, Edit3, Shield, BarChart3, BookOpen, AlertCircle, MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useAuth } from '@/hooks/useAuth'
import { useAdmin } from '@/hooks/useAdmin'
import { useNavigate } from 'react-router-dom'
import EditProfileDialog from './EditProfileDialog'
import SettingsDialog from './SettingsDialog'
import Logo from './ui/Logo'

interface AccountSheetProps {
  onViewProfile: () => void
}

export default function AccountSheet({ onViewProfile }: AccountSheetProps) {
  const { profile, signOut } = useAuth()
  const { isAdmin } = useAdmin()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [editProfileOpen, setEditProfileOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const handleViewProfile = () => {
    setOpen(false)
    onViewProfile()
  }

  const handleEditProfile = () => {
    setOpen(false)
    setEditProfileOpen(true)
  }

  const handleSettings = () => {
    setOpen(false)
    setSettingsOpen(true)
  }

  const handleBrandDashboard = () => {
    setOpen(false)
    navigate('/brand-dashboard')
  }

  const handleAdmin = () => {
    setOpen(false)
    navigate('/admin')
  }

  const handleSignOut = async () => {
    setOpen(false)
    await signOut()
  }

  const handleFAQ = () => {
    setOpen(false)
    navigate('/faq')
  }

  const handleSupportChat = () => {
    setOpen(false)
    navigate('/support-chat')
  }

  const handleFeedback = () => {
    setOpen(false)
    navigate('/feedback')
  }

  if (!profile) return null

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <Avatar className="h-6 w-6">
            <AvatarImage src={profile.avatar_url} />
            <AvatarFallback className="text-xs">
              {profile.display_name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <span className="hidden sm:inline">{profile.display_name}</span>
        </Button>
      </SheetTrigger>
      
      <SheetContent className="w-80">
        <SheetHeader className="flex flex-row items-center gap-3 pb-4">
          <Logo size="sm" />
          <SheetTitle>Sixth Sense Account</SheetTitle>
        </SheetHeader>

        <ScrollArea className="h-[calc(100vh-120px)]">
          <div className="mt-6 space-y-6 pr-4 pb-8">
          {/* Profile Section */}
          <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/50">
            <Avatar className="h-16 w-16">
              <AvatarImage src={profile.avatar_url} />
              <AvatarFallback className="text-xl">
                {profile.display_name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold truncate">{profile.display_name}</h3>
                <Badge variant={profile.user_type === 'brand' ? 'default' : 'secondary'} className="text-xs">
                  {profile.user_type}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">@{profile.username}</p>
              {profile.bio && (
                <p className="text-sm mt-2 line-clamp-2">{profile.bio}</p>
              )}
            </div>
          </div>

          <Separator />

          {/* Menu Items */}
          <div className="space-y-2">
            <Button
              variant="ghost"
              className="w-full justify-start gap-3"
              onClick={handleViewProfile}
            >
              <User className="h-4 w-4" />
              View Profile
            </Button>

            <Button
              variant="ghost"
              className="w-full justify-start gap-3"
              onClick={handleEditProfile}
            >
              <Edit3 className="h-4 w-4" />
              Edit Profile
            </Button>

            <Button
              variant="ghost"
              className="w-full justify-start gap-3"
              onClick={handleSettings}
            >
              <Settings className="h-4 w-4" />
              Settings
            </Button>
          </div>

          <Separator />

          {/* Help & Support */}
          <div className="space-y-2">
            <Button
              variant="ghost"
              className="w-full justify-start gap-3"
              onClick={handleFAQ}
            >
              <BookOpen className="h-4 w-4" />
              FAQ
            </Button>

            <Button
              variant="ghost"
              className="w-full justify-start gap-3"
              onClick={handleSupportChat}
            >
              <AlertCircle className="h-4 w-4" />
              Support Chat
            </Button>

            <Button
              variant="ghost"
              className="w-full justify-start gap-3"
              onClick={handleFeedback}
            >
              <MessageCircle className="h-4 w-4" />
              Send Feedback
            </Button>
          </div>

          <Separator />

          {/* Dashboard Links */}
          <div className="space-y-2">
            {profile.user_type === 'brand' && (
              <Button
                variant="ghost"
                className="w-full justify-start gap-3 text-primary"
                onClick={handleBrandDashboard}
              >
                <BarChart3 className="h-4 w-4" />
                Brand Dashboard
              </Button>
            )}

            {isAdmin && (
              <Button
                variant="ghost"
                className="w-full justify-start gap-3 text-primary"
                onClick={handleAdmin}
              >
                <Shield className="h-4 w-4" />
                Admin Dashboard
              </Button>
            )}
          </div>

          {(profile.user_type === 'brand' || isAdmin) && <Separator />}

          {/* Sign Out */}
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-red-600 hover:text-red-700 hover:bg-red-50"
            onClick={handleSignOut}
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
          </div>
        </ScrollArea>
      </SheetContent>

      {/* Edit Profile Dialog */}
      <EditProfileDialog 
        open={editProfileOpen} 
        onOpenChange={setEditProfileOpen} 
      />

      {/* Settings Dialog */}
      <SettingsDialog 
        open={settingsOpen} 
        onOpenChange={setSettingsOpen} 
      />
    </Sheet>
  )
}