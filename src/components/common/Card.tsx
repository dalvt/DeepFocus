import React from 'react'

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  className?: string
}

export const Card: React.FC<CardProps> = ({ children, className = '', ...props }) => {
  return (
    <div
      className={`rounded-2xl border border-slate-800 bg-slate-900/70 backdrop-blur-md p-6 shadow-sm shadow-black/40 transition duration-200 hover:border-slate-700/80 ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}
