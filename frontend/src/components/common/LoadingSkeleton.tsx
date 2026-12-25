import React from 'react';

interface LoadingSkeletonProps {
  type?: 'card' | 'table' | 'text' | 'dashboard';
  count?: number;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({ type = 'text', count = 3 }) => {
  if (type === 'dashboard') {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-200 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-72 bg-slate-200 rounded-xl" />
          <div className="h-72 bg-slate-200 rounded-xl" />
        </div>
      </div>
    );
  }

  if (type === 'card') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
        {Array.from({ length: count }).map((_, idx) => (
          <div key={idx} className="h-44 bg-slate-200 rounded-xl p-4 space-y-3">
            <div className="h-4 bg-slate-300 rounded-xs w-3/4" />
            <div className="h-3 bg-slate-300 rounded-xs w-1/2" />
            <div className="h-10 bg-slate-300 rounded-xs w-full mt-4" />
          </div>
        ))}
      </div>
    );
  }

  if (type === 'table') {
    return (
      <div className="space-y-3 animate-pulse">
        <div className="h-10 bg-slate-200 rounded-lg w-full" />
        {Array.from({ length: count }).map((_, idx) => (
          <div key={idx} className="h-12 bg-slate-100 rounded-lg w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2 animate-pulse">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="h-4 bg-slate-200 rounded-xs w-full" />
      ))}
    </div>
  );
};
