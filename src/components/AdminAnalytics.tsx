import { useEffect, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useNavigate } from 'react-router-dom'
import { Users, FileText, Heart, MessageSquare, TrendingUp } from 'lucide-react'

interface Stats {
  totalUsers: number
  totalPosts: number
  totalLikes: number
  totalComments: number
  recentUsers: number
}

export default function AdminAnalytics() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0,
    totalPosts: 0,
    totalLikes: 0,
    totalComments: 0,
    recentUsers: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    try {
      const [
        { count: usersCount },
        { count: postsCount },
        { count: likesCount },
        { count: commentsCount },
        { count: recentUsersCount }
      ] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('posts').select('*', { count: 'exact', head: true }),
        supabase.from('likes').select('*', { count: 'exact', head: true }),
        supabase.from('comments').select('*', { count: 'exact', head: true }),
        supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
      ])

      setStats({
        totalUsers: usersCount || 0,
        totalPosts: postsCount || 0,
        totalLikes: likesCount || 0,
        totalComments: commentsCount || 0,
        recentUsers: recentUsersCount || 0
      })
    } catch (error) {
      console.error('Error loading stats:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  const statCards = [
    {
      title: 'Total Users',
      value: stats.totalUsers,
      icon: Users,
      description: 'Registered users',
      href: '/admin/users'
    },
    {
      title: 'Total Posts',
      value: stats.totalPosts,
      icon: FileText,
      description: 'All posts',
      href: '/admin/posts'
    },
    {
      title: 'Total Likes',
      value: stats.totalLikes,
      icon: Heart,
      description: 'All likes',
      href: '/admin/analytics'
    },
    {
      title: 'Total Comments',
      value: stats.totalComments,
      icon: MessageSquare,
      description: 'All comments',
      href: '/admin/analytics'
    },
    {
      title: 'Recent Signups',
      value: stats.recentUsers,
      icon: TrendingUp,
      description: 'Last 7 days',
      href: '/admin/analytics'
    }
  ]

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {statCards.map((stat) => (
        <Card 
          key={stat.title}
          className="cursor-pointer hover:shadow-lg transition-shadow"
          onClick={() => navigate(stat.href)}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {stat.title}
            </CardTitle>
            <stat.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stat.value}</div>
            <p className="text-xs text-muted-foreground">
              {stat.description}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
