import { cva, type VariantProps } from "class-variance-authority"

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
        // Sixth Sense variants
        cyber: "bg-primary text-primary-foreground hover:bg-primary-dark transition-glow hover:glow-primary",
        neon: "bg-background-tertiary text-foreground border border-primary hover:bg-primary hover:text-primary-foreground transition-glow hover:glow-primary",
        glass: "glass-card text-foreground hover:bg-card-glass/80 transition-glow hover:glow-soft",
        hero: "bg-gradient-to-r from-primary to-secondary text-primary-foreground hover:shadow-lg transition-glow hover:glow-primary",
        accent: "bg-accent text-accent-foreground hover:bg-accent-glow transition-glow hover:glow-accent"
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
        xl: "h-14 rounded-lg px-12 text-lg"
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export type ButtonVariants = VariantProps<typeof buttonVariants>