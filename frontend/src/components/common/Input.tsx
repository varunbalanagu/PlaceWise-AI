import React, { InputHTMLAttributes, forwardRef } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, leftIcon, className = '', ...props }, ref) => {
    return (
      <div className="w-full">
        {label && <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">{label}</label>}
        <div className="relative">
          {leftIcon && <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">{leftIcon}</div>}
          <input
            ref={ref}
            className={`w-full bg-white border ${
              error ? 'border-rose-400 focus:ring-rose-500' : 'border-slate-300 focus:ring-brand-500'
            } rounded-lg text-sm text-slate-900 placeholder:text-slate-400 py-2.5 ${
              leftIcon ? 'pl-10' : 'pl-3'
            } pr-3 focus:outline-none focus:ring-2 focus:border-transparent transition-all shadow-2xs ${className}`}
            {...props}
          />
        </div>
        {error ? (
          <p className="mt-1 text-xs text-rose-600 font-medium">{error}</p>
        ) : helperText ? (
          <p className="mt-1 text-xs text-slate-500">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
