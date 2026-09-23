import React from 'react'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  icon?: React.ReactNode
  children: React.ReactNode
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  icon,
  children,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 cursor-pointer'

  const sizeStyles = {
    sm: 'px-2.5 py-1.5 text-xs',
    md: 'px-3.5 py-2 text-sm',
    lg: 'px-4 py-2.5 text-base',
  }

  const variantStyles = {
    primary:
      'bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-400/30 shadow-sm active:scale-[0.98]',
    secondary:
      'bg-slate-900 hover:bg-slate-800 text-slate-100 border border-slate-750 hover:border-slate-700 active:scale-[0.98]',
    outline:
      'bg-transparent hover:bg-slate-900 text-slate-200 hover:text-white border border-slate-750 hover:border-slate-700 active:scale-[0.98]',
    ghost:
      'bg-transparent hover:bg-slate-850 text-slate-400 hover:text-slate-100 active:scale-[0.98]',
    danger:
      'bg-rose-600 hover:bg-rose-500 text-white border border-rose-500/40 active:scale-[0.98]',
  }

  return (
    <button
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      disabled={disabled}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      {children}
    </button>
  )
}
