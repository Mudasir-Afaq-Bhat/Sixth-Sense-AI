import { useState, useEffect } from 'react'
import { OnboardingTooltip } from '../OnboardingTooltip'

interface PersonalAIOrbStepProps {
  currentStep: number
  totalSteps: number
  onNext: () => void
  onPrevious: () => void
  onSkip: () => void
}

export const PersonalAIOrbStep = ({
  currentStep,
  totalSteps,
  onNext,
  onPrevious,
  onSkip,
}: PersonalAIOrbStepProps) => {
  const [orbElement, setOrbElement] = useState<HTMLElement | null>(null)

  useEffect(() => {
    // Find the AI orb button (PersonalShoppingAssistant trigger)
    const findOrb = () => {
      const orb = document.querySelector('[data-onboarding="ai-orb"]') as HTMLElement
      if (orb) {
        setOrbElement(orb)
        // Scroll into view
        orb.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }

    // Try immediately and after a short delay
    findOrb()
    const timeout = setTimeout(findOrb, 500)
    return () => clearTimeout(timeout)
  }, [])

  const rect = orbElement?.getBoundingClientRect()
  const tooltipPosition = rect
    ? {
        top: rect.bottom + 20,
        left: Math.max(20, rect.left - 150),
      }
    : { top: 150, left: 20 }

  return (
    <OnboardingTooltip
      title="Meet Your Personal Shopping AI"
      description="This is your AI shopping assistant! Click on this glowing orb anytime to get personalized help with finding products, comparing options, and discovering brands."
      currentStep={currentStep}
      totalSteps={totalSteps}
      onNext={onNext}
      onPrevious={onPrevious}
      onSkip={onSkip}
      position={tooltipPosition}
    />
  )
}
