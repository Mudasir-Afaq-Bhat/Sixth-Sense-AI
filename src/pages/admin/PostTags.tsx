import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Tag, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

interface PostTag {
  id: string
  post_id: string
  tag: string
  confidence: number
  tag_type: string
  created_at: string
  post: {
    id: string
    content: string
    image_url?: string
    author: {
      username: string
      display_name: string
      avatar_url?: string
    }
  }
}

export default function PostTags() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [tags, setTags] = useState<PostTag[]>([])
  const [search, setSearch] = useState('')
  const [tagFilter, setTagFilter] = useState<string>('all')

  useEffect(() => {
    loadTags()
  }, [])

  const loadTags = async () => {
    try {
      // First get the tags
      const { data: tagsData, error: tagsError } = await supabase
        .from('post_tags')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200)

      if (tagsError) throw tagsError

      // Get unique post IDs
      const postIds = [...new Set(tagsData?.map(t => t.post_id) || [])]

      // Get posts with author info
      const { data: postsData, error: postsError } = await supabase
        .from('posts')
        .select(`
          id,
          content,
          image_url,
          author_id,
          profiles!posts_author_id_fkey (
            username,
            display_name,
            avatar_url
          )
        `)
        .in('id', postIds)

      if (postsError) throw postsError

      // Create a map of post data
      const postsMap = new Map(
        postsData?.map(post => [
          post.id,
          {
            id: post.id,
            content: post.content,
            image_url: post.image_url,
            author: {
              username: (post.profiles as any)?.username || 'unknown',
              display_name: (post.profiles as any)?.display_name || 'Unknown User',
              avatar_url: (post.profiles as any)?.avatar_url
            }
          }
        ]) || []
      )

      // Transform tags to include post data
      const transformedTags = (tagsData || []).map(tag => ({
        ...tag,
        post: postsMap.get(tag.post_id) || {
          id: tag.post_id,
          content: 'Post not found',
          author: {
            username: 'unknown',
            display_name: 'Unknown User'
          }
        }
      }))

      setTags(transformedTags)
    } catch (error) {
      console.error('Error loading tags:', error)
      toast.error('Failed to load tags')
    } finally {
      setLoading(false)
    }
  }

  // Get unique tag types for filtering
  const tagTypes = Array.from(new Set(tags.map(t => t.tag_type)))

  const filteredTags = tags.filter(tag => {
    const matchesSearch = tag.tag.toLowerCase().includes(search.toLowerCase()) ||
                         tag.post.content.toLowerCase().includes(search.toLowerCase())
    const matchesType = tagFilter === 'all' || tag.tag_type === tagFilter
    return matchesSearch && matchesType
  })

  // Group tags by post
  const tagsByPost = filteredTags.reduce((acc, tag) => {
    if (!acc[tag.post_id]) {
      acc[tag.post_id] = {
        post: tag.post,
        tags: []
      }
    }
    acc[tag.post_id].tags.push(tag)
    return acc
  }, {} as Record<string, { post: PostTag['post'], tags: PostTag[] }>)

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'bg-green-500/20 text-green-300 border-green-500/50'
    if (confidence >= 0.6) return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/50'
    return 'bg-red-500/20 text-red-300 border-red-500/50'
  }

  const getTagTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      product: 'bg-blue-500/20 text-blue-300 border-blue-500/50',
      style: 'bg-purple-500/20 text-purple-300 border-purple-500/50',
      attribute: 'bg-pink-500/20 text-pink-300 border-pink-500/50',
      category: 'bg-orange-500/20 text-orange-300 border-orange-500/50',
      brand: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
    }
    return colors[type] || 'bg-gray-500/20 text-gray-300 border-gray-500/50'
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/admin')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Tag className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold">AI-Generated Post Tags</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Post Tags ({tags.length} total)</CardTitle>
            <CardDescription>View AI-generated tags for all posts</CardDescription>
            <div className="flex gap-4 mt-4">
              <div className="relative flex-1">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search tags or posts..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8"
                />
              </div>
              <select
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                className="px-4 py-2 border rounded-md bg-background"
              >
                <option value="all">All Types</option>
                {tagTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
          </CardHeader>
          <CardContent>
            {Object.keys(tagsByPost).length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No tags found</p>
            ) : (
              <div className="space-y-6">
                {Object.entries(tagsByPost).map(([postId, { post, tags: postTags }]) => (
                  <Card key={postId} className="overflow-hidden">
                    <CardHeader className="bg-muted/30">
                      <div className="flex items-start gap-4">
                        {post.image_url && (
                          <img 
                            src={post.image_url} 
                            alt="Post" 
                            className="w-24 h-24 object-cover rounded-lg"
                          />
                        )}
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Avatar className="h-6 w-6">
                              <AvatarImage src={post.author.avatar_url} />
                              <AvatarFallback>{post.author.display_name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <span className="text-sm font-medium">{post.author.display_name}</span>
                            <span className="text-xs text-muted-foreground">@{post.author.username}</span>
                          </div>
                          <p className="text-sm line-clamp-2">{post.content}</p>
                          <Button
                            variant="link"
                            size="sm"
                            onClick={() => navigate(`/post/${postId}`)}
                            className="px-0 h-auto mt-1"
                          >
                            View Post →
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-4">
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-muted-foreground mb-2">
                          AI-Generated Tags ({postTags.length})
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {postTags.map(tag => (
                            <div key={tag.id} className="flex items-center gap-1">
                              <Badge 
                                variant="outline" 
                                className={getTagTypeColor(tag.tag_type)}
                              >
                                {tag.tag}
                              </Badge>
                              <Badge 
                                variant="outline" 
                                className={`text-xs ${getConfidenceColor(tag.confidence)}`}
                              >
                                {(tag.confidence * 100).toFixed(0)}%
                              </Badge>
                            </div>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-2 mt-3 text-xs text-muted-foreground">
                          {tagTypes.map(type => {
                            const typeCount = postTags.filter(t => t.tag_type === type).length
                            if (typeCount === 0) return null
                            return (
                              <span key={type} className="flex items-center gap-1">
                                <span className={`w-2 h-2 rounded-full ${getTagTypeColor(type).split(' ')[0]}`}></span>
                                {type}: {typeCount}
                              </span>
                            )
                          })}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
