import type { Monaco } from "@monaco-editor/react";
import type * as monacoType from "monaco-editor";

let cppRegistered = false;

export function resetCppSupportForTesting(): void {
  cppRegistered = false;
}

interface RawSuggestion {
  label: string;
  kind: monacoType.languages.CompletionItemKind;
  detail?: string;
  documentation?: string;
  insertText: string;
  isSnippet?: boolean;
  sortText?: string;
}

function getContainerMethods(monaco: Monaco): RawSuggestion[] {
  return [
    {
      label: "size",
      kind: monaco.languages.CompletionItemKind.Method,
      detail: "size_t size() const",
      documentation: "Returns the number of elements in the container.",
      insertText: "size()",
      sortText: "010_size",
    },
    {
      label: "empty",
      kind: monaco.languages.CompletionItemKind.Method,
      detail: "bool empty() const",
      documentation: "Checks whether the container is empty.",
      insertText: "empty()",
      sortText: "011_empty",
    },
    {
      label: "push_back",
      kind: monaco.languages.CompletionItemKind.Method,
      detail: "void push_back(const T& val)",
      documentation:
        "Appends the given element value to the end of the container.",
      insertText: "push_back(${1:val})",
      isSnippet: true,
      sortText: "012_push_back",
    },
    {
      label: "pop_back",
      kind: monaco.languages.CompletionItemKind.Method,
      detail: "void pop_back()",
      documentation: "Removes the last element of the container.",
      insertText: "pop_back()",
      sortText: "013_pop_back",
    },
    {
      label: "count",
      kind: monaco.languages.CompletionItemKind.Method,
      detail: "size_t count(const Key& key) const",
      documentation:
        "Returns 1 if the element is found in the set/map, or 0 otherwise.",
      insertText: "count(${1:key})",
      isSnippet: true,
      sortText: "014_count",
    },
    {
      label: "find",
      kind: monaco.languages.CompletionItemKind.Method,
      detail: "iterator find(const Key& key)",
      documentation: "Finds an element with key equivalent to key.",
      insertText: "find(${1:key})",
      isSnippet: true,
      sortText: "015_find",
    },
    {
      label: "insert",
      kind: monaco.languages.CompletionItemKind.Method,
      detail: "pair<iterator, bool> insert(const value_type& val)",
      documentation: "Inserts element(s) into the container.",
      insertText: "insert(${1:val})",
      isSnippet: true,
      sortText: "016_insert",
    },
    {
      label: "erase",
      kind: monaco.languages.CompletionItemKind.Method,
      detail: "size_t erase(const key_type& key)",
      documentation: "Removes elements with key from the container.",
      insertText: "erase(${1:key})",
      isSnippet: true,
      sortText: "017_erase",
    },
    {
      label: "clear",
      kind: monaco.languages.CompletionItemKind.Method,
      detail: "void clear() noexcept",
      documentation: "Erases all elements from the container.",
      insertText: "clear()",
      sortText: "018_clear",
    },
    {
      label: "front",
      kind: monaco.languages.CompletionItemKind.Method,
      detail: "reference front()",
      documentation:
        "Returns a reference to the first element in the container.",
      insertText: "front()",
      sortText: "019_front",
    },
    {
      label: "back",
      kind: monaco.languages.CompletionItemKind.Method,
      detail: "reference back()",
      documentation:
        "Returns a reference to the last element in the container.",
      insertText: "back()",
      sortText: "020_back",
    },
    {
      label: "top",
      kind: monaco.languages.CompletionItemKind.Method,
      detail: "reference top()",
      documentation: "Returns a reference to the top element in the stack.",
      insertText: "top()",
      sortText: "021_top",
    },
    {
      label: "push",
      kind: monaco.languages.CompletionItemKind.Method,
      detail: "void push(const value_type& val)",
      documentation: "Pushes the given element value onto the queue or stack.",
      insertText: "push(${1:val})",
      isSnippet: true,
      sortText: "022_push",
    },
    {
      label: "pop",
      kind: monaco.languages.CompletionItemKind.Method,
      detail: "void pop()",
      documentation: "Removes the top element from the queue or stack.",
      insertText: "pop()",
      sortText: "023_pop",
    },
    {
      label: "begin",
      kind: monaco.languages.CompletionItemKind.Method,
      detail: "iterator begin() noexcept",
      documentation: "Returns an iterator to the first element.",
      insertText: "begin()",
      sortText: "024_begin",
    },
    {
      label: "end",
      kind: monaco.languages.CompletionItemKind.Method,
      detail: "iterator end() noexcept",
      documentation:
        "Returns an iterator to the element following the last element.",
      insertText: "end()",
      sortText: "025_end",
    },
  ];
}

function getListNodeSuggestions(monaco: Monaco): RawSuggestion[] {
  return [
    {
      label: "ListNode",
      kind: monaco.languages.CompletionItemKind.Class,
      detail: "struct ListNode",
      documentation:
        "Definition for singly-linked list node:\n\nstruct ListNode {\n    int val;\n    ListNode *next;\n    ListNode() : val(0), next(nullptr) {}\n    ListNode(int x) : val(x), next(nullptr) {}\n    ListNode(int x, ListNode *next) : val(x), next(next) {}\n};",
      insertText: "ListNode",
      sortText: "001_ListNode",
    },
    {
      label: "ListNode*",
      kind: monaco.languages.CompletionItemKind.Snippet,
      detail: "ListNode* ptr = head;",
      documentation: "Declare a ListNode pointer.",
      insertText: "ListNode* ${1:curr} = ${2:head};",
      isSnippet: true,
      sortText: "002_ListNode_ptr",
    },
    {
      label: "new ListNode",
      kind: monaco.languages.CompletionItemKind.Snippet,
      detail: "new ListNode(val, next)",
      documentation: "Instantiate a new ListNode on the heap.",
      insertText: "new ListNode(${1:0}${2:, nullptr})",
      isSnippet: true,
      sortText: "003_new_ListNode",
    },
    {
      label: "dummy_node",
      kind: monaco.languages.CompletionItemKind.Snippet,
      detail: "ListNode* dummy = new ListNode(0);",
      documentation: "Create a sentinel/dummy node pointing to head.",
      insertText:
        "ListNode* dummy = new ListNode(0);\ndummy->next = ${1:head};\nListNode* ${2:curr} = dummy;",
      isSnippet: true,
      sortText: "004_dummy_node",
    },
    {
      label: "nullptr",
      kind: monaco.languages.CompletionItemKind.Keyword,
      detail: "nullptr",
      documentation: "C++ null pointer constant.",
      insertText: "nullptr",
      sortText: "005_nullptr",
    },
    {
      label: "NULL",
      kind: monaco.languages.CompletionItemKind.Constant,
      detail: "NULL",
      documentation: "Legacy C null pointer constant.",
      insertText: "NULL",
      sortText: "006_NULL",
    },
    {
      label: "head",
      kind: monaco.languages.CompletionItemKind.Variable,
      detail: "ListNode* head",
      documentation: "Reference to the head node of the linked list.",
      insertText: "head",
      sortText: "007_head",
    },
    {
      label: "curr",
      kind: monaco.languages.CompletionItemKind.Variable,
      detail: "ListNode* curr",
      documentation: "Current pointer used during traversal.",
      insertText: "curr",
      sortText: "008_curr",
    },
    {
      label: "slow",
      kind: monaco.languages.CompletionItemKind.Variable,
      detail: "ListNode* slow",
      documentation: "Slow runner pointer (advances 1 step).",
      insertText: "slow",
      sortText: "009_slow",
    },
    {
      label: "fast",
      kind: monaco.languages.CompletionItemKind.Variable,
      detail: "ListNode* fast",
      documentation: "Fast runner pointer (advances 2 steps).",
      insertText: "fast",
      sortText: "010_fast",
    },
    {
      label: "prev",
      kind: monaco.languages.CompletionItemKind.Variable,
      detail: "ListNode* prev",
      documentation: "Previous pointer in list manipulation.",
      insertText: "prev",
      sortText: "011_prev",
    },
    {
      label: "val",
      kind: monaco.languages.CompletionItemKind.Property,
      detail: "int val",
      documentation: "Node value.",
      insertText: "val",
      sortText: "012_val",
    },
    {
      label: "next",
      kind: monaco.languages.CompletionItemKind.Property,
      detail: "ListNode* next",
      documentation: "Pointer to next node in list.",
      insertText: "next",
      sortText: "013_next",
    },
  ];
}

function getAlgoSnippets(monaco: Monaco): RawSuggestion[] {
  return [
    {
      label: "while_curr",
      kind: monaco.languages.CompletionItemKind.Snippet,
      detail: "while (curr != nullptr) { ... }",
      documentation: "Standard singly linked list traversal loop.",
      insertText: "while (${1:curr} != nullptr) {\n\t$0\n}",
      isSnippet: true,
      sortText: "030_while_curr",
    },
    {
      label: "while_fast",
      kind: monaco.languages.CompletionItemKind.Snippet,
      detail: "while (fast != nullptr && fast->next != nullptr)",
      documentation:
        "Floyd's cycle detection or middle-of-list loop condition.",
      insertText:
        "while (${1:fast} != nullptr && ${1:fast}->next != nullptr) {\n\t$0\n}",
      isSnippet: true,
      sortText: "031_while_fast",
    },
    {
      label: "two_pointers",
      kind: monaco.languages.CompletionItemKind.Snippet,
      detail: "ListNode *slow = head, *fast = head;",
      documentation:
        "Initialize slow and fast pointers for linked list analysis.",
      insertText: "ListNode *slow = ${1:head};\nListNode *fast = ${1:head};",
      isSnippet: true,
      sortText: "032_two_pointers",
    },
    {
      label: "reverse_list",
      kind: monaco.languages.CompletionItemKind.Snippet,
      detail: "In-place linked list reversal",
      documentation: "Iterative 3-pointer linked list reverse algorithm.",
      insertText:
        "ListNode* prev = nullptr;\nListNode* curr = ${1:head};\nwhile (curr != nullptr) {\n\tListNode* nextNode = curr->next;\n\tcurr->next = prev;\n\tprev = curr;\n\tcurr = nextNode;\n}\nreturn prev;",
      isSnippet: true,
      sortText: "033_reverse_list",
    },
    {
      label: "if_null",
      kind: monaco.languages.CompletionItemKind.Snippet,
      detail: "if (head == nullptr) return nullptr;",
      documentation: "Guard check for empty linked list.",
      insertText: "if (${1:head} == nullptr) {\n\treturn ${2:nullptr};\n}",
      isSnippet: true,
      sortText: "034_if_null",
    },
    {
      label: "for_i",
      kind: monaco.languages.CompletionItemKind.Snippet,
      detail: "for (int i = 0; i < n; ++i)",
      documentation: "Standard indexed for-loop.",
      insertText: "for (int ${1:i} = 0; ${1:i} < ${2:n}; ++${1:i}) {\n\t$0\n}",
      isSnippet: true,
      sortText: "035_for_i",
    },
    {
      label: "for_range",
      kind: monaco.languages.CompletionItemKind.Snippet,
      detail: "for (const auto& item : container)",
      documentation: "Range-based C++11 for-loop.",
      insertText: "for (const auto& ${1:item} : ${2:container}) {\n\t$0\n}",
      isSnippet: true,
      sortText: "036_for_range",
    },
    {
      label: "if",
      kind: monaco.languages.CompletionItemKind.Snippet,
      detail: "if (condition) { ... }",
      documentation: "If conditional statement.",
      insertText: "if (${1:condition}) {\n\t$0\n}",
      isSnippet: true,
      sortText: "037_if",
    },
    {
      label: "if_else",
      kind: monaco.languages.CompletionItemKind.Snippet,
      detail: "if (condition) { ... } else { ... }",
      documentation: "If-else conditional statement.",
      insertText: "if (${1:condition}) {\n\t$1\n} else {\n\t$0\n}",
      isSnippet: true,
      sortText: "038_if_else",
    },
  ];
}

function getCppTypesAndKeywords(monaco: Monaco): RawSuggestion[] {
  const types = [
    "int",
    "bool",
    "void",
    "char",
    "double",
    "float",
    "long",
    "long long",
    "size_t",
    "auto",
    "const",
  ];

  const keywords = [
    "class",
    "struct",
    "public:",
    "private:",
    "protected:",
    "virtual",
    "override",
    "template",
    "typename",
    "return",
    "new",
    "delete",
    "sizeof",
    "using namespace std;",
    "true",
    "false",
    "this",
    "while",
    "for",
    "break",
    "continue",
    "switch",
    "case",
    "default",
  ];

  return [
    ...types.map((t) => ({
      label: t,
      kind: monaco.languages.CompletionItemKind.TypeParameter,
      detail: `Type: ${t}`,
      insertText: t,
      sortText: `050_${t}`,
    })),
    ...keywords.map((k) => ({
      label: k,
      kind: monaco.languages.CompletionItemKind.Keyword,
      detail: `Keyword: ${k}`,
      insertText: k,
      sortText: `060_${k}`,
    })),
  ];
}

function getStlSuggestions(monaco: Monaco): RawSuggestion[] {
  return [
    {
      label: "vector",
      kind: monaco.languages.CompletionItemKind.Class,
      detail: "std::vector<T>",
      documentation: "Dynamic array sequence container.",
      insertText: "vector<${1:int}> ${2:vec};",
      isSnippet: true,
      sortText: "070_vector",
    },
    {
      label: "string",
      kind: monaco.languages.CompletionItemKind.Class,
      detail: "std::string",
      documentation: "Standard character string.",
      insertText: "string ${1:s};",
      isSnippet: true,
      sortText: "071_string",
    },
    {
      label: "unordered_set",
      kind: monaco.languages.CompletionItemKind.Class,
      detail: "std::unordered_set<T>",
      documentation: "Hash-based set container with O(1) lookup.",
      insertText: "unordered_set<${1:int}> ${2:seen};",
      isSnippet: true,
      sortText: "072_unordered_set",
    },
    {
      label: "unordered_map",
      kind: monaco.languages.CompletionItemKind.Class,
      detail: "std::unordered_map<Key, Value>",
      documentation: "Hash-based key-value map with O(1) lookup.",
      insertText: "unordered_map<${1:int}, ${2:int}> ${3:count};",
      isSnippet: true,
      sortText: "073_unordered_map",
    },
    {
      label: "set",
      kind: monaco.languages.CompletionItemKind.Class,
      detail: "std::set<T>",
      documentation: "Balanced BST ordered set.",
      insertText: "set<${1:int}> ${2:s};",
      isSnippet: true,
      sortText: "074_set",
    },
    {
      label: "map",
      kind: monaco.languages.CompletionItemKind.Class,
      detail: "std::map<Key, Value>",
      documentation: "Balanced BST ordered map.",
      insertText: "map<${1:int}, ${2:int}> ${3:m};",
      isSnippet: true,
      sortText: "075_map",
    },
    {
      label: "queue",
      kind: monaco.languages.CompletionItemKind.Class,
      detail: "std::queue<T>",
      documentation: "FIFO container adapter.",
      insertText: "queue<${1:ListNode*}> ${2:q};",
      isSnippet: true,
      sortText: "076_queue",
    },
    {
      label: "stack",
      kind: monaco.languages.CompletionItemKind.Class,
      detail: "std::stack<T>",
      documentation: "LIFO container adapter.",
      insertText: "stack<${1:ListNode*}> ${2:st};",
      isSnippet: true,
      sortText: "077_stack",
    },
    {
      label: "pair",
      kind: monaco.languages.CompletionItemKind.Class,
      detail: "std::pair<T1, T2>",
      documentation: "Two-element composite type.",
      insertText: "pair<${1:int}, ${2:int}> ${3:p};",
      isSnippet: true,
      sortText: "078_pair",
    },
    {
      label: "max",
      kind: monaco.languages.CompletionItemKind.Function,
      detail: "std::max(a, b)",
      documentation: "Returns the greater value.",
      insertText: "max(${1:a}, ${2:b})",
      isSnippet: true,
      sortText: "080_max",
    },
    {
      label: "min",
      kind: monaco.languages.CompletionItemKind.Function,
      detail: "std::min(a, b)",
      documentation: "Returns the smaller value.",
      insertText: "min(${1:a}, ${2:b})",
      isSnippet: true,
      sortText: "081_min",
    },
    {
      label: "swap",
      kind: monaco.languages.CompletionItemKind.Function,
      detail: "std::swap(a, b)",
      documentation: "Swaps values of two variables.",
      insertText: "swap(${1:a}, ${2:b});",
      isSnippet: true,
      sortText: "082_swap",
    },
    {
      label: "sort",
      kind: monaco.languages.CompletionItemKind.Function,
      detail: "std::sort(first, last)",
      documentation: "Sorts elements in container range.",
      insertText: "sort(${1:v.begin()}, ${2:v.end()});",
      isSnippet: true,
      sortText: "083_sort",
    },
    {
      label: "reverse",
      kind: monaco.languages.CompletionItemKind.Function,
      detail: "std::reverse(first, last)",
      documentation: "Reverses elements in container range.",
      insertText: "reverse(${1:v.begin()}, ${2:v.end()});",
      isSnippet: true,
      sortText: "084_reverse",
    },
  ];
}

/**
 * Registers comprehensive C++ syntax configuration, IntelliSense completion provider,
 * and hover documentation in Monaco Editor.
 */
export function setupCppSupport(monaco: Monaco): void {
  if (cppRegistered) return;
  if (!monaco?.languages?.setLanguageConfiguration) return;
  cppRegistered = true;

  // 1. Language Configuration for C++
  monaco.languages.setLanguageConfiguration("cpp", {
    comments: {
      lineComment: "//",
      blockComment: ["/*", "*/"],
    },
    brackets: [
      ["{", "}"],
      ["[", "]"],
      ["(", ")"],
      ["<", ">"],
    ],
    autoClosingPairs: [
      { open: "{", close: "}" },
      { open: "[", close: "]" },
      { open: "(", close: ")" },
      { open: '"', close: '"', notIn: ["string"] },
      { open: "'", close: "'", notIn: ["string", "comment"] },
      { open: "<", close: ">", notIn: ["string", "comment"] },
    ],
    surroundingPairs: [
      { open: "{", close: "}" },
      { open: "[", close: "]" },
      { open: "(", close: ")" },
      { open: '"', close: '"' },
      { open: "'", close: "'" },
      { open: "<", close: ">" },
    ],
    indentationRules: {
      decreaseIndentPattern: /^\s*(\bcase\b.*:|\bdefault\b:|}[);]?)/,
      increaseIndentPattern:
        /^.*(\{[^}"']*|(\b(if|else\s+if|else|for|while|do|switch|case\b.*)\b.*[^{;]*))$/,
    },
  });

  // 2. Register C++ Completion Item Provider
  monaco.languages.registerCompletionItemProvider("cpp", {
    triggerCharacters: [".", ">", ":", "<"],
    provideCompletionItems: (
      model: monacoType.editor.ITextModel,
      position: monacoType.Position,
    ) => {
      const lineContent = model.getLineContent(position.lineNumber);
      const lineUntilPosition = lineContent.substring(0, position.column - 1);
      const word = model.getWordUntilPosition(position);

      const range: monacoType.IRange = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      };

      const isArrowAccess = /->[a-zA-Z0-9_]*$/.test(lineUntilPosition);
      const isDotAccess = /\.[a-zA-Z0-9_]*$/.test(lineUntilPosition);
      const isScopeAccess = /::[a-zA-Z0-9_]*$/.test(lineUntilPosition);

      let rawSuggestions: RawSuggestion[] = [];

      if (isArrowAccess) {
        // Pointer member access (curr->, head->, slow->, etc.)
        rawSuggestions = [
          {
            label: "next",
            kind: monaco.languages.CompletionItemKind.Property,
            detail: "ListNode* next",
            documentation:
              "Pointer to the next node in the singly linked list.",
            insertText: "next",
            sortText: "001_next",
          },
          {
            label: "val",
            kind: monaco.languages.CompletionItemKind.Property,
            detail: "int val",
            documentation: "Integer value stored in the node.",
            insertText: "val",
            sortText: "002_val",
          },
          {
            label: "next->next",
            kind: monaco.languages.CompletionItemKind.Property,
            detail: "ListNode* next->next",
            documentation:
              "Advance two steps (fast runner pointer / cycle detection).",
            insertText: "next->next",
            sortText: "003_next_next",
          },
          ...getContainerMethods(monaco),
        ];
      } else if (isDotAccess) {
        // Dot member access (references, objects, STL containers)
        rawSuggestions = [
          {
            label: "val",
            kind: monaco.languages.CompletionItemKind.Property,
            detail: "int val",
            documentation: "Node value.",
            insertText: "val",
            sortText: "001_val",
          },
          {
            label: "next",
            kind: monaco.languages.CompletionItemKind.Property,
            detail: "ListNode* next",
            documentation: "Pointer to the next node.",
            insertText: "next",
            sortText: "002_next",
          },
          ...getContainerMethods(monaco),
        ];
      } else if (isScopeAccess) {
        // std:: scope resolution
        rawSuggestions = [
          {
            label: "cout",
            kind: monaco.languages.CompletionItemKind.Snippet,
            detail: "std::cout << ... << std::endl;",
            documentation: "Standard output stream.",
            insertText: "cout << ${1:value} << endl;",
            isSnippet: true,
            sortText: "010_cout",
          },
          {
            label: "cin",
            kind: monaco.languages.CompletionItemKind.Snippet,
            detail: "std::cin >> ...",
            documentation: "Standard input stream.",
            insertText: "cin >> ${1:var};",
            isSnippet: true,
            sortText: "011_cin",
          },
          {
            label: "endl",
            kind: monaco.languages.CompletionItemKind.Constant,
            detail: "std::endl",
            documentation:
              "Inserts a newline character and flushes the stream.",
            insertText: "endl",
            sortText: "012_endl",
          },
          ...getStlSuggestions(monaco),
        ];
      } else {
        // General top-level identifiers and snippets
        rawSuggestions = [
          ...getListNodeSuggestions(monaco),
          ...getAlgoSnippets(monaco),
          ...getCppTypesAndKeywords(monaco),
          ...getStlSuggestions(monaco),
        ];
      }

      const suggestions: monacoType.languages.CompletionItem[] =
        rawSuggestions.map((item) => ({
          label: item.label,
          kind: item.kind,
          detail: item.detail,
          documentation: item.documentation,
          insertText: item.insertText,
          insertTextRules: item.isSnippet
            ? monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet
            : monaco.languages.CompletionItemInsertTextRule.None,
          range,
          sortText: item.sortText,
        }));

      return { suggestions };
    },
  });

  // 3. Register C++ Hover Provider for ListNode & core symbols
  monaco.languages.registerHoverProvider("cpp", {
    provideHover: (
      model: monacoType.editor.ITextModel,
      position: monacoType.Position,
    ) => {
      const word = model.getWordAtPosition(position);
      if (!word) return null;

      const hoveredWord = word.word;
      if (hoveredWord === "ListNode") {
        return {
          range: new monaco.Range(
            position.lineNumber,
            word.startColumn,
            position.lineNumber,
            word.endColumn,
          ),
          contents: [
            { value: "**struct ListNode** (AlgoTrace definition)" },
            {
              value: [
                "```cpp",
                "struct ListNode {",
                "    int val;",
                "    ListNode *next;",
                "    ListNode() : val(0), next(nullptr) {}",
                "    ListNode(int x) : val(x), next(nullptr) {}",
                "    ListNode(int x, ListNode *next) : val(x), next(next) {}",
                "};",
                "```",
              ].join("\n"),
            },
          ],
        };
      }

      if (hoveredWord === "val") {
        return {
          range: new monaco.Range(
            position.lineNumber,
            word.startColumn,
            position.lineNumber,
            word.endColumn,
          ),
          contents: [
            { value: "**int val**" },
            { value: "Node value stored in the `ListNode`." },
          ],
        };
      }

      if (hoveredWord === "next") {
        return {
          range: new monaco.Range(
            position.lineNumber,
            word.startColumn,
            position.lineNumber,
            word.endColumn,
          ),
          contents: [
            { value: "**ListNode* next**" },
            {
              value:
                "Pointer pointing to the next node in the linked list (or `nullptr`).",
            },
          ],
        };
      }

      if (hoveredWord === "nullptr") {
        return {
          range: new monaco.Range(
            position.lineNumber,
            word.startColumn,
            position.lineNumber,
            word.endColumn,
          ),
          contents: [
            { value: "**nullptr** (C++ keyword)" },
            { value: "Pointer literal representing a null pointer value." },
          ],
        };
      }

      return null;
    },
  });
}
