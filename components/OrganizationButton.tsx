"use client";

import { useOrganizationStyles } from "@/lib/hooks/useOrganizationStyles";
import { ReactNode } from "react";

interface OrganizationButtonProps {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  variant?: "primary" | "secondary" | "accent";
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
}

export default function OrganizationButton({
  children,
  onClick,
  href,
  variant = "primary",
  className = "",
  disabled = false,
  type = "button",
}: OrganizationButtonProps) {
  const styles = useOrganizationStyles();

  const getStyle = () => {
    switch (variant) {
      case "secondary":
        return {
          backgroundColor: styles.secondary,
          color: "#ffffff",
        };
      case "accent":
        return {
          backgroundColor: styles.accent,
          color: "#ffffff",
        };
      default:
        return {
          backgroundColor: styles.primary,
          color: "#ffffff",
        };
    }
  };

  const getHoverStyle = () => {
    switch (variant) {
      case "secondary":
        return styles.secondaryHover;
      case "accent":
        return styles.accentHover;
      default:
        return styles.primaryHover;
    }
  };

  const baseClassName = `px-4 py-2 text-white rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${className}`;
  const style = getStyle();
  const hoverColor = getHoverStyle();

  const handleMouseEnter = (e: React.MouseEvent<HTMLElement>) => {
    if (!disabled) {
      e.currentTarget.style.backgroundColor = hoverColor;
    }
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLElement>) => {
    if (!disabled) {
      e.currentTarget.style.backgroundColor = style.backgroundColor;
    }
  };

  if (href) {
    return (
      <a
        href={href}
        className={baseClassName}
        style={style}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={baseClassName}
      style={style}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {children}
    </button>
  );
}

