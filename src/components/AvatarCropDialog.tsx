import { useState, useRef, useCallback, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'

interface AvatarCropDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  imageFile: File | null
  onCrop: (croppedBlob: Blob) => void
}

export default function AvatarCropDialog({ open, onOpenChange, imageFile, onCrop }: AvatarCropDialogProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [scale, setScale] = useState([1])
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [lastTouchDistance, setLastTouchDistance] = useState(0)
  const [initialScale, setInitialScale] = useState(1)

  const CROP_SIZE = 300
  const CANVAS_SIZE = 400

  useEffect(() => {
    if (!imageFile) return

    const img = new Image()
    img.onload = () => {
      setImage(img)
      
      // Calculate initial scale to fit the entire image within the crop circle
      const scaleToFitWidth = CROP_SIZE / img.width
      const scaleToFitHeight = CROP_SIZE / img.height
      const fitScale = Math.min(scaleToFitWidth, scaleToFitHeight)
      
      setInitialScale(fitScale)
      setScale([fitScale])
      
      // Center the image
      const containerCenterX = CANVAS_SIZE / 2
      const containerCenterY = CANVAS_SIZE / 2
      setPosition({
        x: containerCenterX - (img.width * fitScale) / 2,
        y: containerCenterY - (img.height * fitScale) / 2
      })
    }
    img.src = URL.createObjectURL(imageFile)

    return () => {
      URL.revokeObjectURL(img.src)
    }
  }, [imageFile])

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !image) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Clear canvas
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)

    // Draw image
    ctx.drawImage(
      image,
      position.x,
      position.y,
      image.width * scale[0],
      image.height * scale[0]
    )

    // Draw circular crop overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)

    // Create circular cutout
    ctx.globalCompositeOperation = 'destination-out'
    ctx.beginPath()
    ctx.arc(CANVAS_SIZE / 2, CANVAS_SIZE / 2, CROP_SIZE / 2, 0, Math.PI * 2)
    ctx.fill()

    // Draw circle border
    ctx.globalCompositeOperation = 'source-over'
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(CANVAS_SIZE / 2, CANVAS_SIZE / 2, CROP_SIZE / 2, 0, Math.PI * 2)
    ctx.stroke()
  }, [image, position, scale])

  useEffect(() => {
    drawCanvas()
  }, [drawCanvas])

  const getTouchDistance = (touches: React.TouchList) => {
    if (touches.length < 2) return 0
    const touch1 = touches[0]
    const touch2 = touches[1]
    return Math.sqrt(
      Math.pow(touch2.clientX - touch1.clientX, 2) +
      Math.pow(touch2.clientY - touch1.clientY, 2)
    )
  }

  const getTouchCenter = (touches: React.TouchList) => {
    if (touches.length === 1) {
      return { x: touches[0].clientX, y: touches[0].clientY }
    }
    return {
      x: (touches[0].clientX + touches[1].clientX) / 2,
      y: (touches[0].clientY + touches[1].clientY) / 2
    }
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    e.preventDefault()
    
    if (e.touches.length === 1) {
      // Single finger - start drag
      setIsDragging(true)
      setDragStart({ x: e.touches[0].clientX - position.x, y: e.touches[0].clientY - position.y })
    } else if (e.touches.length === 2) {
      // Two fingers - start pinch
      setIsDragging(false)
      setLastTouchDistance(getTouchDistance(e.touches))
    }
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    e.preventDefault()
    
    if (e.touches.length === 1 && isDragging) {
      // Single finger drag
      setPosition({
        x: e.touches[0].clientX - dragStart.x,
        y: e.touches[0].clientY - dragStart.y
      })
    } else if (e.touches.length === 2) {
      // Two finger pinch
      const currentDistance = getTouchDistance(e.touches)
      if (lastTouchDistance > 0) {
        const scaleChange = currentDistance / lastTouchDistance
        const newScale = Math.max(initialScale, Math.min(3, scale[0] * scaleChange))
        setScale([newScale])
      }
      setLastTouchDistance(currentDistance)
    }
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    e.preventDefault()
    
    if (e.touches.length === 0) {
      setIsDragging(false)
      setLastTouchDistance(0)
    } else if (e.touches.length === 1) {
      // Switch back to drag mode if only one finger remains
      setIsDragging(true)
      setDragStart({ x: e.touches[0].clientX - position.x, y: e.touches[0].clientY - position.y })
      setLastTouchDistance(0)
    }
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true)
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return
    
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    })
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const handleCrop = () => {
    const canvas = canvasRef.current
    if (!canvas || !image) return

    // Create a new canvas for the cropped result
    const cropCanvas = document.createElement('canvas')
    cropCanvas.width = CROP_SIZE
    cropCanvas.height = CROP_SIZE
    const cropCtx = cropCanvas.getContext('2d')
    if (!cropCtx) return

    // Calculate the crop area on the source image
    const centerX = CANVAS_SIZE / 2
    const centerY = CANVAS_SIZE / 2
    const cropRadius = CROP_SIZE / 2

    // Create circular clipping path
    cropCtx.beginPath()
    cropCtx.arc(cropRadius, cropRadius, cropRadius, 0, Math.PI * 2)
    cropCtx.clip()

    // Draw the image portion that's within the crop circle
    const sourceX = centerX - cropRadius - position.x
    const sourceY = centerY - cropRadius - position.y
    
    cropCtx.drawImage(
      image,
      sourceX / scale[0],
      sourceY / scale[0],
      (CROP_SIZE) / scale[0],
      (CROP_SIZE) / scale[0],
      0,
      0,
      CROP_SIZE,
      CROP_SIZE
    )

    // Convert to blob and call onCrop
    cropCanvas.toBlob((blob) => {
      if (blob) {
        onCrop(blob)
        onOpenChange(false)
      }
    }, 'image/png', 1.0)
  }

  if (!imageFile) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Crop Your Avatar</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div 
            ref={containerRef}
            className="relative mx-auto bg-gray-100 rounded-lg overflow-hidden cursor-move touch-none"
            style={{ width: CANVAS_SIZE, height: CANVAS_SIZE }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <canvas
              ref={canvasRef}
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              className="pointer-events-none"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Zoom</label>
            <Slider
              value={scale}
              onValueChange={setScale}
              min={initialScale}
              max={3}
              step={0.1}
              className="w-full"
            />
          </div>

          <p className="text-sm text-muted-foreground text-center">
            Drag to position • Pinch to zoom • Use slider to adjust zoom
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleCrop}>
            Crop & Upload
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}