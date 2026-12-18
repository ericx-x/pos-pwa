import * as React from "react";
import { cx } from "@/lib/utils";
import styles from "./input.module.css";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  shape?: "default" | "pill" | "circle";
}

/**
 * Input primitive with pill/circle shapes and token-driven focus states.
 */
const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", shape = "default", ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cx(styles["input"], styles[`shape-${shape}`], className)}
      {...props}
    />
  )
);
Input.displayName = "Input";

export { Input };
