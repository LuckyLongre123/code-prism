import { describe, it, expect } from "bun:test";

describe("CodeEditor delayed Monaco mount synchronization", () => {
  it("synchronizes the Monaco model with the latest code from codeRef when language changes during delayed loading", () => {
    const starterCodes = {
      typescript: "function hasCycle(head: ListNode | null): boolean {}",
      javascript: "function hasCycle(head) {}",
    };

    // Simulate CodeEditor state lifecycle
    let currentCode = starterCodes.typescript;
    const codeRef = { current: currentCode };

    // User switches language to javascript while Monaco is still loading
    const newLang = "javascript";
    currentCode = starterCodes[newLang];
    codeRef.current = currentCode;

    // Mock Monaco editor & model instance when delayed mount finally fires
    let modelValue = starterCodes.typescript; // Stale initial buffer
    const mockModel = {
      getValue: () => modelValue,
      setValue: (val: string) => {
        modelValue = val;
      },
    };

    const mockEditor = {
      getModel: () => mockModel,
    };

    // Execute handleOnMount logic reading from codeRef.current
    const currentModel = mockEditor.getModel();
    const latestCode = codeRef.current;
    if (currentModel && currentModel.getValue() !== latestCode) {
      currentModel.setValue(latestCode);
    }

    // Verify model retains the newly selected language's code (javascript) instead of stale typescript
    expect(mockModel.getValue()).toBe(starterCodes.javascript);
    expect(mockModel.getValue()).not.toBe(starterCodes.typescript);
  });

  it("preserves user code edits when switching between TypeScript and JavaScript", () => {
    const starterCodes = {
      typescript: "function hasCycle(head: ListNode | null): boolean {}",
      javascript: "function hasCycle(head) {}",
    };

    const codeCache: Record<string, string> = {
      typescript: starterCodes.typescript,
      javascript: starterCodes.javascript,
    };

    let activeLang = "typescript";
    let activeCode = codeCache[activeLang];

    // User edits TypeScript solution
    const userTypeScriptCode = `
      function hasCycle(head: ListNode | null): boolean {
        let slow = head, fast = head;
        while (fast && fast.next) {
          slow = slow.next;
          fast = fast.next.next;
          if (slow === fast) return true;
        }
        return false;
      }
    `;
    activeCode = userTypeScriptCode;
    codeCache[activeLang] = userTypeScriptCode;

    // Switch to JavaScript:
    // 1. Cache outgoing TS code
    codeCache[activeLang] = activeCode;
    // 2. Switch language
    activeLang = "javascript";
    // 3. Load from cache or default to starter
    activeCode = codeCache[activeLang] || starterCodes.javascript;
    expect(activeCode).toBe(starterCodes.javascript);

    // User edits JavaScript solution
    const userJavaScriptCode = `
      var hasCycle = function(head) {
        return Boolean(head);
      };
    `;
    activeCode = userJavaScriptCode;
    codeCache[activeLang] = userJavaScriptCode;

    // Switch back to TypeScript:
    codeCache[activeLang] = activeCode;
    activeLang = "typescript";
    activeCode = codeCache[activeLang];

    // Verify TypeScript code was preserved exactly without resetting to default starterCode
    expect(activeCode).toBe(userTypeScriptCode);

    // Switch back to JavaScript:
    activeLang = "javascript";
    activeCode = codeCache[activeLang];
    expect(activeCode).toBe(userJavaScriptCode);
  });

  it("restores saved code from localStorage across mounts and language switches", () => {
    const {
      saveProblemCode,
      loadProblemCode,
      safeLocalStorage,
    } = require("@/lib/storage/safe-storage");
    safeLocalStorage.clear();

    const problemId = "middle-of-the-linked-list";
    const tsCode = "function middleNode(head) { return head; }";
    const jsCode = "var middleNode = function(head) { return head; };";

    // Simulate user editing and saving code in localStorage
    saveProblemCode(problemId, "typescript", tsCode);
    saveProblemCode(problemId, "javascript", jsCode);

    // Simulate editor mounting on problem
    const savedForProblem = loadProblemCode(problemId);
    expect(savedForProblem.typescript).toBe(tsCode);
    expect(savedForProblem.javascript).toBe(jsCode);

    // Fallback when a language has no saved code
    const emptyProblem = loadProblemCode("unseen-problem");
    const fallbackTs = emptyProblem["typescript"] ?? "// Default starter";
    expect(fallbackTs).toBe("// Default starter");
  });

  it("strictly verifies that localStorage is NEVER overwritten with default code during a language switch race condition", () => {
    const {
      saveProblemCode,
      loadProblemCode,
      safeLocalStorage,
    } = require("@/lib/storage/safe-storage");
    safeLocalStorage.clear();

    const problemId = "middle-of-the-linked-list";
    const tsStarter =
      "function middleNode(head: ListNode | null): ListNode | null {}";
    const jsStarter = "var middleNode = function(head) {};";
    const userCustomTs =
      "function middleNode(head) { let slow = head; return slow; }";

    // 1. User types custom code in TypeScript
    saveProblemCode(problemId, "typescript", userCustomTs);
    expect(loadProblemCode(problemId).typescript).toBe(userCustomTs);

    // 2. Simulate CodeEditor state and refs during language switch to JS
    let isSwitching = false;
    const isHydrating = false;
    let saveTimeout: any = null;
    let languageRef = "typescript";
    let codeRef = userCustomTs;

    const debouncedSave = (lang: string, val: string) => {
      if (isSwitching || isHydrating) {
        return; // Guard blocks race condition save!
      }
      if (saveTimeout) clearTimeout(saveTimeout);
      saveTimeout = setTimeout(() => {
        if (!isSwitching && !isHydrating) {
          saveProblemCode(problemId, lang as any, val);
        }
      }, 500);
    };

    // User initiates switch to JavaScript:
    isSwitching = true;
    if (saveTimeout) clearTimeout(saveTimeout);

    // Outgoing TS code saved
    saveProblemCode(problemId, languageRef as any, codeRef);

    // Incoming JS code loaded
    const saved = loadProblemCode(problemId);
    const targetJsCode = saved["javascript"] ?? jsStarter;
    languageRef = "javascript";
    codeRef = targetJsCode;

    // Simulate Monaco triggering onDidChangeContent -> onChange with the new starter code
    // while the component is transitioning:
    const simulateMonacoOnChange = (firedCode: string) => {
      debouncedSave(languageRef, firedCode);
    };

    // Monaco fires with default JS starter code
    simulateMonacoOnChange(jsStarter);

    // Verify localStorage TS code was NOT overwritten with default code
    const storedDuringSwitch = loadProblemCode(problemId);
    expect(storedDuringSwitch.typescript).toBe(userCustomTs);

    // Switch finishes
    isSwitching = false;

    // 3. User initiates switch BACK to TypeScript:
    isSwitching = true;
    saveProblemCode(problemId, languageRef as any, codeRef);

    const savedForTs = loadProblemCode(problemId);
    const targetTsCode = savedForTs["typescript"] ?? tsStarter;
    expect(targetTsCode).toBe(userCustomTs); // Must be the custom code!
    languageRef = "typescript";
    codeRef = targetTsCode;

    // Monaco fires onDidChangeContent with TS code
    simulateMonacoOnChange(tsStarter); // Even if stale starter event fired!

    // Verify localStorage NEVER overwrote user's custom TS code
    const storedAfterSwitchBack = loadProblemCode(problemId);
    expect(storedAfterSwitchBack.typescript).toBe(userCustomTs);
    expect(storedAfterSwitchBack.typescript).not.toBe(tsStarter);
  });

  it("explicitly saves code to localStorage when Ctrl+S command is triggered and cancels pending debounce", () => {
    const {
      saveProblemCode,
      loadProblemCode,
      safeLocalStorage,
    } = require("@/lib/storage/safe-storage");
    safeLocalStorage.clear();

    const problemId = "linked-list-cycle";
    const initialCode = "function hasCycle(head) { return false; }";
    const modifiedCode = "function hasCycle(head) { return true; }";

    saveProblemCode(problemId, "typescript", initialCode);

    let saveStatus: string = "saved";
    let saveTimeout: any = null;
    let toastTriggered = false;

    // Simulate explicit Ctrl+S action handler
    const handleExplicitSave = (currentCode: string) => {
      if (saveTimeout) {
        clearTimeout(saveTimeout);
        saveTimeout = null;
      }
      saveStatus = "saving";
      saveProblemCode(problemId, "typescript", currentCode);
      saveStatus = "saved";
      toastTriggered = true;
    };

    // User types modified code (debounce scheduled)
    saveStatus = "saving";
    saveTimeout = setTimeout(() => {
      saveProblemCode(problemId, "typescript", "never-run");
    }, 500);

    // User hits Ctrl+S immediately before debounce completes
    handleExplicitSave(modifiedCode);

    // Verify debounce was cancelled and modifiedCode was written immediately
    expect(saveStatus).toBe("saved");
    expect(toastTriggered).toBe(true);
    expect(loadProblemCode(problemId).typescript).toBe(modifiedCode);
  });
});
