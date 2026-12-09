import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { User, Store, Mail, Lock, ArrowLeft } from "lucide-react"
import { useAuth } from "@/hooks/useAuth"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/integrations/supabase/client"

interface AuthProps {
  onBack: () => void
}

const Auth = ({ onBack }: AuthProps) => {
  const { signUp, signIn } = useAuth()
  const { toast } = useToast()
  const [userType, setUserType] = useState<'customer' | 'brand'>('customer')
  const [isLoading, setIsLoading] = useState(false)
  
  // Sign Up form state
  const [signUpData, setSignUpData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    username: '',
    displayName: '',
    termsAccepted: false,
    privacyAccepted: false,
    ageVerified: false
  })
  
  // Sign In form state
  const [signInData, setSignInData] = useState({
    email: '',
    password: ''
  })

  // Forgot password state
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('')
  const [showForgotPassword, setShowForgotPassword] = useState(false)

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (signUpData.password !== signUpData.confirmPassword) {
      toast({
        title: "Error",
        description: "Passwords don't match.",
        variant: "destructive"
      })
      return
    }

    if (!signUpData.username.trim() || !signUpData.displayName.trim()) {
      toast({
        title: "Error", 
        description: "Username and display name are required.",
        variant: "destructive"
      })
      return
    }

    if (!signUpData.termsAccepted || !signUpData.privacyAccepted) {
      toast({
        title: "Error",
        description: "You must accept the Terms of Service and Privacy Policy.",
        variant: "destructive"
      })
      return
    }

    if (!signUpData.ageVerified) {
      toast({
        title: "Error",
        description: "You must be at least 13 years old to create an account.",
        variant: "destructive"
      })
      return
    }

    setIsLoading(true)
    const { error } = await signUp(
      signUpData.email,
      signUpData.password,
      userType,
      signUpData.username,
      signUpData.displayName
    )

    if (error) {
      toast({
        title: "Sign Up Failed",
        description: error.message,
        variant: "destructive"
      })
    } else {
      toast({
        title: "Success!",
        description: "Account created successfully. Please check your email to verify your account.",
      })
    }
    setIsLoading(false)
  }

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    
    const { error } = await signIn(signInData.email, signInData.password)

    if (error) {
      toast({
        title: "Sign In Failed", 
        description: error.message,
        variant: "destructive"
      })
    }
    setIsLoading(false)
  }

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!forgotPasswordEmail) {
      toast({
        title: "Error",
        description: "Please enter your email address.",
        variant: "destructive"
      })
      return
    }

    setIsLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(forgotPasswordEmail, {
      redirectTo: `${window.location.origin}/`
    })

    if (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      })
    } else {
      toast({
        title: "Password Reset Email Sent",
        description: "Check your email for password reset instructions.",
      })
      setShowForgotPassword(false)
      setForgotPasswordEmail('')
    }
    setIsLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background via-background-secondary to-background dark">
      <Button 
        variant="ghost" 
        onClick={onBack} 
        className="absolute top-4 left-4"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back
      </Button>

      <Card className="w-full max-w-md glass-card">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold text-muted-foreground">Sixth Sense AI</CardTitle>
          <CardDescription>
            Join the future of social commerce
          </CardDescription>
        </CardHeader>
        <CardContent>
        <Tabs defaultValue="signin" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="signin">Sign In</TabsTrigger>
            <TabsTrigger value="signup">Sign Up</TabsTrigger>
          </TabsList>
          
          <TabsContent value="signin">
            {!showForgotPassword ? (
              <form onSubmit={handleSignIn}>
                <Card>
                  <CardHeader>
                    <CardTitle>Welcome Back</CardTitle>
                    <CardDescription>
                      Sign in to your Sixth Sense account
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="signin-email">Email</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input 
                          id="signin-email" 
                          type="email" 
                          placeholder="Enter your email" 
                          className="pl-10"
                          value={signInData.email}
                          onChange={(e) => setSignInData(prev => ({ ...prev, email: e.target.value }))}
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signin-password">Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input 
                          id="signin-password" 
                          type="password" 
                          placeholder="Enter your password" 
                          className="pl-10"
                          value={signInData.password}
                          onChange={(e) => setSignInData(prev => ({ ...prev, password: e.target.value }))}
                          required
                        />
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex flex-col space-y-2">
                    <Button type="submit" className="w-full" variant="default" disabled={isLoading}>
                      {isLoading ? 'Signing In...' : 'Sign In'}
                    </Button>
                    <button
                      type="button"
                      onClick={() => setShowForgotPassword(true)}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      Forgot Password?
                    </button>
                  </CardFooter>
                </Card>
              </form>
            ) : (
              <form onSubmit={handleForgotPassword}>
                <Card>
                  <CardHeader>
                    <CardTitle>Reset Password</CardTitle>
                    <CardDescription>
                      Enter your email to receive password reset instructions
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="forgot-email">Email</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input 
                          id="forgot-email" 
                          type="email" 
                          placeholder="Enter your email" 
                          className="pl-10"
                          value={forgotPasswordEmail}
                          onChange={(e) => setForgotPasswordEmail(e.target.value)}
                          required
                        />
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex flex-col space-y-2">
                    <Button type="submit" className="w-full" variant="default" disabled={isLoading}>
                      {isLoading ? 'Sending Reset Email...' : 'Send Reset Email'}
                    </Button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowForgotPassword(false)
                        setForgotPasswordEmail('')
                      }}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      Back to Sign In
                    </button>
                  </CardFooter>
                </Card>
              </form>
            )}
          </TabsContent>
          
          <TabsContent value="signup">
            <form onSubmit={handleSignUp}>
              <Card>
                <CardHeader>
                  <CardTitle>Create Account</CardTitle>
                  <CardDescription>
                    Join the future of social commerce
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* User Type Selection */}
                  <div className="space-y-3">
                    <Label>Account Type</Label>
                    <div className="grid grid-cols-2 gap-3">
                      <Button
                        type="button"
                        variant={userType === 'customer' ? 'default' : 'outline'}
                        onClick={() => setUserType('customer')}
                        className="h-20 flex flex-col gap-2"
                      >
                        <User className="h-6 w-6" />
                        <span>Customer</span>
                      </Button>
                      <Button
                        type="button"
                        variant={userType === 'brand' ? 'default' : 'outline'}
                        onClick={() => setUserType('brand')}
                        className="h-20 flex flex-col gap-2"
                      >
                        <Store className="h-6 w-6" />
                        <span>Brand</span>
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input 
                        id="signup-email" 
                        type="email" 
                        placeholder="Enter your email" 
                        className="pl-10"
                        value={signUpData.email}
                        onChange={(e) => setSignUpData(prev => ({ ...prev, email: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="signup-username">Username</Label>
                    <Input 
                      id="signup-username" 
                      placeholder="Choose a username"
                      value={signUpData.username}
                      onChange={(e) => setSignUpData(prev => ({ ...prev, username: e.target.value }))}
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="signup-name">Display Name</Label>
                    <Input 
                      id="signup-name" 
                      placeholder="Your display name"
                      value={signUpData.displayName}
                      onChange={(e) => setSignUpData(prev => ({ ...prev, displayName: e.target.value }))}
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input 
                        id="signup-password" 
                        type="password" 
                        placeholder="Create a password" 
                        className="pl-10"
                        value={signUpData.password}
                        onChange={(e) => setSignUpData(prev => ({ ...prev, password: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">Confirm Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input 
                        id="confirm-password" 
                        type="password" 
                        placeholder="Confirm your password" 
                        className="pl-10"
                        value={signUpData.confirmPassword}
                        onChange={(e) => setSignUpData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                  
                  {/* Consent Checkboxes */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-start space-x-2">
                      <input
                        type="checkbox"
                        id="age-verified"
                        checked={signUpData.ageVerified}
                        onChange={(e) => setSignUpData(prev => ({ ...prev, ageVerified: e.target.checked }))}
                        className="mt-1 h-4 w-4"
                      />
                      <Label htmlFor="age-verified" className="text-sm font-normal cursor-pointer">
                        I confirm that I am at least 13 years old
                      </Label>
                    </div>
                    
                    <div className="flex items-start space-x-2">
                      <input
                        type="checkbox"
                        id="terms"
                        checked={signUpData.termsAccepted}
                        onChange={(e) => setSignUpData(prev => ({ ...prev, termsAccepted: e.target.checked }))}
                        className="mt-1 h-4 w-4"
                      />
                      <Label htmlFor="terms" className="text-sm font-normal cursor-pointer">
                        I accept the{" "}
                        <a href="/terms" target="_blank" className="text-primary hover:underline">
                          Terms of Service
                        </a>
                      </Label>
                    </div>
                    
                    <div className="flex items-start space-x-2">
                      <input
                        type="checkbox"
                        id="privacy"
                        checked={signUpData.privacyAccepted}
                        onChange={(e) => setSignUpData(prev => ({ ...prev, privacyAccepted: e.target.checked }))}
                        className="mt-1 h-4 w-4"
                      />
                      <Label htmlFor="privacy" className="text-sm font-normal cursor-pointer">
                        I accept the{" "}
                        <a href="/privacy" target="_blank" className="text-primary hover:underline">
                          Privacy Policy
                        </a>
                      </Label>
                    </div>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button type="submit" className="w-full" variant="default" disabled={isLoading}>
                    {isLoading ? 'Creating Account...' : 'Create Account'}
                  </Button>
                </CardFooter>
              </Card>
            </form>
          </TabsContent>
        </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}

export default Auth