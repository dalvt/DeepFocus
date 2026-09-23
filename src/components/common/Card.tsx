import React from 'react'

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  className?: string
}

export const Card: React.FC<CardProps> = ({ children, className = '', ...props }) => {
  return (
    <div
      className={`rounded-xl border border-slate-750 bg-slate-900 p-5 transition-all duration-150 hover:border-slate-700 ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}
