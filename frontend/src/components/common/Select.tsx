import React, { SelectHTMLAttributes, forwardRef } from 'react';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: { value: string; label: string }[];
  error?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, options, error, className = '', ...props }, ref) => {
    return (
      <div className="w-full">
        {label && <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">{label}</label>}
        <select
          ref={ref}
          className={`w-full bg-white border ${
            error ? 'border-rose-400 focus:ring-rose-500' : 'border-slate-300 focus:ring-brand-500'
          } rounded-lg text-sm text-slate-900 py-2.5 px-3 focus:outline-none focus:ring-2 focus:border-transparent transition-all shadow-2xs ${className}`}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {error && <p className="mt-1 text-xs text-rose-600 font-medium">{error}</p>}
      </div>
    );
  }
);

Select.displayName = 'Select';
