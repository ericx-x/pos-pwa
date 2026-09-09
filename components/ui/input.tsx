import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  shape?: "default" | "pill" | "circle";
}

/**
 * Clean input component with optional 50% rounded (pill) border and smooth ease-in focus transitions.
 */
const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, shape = "default", ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full bg-white px-4 py-2 text-sm shadow-sm file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 transition-all duration-200 ease-in",
          shape === "pill" ? "rounded-full px-4" : shape === "circle" ? "rounded-[50%]" : "rounded-full",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
