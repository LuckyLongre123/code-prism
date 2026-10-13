import React from 'react';

interface PointerBadgeProps {
  name: string;
}

export function PointerBadge({ name }: PointerBadgeProps) {
  const normalized = name.toLowerCase();

  let colorClasses = 'bg-panel-border text-foreground border-border';
  if (normalized === 'head' || normalized === 'curr' || normalized === 'slow') {
    colorClasses = 'bg-easy/20 text-easy border-easy/40';
  } else if (normalized === 'fast') {
    colorClasses = 'bg-medium/20 text-medium border-medium/40';
  } else if (normalized === 'prev') {
    colorClasses = 'bg-lc-blue/20 text-lc-blue border-lc-blue/40';
  } else if (normalized.includes('trunc') || normalized.includes('limit')) {
    colorClasses = 'bg-medium/20 text-medium border-medium/50';
  }

  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider shadow-xs ${colorClasses}`}
    >
      {name}
    </span>
  );
}
