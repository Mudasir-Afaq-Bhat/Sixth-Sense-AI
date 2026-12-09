import { ReactNode, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { X, ArrowLeft, ArrowRight, ChevronRight, ChevronLeft } from 'lucide-react'

interface OnboardingTooltipProps {
  title: string
  description: string
  currentStep: number
  totalSteps: number
  onNext: () => void
  onPrevious?: () => void
  onSkip: () => void
  position?: { top?: number; bottom?: number; left?: number; right?: number }
  actions?: ReactNode
  hideNext?: boolean
  compact?: boolean
}

export const OnboardingTooltip = ({
  title,
  description,
  currentStep,
  totalSteps,
  onNext,
  onPrevious,
  onSkip,
  position = { bottom: 100, left: 20 },
  actions,
  hideNext = false,
  compact = false,
}: OnboardingTooltipProps) => {
  const [isCollapsed, setIsCollapsed] = useState(false)

  return (
    <>
      <AnimatePresence mode="wait">
        {!isCollapsed ? (
          <motion.div
            key="expanded"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className={`fixed z-[102] pointer-events-auto ${compact ? 'max-w-sm' : 'max-w-md'}`}
            style={position}
          >
            <div className="relative">
              <div className={`bg-card border border-border rounded-lg shadow-2xl ${compact ? 'p-4' : 'p-6'}`}>
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className={`font-semibold text-card-foreground mb-1 ${compact ? 'text-base' : 'text-lg'}`}>{title}</h3>
                    <p className="text-sm text-muted-foreground">
                      Step {currentStep + 1} of {totalSteps}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={onSkip}
                    className="h-8 w-8 shrink-0 -mt-2 -mr-2"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>

              {/* Description */}
              <p className={`text-sm text-card-foreground ${compact ? 'mb-4' : 'mb-6'}`}>{description}</p>

              {/* Custom actions */}
              {actions && <div className="mb-4">{actions}</div>}

              {/* Progress bar */}
              <div className="w-full h-1 bg-muted rounded-full mb-4">
                <motion.div
                  className="h-full bg-primary rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>

              {/* Navigation buttons */}
              <div className="flex items-center justify-between gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onPrevious}
                  disabled={!onPrevious || currentStep === 0}
                  className="gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onSkip}
                  className="text-muted-foreground"
                >
                  Skip Tour
                </Button>
                {!hideNext && (
                  <Button size="sm" onClick={onNext} className="gap-2">
                    Next
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
            
            {/* Collapse button on the right edge */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsCollapsed(true)}
              className="absolute top-1/2 -translate-y-1/2 -right-4 h-8 w-8 bg-card border border-border shadow-lg hover:bg-accent"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          </motion.div>
        ) : (
          <motion.div
            key="collapsed"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="fixed z-[102] pointer-events-auto"
            style={{ top: position.top, right: position.right || 20, bottom: position.bottom, left: undefined }}
          >
            <Button
              onClick={() => setIsCollapsed(false)}
              size="sm"
              className="h-12 w-12 rounded-full shadow-lg flex items-center justify-center"
            >
              <div className="flex flex-col items-center gap-1">
                <ChevronLeft className="w-4 h-4" />
                <span className="text-xs font-semibold">{currentStep + 1}/{totalSteps}</span>
              </div>
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
