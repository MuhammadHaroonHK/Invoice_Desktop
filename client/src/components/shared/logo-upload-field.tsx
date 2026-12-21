import { ImagePlus, Upload } from "lucide-react"
import {
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { isDesktopRuntime } from "@/lib/desktop"
import { getErrorMessage } from "@/lib/http"
import { cn } from "@/lib/utils"

export interface UploadedLogo {
  url: string
  publicId: string
}

interface LogoUploadFieldProps {
  value: string | null
  monogram?: string
  disabled?: boolean
  onUpload: (dataUrl: string) => Promise<UploadedLogo>
  onChange: (value: UploadedLogo | null) => void
  successMessage?: string
  successDescription?: string
  className?: string
}

const MAX_IMAGE_BYTES = 2.5 * 1024 * 1024
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"]
/** Longest edge of the crop preview area, in CSS pixels. */
const STAGE_MAX = 280
const MIN_CROP_SIZE = 32
/** Longest edge of the cropped output, in image pixels. */
const OUTPUT_MAX_SIZE = 512

interface StageSize {
  width: number
  height: number
}

interface CropRect {
  x: number
  y: number
  width: number
  height: number
}

type ResizeHandle = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw"

type DragState =
  | {
      pointerId: number
      mode: "move"
      startX: number
      startY: number
      startRect: CropRect
    }
  | {
      pointerId: number
      mode: "resize"
      handle: ResizeHandle
      startX: number
      startY: number
      startRect: CropRect
    }

const RESIZE_HANDLES: ResizeHandle[] = [
  "nw",
  "n",
  "ne",
  "e",
  "se",
  "s",
  "sw",
  "w",
]

const HANDLE_POSITIONS: Record<ResizeHandle, string> = {
  nw: "-top-1.5 -left-1.5 cursor-nwse-resize",
  n: "-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize",
  ne: "-top-1.5 -right-1.5 cursor-nesw-resize",
  e: "top-1/2 -right-1.5 -translate-y-1/2 cursor-ew-resize",
  se: "-right-1.5 -bottom-1.5 cursor-nwse-resize",
  s: "left-1/2 -bottom-1.5 -translate-x-1/2 cursor-ns-resize",
  sw: "-bottom-1.5 -left-1.5 cursor-nesw-resize",
  w: "top-1/2 -left-1.5 -translate-y-1/2 cursor-ew-resize",
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result)
      else reject(new Error("Could not read the selected image."))
    }
    reader.onerror = () => reject(new Error("Could not read the selected image."))
    reader.readAsDataURL(file)
  })
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error("Could not load the selected image."))
    image.src = dataUrl
  })
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

/** Fit the whole image inside the preview area without cropping it. */
function fitStage(width: number, height: number): StageSize {
  const scale = Math.min(STAGE_MAX / width, STAGE_MAX / height)

  return { width: width * scale, height: height * scale }
}

/** Default crop selection: the largest square centered on the image. */
function centerSquareCrop(stage: StageSize): CropRect {
  const size = Math.min(stage.width, stage.height)

  return {
    x: (stage.width - size) / 2,
    y: (stage.height - size) / 2,
    width: size,
    height: size,
  }
}

function moveCrop(
  rect: CropRect,
  deltaX: number,
  deltaY: number,
  stage: StageSize,
): CropRect {
  return {
    ...rect,
    x: clamp(rect.x + deltaX, 0, stage.width - rect.width),
    y: clamp(rect.y + deltaY, 0, stage.height - rect.height),
  }
}

function resizeCrop(
  rect: CropRect,
  handle: ResizeHandle,
  deltaX: number,
  deltaY: number,
  stage: StageSize,
): CropRect {
  const minWidth = Math.min(MIN_CROP_SIZE, stage.width)
  const minHeight = Math.min(MIN_CROP_SIZE, stage.height)

  let left = rect.x
  let top = rect.y
  let right = rect.x + rect.width
  let bottom = rect.y + rect.height

  if (handle.includes("w")) left = clamp(left + deltaX, 0, right - minWidth)
  if (handle.includes("e"))
    right = clamp(right + deltaX, left + minWidth, stage.width)
  if (handle.includes("n")) top = clamp(top + deltaY, 0, bottom - minHeight)
  if (handle.includes("s"))
    bottom = clamp(bottom + deltaY, top + minHeight, stage.height)

  return { x: left, y: top, width: right - left, height: bottom - top }
}

/**
 * Shared logo picker with a crop step before the injected upload runs.
 */
export function LogoUploadField({
  value,
  monogram,
  disabled = false,
  onUpload,
  onChange,
  successMessage = "Logo uploaded",
  successDescription = "Save the form to apply it across your workspace.",
  className,
}: LogoUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const dragRef = useRef<DragState | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [cropOpen, setCropOpen] = useState(false)
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null)
  const [cropRect, setCropRect] = useState<CropRect | null>(null)

  const stage = sourceImage
    ? fitStage(sourceImage.naturalWidth, sourceImage.naturalHeight)
    : null

  function closeCropDialog() {
    if (isUploading) return
    setCropOpen(false)
    setSourceImage(null)
    setCropRect(null)
    dragRef.current = null
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""

    if (!file) return

    if (!ACCEPTED_TYPES.includes(file.type)) {
      toast.error("Choose a PNG, JPEG or WebP image.")
      return
    }

    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("The image is too large. Choose an image under 2.5 MB.")
      return
    }

    try {
      const dataUrl = await readAsDataUrl(file)
      const image = await loadImage(dataUrl)
      const imageStage = fitStage(image.naturalWidth, image.naturalHeight)

      setSourceImage(image)
      setCropRect(centerSquareCrop(imageStage))
      setCropOpen(true)
    } catch (error) {
      toast.error("Could not prepare the logo", {
        description: getErrorMessage(
          error,
          "Could not load the image. Please choose another file.",
        ),
      })
    }
  }

  function beginDrag(
    event: ReactPointerEvent<HTMLElement>,
    mode: "move" | "resize",
    handle?: ResizeHandle,
  ) {
    if (!cropRect) return

    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)

    const base = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startRect: cropRect,
    }

    dragRef.current =
      mode === "resize" && handle
        ? { ...base, mode: "resize", handle }
        : { ...base, mode: "move" }
  }

  function handleCropPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId || !stage) return

    const deltaX = event.clientX - drag.startX
    const deltaY = event.clientY - drag.startY

    setCropRect(
      drag.mode === "move"
        ? moveCrop(drag.startRect, deltaX, deltaY, stage)
        : resizeCrop(drag.startRect, drag.handle, deltaX, deltaY, stage),
    )
  }

  function handleCropPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId !== event.pointerId) return
    dragRef.current = null
  }

  function handleCropKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (!cropRect || !stage) return

    const step = event.shiftKey ? 10 : 1
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    const move = moves[event.key]

    if (!move) return

    event.preventDefault()
    setCropRect(moveCrop(cropRect, move[0], move[1], stage))
  }

  async function handleApplyCrop() {
    if (!sourceImage || !stage || !cropRect) return

    setIsUploading(true)

    try {
      const scaleX = sourceImage.naturalWidth / stage.width
      const scaleY = sourceImage.naturalHeight / stage.height
      const sourceX = cropRect.x * scaleX
      const sourceY = cropRect.y * scaleY
      const sourceWidth = cropRect.width * scaleX
      const sourceHeight = cropRect.height * scaleY
      const outputScale = Math.min(
        1,
        OUTPUT_MAX_SIZE / Math.max(sourceWidth, sourceHeight),
      )

      const canvas = document.createElement("canvas")
      canvas.width = Math.max(1, Math.round(sourceWidth * outputScale))
      canvas.height = Math.max(1, Math.round(sourceHeight * outputScale))
      const context = canvas.getContext("2d")

      if (!context) throw new Error("Could not crop the selected image.")

      // The local PDF writer embeds JPEG logos directly, so flatten desktop
      // uploads onto a white background and encode them as JPEG.
      const desktop = isDesktopRuntime()

      if (desktop) {
        context.fillStyle = "#ffffff"
        context.fillRect(0, 0, canvas.width, canvas.height)
      }

      context.imageSmoothingQuality = "high"
      context.drawImage(
        sourceImage,
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        0,
        0,
        canvas.width,
        canvas.height,
      )

      const croppedDataUrl = desktop
        ? canvas.toDataURL("image/jpeg", 0.9)
        : canvas.toDataURL("image/webp", 0.9)
      const uploaded = await onUpload(croppedDataUrl)
      onChange(uploaded)
      setCropOpen(false)
      setSourceImage(null)
      setCropRect(null)
      dragRef.current = null
      toast.success(successMessage, {
        description: successDescription,
      })
    } catch (error) {
      toast.error("Could not upload the logo", {
        description: getErrorMessage(
          error,
          "Could not upload the image. Please try again.",
        ),
      })
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <>
      <div className={cn("flex flex-col gap-2", className)}>
        <p className="text-caption-medium text-muted-foreground">Logo</p>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <span className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-control border border-border bg-primary-subtle">
            {value ? (
              <img
                src={value}
                alt="Logo preview"
                className="size-full bg-white object-contain p-1.5"
              />
            ) : monogram ? (
              <span className="text-[22px] leading-none font-bold text-primary">
                {monogram}
              </span>
            ) : (
              <ImagePlus className="size-6 text-primary" aria-hidden />
            )}
          </span>

          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={inputRef}
                type="file"
                accept={ACCEPTED_TYPES.join(",")}
                className="sr-only"
                onChange={(event) => {
                  void handleFileChange(event)
                }}
                disabled={disabled || isUploading}
              />

              <Button
                type="button"
                variant="secondary"
                size="md"
                loading={isUploading}
                disabled={disabled}
                leftIcon={Upload}
                onClick={() => inputRef.current?.click()}
              >
                {isUploading ? "Uploading…" : "Upload logo"}
              </Button>

              {value ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  disabled={disabled || isUploading}
                  onClick={() => onChange(null)}
                >
                  Remove logo
                </Button>
              ) : null}
            </div>

            <p className="text-caption text-subtle-foreground">
              PNG, JPG or WebP · up to 2.5 MB. Square images work best.
            </p>
          </div>
        </div>
      </div>

      <Dialog
        open={cropOpen}
        onOpenChange={(open) => {
          if (!open) closeCropDialog()
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Crop your logo</DialogTitle>
            <DialogDescription>
              Drag the crop box over the image, or drag its handles to resize
              the selection.
            </DialogDescription>
          </DialogHeader>

          {sourceImage && stage && cropRect ? (
            <div className="flex flex-col items-center gap-3">
              <div
                className="relative touch-none rounded-lg bg-muted"
                style={{ width: stage.width, height: stage.height }}
                onPointerMove={handleCropPointerMove}
                onPointerUp={handleCropPointerUp}
                onPointerCancel={handleCropPointerUp}
              >
                <img
                  src={sourceImage.src}
                  alt="Logo crop preview"
                  draggable={false}
                  className="pointer-events-none absolute inset-0 size-full rounded-lg select-none"
                />

                {/* Dim the image outside the crop selection. */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 top-0 bg-[rgba(15,23,42,0.45)]"
                  style={{ height: cropRect.y }}
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-[rgba(15,23,42,0.45)]"
                  style={{
                    height: stage.height - cropRect.y - cropRect.height,
                  }}
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute left-0 bg-[rgba(15,23,42,0.45)]"
                  style={{
                    top: cropRect.y,
                    height: cropRect.height,
                    width: cropRect.x,
                  }}
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute right-0 bg-[rgba(15,23,42,0.45)]"
                  style={{
                    top: cropRect.y,
                    height: cropRect.height,
                    width: stage.width - cropRect.x - cropRect.width,
                  }}
                />

                <div
                  role="group"
                  aria-label="Crop selection. Drag to move it or use the arrow keys to nudge it."
                  tabIndex={0}
                  className="absolute cursor-move touch-none outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  style={{
                    left: cropRect.x,
                    top: cropRect.y,
                    width: cropRect.width,
                    height: cropRect.height,
                  }}
                  onPointerDown={(event) => beginDrag(event, "move")}
                  onKeyDown={handleCropKeyDown}
                >
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0 border-2 border-white shadow-[0_0_0_1px_rgba(15,23,42,0.45)]"
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0"
                  >
                    <span className="absolute inset-y-0 left-1/3 w-px bg-white/40" />
                    <span className="absolute inset-y-0 left-2/3 w-px bg-white/40" />
                    <span className="absolute inset-x-0 top-1/3 h-px bg-white/40" />
                    <span className="absolute inset-x-0 top-2/3 h-px bg-white/40" />
                  </span>

                  {RESIZE_HANDLES.map((handle) => (
                    <span
                      key={handle}
                      onPointerDown={(event) =>
                        beginDrag(event, "resize", handle)
                      }
                      className={cn(
                        "absolute z-10 size-3 rounded-full border-2 border-white bg-primary shadow-[0_1px_3px_rgba(15,23,42,0.5)] after:absolute after:-inset-2",
                        HANDLE_POSITIONS[handle],
                      )}
                    />
                  ))}
                </div>
              </div>

              <p className="text-caption text-subtle-foreground">
                Drag inside the box to move it. Drag a handle to resize.
              </p>
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              disabled={isUploading}
              onClick={closeCropDialog}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              loading={isUploading}
              disabled={!sourceImage || !cropRect}
              onClick={() => {
                void handleApplyCrop()
              }}
            >
              Use cropped logo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
