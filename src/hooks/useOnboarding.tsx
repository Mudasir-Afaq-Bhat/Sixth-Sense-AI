import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from './useAuth'

export interface OnboardingState {
  isActive: boolean
  currentStep: number
  totalSteps: number
  isComplete: boolean
  aiInteractionCount: number
}

export const useOnboarding = () => {
  const { user, profile } = useAuth()
  const [state, setState] = useState<OnboardingState>({
    isActive: false,
    currentStep: 0,
    totalSteps: 12,
    isComplete: false,
    aiInteractionCount: 0,
  })

  // Load onboarding state from database
  useEffect(() => {
    const loadOnboardingState = async () => {
      if (!profile) return

      const profileData = profile as any
      setState(prev => ({
        ...prev,
        isActive: !profileData.onboarding_completed && !profileData.onboarding_skipped,
        currentStep: profileData.onboarding_current_step || 0,
        isComplete: profileData.onboarding_completed || false,
        aiInteractionCount: profileData.onboarding_ai_interactions || 0,
      }))
    }

    loadOnboardingState()
  }, [profile])

  const updateDatabase = useCallback(async (updates: Record<string, any>) => {
    if (!profile?.id) return

    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', profile.id)

    if (error) {
      console.error('Failed to update onboarding state:', error)
    }
  }, [profile])

  const nextStep = useCallback(async () => {
    const newStep = state.currentStep + 1
    
    if (newStep >= state.totalSteps) {
      // Complete onboarding
      setState(prev => ({ ...prev, isActive: false, isComplete: true, currentStep: newStep }))
      await updateDatabase({ 
        onboarding_completed: true,
        onboarding_current_step: newStep 
      })
    } else {
      setState(prev => ({ ...prev, currentStep: newStep }))
      await updateDatabase({ onboarding_current_step: newStep })
    }
  }, [state.currentStep, state.totalSteps, updateDatabase])

  const previousStep = useCallback(async () => {
    if (state.currentStep > 0) {
      const newStep = state.currentStep - 1
      setState(prev => ({ ...prev, currentStep: newStep }))
      await updateDatabase({ onboarding_current_step: newStep })
    }
  }, [state.currentStep, updateDatabase])

  const skipOnboarding = useCallback(async () => {
    setState(prev => ({ ...prev, isActive: false, isComplete: true }))
    await updateDatabase({ 
      onboarding_skipped: true,
      onboarding_completed: true 
    })
  }, [updateDatabase])

  const replayOnboarding = useCallback(async () => {
    setState(prev => ({
      ...prev,
      isActive: true,
      currentStep: 0,
      isComplete: false,
      aiInteractionCount: 0,
    }))
    await updateDatabase({
      onboarding_completed: false,
      onboarding_skipped: false,
      onboarding_current_step: 0,
      onboarding_ai_interactions: 0,
    })
  }, [updateDatabase])

  const trackAIInteraction = useCallback(async () => {
    const newCount = state.aiInteractionCount + 1
    setState(prev => ({ ...prev, aiInteractionCount: newCount }))
    await updateDatabase({ onboarding_ai_interactions: newCount })
  }, [state.aiInteractionCount, updateDatabase])

  const setStep = useCallback(async (step: number) => {
    const clamped = Math.max(0, Math.min(step, state.totalSteps))
    setState(prev => ({ ...prev, currentStep: clamped }))
    await updateDatabase({ onboarding_current_step: clamped })
  }, [state.totalSteps, updateDatabase])

  return {
    ...state,
    nextStep,
    previousStep,
    skipOnboarding,
    replayOnboarding,
    trackAIInteraction,
    setStep,
  }
}
