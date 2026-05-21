import React from 'react';

const SkeletonCard = () => {
  return (
    <div className="glass-card p-6 rounded-2xl flex flex-col gap-4 border border-white/5 bg-white/[0.02] relative overflow-hidden animate-pulse">
      {/* Glow Effect inside skeleton */}
      <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-purple-500/20 via-pink-500/20 to-transparent"></div>
      
      {/* Title & Badge */}
      <div className="flex justify-between items-start gap-4">
        <div className="h-6 bg-white/10 rounded-lg w-2/3"></div>
        <div className="h-5 bg-white/10 rounded-full w-20"></div>
      </div>
      
      {/* Description lines */}
      <div className="flex flex-col gap-2 my-2">
        <div className="h-3.5 bg-white/5 rounded w-full"></div>
        <div className="h-3.5 bg-white/5 rounded w-5/6"></div>
      </div>
      
      {/* Divider */}
      <div className="border-t border-white/5 my-1"></div>
      
      {/* Date & Actions */}
      <div className="flex justify-between items-center mt-1">
        <div className="h-4 bg-white/5 rounded w-1/3"></div>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-white/5"></div>
          <div className="w-8 h-8 rounded-lg bg-white/5"></div>
        </div>
      </div>
    </div>
  );
};

export const SkeletonLoader = ({ count = 3 }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonCard key={index} />
      ))}
    </div>
  );
};

export default SkeletonLoader;
