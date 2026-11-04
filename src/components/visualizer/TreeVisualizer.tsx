'use client';

import React, { useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  ReactFlowProvider,
  Node,
  Edge,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ProblemDef } from '@/types';
import { useExecutionStore } from '@/lib/store/execution-store';
import { StandardExecutionPanel } from './StandardExecutionPanel';
import { EmptyState } from '../workspace/EmptyState';
import {
  Code2,
  Layers,
  Maximize,
  Minimize,
} from 'lucide-react';

export interface TreeVisualizerProps {
  problem: ProblemDef;
}

export function TreeVisualizer({ problem }: TreeVisualizerProps) {
  const isDebugMode = useExecutionStore((state) => state.isDebugMode);
  const frames = useExecutionStore((state) => state.frames);
  const currentStep = useExecutionStore((state) => state.currentStep);
  const isFullscreen = useExecutionStore((state) => state.visualizerFullscreen);
  const setVisualizerFullscreen = useExecutionStore((state) => state.setVisualizerFullscreen);
  const isFloatingCodeOpen = useExecutionStore((state) => state.isFloatingCodeOpen);
  const toggleFloatingCode = useExecutionStore((state) => state.toggleFloatingCode);
  const isCallStackOpen = useExecutionStore((state) => state.isCallStackOpen);
  const toggleCallStack = useExecutionStore((state) => state.toggleCallStack);

  const currentFrame = frames && frames.length > 0 ? frames[currentStep] : null;

  return (
    <StandardExecutionPanel problem={problem} visualizerTabTitle="Visualizer">
      {({ activeTestCase }) => {
        // Build tree nodes and edges for React Flow
        const { flowNodes, flowEdges } = (() => {
          const nodes: Node[] = [];
          const edges: Edge[] = [];

          // 1. If frame.nodes contains live TreeNodes, render dynamically from live heap
          if (currentFrame?.nodes && Object.keys(currentFrame.nodes).length > 0) {
            const nodeMap = currentFrame.nodes;
            const isTreeNodeMap = Object.values(nodeMap).some(
              (n) => n.leftId !== undefined || n.rightId !== undefined
            );

            if (isTreeNodeMap) {
              const childrenSet = new Set<string>();
              for (const node of Object.values(nodeMap)) {
                if (node.leftId) childrenSet.add(node.leftId);
                if (node.rightId) childrenSet.add(node.rightId);
              }

              let rootId = Object.keys(nodeMap).find((id) => !childrenSet.has(id));
              if (!rootId && Object.keys(nodeMap).length > 0) {
                rootId = Object.keys(nodeMap)[0];
              }

              if (rootId) {
                const nodePositions = new Map<string, { x: number; y: number }>();
                const assignPositions = (
                  id: string,
                  x: number,
                  y: number,
                  offset: number
                ) => {
                  nodePositions.set(id, { x, y });
                  const node = nodeMap[id];
                  if (!node) return;

                  if (node.leftId && nodeMap[node.leftId]) {
                    assignPositions(node.leftId, x - offset, y + 80, Math.max(35, offset / 2));
                  }
                  if (node.rightId && nodeMap[node.rightId]) {
                    assignPositions(node.rightId, x + offset, y + 80, Math.max(35, offset / 2));
                  }
                };

                assignPositions(rootId, 250, 40, 100);

                for (const [id, pos] of nodePositions.entries()) {
                  const node = nodeMap[id];
                  if (!node) continue;

                  const isInspected = node.isInspected;
                  nodes.push({
                    id,
                    position: pos,
                    data: {
                      label: (
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-full border font-mono font-bold text-sm shadow-md transition-all ${
                            isInspected
                              ? 'border-amber-400 bg-amber-400/30 text-amber-300 ring-2 ring-amber-400'
                              : 'border-sky-400 bg-panel text-sky-300'
                          }`}
                        >
                          {String((node as any).val ?? (node as any).value ?? '?')}
                        </div>
                      ),
                    },
                    style: { background: 'transparent', border: 'none', padding: 0 },
                  });

                  if (node.leftId && nodePositions.has(node.leftId)) {
                    edges.push({
                      id: `e-${id}-${node.leftId}`,
                      source: id,
                      target: node.leftId,
                      style: { stroke: '#38bdf8', strokeWidth: 2 },
                      markerEnd: { type: MarkerType.ArrowClosed, color: '#38bdf8' },
                    });
                  }
                  if (node.rightId && nodePositions.has(node.rightId)) {
                    edges.push({
                      id: `e-${id}-${node.rightId}`,
                      source: id,
                      target: node.rightId,
                      style: { stroke: '#38bdf8', strokeWidth: 2 },
                      markerEnd: { type: MarkerType.ArrowClosed, color: '#38bdf8' },
                    });
                  }
                }

                return { flowNodes: nodes, flowEdges: edges };
              }
            }
          }

          // 2. Parse array representation from testcase fallback
          let treeArray: (number | null)[] = [];
          const input = activeTestCase?.input;
          if (Array.isArray(input)) {
            treeArray = input;
          } else if (input && typeof input === 'object') {
            const rootVal = (input as any).root;
            if (Array.isArray(rootVal)) {
              treeArray = rootVal;
            } else {
              for (const val of Object.values(input)) {
                if (Array.isArray(val)) {
                  treeArray = val;
                  break;
                }
              }
            }
          }

          if (treeArray.length === 0) {
            treeArray = [1, 2, 3, null, null, 4, 5];
          }

          const nodeCoords = new Map<number, { x: number; y: number }>();
          const calcCoords = (idx: number, x: number, y: number, offset: number) => {
            if (idx >= treeArray.length || treeArray[idx] === null) return;
            nodeCoords.set(idx, { x, y });
            calcCoords(2 * idx + 1, x - offset, y + 80, Math.max(35, offset / 2));
            calcCoords(2 * idx + 2, x + offset, y + 80, Math.max(35, offset / 2));
          };

          calcCoords(0, 250, 40, 100);

          for (const [idx, pos] of nodeCoords.entries()) {
            const val = treeArray[idx];
            const nodeId = `node-${idx}`;
            nodes.push({
              id: nodeId,
              position: pos,
              data: {
                label: (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-sky-400 bg-panel font-mono font-bold text-sm text-sky-300 shadow-md">
                    {val}
                  </div>
                ),
              },
              style: { background: 'transparent', border: 'none', padding: 0 },
            });

            const leftIdx = 2 * idx + 1;
            const rightIdx = 2 * idx + 2;

            if (nodeCoords.has(leftIdx)) {
              const leftId = `node-${leftIdx}`;
              edges.push({
                id: `e-${nodeId}-${leftId}`,
                source: nodeId,
                target: leftId,
                style: { stroke: '#38bdf8', strokeWidth: 2 },
                markerEnd: { type: MarkerType.ArrowClosed, color: '#38bdf8' },
              });
            }

            if (nodeCoords.has(rightIdx)) {
              const rightId = `node-${rightIdx}`;
              edges.push({
                id: `e-${nodeId}-${rightId}`,
                source: nodeId,
                target: rightId,
                style: { stroke: '#38bdf8', strokeWidth: 2 },
                markerEnd: { type: MarkerType.ArrowClosed, color: '#38bdf8' },
              });
            }
          }

          return { flowNodes: nodes, flowEdges: edges };
        })();

        return (
          <div
            className={`${
              isFullscreen
                ? 'fixed top-12 left-0 right-0 bottom-0 z-[100] bg-background shadow-2xl flex flex-col'
                : 'relative flex-1 min-h-0 h-full w-full flex flex-col'
            } overflow-hidden`}
          >
            {/* Corner Controls */}
            <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-3">
              <button
                type="button"
                onClick={toggleFloatingCode}
                className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium shadow-xs backdrop-blur transition-all active:scale-95 cursor-pointer ${
                  isFloatingCodeOpen
                    ? 'bg-easy/20 border-easy/50 text-easy font-semibold shadow-xs'
                    : 'border-border/80 bg-panel/90 text-muted hover:bg-panel hover:text-foreground'
                }`}
                title={isFloatingCodeOpen ? 'Hide Execution Code Panel (C)' : 'Show Execution Code Panel (C)'}
                aria-label={isFloatingCodeOpen ? 'Hide Execution Code Panel' : 'Show Execution Code Panel'}
              >
                <Code2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Code</span>
              </button>

              <button
                type="button"
                onClick={toggleCallStack}
                className={`hidden md:flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium shadow-xs backdrop-blur transition-all active:scale-95 cursor-pointer ${
                  isCallStackOpen
                    ? 'bg-easy/20 border-easy/50 text-easy font-semibold shadow-xs'
                    : 'border-border/80 bg-panel/90 text-muted hover:bg-panel hover:text-foreground'
                }`}
                title={isCallStackOpen ? 'Hide Call Stack (S)' : 'Show Call Stack (S)'}
                aria-label={isCallStackOpen ? 'Hide Call Stack' : 'Show Call Stack'}
              >
                <Layers className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Stack</span>
              </button>

              <button
                type="button"
                onClick={() => setVisualizerFullscreen(!isFullscreen)}
                className={`hidden lg:flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium shadow-xs backdrop-blur transition-all active:scale-95 cursor-pointer ${
                  isFullscreen
                    ? 'bg-easy/20 border-easy/50 text-easy font-semibold shadow-xs'
                    : 'border-border/80 bg-panel/90 text-muted hover:bg-panel hover:text-foreground'
                }`}
                title={isFullscreen ? 'Exit Full Screen (Esc)' : 'Full Screen'}
                aria-label={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
              >
                {isFullscreen ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Full Screen'}</span>
              </button>
            </div>

            <div
              aria-hidden={!isDebugMode}
              className={
                !isDebugMode
                  ? 'invisible pointer-events-none opacity-0 transition-opacity duration-150 absolute inset-0'
                  : 'h-full w-full'
              }
            >
              <ReactFlowProvider>
                <div className="h-full w-full">
                  <ReactFlow
                    nodes={flowNodes}
                    edges={flowEdges}
                    fitView
                    minZoom={0.2}
                    maxZoom={2}
                    proOptions={{ hideAttribution: true }}
                  >
                    <Background gap={16} size={1} />
                    <Controls
                      showInteractive={false}
                      position="bottom-right"
                      className="!bg-panel !border-border !fill-foreground"
                    />
                  </ReactFlow>
                </div>
              </ReactFlowProvider>
            </div>
            {!isDebugMode && <EmptyState />}
          </div>
        );
      }}
    </StandardExecutionPanel>
  );
}
