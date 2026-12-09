import { cn } from "@/lib/utils"

interface LogoProps {
  size?: "sm" | "md" | "lg" | "xl"
  className?: string
}

const Logo = ({ size = "md", className }: LogoProps) => {
  const sizeClasses = {
    sm: "w-8 h-8",
    md: "w-12 h-12", 
    lg: "w-16 h-16",
    xl: "w-24 h-24"
  }

  return (
    <div className={cn(sizeClasses[size], "relative", className)}>
      <img 
        src="/brand/logo.png"
        alt="Sixth Sense Logo" 
        className="w-full h-full object-contain opacity-90 filter brightness-125 contrast-110"
        onError={(e) => {
          // Fallback to a styled S logo if image fails to load
          const target = e.currentTarget as HTMLImageElement;
          target.style.display = 'none';
          const fallback = target.nextElementSibling as HTMLElement;
          if (fallback) fallback.style.display = 'flex';
        }}
      />
      <div 
        className="w-full h-full absolute inset-0 flex items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 via-muted/15 to-accent/10 text-primary font-inter font-bold text-lg border border-border/30 backdrop-blur-sm"
        style={{ display: 'none' }}
      >
        S
      </div>
    </div>
  )
}

export default Logo