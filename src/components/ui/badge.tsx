import * as React from 'react'

const variants = {
  default: 'bg-slate-100 text-slate-900',
  secondary: 'bg-slate-200 text-slate-900',
  destructive: 'bg-red-100 text-red-700',
  outline: 'border border-slate-200 bg-white text-slate-700',
} as const

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: keyof typeof variants
}

export function Badge({ className = '', variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${variants[variant]} ${className}`}
      {...props}
    />
  )
}
