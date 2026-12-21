interface FullPageLoaderProps {
  label?: string
  brandName?: string
  logoUrl?: string | null
  subtitle?: string
}

/**
 * Figma-aligned Splash screen displayed during app initialization/booting.
 */
export function FullPageLoader({
  label = "Loading…",
  brandName = "PrintFix",
  logoUrl = null,
  subtitle = "Repair Shop Billing System",
}: FullPageLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex min-h-dvh flex-col items-center justify-between bg-slate-900 pb-[40px] pt-[271px] text-white select-none"
    >
      {/* Brand & Loader Container */}
      <div className="flex flex-col items-center gap-[20px]">
        {/* Logo Card */}
        <div className="flex size-[96px] items-center justify-center overflow-hidden rounded-[24px] bg-brand-600 shadow-[0px_16px_40px_rgba(38,99,235,0.45)]">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt=""
              className="size-full bg-white object-contain p-3"
            />
          ) : (
            /* Logo SVG (Reconstructed from Figma vectors) */
            <svg
              width="48"
              height="48"
              viewBox="0 0 48 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="size-[48px]"
              aria-hidden="true"
            >
              {/* Top Vector */}
              <path
                d="M12 4H36V18H12V4Z"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Middle Vector */}
              <path
                d="M4 18H44V36H4V18Z"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Bottom Vector */}
              <path
                d="M12 28H36V44H12V28Z"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>

        {/* Text Frame */}
        <div className="flex flex-col items-center gap-[6px] pt-[8px]">
          <h1 className="font-sans text-[40px] font-bold leading-[48px] text-white">
            {brandName}
          </h1>
          <p className="font-sans text-[14px] font-normal leading-[20px] text-slate-300">
            {subtitle}
          </p>
        </div>

        {/* Loader Progress & Label */}
        <div className="flex flex-col items-center gap-[10px] pt-[28px]">
          {/* Progress Track */}
          <div className="relative h-[4px] w-[220px] overflow-hidden rounded-[2px] bg-slate-800">
            <div className="absolute top-0 bottom-0 w-[140px] animate-[pulse_1.5s_ease-in-out_infinite] rounded-[2px] bg-brand-400" />
          </div>
          {/* Caption */}
          <span className="font-sans text-[12px] font-normal leading-[16px] text-slate-500">
            {label}
          </span>
        </div>
      </div>

      {/* Footer Details */}
      <div className="flex flex-col items-center gap-[6px]">
        <div className="flex items-center gap-[6px] font-sans text-[14px] leading-[20px]">
          <span className="font-normal text-slate-500">Powered By:</span>
          <span className="font-medium text-white">AS Soft Technologies</span>
        </div>
        <span className="font-sans text-[12px] font-normal leading-[16px] text-slate-500">
          Version 1.0
        </span>
      </div>
    </div>
  )
}