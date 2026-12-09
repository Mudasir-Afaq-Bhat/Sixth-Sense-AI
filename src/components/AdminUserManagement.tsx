import { useState, useEffect } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Shield, Trash2, Search } from 'lucide-react'
import type { User } from '@supabase/supabase-js'

interface AdminUser {
  id: string
  user_id: string
  role: string
  created_at: string
  email?: string
  username?: string
}

export default function AdminUserManagement() {
  const [admins, setAdmins] = useState<AdminUser[]>([])
  const [searchEmail, setSearchEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    loadAdmins()
  }, [])

  const loadAdmins = async () => {
    try {
      // Get all admin roles
      const { data: roles, error } = await supabase
        .from('user_roles')
        .select('*')
        .eq('role', 'admin')
        .order('created_at', { ascending: false })

      if (error) throw error

      // Get profile info for each admin
      const adminsWithDetails = await Promise.all(
        (roles || []).map(async (role) => {
          const { data: profile } = await supabase
            .from('profiles')
            .select('username, email')
            .eq('user_id', role.user_id)
            .maybeSingle()
          
          return {
            ...role,
            email: profile?.email,
            username: profile?.username
          }
        })
      )

      setAdmins(adminsWithDetails)
    } catch (error) {
      console.error('Error loading admins:', error)
      toast({
        title: 'Error',
        description: 'Failed to load admin users',
        variant: 'destructive'
      })
    }
  }

  const addAdmin = async () => {
    if (!searchEmail.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter an email address',
        variant: 'destructive'
      })
      return
    }

    setLoading(true)
    try {
      // Find user by email in profiles table
      const { data: profile, error: searchError } = await supabase
        .from('profiles')
        .select('user_id, username, email')
        .eq('email', searchEmail.toLowerCase())
        .maybeSingle()

      if (searchError) throw searchError
      
      if (!profile) {
        toast({
          title: 'User not found',
          description: 'No user with that email exists',
          variant: 'destructive'
        })
        return
      }

      // Add admin role
      const { error: insertError } = await supabase
        .from('user_roles')
        .insert({ user_id: profile.user_id, role: 'admin' })

      if (insertError) {
        if (insertError.code === '23505') {
          toast({
            title: 'Already Admin',
            description: 'This user is already an admin',
            variant: 'destructive'
          })
        } else {
          throw insertError
        }
        return
      }

      toast({
        title: 'Success',
        description: 'Admin role added successfully'
      })

      setSearchEmail('')
      loadAdmins()
    } catch (error) {
      console.error('Error adding admin:', error)
      toast({
        title: 'Error',
        description: 'Failed to add admin role',
        variant: 'destructive'
      })
    } finally {
      setLoading(false)
    }
  }

  const removeAdmin = async (roleId: string, email?: string) => {
    if (!confirm(`Remove admin access for ${email || 'this user'}?`)) {
      return
    }

    try {
      const { error } = await supabase
        .from('user_roles')
        .delete()
        .eq('id', roleId)

      if (error) throw error

      toast({
        title: 'Success',
        description: 'Admin role removed successfully'
      })

      loadAdmins()
    } catch (error) {
      console.error('Error removing admin:', error)
      toast({
        title: 'Error',
        description: 'Failed to remove admin role',
        variant: 'destructive'
      })
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Add New Admin</CardTitle>
          <CardDescription>
            Enter the email address of the user you want to make an admin
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              type="email"
              placeholder="user@example.com"
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addAdmin()}
            />
            <Button onClick={addAdmin} disabled={loading}>
              <Search className="mr-2 h-4 w-4" />
              Add Admin
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Current Admins</CardTitle>
          <CardDescription>
            Manage admin access for users
          </CardDescription>
        </CardHeader>
        <CardContent>
          {admins.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">
              No admin users found
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Username</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Added</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {admins.map((admin) => (
                  <TableRow key={admin.id}>
                    <TableCell className="font-medium">{admin.email || 'N/A'}</TableCell>
                    <TableCell>{admin.username || 'N/A'}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        <Shield className="mr-1 h-3 w-3" />
                        {admin.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {new Date(admin.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeAdmin(admin.id, admin.email)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
