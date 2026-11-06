import { describe, it, expect } from 'bun:test';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { PointerBadge } from '../PointerBadge';

describe('Interactive Pointer Badges & Tooltips (VARS-02, D-13, D-14, D-15, D-16)', () => {
  it('renders interactive pointer badge label with color theme', () => {
    const html = renderToString(
      <PointerBadge
        name="slow"
        nodeId="node_1"
        nodeVal={2}
        nextVal={3}
      />
    );
    expect(html).toContain('slow');
    // Ensure pointer-events-none is NOT present on the interactive badge element
    expect(html).not.toContain('pointer-events-none');
  });

  it('renders structured tooltip popover with node value, next target, and ID', () => {
    const html = renderToString(
      <PointerBadge
        name="fast"
        nodeId="node_2"
        nodeVal={0}
        nextVal={-4}
      />
    );
    expect(html).toContain('val: 0');
    expect(html).toContain('next: Node(val: -4)');
    expect(html).toContain('node_2');
  });

  it('renders expand button inside tooltip for opening resizable inspector', () => {
    const html = renderToString(
      <PointerBadge
        name="curr"
        nodeId="node_0"
        nodeVal={1}
        nextVal={null}
      />
    );
    expect(html).toContain('Expand');
    expect(html).toContain('next: null');
  });

  it('dynamically adapts in implicit-graph mode: hides next & expand, cleanly shows scalar Value and active pointers', () => {
    const html = renderToString(
      <PointerBadge
        name="fast"
        nodeId="vnode-42"
        nodeVal={42}
        visualizerType="implicit-graph"
        activePointers={['fast', 'slow']}
      />
    );

    // 1. Shows scalar primitive value 'Value: 42'
    expect(html).toContain('Value: 42');

    // 2. Shows virtual node identifier 'vnode-42'
    expect(html).toContain('vnode-42');

    // 3. Lists active tracked pointers
    expect(html).toContain('Active Pointers:');
    expect(html).toContain('fast');
    expect(html).toContain('slow');

    // 4. Completely hides heap-specific 'next' attribute
    expect(html).not.toContain('next: null');
    expect(html).not.toContain('next: Node');

    // 5. Completely hides 'Expand' button
    expect(html).not.toContain('Expand');
  });

  it('supports visualizerConfig prop with type: implicit-graph', () => {
    const html = renderToString(
      <PointerBadge
        name="slow"
        nodeId="vnode-100"
        nodeVal={100}
        visualizerConfig={{ type: 'implicit-graph' }}
        activePointers={['slow']}
      />
    );

    expect(html).toContain('Value: 100');
    expect(html).toContain('vnode-100');
    expect(html).not.toContain('next: null');
    expect(html).not.toContain('Expand');
  });

  it('retains linked-list heap inspector UI when visualizerConfig.type is linked-list', () => {
    const html = renderToString(
      <PointerBadge
        name="head"
        nodeId="node_0"
        nodeVal={5}
        nextVal={10}
        visualizerConfig={{ type: 'linked-list' }}
      />
    );

    expect(html).toContain('val: 5');
    expect(html).toContain('next: Node(val: 10)');
    expect(html).toContain('node_0');
    expect(html).toContain('Expand');
    expect(html).not.toContain('Active Pointers:');
  });
});
