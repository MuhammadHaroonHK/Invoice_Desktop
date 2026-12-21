import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

/**
 * Tailwind Merge does not know about the project's custom `text-*` type scale
 * stored in `styles/tokens.css`. Register those names as font-size utilities;
 * otherwise a class such as `text-caption-medium text-muted-foreground` is
 * treated as two text colours and the size is silently dropped.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "display",
            "h1",
            "h2",
            "h3",
            "body",
            "body-medium",
            "caption",
            "caption-medium",
            "overline",
          ],
        },
      ],
    },
  },
})

/**
 * Merge Tailwind classes while resolving conflicts.
 * Used by every UI primitive, so conditional class names stay predictable.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
