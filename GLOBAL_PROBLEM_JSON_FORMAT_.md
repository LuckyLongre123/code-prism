The Hyper-Scalable MongoDB JSON Schema (Problem Model)
Below is the declarative JSON schema designed for src/lib/db/models/Problem.ts. Every single behavior of the Web Worker, Babel/Proxy Tracker, Validator, and React Flow Visualizer is controlled by engineConfig, trackerConfig, and visualizerConfig.


{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "AlgoTraceUniversalProblem",
  "type": "object",
  "required": [
    "questionNumber",
    "slug",
    "title",
    "sourceTag",
    "difficulty",
    "category",
    "officialUrl",
    "description",
    "starterCode",
    "testCases",
    "engineConfig",
    "trackerConfig",
    "visualizerConfig"
  ],
  "properties": {
    "questionNumber": { "type": "integer", "example": 79 },
    "slug": { "type": "string", "unique": true, "index": true, "example": "reverse-linked-list" },
    "title": { "type": "string", "example": "Reverse a LinkedList" },
    "leetcodeId": { "type": ["integer", "null"], "example": 206 },
    "sourceTag": { "type": "string", "enum": ["LeetCode", "GFG", "Other"] },
    "difficulty": { "type": "string", "enum": ["Easy", "Medium", "Hard"], "index": true },
    "category": { "type": "string", "index": true, "example": "Linked List" },
    "subTopic": { "type": "string", "example": "Mutation/Reordering" },
    "officialUrl": { "type": "string" },
    "description": { "type": "string", "description": "Markdown problem statement" },
    "examples": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "inputText": { "type": "string" },
          "outputText": { "type": "string" },
          "explanation": { "type": "string" }
        }
      }
    },
    "constraints": {
      "type": "object",
      "properties": {
        "rawText": { "type": "array", "items": { "type": "string" } },
        "rules": {
          "type": "object",
          "description": "Declarative rules evaluated by the universal input validator before running custom testcases",
          "properties": {
            "minNodes": { "type": "integer", "default": 0 },
            "maxNodes": { "type": "integer", "default": 500 },
            "minVal": { "type": "number", "default": -100000 },
            "maxVal": { "type": "number", "default": 100000 },
            "allowCycles": { "type": "boolean", "default": false },
            "readOnlyInput": { "type": "boolean", "default": false },
            "customExpression": {
              "type": "string",
              "description": "Optional safe constraint expression, e.g., '1 <= input.left && input.left <= input.right && input.right <= input.head.length'"
            }
          }
        }
      }
    },
    "starterCode": {
      "type": "object",
      "required": ["typescript", "javascript", "cpp"],
      "properties": {
        "typescript": { "type": "string" },
        "javascript": { "type": "string" },
        "cpp": { "type": "string" }
      }
    },
    "testCases": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "label", "input", "expected"],
        "properties": {
          "id": { "type": "string" },
          "label": { "type": "string" },
          "input": { "type": "object", "description": "Key-value map matching engineConfig.params" },
          "expected": { "description": "Expected serialized output" }
        }
      }
    },
    "engineConfig": {
      "type": "object",
      "required": ["fnName", "executionMode", "params", "returnContract"],
      "properties": {
        "fnName": { "type": "string", "example": "reverseList" },
        "executionMode": {
          "type": "string",
          "enum": ["function", "class-design"],
          "description": "'function' for standard algorithms; 'class-design' for LRUCache (#90), MinStack (#93), Trie (#262)"
        },
        "params": {
          "type": "array",
          "items": {
            "type": "object",
            "required": ["name", "type"],
            "properties": {
              "name": { "type": "string", "example": "head" },
              "type": {
                "type": "string",
                "enum": [
                  "ListNode",
                  "CyclicListNode",
                  "RandomListNode",
                  "TreeNode",
                  "GraphAdjacencyList",
                  "number",
                  "string",
                  "boolean",
                  "number[]",
                  "string[]",
                  "number[][]",
                  "char[][]"
                ]
              },
              "cyclePosParam": {
                "type": "string",
                "description": "For CyclicListNode, names the companion parameter holding the cycle index (e.g., 'pos')"
              },
              "hiddenFromUserFn": {
                "type": "boolean",
                "default": false,
                "description": "True for 'pos' in LinkedList Cycle so 'pos' builds the cycle in the driver but isn't passed as an argument to hasCycle(head)"
              }
            }
          }
        },
        "returnContract": {
          "type": "object",
          "required": ["type", " comparator"],
          "properties": {
            "type": {
              "type": "string",
              "enum": [
                "ListNode",
                "ListNodeRef",
                "TreeNode",
                "number",
                "string",
                "boolean",
                "number[]",
                "string[]",
                "number[][]",
                "void-in-place"
              ]
            },
            "mutatedParamTarget": {
              "type": "string",
              "description": "When type === 'void-in-place' (e.g., Reorder List #45, Rotate Array #6), validates this mutated input parameter instead of the undefined return value"
            },
            "comparator": {
              "type": "string",
              "enum": [
                "strict-deep-equal",
                "strict-boolean",
                "node-reference-id",
                "unordered-set-equal",
                "float-epsilon"
              ]
            },
            "resultFormatter": {
              "type": "string",
              "enum": ["standard", "leetcode-cycle-node", "in-place-prefix-slice"],
              "default": "standard"
            }
          }
        },
        "oracleSolverCode": {
          "type": "string",
          "description": "Minified JS reference solution run inside the worker when a user creates a Custom Testcase (+) to dynamically compute the true expected output"
        }
      }
    },
    "trackerConfig": {
      "type": "object",
      "required": ["heapTracking", "pointerHeuristics"],
      "properties": {
        "maxFrames": { "type": "integer", "default": 1000 },
        "timeoutMs": { "type": "integer", "default": 2000 },
        "heapTracking": {
          "type": "object",
          "properties": {
            "trackNodeAllocations": {
              "type": "boolean",
              "default": true,
              "description": "Intercepts 'new ListNode()' / 'new TreeNode()' so dummy nodes and cloned lists appear on the canvas immediately"
            },
            "trackOrphanedNodes": {
              "type": "boolean",
              "default": true,
              "description": "Retains disconnected nodes in the frame snapshot when a user's bug severs a .next/.left/.right link"
            },
            "watchedNodeProps": {
              "type": "array",
              "items": { "type": "string" },
              "example": ["val", "next", "prev", "random", "left", "right"]
            },
            "proxyArrays": {
              "type": "boolean",
              "default": false,
              "description": "Wraps 1D/2D arrays in JS Proxies to intercept index reads (nums[i]) and index mutations (nums[i] = x)"
            },
            "trackCallStack": {
              "type": "boolean",
              "default": false,
              "description": "Instruments recursive function entry/exit to build a live recursion tree for Tree/Backtracking/DP problems"
            }
          }
        },
        "implicitGraph": {
          "type": "object",
          "properties": {
            "enabled": { "type": "boolean", "default": false },
            "mode": { "type": "string", "enum": ["none", "math-sequence", "array-index-hop", "circular-offset-hop"] },
            "dualSignatureGetNext": { "type": "boolean", "default": false }
          }
        },
        "pointerHeuristics": {
          "type": "object",
          "properties": {
            "explicitNodePointers": {
              "type": "array",
              "items": { "type": "string" },
              "example": ["head", "slow", "fast", "curr", "prev", "next", "nextTemp", "l1", "l2", "dummy", "tail", "left", "right", "root"]
            },
            "arrayIndexPointers": {
              "type": "array",
              "items": { "type": "string" },
              "example": ["i", "j", "k", "left", "right", "low", "high", "mid", "start", "end", "windowStart", "windowEnd", "slow", "fast"]
            },
            "windowRangePair": {
              "type": ["array", "null"],
              "items": { "type": "string" },
              "example": ["left", "right"],
              "description": "Highlights the contiguous subarray between these two index variables"
            }
          }
        }
      }
    },
    "visualizerConfig": {
      "type": "object",
      "required": ["type", "layoutInstruction"],
      "properties": {
        "type": {
          "type": "string",
          "enum": [
            "linked-list",
            "implicit-graph",
            "array-1d",
            "matrix-2d",
            "tree-hierarchy",
            "graph-network",
            "stack-recursion",
            "code-only"
          ]
        },
        "maxVisualizedNodes": { "type": "integer", "default": 20 },
        "layoutInstruction": {
          "type": "object",
          "properties": {
            "algorithm": {
              "type": "string",
              "enum": [
                "linear-with-2d-cycle-ring",
                "multi-list-parallel",
                "contiguous-tape",
                "matrix-grid",
                "dagre-tree",
                "force-directed-graph"
              ]
            },
            "nodeSpacingPx": { "type": "integer", "default": 120 },
            "renderNullTerminals": { "type": "boolean", "default": true },
            "renderOrphanedZone": {
              "type": "boolean",
              "default": true,
              "description": "Places severed/orphaned nodes in a distinct visual swimlane below the primary structure instead of deleting them"
            },
            "renderOutOfBoundsCells": {
              "type": "boolean",
              "default": true,
              "description": "Renders virtual -1 and N ghost cells when an index pointer goes out of bounds"
            }
          }
        },
        "nodeMapping": {
          "type": "object",
          "properties": {
            "idField": { "type": "string", "default": "__id" },
            "valueField": { "type": "string", "default": "val" },
            "subLabelField": { "type": "string", "default": "index" }
          }
        },
        "edgeMappings": {
          "type": "array",
          "description": "Instructs React Flow how to dynamically draw arrows from each heap object's current properties on every frame",
          "items": {
            "type": "object",
            "properties": {
              "property": { "type": "string", "example": "next" },
              "label": { "type": "string", "example": "next" },
              "style": { "type": "string", "enum": ["solid-directed", "dashed-virtual", "curved-random", "tree-branch"] },
              "strokeColor": { "type": "string", "default": "#8A8A8A" },
              "cycleStrokeColor": { "type": "string", "default": "#FFA116" },
              "mutationFlashColor": { "type": "string", "default": "#10B981" },
              "mutationFlashDurationMs": { "type": "integer", "default": 300 }
            }
          }
        }
      }
    }
  }
}



How This Schema Solves "Dynamic Buggy Code" in Practice:When a student debugs Reverse a LinkedList (reverse-linked-list #79):   trackerConfig.heapTracking.trackOrphanedNodes is true and watchedNodeProps is ["val", "next"].On Step 1, Node 1, Node 2, Node 3, Node 4 are registered in the Worker's HeapRegistry.On Step 3, the student executes curr.next = prev. The ListNode Proxy setter intercepts the write on Node 1, updates heap["node_1"].next = null (or "node_0"), and marks the edge "node_1 -> next" as mutatedInThisStep: true.   If the student forgot to save Node 2 in a nextTemp variable, Node 2 -> Node 3 -> Node 4 is still inside frame.heap! The frontend reads visualizerConfig.layoutInstruction.renderOrphanedZone: true, keeps Node 2 -> Node 3 -> Node 4 visible in an "Orphaned Memory" row, flips Node 1's arrow backward, and flashes the mutated arrow green for 300ms.   When a student debugs Copy List with Random Pointer (copy-list-with-random-pointer #87):   Zero engine code changes are needed. Its MongoDB document simply defines two entries in visualizerConfig.edgeMappings: one for { "property": "next", "style": "solid-directed" } and one for { "property": "random", "style": "curved-random", "strokeColor": "#EC4899" }.