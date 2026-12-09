import React, { ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface OnboardingOverlayProps {
  isActive: boolean
  spotlightElement?: HTMLElement | null
  children: ReactNode
}

const makeElementInteractive = (element: HTMLElement | null) => {
  if (!element) return

  // Store original z-index
  const originalZIndex = element.style.zIndex
  const originalPosition = element.style.position
  
  // Make element interactive above the overlay
  element.style.position = 'relative'
  element.style.zIndex = '101'
  
  return () => {
    element.style.zIndex = originalZIndex
    element.style.position = originalPosition
  }
}

export const OnboardingOverlay = ({ isActive, spotlightElement, children }: OnboardingOverlayProps) => {
  // Make spotlight element interactive
  React.useEffect(() => {
    const cleanup = makeElementInteractive(spotlightElement)
    return cleanup
  }, [spotlightElement])

  const getSpotlightPath = () => {
    if (!spotlightElement) return ''

    const rect = spotlightElement.getBoundingClientRect()
    const isSearchInput = spotlightElement.getAttribute('data-onboarding') === 'search-input'
    const padding = isSearchInput ? 16 : 8
    const borderRadius = 12
    const extraHeight = isSearchInput ? 400 : 0

    // Create an SVG path that cuts out the spotlight area
    return `
      M 0 0 
      L ${window.innerWidth} 0 
      L ${window.innerWidth} ${window.innerHeight} 
      L 0 ${window.innerHeight} 
      Z
      M ${rect.left - padding} ${rect.top - padding + borderRadius}
      Q ${rect.left - padding} ${rect.top - padding} ${rect.left - padding + borderRadius} ${rect.top - padding}
      L ${rect.right + padding - borderRadius} ${rect.top - padding}
      Q ${rect.right + padding} ${rect.top - padding} ${rect.right + padding} ${rect.top - padding + borderRadius}
      L ${rect.right + padding} ${rect.bottom + padding + extraHeight - borderRadius}
      Q ${rect.right + padding} ${rect.bottom + padding + extraHeight} ${rect.right + padding - borderRadius} ${rect.bottom + padding + extraHeight}
      L ${rect.left - padding + borderRadius} ${rect.bottom + padding + extraHeight}
      Q ${rect.left - padding} ${rect.bottom + padding + extraHeight} ${rect.left - padding} ${rect.bottom + padding + extraHeight - borderRadius}
      Z
    `
  }

  return (
    <AnimatePresence>
      {isActive && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] pointer-events-none"
        >
          {/* Dark overlay with spotlight cutout */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{ zIndex: 100 }}
          >
            <defs>
              <filter id="spotlight-glow">
                <feGaussianBlur stdDeviation="3" />
              </filter>
            </defs>
            <motion.path
              d={getSpotlightPath()}
              fill="rgba(0, 0, 0, 0.75)"
              fillRule="evenodd"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              style={{ pointerEvents: 'auto' }}
            />
            {spotlightElement && (() => {
              const rect = spotlightElement.getBoundingClientRect()
              const isSearchInput = spotlightElement.getAttribute('data-onboarding') === 'search-input'
              const padding = isSearchInput ? 16 : 12
              const extraHeight = isSearchInput ? 400 : 0
              
              return (
                <motion.rect
                  x={rect.left - padding}
                  y={rect.top - padding}
                  width={rect.width + padding * 2}
                  height={rect.height + padding * 2 + extraHeight}
                  rx="12"
                  fill="none"
                  stroke="hsl(var(--primary))"
                  strokeWidth="2"
                  filter="url(#spotlight-glow)"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 0.6, scale: 1 }}
                  transition={{ duration: 0.3 }}
                />
              )
            })()}
          </svg>

          {/* Content layer */}
          <div className="relative z-[101] pointer-events-none">
            {children}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
