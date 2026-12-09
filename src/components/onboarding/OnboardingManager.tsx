import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useOnboarding } from '@/hooks/useOnboarding'
import { OnboardingOverlay } from './OnboardingOverlay'
import { OnboardingProgressBar } from './OnboardingProgressBar'
import { WelcomeStep } from './steps/WelcomeStep'
import { PersonalAIOrbStep } from './steps/PersonalAIOrbStep'
import { PersonalAIInteractionStep } from './steps/PersonalAIInteractionStep'
import { CompletionStep } from './steps/CompletionStep'
import { OnboardingTooltip } from './OnboardingTooltip'

export const OnboardingManager = () => {
  const navigate = useNavigate()
  const {
    isActive,
    currentStep,
    totalSteps,
    nextStep,
    previousStep,
    skipOnboarding,
    trackAIInteraction,
    setStep,
  } = useOnboarding()

  const [spotlightElement, setSpotlightElement] = useState<HTMLElement | null>(null)

  // Update spotlight element based on current step
  useEffect(() => {
    if (!isActive) {
      setSpotlightElement(null)
      return
    }

    const updateSpotlight = () => {
      let element: HTMLElement | null = null

      switch (currentStep) {
      case 1: // Personal AI Orb
      case 2: // Personal AI Interaction
      case 3: // AI Capabilities
        element = document.querySelector('[data-onboarding="ai-panel"]') as HTMLElement
        break
      case 4: // Search feature - prioritize input if dialog is open, otherwise button
        element = (document.querySelector('[data-onboarding="search-input"]') as HTMLElement) || 
                  (document.querySelector('[data-onboarding="search-bar"]') as HTMLElement)
        break
      case 6: // Brand AI Assistant button
        element = document.querySelector('[data-onboarding="brand-ai-button"]') as HTMLElement
        break
      case 8: // Messages
        element = document.querySelector('[data-onboarding="messages"]') as HTMLElement
        break
        default:
          element = null
      }

      setSpotlightElement(element)
    }

    updateSpotlight()
    const interval = setInterval(updateSpotlight, 500)
    return () => clearInterval(interval)
  }, [currentStep, isActive])

  // Auto-advance when search dialog opens during step 5 (to move to step 6)
  useEffect(() => {
    let ignore = false
    let busy = false
    const handler = () => {
      if (ignore || !isActive || busy) return
      // User-facing Step 5 corresponds to currentStep === 4
      if (currentStep === 4) {
        busy = true
        nextStep()
        // Simple debounce to avoid double-advancing if multiple events fire
        setTimeout(() => { busy = false }, 300)
      }
    }
    window.addEventListener('onboarding:search-open', handler)
    return () => {
      ignore = true
      window.removeEventListener('onboarding:search-open', handler)
    }
  }, [currentStep, isActive, nextStep])

  // Auto-advance when brand profile is selected during step 6 (to move to step 7)
  useEffect(() => {
    let ignore = false
    let busy = false
    const handler = () => {
      if (ignore || !isActive || busy) return
      // User-facing Step 6 corresponds to currentStep === 5
      if (currentStep === 5) {
        busy = true
        nextStep()
        setTimeout(() => { busy = false }, 300)
      }
    }
    window.addEventListener('onboarding:brand-selected', handler)
    return () => {
      ignore = true
      window.removeEventListener('onboarding:brand-selected', handler)
    }
  }, [currentStep, isActive, nextStep])

  // Auto-advance when AI assistant button is clicked during step 7 (to move to step 8)
  useEffect(() => {
    let ignore = false
    let busy = false
    const handler = () => {
      if (ignore || !isActive || busy) return
      // User-facing Step 7 corresponds to currentStep === 6
      if (currentStep === 6) {
        busy = true
        nextStep()
        setTimeout(() => { busy = false }, 300)
      }
    }
    window.addEventListener('onboarding:ai-assistant-clicked', handler)
    return () => {
      ignore = true
      window.removeEventListener('onboarding:ai-assistant-clicked', handler)
    }
  }, [currentStep, isActive, nextStep])

  // Auto-advance when AI conversation ends during step 8 (to navigate home and spotlight messages)
  useEffect(() => {
    let ignore = false
    let busy = false
    const handler = () => {
      if (ignore || !isActive || busy) return
      // User-facing Step 8 corresponds to currentStep === 7
      if (currentStep === 7) {
        busy = true
        // Advance to messages step
        setTimeout(() => {
          nextStep()
          busy = false
        }, 500)
      }
    }
    window.addEventListener('onboarding:ai-conversation-ended', handler)
    return () => {
      ignore = true
      window.removeEventListener('onboarding:ai-conversation-ended', handler)
    }
  }, [currentStep, isActive, nextStep])

  // Auto-advance when user returns from messages during step 9
  useEffect(() => {
    let ignore = false
    let busy = false
    const handler = () => {
      if (ignore || !isActive || busy) return
      // Jump directly to the "Navigate the Feed" step to avoid wrong step due to desync
      busy = true
      setStep(9)
      setTimeout(() => { busy = false }, 200)
    }
    window.addEventListener('onboarding:messages-visited', handler)
    return () => {
      ignore = true
      window.removeEventListener('onboarding:messages-visited', handler)
    }
  }, [isActive, setStep])

  // Process pending onboarding jump (from sessionStorage) on mount/return
  useEffect(() => {
    if (!isActive) return
    try {
      const jump = sessionStorage.getItem('onboardingJumpStep')
      if (jump) {
        const step = parseInt(jump, 10)
        if (!Number.isNaN(step)) {
          setStep(step)
        }
        sessionStorage.removeItem('onboardingJumpStep')
      }
    } catch {}
  }, [isActive, setStep])

  if (!isActive) return null

  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return <WelcomeStep onNext={nextStep} onSkip={skipOnboarding} />

      case 1:
        return (
          <PersonalAIOrbStep
            currentStep={currentStep}
            totalSteps={totalSteps}
            onNext={nextStep}
            onPrevious={previousStep}
            onSkip={skipOnboarding}
          />
        )

      case 2:
        return (
          <PersonalAIInteractionStep
            currentStep={currentStep}
            totalSteps={totalSteps}
            onNext={nextStep}
            onPrevious={previousStep}
            onSkip={skipOnboarding}
            onAIInteraction={trackAIInteraction}
          />
        )

      case 3:
        return (
          <OnboardingTooltip
            title="AI Capabilities"
            description="Ask the AI to 'Show me streetwear products' to see it in action! The AI can filter by category, compare products, show you specific brands, and help you find exactly what you're looking for."
            currentStep={currentStep}
            totalSteps={totalSteps}
            onNext={nextStep}
            onPrevious={previousStep}
            onSkip={skipOnboarding}
            compact
            position={{
              top:
                typeof window !== 'undefined'
                  ? (((document.querySelector('[data-onboarding="ai-orb"]') as HTMLElement)?.getBoundingClientRect()?.bottom ?? 200) + 16)
                  : 200,
              left: 20,
            }}
          />
        )

      case 4:
        return (
          <OnboardingTooltip
            title="Search for Brands"
            description="Use the search bar to find brands like Zara. Click the search icon to start exploring!"
            currentStep={currentStep}
            totalSteps={totalSteps}
            onNext={nextStep}
            onPrevious={previousStep}
            onSkip={skipOnboarding}
            position={{ bottom: 20, left: 20 }}
          />
        )

      case 5:
        return (
          <OnboardingTooltip
            title="Select a Brand"
            description="Search for a brand like 'Zara' and click on their profile to explore their products!"
            currentStep={currentStep}
            totalSteps={totalSteps}
            onNext={nextStep}
            onPrevious={previousStep}
            onSkip={skipOnboarding}
            position={{ bottom: 20, left: 20 }}
          />
        )

      case 6:
        return (
          <OnboardingTooltip
            title="Brand AI Assistant"
            description="Click 'Talk to AI Assistant' on a brand profile to have a personalized conversation about their products!"
            currentStep={currentStep}
            totalSteps={totalSteps}
            onNext={nextStep}
            onPrevious={previousStep}
            onSkip={skipOnboarding}
            position={{ bottom: 20, left: 20 }}
          />
        )

      case 7:
        return (
          <OnboardingTooltip
            title="Chat with Brand AI"
            description="Ask about products, sizing, or get recommendations!"
            currentStep={currentStep}
            totalSteps={totalSteps}
            onNext={nextStep}
            onPrevious={previousStep}
            onSkip={skipOnboarding}
            position={{ top: 10, right: 20 }}
            compact
          />
        )

      case 8:
        return (
          <OnboardingTooltip
            title="Messages"
            description="Stay connected! Click the messages icon to view conversations with brands and other users."
            currentStep={currentStep}
            totalSteps={totalSteps}
            onNext={nextStep}
            onPrevious={previousStep}
            onSkip={skipOnboarding}
            position={{ top: 80, right: 80 }}
            hideNext={true}
          />
        )

      case 9:
        return (
          <OnboardingTooltip
            title="Navigate the Feed"
            description="Swipe left/right to move between posts, pinch to zoom in/out, and press & hold to preview posts. Explore with gestures!"
            currentStep={currentStep}
            totalSteps={totalSteps}
            onNext={nextStep}
            onPrevious={previousStep}
            onSkip={skipOnboarding}
            position={{ bottom: 100, left: 20 }}
          />
        )

      case 10:
        return (
          <OnboardingTooltip
            title="Explore More"
            description="Continue exploring the platform. You can zoom, pan, create posts, and interact with content!"
            currentStep={currentStep}
            totalSteps={totalSteps}
            onNext={nextStep}
            onPrevious={previousStep}
            onSkip={skipOnboarding}
            position={{ top: 100, left: 20 }}
          />
        )

      case 11:
        return <CompletionStep onFinish={nextStep} />

      default:
        return null
    }
  }

  return (
    <>
      <OnboardingOverlay isActive={isActive} spotlightElement={spotlightElement}>
        {renderStep()}
      </OnboardingOverlay>
    </>
  )
}
