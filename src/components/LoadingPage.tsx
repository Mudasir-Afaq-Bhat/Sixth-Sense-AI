import { useState, useEffect } from "react"
import Logo from "@/components/ui/Logo"

interface LoadingPageProps {
  onComplete: () => void
}

const LoadingPage = ({ onComplete }: LoadingPageProps) => {
  const [showText, setShowText] = useState(false)
  const [typedText1, setTypedText1] = useState("")
  const [typedText2, setTypedText2] = useState("")
  const [showSecondLine, setShowSecondLine] = useState(false)
  const [startAnimation, setStartAnimation] = useState(false)
  const firstLine = "Welcome to the"
  const secondLine = "New Age of Shopping"

  useEffect(() => {
    // Start both logo spinning and text typing simultaneously after brief delay
    const startTimer = setTimeout(() => {
      setStartAnimation(true)
      setShowText(true)
    }, 500)

    return () => clearTimeout(startTimer)
  }, [])

  useEffect(() => {
    if (!showText) return

    // Type first line
    let currentIndex1 = 0
    const typingTimer1 = setInterval(() => {
      if (currentIndex1 <= firstLine.length) {
        setTypedText1(firstLine.slice(0, currentIndex1))
        currentIndex1++
      } else {
        clearInterval(typingTimer1)
        // Start second line immediately after first completes
        setTimeout(() => {
          setShowSecondLine(true)
        }, 100)
      }
    }, 120) // Timing to match fidget spinner deceleration

    return () => clearInterval(typingTimer1)
  }, [showText])

  useEffect(() => {
    if (!showSecondLine) return

    // Type second line
    let currentIndex2 = 0
    const typingTimer2 = setInterval(() => {
      if (currentIndex2 <= secondLine.length) {
        setTypedText2(secondLine.slice(0, currentIndex2))
        currentIndex2++
      } else {
        clearInterval(typingTimer2)
        // Wait brief moment then transition (logo will have stopped by now)
        setTimeout(() => {
          onComplete()
        }, 1000)
      }
    }, 120)

    return () => clearInterval(typingTimer2)
  }, [showSecondLine, onComplete])

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-background via-background-secondary to-background-tertiary flex flex-col items-center justify-center overflow-hidden dark">
      {/* Subtle background pattern */}
      <div className="absolute inset-0 opacity-[0.02] dark">
        <div className="absolute inset-0 dark" style={{
          backgroundImage: 'radial-gradient(circle at 30% 20%, hsl(var(--primary)) 1px, transparent 1px)',
          backgroundSize: '60px 60px'
        }} />
      </div>
      
      {/* Logo with single gradual spin */}
      <div className="mb-8 flex justify-center">
        <div className={startAnimation ? 'animate-single-spin' : ''}>
          <Logo size="xl" />
        </div>
      </div>
      
      {/* Text with dark grey color */}
      {showText && (
        <div className="text-center max-w-2xl mx-auto px-8 animate-fade-in-up">
          <div className="font-sf-pro font-light tracking-tight">
            <div className="text-black text-2xl sm:text-3xl lg:text-4xl mb-2 leading-tight font-medium">
              {typedText1}
              {typedText1.length < firstLine.length && <span className="animate-pulse opacity-70 text-black">|</span>}
            </div>
            {showSecondLine && (
              <div className="text-black text-2xl sm:text-3xl lg:text-4xl font-semibold leading-tight animate-fade-in-up">
                {typedText2}
                {typedText2.length < secondLine.length && <span className="animate-pulse opacity-70 text-black">|</span>}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default LoadingPage