import { createContext, useContext, useEffect, useState } from 'react'
import { User, Session } from '@supabase/supabase-js'
import { supabase } from '@/integrations/supabase/client'

interface Profile {
  id: string
  user_id: string
  user_type: 'customer' | 'brand'
  username: string
  display_name: string
  bio?: string
  avatar_url?: string
  website?: string
}

interface AuthContextType {
  user: User | null
  session: Session | null
  profile: Profile | null
  loading: boolean
  signUp: (email: string, password: string, userType: 'customer' | 'brand', username: string, displayName: string) => Promise<{ error: any }>
  signIn: (email: string, password: string) => Promise<{ error: any }>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchProfile = async (userId: string) => {
    console.log('Fetching profile for user:', userId)
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle()
    
    console.log('Profile fetch result:', { data, error })
    if (data && !error) {
      setProfile(data)
      console.log('Profile set successfully:', data)
    } else {
      console.error('Failed to fetch profile:', error)
    }
  }

  useEffect(() => {
    console.log('Setting up auth state listener')
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state change:', { event, session: !!session, userId: session?.user?.id })
        setSession(session)
        setUser(session?.user ?? null)
        
        if (session?.user) {
          setTimeout(() => {
            fetchProfile(session.user.id)
          }, 0)
        } else {
          setProfile(null)
        }
        
        setLoading(false)
      }
    )

    // Check for existing session
    console.log('Checking for existing session')
    supabase.auth.getSession().then(({ data: { session } }) => {
      console.log('Existing session:', { session: !!session, userId: session?.user?.id })
      setSession(session)
      setUser(session?.user ?? null)
      
      if (session?.user) {
        setTimeout(() => {
          fetchProfile(session.user.id)
        }, 0)
      }
      
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  const signUp = async (email: string, password: string, userType: 'customer' | 'brand', username: string, displayName: string) => {
    const redirectUrl = `${window.location.origin}/`
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          user_type: userType,
          username,
          display_name: displayName
        }
      }
    })
    
    return { error }
  }

  const signIn = async (email: string, password: string) => {
    console.log('Attempting sign in for:', email)
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    })
    
    console.log('Sign in result:', { error })
    return { error }
  }

  const signOut = async () => {
    try {
      // Clear local state first to prevent issues
      setUser(null)
      setSession(null)
      setProfile(null)
      
      // Then call Supabase signOut
      const { error } = await supabase.auth.signOut()
      if (error) {
        // Only log non-session-missing errors since those are expected
        if (!error.message?.includes('Auth session missing')) {
          console.error('Logout error:', error)
        }
        // Even if there's an error, we've cleared the local state
        // This handles cases where the session might be invalid
      }
    } catch (error: any) {
      // Only log non-session-missing errors since those are expected
      if (!error.message?.includes('Auth session missing')) {
        console.error('Logout error:', error)
      }
      // Clear local state even on error
      setUser(null)
      setSession(null)
      setProfile(null)
    }
  }

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user.id)
    }
  }

  return (
    <AuthContext.Provider value={{
      user,
      session,
      profile,
      loading,
      signUp,
      signIn,
      signOut,
      refreshProfile
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}