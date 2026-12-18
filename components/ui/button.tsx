import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cx } from "@/lib/utils";
import styles from "./button.module.css";

type ButtonVariant =
  | "default"
  | "destructive"
  | "outline"
  | "secondary"
  | "ghost"
  | "link"
  | "posAction"
  | "posSecondary";

type ButtonSize = "default" | "sm" | "lg" | "icon" | "iconSm" | "iconLg" | "pill";
type ButtonShape = "default" | "circle" | "pill" | "rounded";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
}

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  default: styles["variant-default"],
  destructive: styles["variant-destructive"],
  outline: styles["variant-outline"],
  secondary: styles["variant-secondary"],
  ghost: styles["variant-ghost"],
  link: styles["variant-ghost"],
  posAction: styles["variant-pos-action"],
  posSecondary: styles["variant-pos-secondary"],
};

const SIZE_CLASS: Record<ButtonSize, string> = {
  default: styles["size-default"],
  sm: styles["size-sm"],
  lg: styles["size-lg"],
  icon: styles["size-icon"],
  iconSm: styles["size-icon-sm"],
  iconLg: styles["size-icon-lg"],
  pill: styles["size-pill"],
};

const SHAPE_CLASS: Record<ButtonShape, string> = {
  default: "",
  circle: styles["shape-circle"],
  pill: styles["shape-pill"],
  rounded: styles["shape-rounded"],
};

/**
 * Accessible button primitive with CSS Module variants and optional slot composition.
 */
const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "default",
      size = "default",
      shape = "default",
      asChild = false,
      ...props
    },
    ref
  ) => {
    const Component = asChild ? Slot : "button";

    return (
      <Component
        ref={ref}
        className={cx(
          styles["button"],
          VARIANT_CLASS[variant],
          SIZE_CLASS[size],
          SHAPE_CLASS[shape],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button };
