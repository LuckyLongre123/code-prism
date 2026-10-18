import { describe, it, expect } from 'bun:test';
import React from 'react';
import { Toast } from '../Toast';

describe('Themed Toast Component', () => {
  it('returns null when isVisible is false', () => {
    const element = Toast({ message: 'Code saved locally', isVisible: false });
    expect(element).toBeNull();
  });

  it('renders status message when isVisible is true', () => {
    const element = Toast({ message: 'Code saved locally', isVisible: true });
    expect(element).not.toBeNull();
    // React element structure check
    expect(element?.props.role).toBe('status');
    expect(element?.props.className).toContain('bg-panel');
    expect(element?.props.className).toContain('border-border');
    expect(element?.props.className).toContain('text-foreground');
  });
});
