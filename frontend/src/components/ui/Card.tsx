import { ReactNode } from "react";

type CardProps = {
  children: ReactNode;
  className?: string;
  elevated?: boolean;
  padding?: "sm" | "md" | "lg";
};

const paddingClass = {
  sm: "p-4",
  md: "p-5",
  lg: "p-6",
};

export function Card({
  children,
  className = "",
  elevated = false,
  padding = "md",
}: CardProps) {
  return (
    <div
      className={`card ${elevated ? "card-elevated" : ""} ${paddingClass[padding]} ${className}`}
    >
      {children}
    </div>
  );
}
