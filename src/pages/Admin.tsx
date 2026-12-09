import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAdmin } from '@/hooks/useAdmin'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ArrowLeft, BarChart3, Users, Shield, Tag, Flag, MessageSquare } from 'lucide-react'
import AdminAnalytics from '@/components/AdminAnalytics'
import AdminUserManagement from '@/components/AdminUserManagement'
import { AdminBatchTagging } from '@/components/AdminBatchTagging'
import { AdminSupportChat } from '@/components/AdminSupportChat'

export default function Admin() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { isAdmin, loading } = useAdmin()

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) {
      navigate('/')
    }
  }, [user, isAdmin, loading, navigate])

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!isAdmin) {
    return null
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/')}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Button
            variant="outline"
            className="h-24 flex flex-col items-center justify-center gap-2"
            onClick={() => navigate('/admin/analytics')}
          >
            <BarChart3 className="h-8 w-8" />
            <span className="font-semibold">Analytics</span>
          </Button>
          <Button
            variant="outline"
            className="h-24 flex flex-col items-center justify-center gap-2"
            onClick={() => navigate('/admin/users')}
          >
            <Users className="h-8 w-8" />
            <span className="font-semibold">Users</span>
          </Button>
          <Button
            variant="outline"
            className="h-24 flex flex-col items-center justify-center gap-2"
            onClick={() => navigate('/admin/posts')}
          >
            <BarChart3 className="h-8 w-8" />
            <span className="font-semibold">Posts</span>
          </Button>
          <Button
            variant="outline"
            className="h-24 flex flex-col items-center justify-center gap-2"
            onClick={() => navigate('/admin/tags')}
          >
            <Tag className="h-8 w-8" />
            <span className="font-semibold">AI Tags</span>
          </Button>
          <Button
            variant="outline"
            className="h-24 flex flex-col items-center justify-center gap-2"
            onClick={() => navigate('/admin/moderation')}
          >
            <Flag className="h-8 w-8" />
            <span className="font-semibold">Content Moderation</span>
          </Button>
        </div>

        <Tabs defaultValue="analytics" className="w-full">
          <TabsList className="grid w-full max-w-2xl grid-cols-4">
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="users" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Users
            </TabsTrigger>
            <TabsTrigger value="support" className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Support
            </TabsTrigger>
            <TabsTrigger value="tagging" className="flex items-center gap-2">
              <Tag className="h-4 w-4" />
              AI Tagging
            </TabsTrigger>
          </TabsList>

          <TabsContent value="analytics" className="mt-6">
            <AdminAnalytics />
          </TabsContent>

          <TabsContent value="users" className="mt-6">
            <AdminUserManagement />
          </TabsContent>

          <TabsContent value="support" className="mt-6">
            <AdminSupportChat />
          </TabsContent>

          <TabsContent value="tagging" className="mt-6">
            <AdminBatchTagging />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
