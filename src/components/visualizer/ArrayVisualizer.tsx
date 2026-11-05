'use client';

import React from 'react';
import { ProblemDef } from '@/types';
import { UniversalDebugger } from './UniversalDebugger';

export interface ArrayVisualizerProps {
  problem: ProblemDef;
}

export function ArrayVisualizer({ problem }: ArrayVisualizerProps) {
  return <UniversalDebugger problem={problem} />;
}
