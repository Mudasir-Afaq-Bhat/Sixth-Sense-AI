import { useState, useEffect } from "react"
import Hero from "@/components/Hero"
import Auth from "@/components/Auth"
import ZoomableFeed from "@/components/ZoomableFeed"
import LoadingPage from "@/components/LoadingPage"
import { useAuth } from "@/hooks/useAuth"
import { CookieConsent } from "@/components/CookieConsent"
import { OnboardingManager } from "@/components/onboarding/OnboardingManager"

const Index = () => {
  const { user, loading, profile } = useAuth()
  const [showAuth, setShowAuth] = useState(false)
  const [showLoading, setShowLoading] = useState(true)


  // Reset showAuth when user becomes authenticated
  useEffect(() => {
    if (user && showAuth) {
      setShowAuth(false)
    }
  }, [user, showAuth])

  const handleLoadingComplete = () => {
    setShowLoading(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    )
  }

  if (user) {
    return (
      <>
        <ZoomableFeed />
        <OnboardingManager />
        <CookieConsent />
      </>
    )
  }

  if (showLoading) {
    return <LoadingPage onComplete={handleLoadingComplete} />
  }

  if (showAuth) {
    return (
      <>
        <Auth onBack={() => setShowAuth(false)} />
        <CookieConsent />
      </>
    )
  }

  return (
    <>
      <Hero onGetStarted={() => setShowAuth(true)} />
      <CookieConsent />
    </>
  )
};

export default Index;
