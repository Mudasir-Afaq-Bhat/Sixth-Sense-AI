import { useState, useEffect } from 'react'
import { OnboardingTooltip } from '../OnboardingTooltip'
import { Button } from '@/components/ui/button'
import { MessageCircle } from 'lucide-react'

interface PersonalAIInteractionStepProps {
  currentStep: number
  totalSteps: number
  onNext: () => void
  onPrevious: () => void
  onSkip: () => void
  onAIInteraction: () => void
}

export const PersonalAIInteractionStep = ({
  currentStep,
  totalSteps,
  onNext,
  onPrevious,
  onSkip,
  onAIInteraction,
}: PersonalAIInteractionStepProps) => {
  const [hasInteracted, setHasInteracted] = useState(false)
  const [orbElement, setOrbElement] = useState<HTMLElement | null>(null)

  useEffect(() => {
    const orb = document.querySelector('[data-onboarding="ai-orb"]') as HTMLElement
    if (orb) {
      setOrbElement(orb)
      
      // Listen for AI interaction
      const checkAIOpen = setInterval(() => {
        const aiPanel = document.querySelector('[data-onboarding="ai-panel"]')
        if (aiPanel && !hasInteracted) {
          setHasInteracted(true)
          onAIInteraction()
        }
      }, 500)

      return () => clearInterval(checkAIOpen)
    }
  }, [hasInteracted, onAIInteraction])

  const rect = orbElement?.getBoundingClientRect()
  const tooltipPosition = rect
    ? {
        top: rect.bottom + 20,
        left: Math.max(20, rect.left - 150),
      }
    : { top: 150, left: 20 }

  return (
    <OnboardingTooltip
      title="Try Your AI Assistant"
      description="Click the AI orb now to open your personal shopping assistant. You can ask questions by voice or text!"
      currentStep={currentStep}
      totalSteps={totalSteps}
      onNext={onNext}
      onPrevious={onPrevious}
      onSkip={onSkip}
      position={tooltipPosition}
      hideNext={!hasInteracted}
      actions={
        !hasInteracted && (
          <div className="p-4 bg-primary/10 rounded-lg border border-primary/20">
            <p className="text-sm font-medium text-primary mb-2 flex items-center gap-2">
              <MessageCircle className="w-4 h-4" />
              Click the orb to continue
            </p>
            <p className="text-xs text-muted-foreground">
              The "Next" button will appear once you open the AI assistant
            </p>
          </div>
        )
      }
    />
  )
}
