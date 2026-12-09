import { useState, useEffect } from 'react'
import { useTheme } from 'next-themes'
import { Monitor, Moon, Sun, Bell, Shield, Eye, Zap, Palette, Volume2, Smartphone, Ban, VolumeX, X } from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/use-toast'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Slider } from '@/components/ui/slider'

interface SettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface BlockedUser {
  id: string
  blocked_id: string
  profiles: {
    username: string
    display_name: string
    avatar_url?: string
  }
}

interface MutedUser {
  id: string
  muted_id: string
  profiles: {
    username: string
    display_name: string
    avatar_url?: string
  }
}

export default function SettingsDialog({ open, onOpenChange }: SettingsDialogProps) {
  const { theme, setTheme } = useTheme()
  const { profile } = useAuth()
  const { toast } = useToast()
  const [mounted, setMounted] = useState(false)
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([])
  const [mutedUsers, setMutedUsers] = useState<MutedUser[]>([])
  const [loading, setLoading] = useState(false)
  
  // Sixth Sense specific settings
  const [settings, setSettings] = useState({
    notifications: true,
    vibrationFeedback: true,
    intuitionMode: true,
    psychicRadius: [50],
    visualEffects: true,
    soundEffects: true,
    privacyMode: false,
    autoDetection: true
  })

  useEffect(() => {
    setMounted(true)
    if (open && profile) {
      loadBlockedAndMutedUsers()
    }
  }, [open, profile])

  const loadBlockedAndMutedUsers = async () => {
    if (!profile) return
    setLoading(true)

    const { data: blocked } = await supabase
      .from('blocked_users')
      .select('id, blocked_id, profiles!blocked_users_blocked_id_fkey(username, display_name, avatar_url)')
      .eq('blocker_id', profile.id)

    const { data: muted } = await supabase
      .from('muted_users')
      .select('id, muted_id, profiles!muted_users_muted_id_fkey(username, display_name, avatar_url)')
      .eq('muter_id', profile.id)

    setBlockedUsers(blocked as any || [])
    setMutedUsers(muted as any || [])
    setLoading(false)
  }

  const handleUnblock = async (blockId: string) => {
    const { error } = await supabase
      .from('blocked_users')
      .delete()
      .eq('id', blockId)

    if (!error) {
      setBlockedUsers(prev => prev.filter(b => b.id !== blockId))
      toast({ title: "User unblocked" })
    } else {
      toast({ title: "Error", description: "Failed to unblock user", variant: "destructive" })
    }
  }

  const handleUnmute = async (muteId: string) => {
    const { error } = await supabase
      .from('muted_users')
      .delete()
      .eq('id', muteId)

    if (!error) {
      setMutedUsers(prev => prev.filter(m => m.id !== muteId))
      toast({ title: "User unmuted" })
    } else {
      toast({ title: "Error", description: "Failed to unmute user", variant: "destructive" })
    }
  }

  if (!mounted) return null

  const handleSettingChange = (key: string, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }))
  }

  const themeOptions = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor }
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Theme Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Palette className="h-4 w-4" />
                Appearance
              </CardTitle>
              <CardDescription>
                Choose your preferred theme for the sixth sense experience
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup value={theme} onValueChange={setTheme}>
                <div className="grid grid-cols-3 gap-4">
                  {themeOptions.map((option) => (
                    <div key={option.value} className="flex items-center space-x-2">
                      <RadioGroupItem value={option.value} id={option.value} />
                      <Label 
                        htmlFor={option.value} 
                        className="flex items-center gap-2 cursor-pointer flex-1"
                      >
                        <option.icon className="h-4 w-4" />
                        {option.label}
                      </Label>
                    </div>
                  ))}
                </div>
              </RadioGroup>
            </CardContent>
          </Card>

          {/* Onboarding Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Zap className="h-4 w-4" />
                Onboarding
              </CardTitle>
              <CardDescription>
                Replay the guided tour to rediscover all features
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                className="w-full"
                onClick={async () => {
                  if (profile?.id) {
                    const { error } = await supabase
                      .from('profiles')
                      .update({
                        onboarding_completed: false,
                        onboarding_skipped: false,
                        onboarding_current_step: 0,
                        onboarding_ai_interactions: 0,
                      })
                      .eq('id', profile.id)

                    if (!error) {
                      toast({
                        title: "Onboarding restarted",
                        description: "Refresh the page to start the tour again",
                      })
                      setTimeout(() => window.location.reload(), 1500)
                    }
                  }
                }}
              >
                Replay Tour
              </Button>
            </CardContent>
          </Card>

          {/* Sixth Sense Features */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Eye className="h-4 w-4" />
                Sixth Sense Features
              </CardTitle>
              <CardDescription>
                Configure your extrasensory perception settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-sm font-medium">Intuition Mode</Label>
                  <p className="text-xs text-muted-foreground">
                    Enhanced content discovery based on your energy
                  </p>
                </div>
                <Switch
                  checked={settings.intuitionMode}
                  onCheckedChange={(checked) => handleSettingChange('intuitionMode', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-sm font-medium">Auto Detection</Label>
                  <p className="text-xs text-muted-foreground">
                    Automatically detect vibes and connections
                  </p>
                </div>
                <Switch
                  checked={settings.autoDetection}
                  onCheckedChange={(checked) => handleSettingChange('autoDetection', checked)}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">Psychic Radius</Label>
                <p className="text-xs text-muted-foreground">
                  How far your sixth sense reaches (meters)
                </p>
                <Slider
                  value={settings.psychicRadius}
                  onValueChange={(value) => handleSettingChange('psychicRadius', value)}
                  max={200}
                  min={10}
                  step={10}
                  className="mt-2"
                />
                <p className="text-xs text-muted-foreground text-right">
                  {settings.psychicRadius[0]}m
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Notifications & Feedback */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Bell className="h-4 w-4" />
                Notifications & Feedback
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-sm font-medium">Push Notifications</Label>
                  <p className="text-xs text-muted-foreground">
                    Get notified about vibes and connections
                  </p>
                </div>
                <Switch
                  checked={settings.notifications}
                  onCheckedChange={(checked) => handleSettingChange('notifications', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-sm font-medium flex items-center gap-2">
                    <Smartphone className="h-3 w-3" />
                    Vibration Feedback
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Feel the vibes through haptic feedback
                  </p>
                </div>
                <Switch
                  checked={settings.vibrationFeedback}
                  onCheckedChange={(checked) => handleSettingChange('vibrationFeedback', checked)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Experience Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Zap className="h-4 w-4" />
                Experience
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-sm font-medium">Visual Effects</Label>
                  <p className="text-xs text-muted-foreground">
                    Aura animations and energy visualizations
                  </p>
                </div>
                <Switch
                  checked={settings.visualEffects}
                  onCheckedChange={(checked) => handleSettingChange('visualEffects', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-sm font-medium flex items-center gap-2">
                    <Volume2 className="h-3 w-3" />
                    Sound Effects
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Ambient sounds and energy audio cues
                  </p>
                </div>
                <Switch
                  checked={settings.soundEffects}
                  onCheckedChange={(checked) => handleSettingChange('soundEffects', checked)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Privacy & Security */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Shield className="h-4 w-4" />
                Privacy & Security
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-sm font-medium">Privacy Mode</Label>
                  <p className="text-xs text-muted-foreground">
                    Hide your energy signature from others
                  </p>
                </div>
                <Switch
                  checked={settings.privacyMode}
                  onCheckedChange={(checked) => handleSettingChange('privacyMode', checked)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Blocked & Muted Users */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Ban className="h-4 w-4" />
                Blocked & Muted Users
              </CardTitle>
              <CardDescription>
                Manage users you've blocked or muted
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Blocked Users */}
              <div className="space-y-3">
                <Label className="text-sm font-medium flex items-center gap-2">
                  <Ban className="h-3 w-3" />
                  Blocked Users ({blockedUsers.length})
                </Label>
                {loading ? (
                  <p className="text-xs text-muted-foreground">Loading...</p>
                ) : blockedUsers.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No blocked users</p>
                ) : (
                  <div className="space-y-2">
                    {blockedUsers.map((blocked) => (
                      <div key={blocked.id} className="flex items-center justify-between p-2 rounded-lg bg-muted">
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={blocked.profiles?.avatar_url} />
                            <AvatarFallback className="text-xs">
                              {blocked.profiles?.display_name?.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium">{blocked.profiles?.display_name}</p>
                            <p className="text-xs text-muted-foreground">@{blocked.profiles?.username}</p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleUnblock(blocked.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Separator />

              {/* Muted Users */}
              <div className="space-y-3">
                <Label className="text-sm font-medium flex items-center gap-2">
                  <VolumeX className="h-3 w-3" />
                  Muted Users ({mutedUsers.length})
                </Label>
                {loading ? (
                  <p className="text-xs text-muted-foreground">Loading...</p>
                ) : mutedUsers.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No muted users</p>
                ) : (
                  <div className="space-y-2">
                    {mutedUsers.map((muted) => (
                      <div key={muted.id} className="flex items-center justify-between p-2 rounded-lg bg-muted">
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={muted.profiles?.avatar_url} />
                            <AvatarFallback className="text-xs">
                              {muted.profiles?.display_name?.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium">{muted.profiles?.display_name}</p>
                            <p className="text-xs text-muted-foreground">@{muted.profiles?.username}</p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleUnmute(muted.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  )
}