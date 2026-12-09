import { Button } from "@/components/ui/button"
import { Mic, Search, Compass, Zap } from "lucide-react"
import heroImage from "@/assets/hero-image.jpg"
import Logo from "@/components/ui/Logo"

interface HeroProps {
  onGetStarted: () => void
}

const Hero = ({ onGetStarted }: HeroProps) => {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-b from-background to-background-secondary dark">
      {/* Subtle background pattern */}
      <div className="absolute inset-0 opacity-[0.02] dark">
        <div className="absolute inset-0 dark" style={{
          backgroundImage: 'radial-gradient(circle at 25% 25%, hsl(var(--primary)) 1px, transparent 1px)',
          backgroundSize: '50px 50px'
        }} />
      </div>
      
      {/* Hero Content */}
      <div className="relative z-10 text-center max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Logo and Title */}
        <div className="mb-8 sm:mb-12">
          <div className="flex items-center justify-center gap-4 sm:gap-6 mb-6 sm:mb-8">
            <Logo size="xl" className="animate-subtle-pulse" />
          </div>
          
          {/* Main Title */}
          <h1 className="font-inter font-black text-4xl sm:text-6xl lg:text-7xl xl:text-8xl leading-tight mb-4 sm:mb-6">
            <span className="block animate-text-reveal bg-gradient-to-r from-foreground via-primary to-foreground bg-clip-text text-transparent">
              Sixth Sense
            </span>
          </h1>
        </div>
        {/* Subtitle */}
        <div className="mb-8 sm:mb-12 animate-fade-in-up" style={{ animationDelay: '0.2s', animationFillMode: 'both' }}>
          <p className="font-inter text-lg sm:text-xl lg:text-2xl font-medium text-primary mb-3 sm:mb-4">
            AI-Powered Social Commerce
          </p>
          <p className="font-inter text-base sm:text-lg lg:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Discover products through infinite exploration. Connect with AI store assistants. 
            Experience the future of social retail.
          </p>
        </div>
        
        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center mb-16 sm:mb-20 animate-fade-in-up" style={{ animationDelay: '0.4s', animationFillMode: 'both' }}>
          <Button 
            variant="default" 
            size="lg" 
            className="font-inter font-semibold text-base sm:text-lg px-8 py-3 sm:py-4 rounded-full bg-primary hover:bg-primary/90 transition-all duration-200 hover:scale-105 shadow-lg" 
            onClick={onGetStarted}
          >
            Get Started
          </Button>
          <Button 
            variant="outline" 
            size="lg" 
            className="font-inter font-semibold text-base sm:text-lg px-8 py-3 sm:py-4 rounded-full border-2 transition-all duration-200 hover:scale-105 text-white"
          >
            Learn More
          </Button>
        </div>

        {/* Features */}
        <div className="grid sm:grid-cols-3 gap-6 sm:gap-8 max-w-4xl mx-auto animate-fade-in-up" style={{ animationDelay: '0.6s', animationFillMode: 'both' }}>
          <div className="text-center p-6 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:bg-card/70 transition-all duration-300">
            <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
              <Compass className="w-6 h-6 text-primary" />
            </div>
            <h3 className="font-inter font-semibold text-lg mb-2">Infinite Discovery</h3>
            <p className="font-inter text-sm text-muted-foreground leading-relaxed">Navigate products intuitively in any direction</p>
          </div>
          
          <div className="text-center p-6 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:bg-card/70 transition-all duration-300">
            <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
              <Zap className="w-6 h-6 text-primary" />
            </div>
            <h3 className="font-inter font-semibold text-lg mb-2">AI Assistants</h3>
            <p className="font-inter text-sm text-muted-foreground leading-relaxed">Personalized AI for every retail experience</p>
          </div>
          
          <div className="text-center p-6 rounded-2xl bg-card/50 backdrop-blur border border-border/50 hover:bg-card/70 transition-all duration-300">
            <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
              <Search className="w-6 h-6 text-primary" />
            </div>
            <h3 className="font-inter font-semibold text-lg mb-2">Smart Clustering</h3>
            <p className="font-inter text-sm text-muted-foreground leading-relaxed">Intelligent product organization and discovery</p>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Hero