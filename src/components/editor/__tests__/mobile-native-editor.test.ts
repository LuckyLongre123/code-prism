import { describe, it, expect } from "bun:test";
import {
  highlightCode,
  getIndentForNextLine,
  getDsaSuggestions,
  measureLineWidth,
  getGutterLineProps,
  COLORS,
} from "../MobileNativeEditor";
import { useExecutionStore } from "@/lib/store/execution-store";

describe("MobileNativeEditor & Textarea Overlay Engine", () => {
  it("correctly tokenizes keywords, strings, comments, and types with LeetCode theme colors", () => {
    const sampleCode = `// Check cycle
function hasCycle(head: ListNode | null): boolean {
  let slow = head;
  let val = 42;
  const str = "hello";
  return true;
}`;

    const highlighted = highlightCode(sampleCode, "typescript");

    // Comments check
    expect(highlighted).toContain(COLORS.comment);
    expect(highlighted).toContain("Check cycle");

    // Keyword checks
    expect(highlighted).toContain(COLORS.keyword);
    expect(highlighted).toContain(">function<");
    expect(highlighted).toContain(">return<");

    // Type checks
    expect(highlighted).toContain(COLORS.type);
    expect(highlighted).toContain(">ListNode<");

    // String checks
    expect(highlighted).toContain(COLORS.string);
    expect(highlighted).toContain("&quot;hello&quot;");

    // Number checks
    expect(highlighted).toContain(COLORS.number);
    expect(highlighted).toContain(">42<");
  });

  it("correctly auto-indents matching previous indentation and expands block scopes", () => {
    // Block open with {
    const lineWithBrace = "  function test() {";
    expect(getIndentForNextLine(lineWithBrace)).toBe("    "); // 2 spaces + 2 extra

    // Block open with (
    const lineWithParen = "    hasCycle(";
    expect(getIndentForNextLine(lineWithParen)).toBe("      "); // 4 spaces + 2 extra

    // Plain line without opening block
    const plainLine = "    let slow = head;";
    expect(getIndentForNextLine(plainLine)).toBe("    "); // retains 4 spaces

    // Top-level line without indent
    const topLevelLine = "let x = 1;";
    expect(getIndentForNextLine(topLevelLine)).toBe("");
  });

  it("extracts contextual DSA suggestions based on cursor word prefix", () => {
    const code = "let slow = head; let fast = head;";

    // Prefix 'sl' matches 'slow'
    const slMatches = getDsaSuggestions("sl", code);
    expect(slMatches).toContain("slow");
    expect(slMatches).not.toContain("fast");

    // Prefix 'fa' matches 'fast'
    const faMatches = getDsaSuggestions("fa", code);
    expect(faMatches).toContain("fast");

    // Single character prefix should return empty (debounced until 2 chars)
    expect(getDsaSuggestions("s", code)).toEqual([]);

    // Exact full word should not be suggested
    expect(getDsaSuggestions("slow", code)).not.toContain("slow");
  });

  it("accurately measures line width for long code lines", () => {
    const line =
      "function testLongLine(head: ListNode | null): boolean { return true; }";
    const width = measureLineWidth(line);
    expect(width).toBeGreaterThan(200);

    const emptyWidth = measureLineWidth("");
    expect(emptyWidth).toBe(0);
  });

  it("generates correct gutter line props and accessibility metadata for breakpoints", () => {
    // Normal line without breakpoint
    const normal = getGutterLineProps(1, [3]);
    expect(normal.isBreakpoint).toBe(false);
    expect(normal.isErr).toBe(false);
    expect(normal.isAct).toBe(false);
    expect(normal.title).toBe("Set breakpoint (Line 1)");
    expect(normal.ariaLabel).toBe("Line 1");

    // Line with active breakpoint
    const bp = getGutterLineProps(3, [3]);
    expect(bp.isBreakpoint).toBe(true);
    expect(bp.title).toBe("Remove breakpoint (Line 3)");
    expect(bp.ariaLabel).toBe("Line 3 (Breakpoint)");

    // Line with error
    const err = getGutterLineProps(5, [3], undefined, 5);
    expect(err.isErr).toBe(true);
    expect(err.isBreakpoint).toBe(false);

    // Line with active execution highlight
    const act = getGutterLineProps(7, [3, 7], 7);
    expect(act.isAct).toBe(true);
    expect(act.isBreakpoint).toBe(true);
    expect(act.ariaLabel).toBe("Line 7 (Breakpoint)");
  });

  it("toggles breakpoints correctly in execution store for mobile editor interaction", () => {
    useExecutionStore.getState().clearBreakpoints();
    expect(useExecutionStore.getState().breakpoints).toEqual([]);

    useExecutionStore.getState().toggleBreakpoint(12);
    expect(useExecutionStore.getState().breakpoints).toEqual([12]);

    useExecutionStore.getState().toggleBreakpoint(15);
    expect(useExecutionStore.getState().breakpoints).toEqual([12, 15]);

    useExecutionStore.getState().toggleBreakpoint(12);
    expect(useExecutionStore.getState().breakpoints).toEqual([15]);

    useExecutionStore.getState().clearBreakpoints();
    expect(useExecutionStore.getState().breakpoints).toEqual([]);
  });
});
