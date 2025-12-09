import * as React from "react"
import { cn } from "@/lib/utils"

export interface ToggleProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  pressed?: boolean
  onPressedChange?: (pressed: boolean) => void
}

const Toggle = React.forwardRef<HTMLButtonElement, ToggleProps>(
  ({ className, pressed, onPressedChange, ...props }, ref) => {
    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      onPressedChange?.(!pressed)
      props.onClick?.(event)
    }

    return (
      <div className="flex items-center space-x-2">
        <span className={cn(
          "text-xs font-medium transition-colors",
          pressed ? "text-gray-500" : "text-gray-900"
        )}>
          Inactive
        </span>
        <button
          type="button"
          ref={ref}
          className={cn(
            "relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
            pressed ? "bg-green-600" : "bg-gray-200",
            className
          )}
          onClick={handleClick}
          {...props}
        >
          <span
            className={cn(
              "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
              pressed ? "translate-x-6" : "translate-x-1"
            )}
          />
        </button>
        <span className={cn(
          "text-xs font-medium transition-colors",
          pressed ? "text-green-600" : "text-gray-500"
        )}>
          Active
        </span>
      </div>
    )
  }
)
Toggle.displayName = "Toggle"

export { Toggle }
