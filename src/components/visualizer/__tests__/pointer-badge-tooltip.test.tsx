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
});
