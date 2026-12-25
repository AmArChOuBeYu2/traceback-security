import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium tracking-wide whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        default: "border-line bg-surface-elevated text-slate-300",
        cyan: "border-sky-500/25 bg-sky-500/10 text-sky-300",
        emerald: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
        destructive: "border-rose-500/30 bg-rose-500/10 text-rose-300",
        red: "border-rose-500/30 bg-rose-500/10 text-rose-300",
        amber: "border-amber-500/30 bg-amber-500/10 text-amber-300",
        outline: "border-line text-slate-400 bg-transparent",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
