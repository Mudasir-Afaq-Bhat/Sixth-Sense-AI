import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { X, Mic, MicOff } from 'lucide-react'
import { useConversation } from '@11labs/react'
import { supabase } from '@/integrations/supabase/client'

interface ElevenLabsAssistantProps {
  agentId: string
  storeName: string
  onClose: () => void
}

const ElevenLabsAssistant = ({ agentId, storeName, onClose }: ElevenLabsAssistantProps) => {
  const [isConnecting, setIsConnecting] = useState(false)

  const conversation = useConversation({
    onConnect: () => {
      console.log('Connected to ElevenLabs')
      setIsConnecting(false)
    },
    onDisconnect: () => {
      console.log('Disconnected from ElevenLabs')
    },
    onMessage: (message) => {
      console.log('Message:', message)
    },
    onError: (error) => {
      console.error('ElevenLabs error:', error)
      setIsConnecting(false)
    }
  })

  const startConversation = async () => {
    try {
      setIsConnecting(true)
      // Request microphone access first
      await navigator.mediaDevices.getUserMedia({ audio: true })
      
      // Get signed URL from our edge function
      const { data, error } = await supabase.functions.invoke('elevenlabs-signed-url', {
        body: { agentId }
      })
      
      if (error) {
        throw new Error(`Failed to get signed URL: ${error.message}`)
      }
      
      if (!data.signed_url) {
        throw new Error('No signed URL received')
      }
      
      // Start the conversation with the signed URL
      await conversation.startSession({ 
        signedUrl: data.signed_url 
      })
    } catch (error) {
      console.error('Failed to start conversation:', error)
      setIsConnecting(false)
    }
  }

  const endConversation = async () => {
    try {
      await conversation.endSession()
      onClose()
    } catch (error) {
      console.error('Failed to end conversation:', error)
      onClose()
    }
  }

  return (
    <div className="fixed inset-0 bg-background/95 backdrop-blur-xl z-50 flex items-center justify-center">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-secondary/5"></div>
      
      {/* Main Container */}
      <div className="relative flex flex-col items-center justify-center w-full max-w-md mx-auto px-8">
        
        {/* Header */}
        <div className="absolute top-4 left-0 right-0 flex items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse"></div>
            <span className="text-lg font-semibold text-foreground">{storeName}</span>
          </div>
          <Button 
            variant="ghost" 
            size="icon"
            onClick={conversation.status === 'connected' ? endConversation : onClose}
            className="hover:bg-primary/10 rounded-full transition-all duration-300"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Central Voice Interface */}
        <div className="flex flex-col items-center gap-12 mt-16">
          
          {/* Voice Widget Container */}
          <div className="relative flex items-center justify-center">
            
            {/* Animated background rings when active */}
            {conversation.status === 'connected' && (
              <>
                <div className="absolute inset-0 w-64 h-64 rounded-full bg-gradient-to-r from-primary/20 to-accent/20 blur-xl animate-pulse"></div>
                <div className="absolute inset-0 w-56 h-56 rounded-full border border-primary/30 animate-spin" style={{ animationDuration: '20s' }}></div>
                <div className="absolute inset-0 w-48 h-48 rounded-full border border-accent/20 animate-spin" style={{ animationDuration: '15s', animationDirection: 'reverse' }}></div>
              </>
            )}
            
            {/* Main Voice Interface */}
            <div 
              className={`relative w-40 h-40 rounded-full glass-card flex items-center justify-center group cursor-pointer transition-all duration-500 hover:scale-110 ${
                conversation.status === 'connected' ? 'glow-primary' : 'hover:glow-primary'
              }`}
              onClick={conversation.status === 'connected' ? endConversation : startConversation}
            >
              <div className="absolute inset-2 rounded-full bg-gradient-to-br from-primary/40 to-accent/40 blur-sm"></div>
              
              {/* Visual Content */}
              <div className="relative z-10 flex items-center justify-center w-full h-full">
                {conversation.status === 'connected' ? (
                  <div className="flex flex-col items-center gap-2">
                    {conversation.isSpeaking ? (
                      <Mic className="w-12 h-12 text-primary animate-pulse" />
                    ) : (
                      <MicOff className="w-12 h-12 text-primary-glow" />
                    )}
                  </div>
                ) : (
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-primary-glow animate-pulse shadow-lg shadow-primary/50">
                    <div className="w-full h-full rounded-full bg-gradient-to-tr from-white/20 to-transparent flex items-center justify-center">
                      <Mic className="w-8 h-8 text-white/80" />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Status Text */}
          <div className="text-center space-y-2">
            <h3 className="text-xl font-semibold gradient-text">AI Voice Assistant</h3>
            <p className="text-sm text-foreground-muted max-w-sm">
              {conversation.status === 'connected' ? 
                (conversation.isSpeaking ? 
                  "AI is speaking... Tap to end conversation" : 
                  "Listening... Speak now or tap to end") :
                (isConnecting ? 
                  "Connecting to voice assistant..." :
                  "Tap to start a voice conversation. I can help you discover products, answer questions, and provide personalized recommendations.")
              }
            </p>
          </div>

          {/* Action Button */}
          <Button 
            className={`px-8 py-3 rounded-full transition-all duration-300 ${
              conversation.status === 'connected' 
                ? 'bg-destructive hover:bg-destructive/90' 
                : 'bg-gradient-to-r from-primary to-primary-glow hover:from-primary-glow hover:to-accent glow-primary'
            }`}
            onClick={conversation.status === 'connected' ? endConversation : startConversation}
            disabled={isConnecting}
          >
            {isConnecting ? "Connecting..." : 
             conversation.status === 'connected' ? "End Conversation" : "Start Conversation"}
          </Button>
        </div>

        {/* Bottom Hint */}
        <div className="absolute bottom-8 text-center">
        </div>
      </div>
    </div>
  )
}

export default ElevenLabsAssistant