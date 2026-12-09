import { motion } from 'framer-motion'

interface OnboardingProgressBarProps {
  currentStep: number
  totalSteps: number
}

export const OnboardingProgressBar = ({ currentStep, totalSteps }: OnboardingProgressBarProps) => {
  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[102] pointer-events-auto">
      <div className="bg-card border border-border rounded-full px-6 py-3 shadow-lg">
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-card-foreground">
            {currentStep + 1} / {totalSteps}
          </span>
          <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-primary"
              initial={{ width: 0 }}
              animate={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
