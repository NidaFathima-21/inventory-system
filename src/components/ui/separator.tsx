import * as React from 'react'

export function Separator({ className = '', ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`my-4 h-px bg-slate-200 ${className}`} {...props} />
}
