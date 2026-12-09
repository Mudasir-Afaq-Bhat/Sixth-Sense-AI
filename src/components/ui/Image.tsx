import { useState, useCallback } from 'react'

interface ImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string
  alt: string
  fallbackSrc?: string
  onError?: () => void
}

export const Image = ({ 
  src, 
  alt, 
  fallbackSrc = '/placeholder.svg', 
  onError,
  className,
  ...props 
}: ImageProps) => {
  const [imageSrc, setImageSrc] = useState(src)
  const [hasError, setHasError] = useState(false)

  const handleError = useCallback(() => {
    if (!hasError) {
      setHasError(true)
      
      // Try to convert Unsplash URLs to use proxy approach
      if (src.includes('unsplash.com')) {
        const proxyUrl = `/api/proxy-image?url=${encodeURIComponent(src)}`
        setImageSrc(proxyUrl)
        return
      }
      
      // Fall back to default image
      setImageSrc(fallbackSrc)
      onError?.()
    }
  }, [src, fallbackSrc, onError, hasError])

  const handleLoad = useCallback(() => {
    // Reset error state on successful load
    setHasError(false)
  }, [])

  return (
    <img
      src={imageSrc}
      alt={alt}
      className={className}
      onError={handleError}
      onLoad={handleLoad}
      crossOrigin="anonymous"
      referrerPolicy="no-referrer"
      {...props}
    />
  )
}