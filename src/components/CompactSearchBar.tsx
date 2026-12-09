import { useState } from 'react'
import { Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { supabase } from '@/integrations/supabase/client'

interface Profile {
  id: string
  username: string
  display_name: string
  user_type: 'customer' | 'brand'
  bio?: string
  avatar_url?: string
}

interface CompactSearchBarProps {
  onProfileSelect: (profile: Profile) => void
}

export default function CompactSearchBar({ onProfileSelect }: CompactSearchBarProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Profile[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [showDialog, setShowDialog] = useState(false)

  const searchProfiles = async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([])
      return
    }

    setIsSearching(true)
    
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .or(`username.ilike.%${searchQuery}%,display_name.ilike.%${searchQuery}%`)
      .limit(10)

    if (data && !error) {
      setResults(data)
    }
    
    setIsSearching(false)
  }

  const handleInputChange = (value: string) => {
    setQuery(value)
    searchProfiles(value)
  }

  const handleProfileClick = (profile: Profile) => {
    setQuery('')
    setResults([])
    setShowDialog(false)
    // Dispatch event for onboarding when a brand profile is selected
    if (profile.user_type === 'brand') {
      window.dispatchEvent(new Event('onboarding:brand-selected'))
    }
    onProfileSelect(profile)
  }

  const clearSearch = () => {
    setQuery('')
    setResults([])
  }

  const openSearch = () => {
    console.log('Search dialog opened')
    setShowDialog(true)
    window.dispatchEvent(new Event('onboarding:search-open'))
  }

  return (
    <>
      {/* Compact search icon */}
      <Button
        variant="ghost"
        size="icon"
        onClick={openSearch}
        className="h-8 w-8"
        data-onboarding="search-bar"
      >
        <Search className="h-4 w-4" />
      </Button>

      {/* Search dialog popup */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-md" aria-describedby="search-description" aria-labelledby="search-title">
          <DialogTitle className="sr-only" id="search-title">Search Users and Brands</DialogTitle>
          <DialogDescription className="sr-only" id="search-description">
            Search for people and brands by name or username
          </DialogDescription>
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => handleInputChange(e.target.value)}
                placeholder="Search people & brands..."
                className="pl-10 pr-10"
                autoFocus
                data-onboarding="search-input"
              />
              {query && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearSearch}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>

            {/* Search results */}
            <div className="max-h-80 overflow-y-auto">
              {isSearching ? (
                <div className="p-4 text-center text-muted-foreground">
                  Searching...
                </div>
              ) : query && results.length === 0 ? (
                <div className="p-4 text-center text-muted-foreground">
                  No results found
                </div>
              ) : results.length > 0 ? (
                <div className="space-y-1">
                  {results.map((profile) => (
                    <div
                      key={profile.id}
                      onClick={() => handleProfileClick(profile)}
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent cursor-pointer transition-colors"
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={profile.avatar_url} />
                        <AvatarFallback>
                          {profile.display_name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium truncate">{profile.display_name}</p>
                          <Badge variant={profile.user_type === 'brand' ? 'default' : 'secondary'} className="text-xs">
                            {profile.user_type}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground truncate">@{profile.username}</p>
                        {profile.bio && (
                          <p className="text-xs text-muted-foreground truncate">{profile.bio}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 text-center text-muted-foreground">
                  Start typing to search for people and brands
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}