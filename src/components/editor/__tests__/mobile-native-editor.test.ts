import { describe, it, expect } from 'bun:test';
import {
  highlightCode,
  getIndentForNextLine,
  getDsaSuggestions,
  measureLineWidth,
  COLORS,
} from '../MobileNativeEditor';

describe('MobileNativeEditor & Textarea Overlay Engine', () => {
  it('correctly tokenizes keywords, strings, comments, and types with LeetCode theme colors', () => {
    const sampleCode = `// Check cycle
function hasCycle(head: ListNode | null): boolean {
  let slow = head;
  let val = 42;
  const str = "hello";
  return true;
}`;

    const highlighted = highlightCode(sampleCode, 'typescript');

    // Comments check
    expect(highlighted).toContain(COLORS.comment);
    expect(highlighted).toContain('Check cycle');

    // Keyword checks
    expect(highlighted).toContain(COLORS.keyword);
    expect(highlighted).toContain('>function<');
    expect(highlighted).toContain('>return<');

    // Type checks
    expect(highlighted).toContain(COLORS.type);
    expect(highlighted).toContain('>ListNode<');

    // String checks
    expect(highlighted).toContain(COLORS.string);
    expect(highlighted).toContain('&quot;hello&quot;');

    // Number checks
    expect(highlighted).toContain(COLORS.number);
    expect(highlighted).toContain('>42<');
  });

  it('correctly auto-indents matching previous indentation and expands block scopes', () => {
    // Block open with {
    const lineWithBrace = '  function test() {';
    expect(getIndentForNextLine(lineWithBrace)).toBe('    '); // 2 spaces + 2 extra

    // Block open with (
    const lineWithParen = '    hasCycle(';
    expect(getIndentForNextLine(lineWithParen)).toBe('      '); // 4 spaces + 2 extra

    // Plain line without opening block
    const plainLine = '    let slow = head;';
    expect(getIndentForNextLine(plainLine)).toBe('    '); // retains 4 spaces

    // Top-level line without indent
    const topLevelLine = 'let x = 1;';
    expect(getIndentForNextLine(topLevelLine)).toBe('');
  });

  it('extracts contextual DSA suggestions based on cursor word prefix', () => {
    const code = 'let slow = head; let fast = head;';

    // Prefix 'sl' matches 'slow'
    const slMatches = getDsaSuggestions('sl', code);
    expect(slMatches).toContain('slow');
    expect(slMatches).not.toContain('fast');

    // Prefix 'fa' matches 'fast'
    const faMatches = getDsaSuggestions('fa', code);
    expect(faMatches).toContain('fast');

    // Single character prefix should return empty (debounced until 2 chars)
    expect(getDsaSuggestions('s', code)).toEqual([]);

    // Exact full word should not be suggested
    expect(getDsaSuggestions('slow', code)).not.toContain('slow');
  });

  it('accurately measures line width for long code lines', () => {
    const line = 'function testLongLine(head: ListNode | null): boolean { return true; }';
    const width = measureLineWidth(line);
    expect(width).toBeGreaterThan(200);

    const emptyWidth = measureLineWidth('');
    expect(emptyWidth).toBe(0);
  });
});
