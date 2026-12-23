import * as Babel from "@babel/standalone";

export class TransformError extends Error {
  line?: number;
  column?: number;

  constructor(message: string, line?: number, column?: number) {
    super(message);
    this.name = "TransformError";
    this.line = line;
    this.column = column;
  }
}

function getLine(node: any): number {
  return node?.loc?.start?.line ?? 1;
}

function isTraceCall(node: any): boolean {
  return Boolean(
    node &&
    node.type === "CallExpression" &&
    node.callee &&
    node.callee.type === "MemberExpression" &&
    node.callee.object &&
    node.callee.object.name === "__trace",
  );
}

/**
 * Creates the Babel plugin that instruments user code with line numbers,
 * variable assignments, condition evaluation, and return value tracking.
 */
function createCodePrismPlugin(
  targetFunctionName?: string,
  onDetectFunction?: (name: string) => void,
  isAutoStep?: boolean,
) {
  return function ({ types: t }: { types: any }) {
    const targetNames = new Set<string>();
    if (targetFunctionName) {
      targetNames.add(targetFunctionName);
    }

    function getFunctionName(fnPath: any): string {
      if (!fnPath || !fnPath.node) return "<anonymous>";
      if (fnPath.node.id && t.isIdentifier(fnPath.node.id)) {
        return fnPath.node.id.name;
      }
      if (
        fnPath.parent &&
        t.isVariableDeclarator(fnPath.parent) &&
        t.isIdentifier(fnPath.parent.id)
      ) {
        return fnPath.parent.id.name;
      }
      if (
        fnPath.parent &&
        t.isObjectProperty(fnPath.parent) &&
        !fnPath.parent.computed
      ) {
        if (t.isIdentifier(fnPath.parent.key)) return fnPath.parent.key.name;
        if (t.isStringLiteral(fnPath.parent.key))
          return fnPath.parent.key.value;
      }
      if (
        fnPath.parent &&
        (t.isObjectMethod(fnPath.parent) || t.isClassMethod(fnPath.parent)) &&
        !fnPath.parent.computed
      ) {
        if (t.isIdentifier(fnPath.parent.key)) return fnPath.parent.key.name;
        if (t.isStringLiteral(fnPath.parent.key))
          return fnPath.parent.key.value;
      }
      if (fnPath.parent && t.isAssignmentExpression(fnPath.parent)) {
        if (t.isIdentifier(fnPath.parent.left)) {
          return fnPath.parent.left.name;
        } else if (
          t.isMemberExpression(fnPath.parent.left) &&
          !fnPath.parent.left.computed &&
          t.isIdentifier(fnPath.parent.left.property)
        ) {
          return fnPath.parent.left.property.name;
        }
      }
      if (fnPath.parent && t.isCallExpression(fnPath.parent)) {
        const callee = fnPath.parent.callee;
        if (
          t.isMemberExpression(callee) &&
          !callee.computed &&
          t.isIdentifier(callee.property)
        ) {
          return `callback(${callee.property.name})`;
        } else if (t.isIdentifier(callee)) {
          return `callback(${callee.name})`;
        }
      }
      return "<anonymous>";
    }

    const STANDARD_CALLBACK_METHODS = new Set([
      "reduce",
      "reduceRight",
      "map",
      "filter",
      "forEach",
      "some",
      "every",
      "find",
      "findIndex",
      "findLast",
      "findLastIndex",
      "flatMap",
      "sort",
    ]);

    function isHigherOrderCallback(fnPath: any): {
      isCallback: boolean;
      methodName?: string;
    } {
      if (!fnPath || !fnPath.parent || !t.isCallExpression(fnPath.parent)) {
        return { isCallback: false };
      }
      const isArg =
        Array.isArray(fnPath.parent.arguments) &&
        fnPath.parent.arguments.includes(fnPath.node);
      if (!isArg) {
        return { isCallback: false };
      }
      const callee = fnPath.parent.callee;
      if (
        t.isMemberExpression(callee) &&
        !callee.computed &&
        t.isIdentifier(callee.property)
      ) {
        const propName = callee.property.name;
        if (STANDARD_CALLBACK_METHODS.has(propName)) {
          return { isCallback: true, methodName: propName };
        }
        if (
          t.isIdentifier(callee.object) &&
          callee.object.name === "Array" &&
          propName === "from"
        ) {
          return { isCallback: true, methodName: "from" };
        }
      }
      return { isCallback: false };
    }

    function isAnonymousFunction(fnPath: any): boolean {
      if (t.isArrowFunctionExpression(fnPath.node)) return true;
      if (t.isFunctionExpression(fnPath.node) && !fnPath.node.id) return true;
      return false;
    }

    function isSimpleCallback(fnPath: any): boolean {
      const body = fnPath.node.body;
      if (!t.isBlockStatement(body)) {
        return true;
      }
      const stmts = body.body.filter((s: any) => !t.isEmptyStatement(s));
      if (stmts.length <= 1) {
        if (stmts.length === 0) return true;
        const first = stmts[0];
        if (t.isReturnStatement(first) || t.isExpressionStatement(first)) {
          return true;
        }
      }
      return false;
    }

    function isInsideSkippedFunction(path: any): boolean {
      let curr = path.parentPath;
      while (curr) {
        if (curr.node && curr.node.__codePrismSkipped) return true;
        curr = curr.parentPath;
      }
      return false;
    }

    function _isMainTargetScope(path: any, varName?: string): boolean {
      if (targetNames.size === 0) return true;

      // 0. If path is itself a Function, check its own name!
      if (path && path.node && t.isFunction(path.node)) {
        const fnName = getFunctionName(path);
        if (fnName !== "<anonymous>") {
          return targetNames.has(fnName);
        }
      }

      // 1. If varName is provided, check where varName was declared
      if (varName && path.scope) {
        const binding = path.scope.getBinding(varName);
        if (binding && binding.scope) {
          let declFn: any = null;
          if (t.isFunction(binding.scope.block)) {
            declFn = binding.scope.path;
          } else {
            declFn = binding.scope.getFunctionParent();
          }
          if (declFn) {
            const declFnName = getFunctionName(declFn);
            if (declFnName !== "<anonymous>") {
              return targetNames.has(declFnName);
            }
          }
        }
      }

      // 2. Check enclosing function of this AST node
      const fnParent = path.getFunctionParent();
      if (!fnParent) return true; // Top-level statements
      const enclosingName = getFunctionName(fnParent);
      if (enclosingName !== "<anonymous>") {
        return targetNames.has(enclosingName);
      }

      return true;
    }

    function resolveMemberChain(node: any): string | null {
      if (!node) return null;
      if (
        t.isParenthesizedExpression(node) ||
        node.type === "TSAsExpression" ||
        node.type === "TSTypeAssertion" ||
        node.type === "TSNonNullExpression" ||
        node.type === "TSSatisfiesExpression"
      ) {
        return resolveMemberChain(node.expression);
      }
      if (t.isIdentifier(node)) {
        if (node.name.startsWith("_")) {
          return null;
        }
        if (
          [
            "undefined",
            "NaN",
            "Infinity",
            "true",
            "false",
            "null",
            "this",
            "window",
            "globalThis",
            "console",
            "Math",
            "Object",
            "Array",
            "String",
            "Number",
            "Boolean",
          ].includes(node.name)
        ) {
          return null;
        }
        return node.name;
      }
      if (t.isMemberExpression(node)) {
        const objChain = resolveMemberChain(node.object);
        if (!objChain) return null;

        if (!node.computed && t.isIdentifier(node.property)) {
          const propName = node.property.name;
          if (
            propName.startsWith("_") ||
            ["__proto__", "prototype", "constructor"].includes(propName)
          ) {
            return null;
          }
          return `${objChain}.${propName}`;
        }

        if (node.computed) {
          if (t.isIdentifier(node.property)) {
            const propName = node.property.name;
            if (propName.startsWith("_")) return null;
            return `${objChain}[${propName}]`;
          }
          if (t.isNumericLiteral(node.property)) {
            return `${objChain}[${node.property.value}]`;
          }
          if (t.isStringLiteral(node.property)) {
            return `${objChain}["${node.property.value}"]`;
          }
        }
      }
      return null;
    }

    function extractWatchTargets(node: any): string[] {
      if (!node) return [];
      const targets: string[] = [];

      function walk(n: any) {
        if (!n) return;
        if (
          t.isParenthesizedExpression(n) ||
          n.type === "TSAsExpression" ||
          n.type === "TSTypeAssertion" ||
          n.type === "TSNonNullExpression" ||
          n.type === "TSSatisfiesExpression"
        ) {
          walk(n.expression);
          return;
        }
        if (t.isVariableDeclaration(n)) {
          for (const decl of n.declarations) {
            walk(decl);
          }
          return;
        }
        if (t.isVariableDeclarator(n)) {
          if (n.init) {
            walk(n.init);
          }
          return;
        }
        if (t.isBinaryExpression(n) || t.isLogicalExpression(n)) {
          walk(n.left);
          walk(n.right);
          return;
        }
        if (t.isUnaryExpression(n)) {
          walk(n.argument);
          return;
        }
        if (t.isConditionalExpression(n)) {
          walk(n.test);
          walk(n.consequent);
          walk(n.alternate);
          return;
        }
        if (t.isSequenceExpression(n)) {
          for (const expr of n.expressions) {
            walk(expr);
          }
          return;
        }
        if (t.isCallExpression(n)) {
          // Walk function call arguments (e.g. Math.max(nums[i], currSum + nums[i]))
          for (const arg of n.arguments) {
            walk(arg);
          }
          // Also walk callee object if it's a non-Math member expression
          if (
            t.isMemberExpression(n.callee) &&
            !(
              t.isIdentifier(n.callee.object) && n.callee.object.name === "Math"
            )
          ) {
            walk(n.callee.object);
          }
          return;
        }
        if (t.isArrayExpression(n)) {
          for (const el of n.elements) {
            walk(el);
          }
          return;
        }
        if (t.isAssignmentExpression(n)) {
          walk(n.left);
          walk(n.right);
          return;
        }

        const chain = resolveMemberChain(n);
        if (chain && !targets.includes(chain)) {
          targets.push(chain);
        }

        // If computed member expression (e.g. nums[i]), also walk the index property
        // so the indexing variable (e.g. i) is captured as well
        if (t.isMemberExpression(n) && n.computed) {
          walk(n.property);
        }
      }

      walk(node);
      return targets.slice(0, 6);
    }

    function chainToAst(chain: string) {
      // Parse base identifier and any subsequent dot (.prop) or bracket ([prop] / [123] / ["prop"]) accessors
      const baseMatch = chain.match(/^([a-zA-Z_$][a-zA-Z0-9_$]*)(.*)$/);
      if (!baseMatch) {
        return t.identifier(chain);
      }
      let expr: any = t.identifier(baseMatch[1]);
      const rest = baseMatch[2];
      if (!rest) return expr;

      const accessorRegex =
        /\.(?:([a-zA-Z_$][a-zA-Z0-9_$]*))|\[(?:([a-zA-Z_$][a-zA-Z0-9_$]*)|(\d+)|"([^"]+)")\]/g;
      let accMatch: RegExpExecArray | null;
      while ((accMatch = accessorRegex.exec(rest)) !== null) {
        if (accMatch[1]) {
          // .property
          expr = t.memberExpression(expr, t.identifier(accMatch[1]), false);
        } else if (accMatch[2]) {
          // [identifier] (e.g. [i], [left])
          expr = t.memberExpression(expr, t.identifier(accMatch[2]), true);
        } else if (accMatch[3]) {
          // [number] (e.g. [0])
          expr = t.memberExpression(
            expr,
            t.numericLiteral(Number(accMatch[3])),
            true,
          );
        } else if (accMatch[4]) {
          // ["string"]
          expr = t.memberExpression(expr, t.stringLiteral(accMatch[4]), true);
        }
      }
      return expr;
    }

    function buildGetterThunk(chain: string) {
      const exprAst = chainToAst(chain);
      (exprAst as any).__codePrismVisited = true;

      const retStmt = t.returnStatement(exprAst);
      (retStmt as any).__codePrismVisited = true;
      (retStmt as any).__codePrismLine = true;

      const catchRet = t.returnStatement(t.identifier("undefined"));
      (catchRet as any).__codePrismVisited = true;
      (catchRet as any).__codePrismLine = true;

      const tryStmt = t.tryStatement(
        t.blockStatement([retStmt]),
        t.catchClause(t.identifier("_"), t.blockStatement([catchRet])),
      );
      (tryStmt as any).__codePrismVisited = true;
      (tryStmt as any).__codePrismBlock = true;

      const bodyBlock = t.blockStatement([tryStmt]);
      (bodyBlock as any).__codePrismVisited = true;
      (bodyBlock as any).__codePrismBlock = true;

      const fn = t.arrowFunctionExpression([], bodyBlock);
      (fn as any).__codePrismVisited = true;
      (fn as any).__codePrismFnVisited = true;
      return fn;
    }

    function buildGettersArrayAst(targets: string[]) {
      const elements = targets.map((target) =>
        t.arrayExpression([t.stringLiteral(target), buildGetterThunk(target)]),
      );
      return t.arrayExpression(elements);
    }

    function createOpGuard() {
      const updateExpr = t.updateExpression(
        "++",
        t.identifier("__opCount"),
        true,
      );
      (updateExpr as any).__codePrismVisited = true;

      const binExpr = t.binaryExpression(
        ">",
        updateExpr,
        t.numericLiteral(10000000),
      );
      (binExpr as any).__codePrismVisited = true;

      const guard = t.ifStatement(
        binExpr,
        t.throwStatement(
          t.newExpression(t.identifier("Error"), [
            t.stringLiteral(
              "Time Limit Exceeded: Execution exceeded 10,000,000 operations without terminating",
            ),
          ]),
        ),
      );
      (guard as any).__codePrismVisited = true;
      (guard as any).__codePrismOpGuard = true;
      return guard;
    }

    return {
      visitor: {
        Program(path: any) {
          let firstDetected: string | null = null;
          let matchedTarget: string | null = null;

          const inspectNode = (node: any) => {
            let name: string | null = null;
            if (t.isFunctionDeclaration(node) && node.id) {
              name = node.id.name;
            } else if (t.isVariableDeclaration(node)) {
              for (const decl of node.declarations) {
                if (
                  t.isIdentifier(decl.id) &&
                  decl.init &&
                  (t.isFunction(decl.init) ||
                    t.isArrowFunctionExpression(decl.init))
                ) {
                  name = decl.id.name;
                  break;
                }
              }
            }
            if (name) {
              if (!firstDetected) firstDetected = name;
              if (
                targetFunctionName &&
                (name === targetFunctionName || name === "solve")
              ) {
                matchedTarget = name;
              }
            }
          };

          for (const stmt of path.node.body) {
            if (t.isExportNamedDeclaration(stmt) && stmt.declaration) {
              inspectNode(stmt.declaration);
            } else if (t.isExportDefaultDeclaration(stmt) && stmt.declaration) {
              if (
                t.isFunctionDeclaration(stmt.declaration) &&
                stmt.declaration.id
              ) {
                inspectNode(stmt.declaration);
              }
            } else {
              inspectNode(stmt);
            }
          }

          const primaryFn =
            matchedTarget || targetFunctionName || firstDetected || "solve";
          onDetectFunction?.(primaryFn);
          targetNames.add(primaryFn);
          if (primaryFn === "solve" && targetFunctionName) {
            targetNames.add(targetFunctionName);
          }
          if (targetFunctionName === primaryFn && primaryFn !== "solve") {
            targetNames.add("solve");
          }
        },

        // Unwrap module exports so code can safely live in an IIFE
        ExportNamedDeclaration(path: any) {
          if (path.node.declaration) {
            path.replaceWith(path.node.declaration);
          } else {
            path.remove();
          }
        },

        ExportDefaultDeclaration(path: any) {
          if (path.node.declaration) {
            if (t.isFunctionDeclaration(path.node.declaration)) {
              if (!path.node.declaration.id) {
                path.node.declaration.id = t.identifier("solve");
              }
              onDetectFunction?.(path.node.declaration.id.name);
              path.replaceWith(path.node.declaration);
            } else {
              onDetectFunction?.("solve");
              const declLoc = path.node.declaration?.loc || path.node.loc;
              const declarator = t.variableDeclarator(
                t.identifier("solve"),
                path.node.declaration,
              );
              if (declLoc) {
                declarator.loc = declLoc;
              }
              const varDecl = t.variableDeclaration("const", [declarator]);
              if (path.node.loc) {
                varDecl.loc = path.node.loc;
              }
              path.replaceWith(varDecl);
            }
          }
        },

        // Instrument while loops: inject __trace.line(line) and evalCond into condition test via sequence expression
        WhileStatement(path: any) {
          if (path.node.__codePrismVisited || isInsideSkippedFunction(path))
            return;
          path.node.__codePrismVisited = true;

          if (!t.isBlockStatement(path.node.body)) {
            const inner = path.node.body;
            const block = t.blockStatement([inner]);
            if (inner?.loc) {
              block.loc = inner.loc;
            }
            path.node.body = block;
          }
          path.node.body.body.unshift(createOpGuard());

          const line = getLine(path.node);
          const lineCall = t.callExpression(
            t.memberExpression(t.identifier("__trace"), t.identifier("line")),
            [t.numericLiteral(line)],
          );
          const targets = extractWatchTargets(path.node.test);
          const gettersAst = buildGettersArrayAst(targets);
          const evalCondCall = t.conditionalExpression(
            t.logicalExpression(
              "&&",
              t.identifier("__trace"),
              t.memberExpression(
                t.identifier("__trace"),
                t.identifier("evalCond"),
              ),
            ),
            t.callExpression(
              t.memberExpression(
                t.identifier("__trace"),
                t.identifier("evalCond"),
              ),
              [path.node.test, t.numericLiteral(line), gettersAst],
            ),
            path.node.test,
          );
          const wrappedCond = t.parenthesizedExpression(evalCondCall);
          path.node.test = t.sequenceExpression([lineCall, wrappedCond]);
        },

        // Instrument do-while loops
        DoWhileStatement(path: any) {
          if (path.node.__codePrismVisited || isInsideSkippedFunction(path))
            return;
          path.node.__codePrismVisited = true;

          if (!t.isBlockStatement(path.node.body)) {
            const inner = path.node.body;
            const block = t.blockStatement([inner]);
            if (inner?.loc) {
              block.loc = inner.loc;
            }
            path.node.body = block;
          }
          path.node.body.body.unshift(createOpGuard());

          const line = getLine(path.node);
          const lineCall = t.callExpression(
            t.memberExpression(t.identifier("__trace"), t.identifier("line")),
            [t.numericLiteral(line)],
          );
          const targets = extractWatchTargets(path.node.test);
          const gettersAst = buildGettersArrayAst(targets);
          const evalCondCall = t.conditionalExpression(
            t.logicalExpression(
              "&&",
              t.identifier("__trace"),
              t.memberExpression(
                t.identifier("__trace"),
                t.identifier("evalCond"),
              ),
            ),
            t.callExpression(
              t.memberExpression(
                t.identifier("__trace"),
                t.identifier("evalCond"),
              ),
              [path.node.test, t.numericLiteral(line), gettersAst],
            ),
            path.node.test,
          );
          const wrappedCond = t.parenthesizedExpression(evalCondCall);
          path.node.test = t.sequenceExpression([lineCall, wrappedCond]);
        },

        // Instrument for loops
        ForStatement(path: any) {
          if (path.node.__codePrismVisited || isInsideSkippedFunction(path))
            return;
          path.node.__codePrismVisited = true;

          if (!t.isBlockStatement(path.node.body)) {
            const inner = path.node.body;
            const block = t.blockStatement([inner]);
            if (inner?.loc) {
              block.loc = inner.loc;
            }
            path.node.body = block;
          }
          path.node.body.body.unshift(createOpGuard());

          if (path.node.test) {
            const line = getLine(path.node);
            const lineCall = t.callExpression(
              t.memberExpression(t.identifier("__trace"), t.identifier("line")),
              [t.numericLiteral(line)],
            );
            const targets = extractWatchTargets(path.node.test);
            const gettersAst = buildGettersArrayAst(targets);
            const evalCondCall = t.conditionalExpression(
              t.logicalExpression(
                "&&",
                t.identifier("__trace"),
                t.memberExpression(
                  t.identifier("__trace"),
                  t.identifier("evalCond"),
                ),
              ),
              t.callExpression(
                t.memberExpression(
                  t.identifier("__trace"),
                  t.identifier("evalCond"),
                ),
                [path.node.test, t.numericLiteral(line), gettersAst],
              ),
              path.node.test,
            );
            const wrappedCond = t.parenthesizedExpression(evalCondCall);
            path.node.test = t.sequenceExpression([lineCall, wrappedCond]);
          }
        },

        // Instrument for..in and for..of loops
        ForInStatement(path: any) {
          if (path.node.__codePrismVisited || isInsideSkippedFunction(path))
            return;
          path.node.__codePrismVisited = true;

          if (!t.isBlockStatement(path.node.body)) {
            const inner = path.node.body;
            const block = t.blockStatement([inner]);
            if (inner?.loc) {
              block.loc = inner.loc;
            }
            path.node.body = block;
          }
          path.node.body.body.unshift(createOpGuard());
        },

        ForOfStatement(path: any) {
          if (path.node.__codePrismVisited || isInsideSkippedFunction(path))
            return;
          path.node.__codePrismVisited = true;

          if (!t.isBlockStatement(path.node.body)) {
            const inner = path.node.body;
            const block = t.blockStatement([inner]);
            if (inner?.loc) {
              block.loc = inner.loc;
            }
            path.node.body = block;
          }
          path.node.body.body.unshift(createOpGuard());
        },

        // Async Guard: reject await expressions (Patch 2)
        AwaitExpression(path: any) {
          throw new TransformError(
            "await expressions are not supported in algorithmic visualizer sandbox",
            getLine(path.node),
          );
        },

        // Recursively instrument ALL function bodies (FunctionDeclaration, FunctionExpression, ArrowFunctionExpression)
        Function(path: any) {
          if (path.node.__codePrismFnVisited || path.node.__codePrismVisited)
            return;
          if (isInsideSkippedFunction(path)) {
            path.node.__codePrismSkipped = true;
            return;
          }

          // Choice A: Exclude/skip instrumenting the internal bodies of simple one-liner anonymous callbacks
          // in higher-order array methods (like reduce/map/filter/sort) so they don't generate execution frames.
          // Treat the entire reduce call as a single atomic step.
          const higherOrderInfo = isHigherOrderCallback(path);
          if (
            higherOrderInfo.isCallback &&
            isAnonymousFunction(path) &&
            isSimpleCallback(path)
          ) {
            path.node.__codePrismSkipped = true;
            return;
          }

          path.node.__codePrismFnVisited = true;

          const fnLine = getLine(path.node);

          // Async Guard: reject async functions and generator functions (Patch 2)
          if (path.node.async || path.node.generator) {
            throw new TransformError(
              "Async functions and generators are not supported in algorithmic visualizer sandbox",
              fnLine,
            );
          }

          // Convert concise arrow body (e.g. x => x + 1) to block body while preserving authentic source line location
          if (!t.isBlockStatement(path.node.body)) {
            const arrowLoc = path.node.body?.loc || path.node.loc;
            const retStmt = t.returnStatement(path.node.body);
            if (arrowLoc) {
              retStmt.loc = arrowLoc;
            }
            const block = t.blockStatement([retStmt]);
            if (arrowLoc) {
              block.loc = arrowLoc;
            }
            path.node.body = block;
          }

          // Safe function name resolution with explicit !computed checks (Patch 1 & Requirement 3)
          const fnName = getFunctionName(path);

          if (isAutoStep) {
            if (targetNames.size === 0) {
              targetNames.add(fnName);
              if (onDetectFunction) onDetectFunction(fnName);
            } else if (!targetNames.has(fnName)) {
              // Function Call Step-Over: In Auto-Step mode, DO NOT instrument or step inside
              // secondary function calls or external callbacks. Treat function calls as single expressions.
              path.node.__codePrismSkipped = true;
              return;
            }
          }

          // Determine the first actual executable statement line in the body
          // (strictly avoiding leading JSDoc/comments and hoisted function declarations)
          const isHoistedOrFnDecl = (s: any): boolean =>
            t.isFunctionDeclaration(s) ||
            (t.isVariableDeclaration(s) &&
              Array.isArray(s.declarations) &&
              s.declarations.length > 0 &&
              s.declarations.every(
                (decl: any) =>
                  decl.init &&
                  (t.isFunction(decl.init) ||
                    t.isArrowFunctionExpression(decl.init)),
              ));

          const bodyStatements = path.node.body?.body || [];
          const firstStmt = bodyStatements.find(
            (s: any) =>
              s &&
              s.loc &&
              s.loc.start &&
              typeof s.loc.start.line === "number" &&
              !s.__codePrismLine &&
              !isHoistedOrFnDecl(s),
          );
          const firstStmtLine = firstStmt ? firstStmt.loc.start.line : null;
          if (firstStmt) {
            firstStmt.__codePrismLineTraceAdded = true;
          }

          // Parameter tracing: dynamically bind user parameter names
          const paramStmts: any[] = [];
          if (firstStmtLine !== null) {
            for (const param of path.node.params) {
              let pName: string | null = null;
              if (t.isIdentifier(param)) {
                pName = param.name;
              } else if (
                t.isAssignmentPattern(param) &&
                t.isIdentifier(param.left)
              ) {
                pName = param.left.name;
              }
              if (pName && !pName.startsWith("_")) {
                const stmt = t.expressionStatement(
                  t.callExpression(
                    t.memberExpression(
                      t.identifier("__trace"),
                      t.identifier("setVar"),
                    ),
                    [
                      t.stringLiteral(pName),
                      t.identifier(pName),
                      t.numericLiteral(firstStmtLine),
                      t.booleanLiteral(true),
                    ],
                  ),
                );
                stmt.__codePrismLine = true;
                paramStmts.push(stmt);
              }
            }
          }

          // Function entry line trace: only inject if function body has at least one actual statement
          let entryLineStmt: any = null;
          if (firstStmtLine !== null) {
            entryLineStmt = t.expressionStatement(
              t.callExpression(
                t.memberExpression(
                  t.identifier("__trace"),
                  t.identifier("line"),
                ),
                [t.numericLiteral(firstStmtLine)],
              ),
            );
            entryLineStmt.__codePrismLine = true;
          }

          const pushScopeStmt = t.expressionStatement(
            t.logicalExpression(
              "&&",
              t.identifier("__trace"),
              t.logicalExpression(
                "&&",
                t.memberExpression(
                  t.identifier("__trace"),
                  t.identifier("pushScope"),
                ),
                t.callExpression(
                  t.memberExpression(
                    t.identifier("__trace"),
                    t.identifier("pushScope"),
                  ),
                  [t.stringLiteral(fnName)],
                ),
              ),
            ),
          );
          pushScopeStmt.__codePrismLine = true;

          const pushFrameStmt = t.expressionStatement(
            t.logicalExpression(
              "&&",
              t.identifier("__trace"),
              t.logicalExpression(
                "&&",
                t.memberExpression(
                  t.identifier("__trace"),
                  t.identifier("pushFrame"),
                ),
                t.callExpression(
                  t.memberExpression(
                    t.identifier("__trace"),
                    t.identifier("pushFrame"),
                  ),
                  [t.stringLiteral(fnName)],
                ),
              ),
            ),
          );
          pushFrameStmt.__codePrismLine = true;

          const popScopeStmt = t.expressionStatement(
            t.logicalExpression(
              "&&",
              t.identifier("__trace"),
              t.logicalExpression(
                "&&",
                t.memberExpression(
                  t.identifier("__trace"),
                  t.identifier("popScope"),
                ),
                t.callExpression(
                  t.memberExpression(
                    t.identifier("__trace"),
                    t.identifier("popScope"),
                  ),
                  [],
                ),
              ),
            ),
          );
          popScopeStmt.__codePrismLine = true;

          const popFrameStmt = t.expressionStatement(
            t.logicalExpression(
              "&&",
              t.identifier("__trace"),
              t.logicalExpression(
                "&&",
                t.memberExpression(
                  t.identifier("__trace"),
                  t.identifier("popFrame"),
                ),
                t.callExpression(
                  t.memberExpression(
                    t.identifier("__trace"),
                    t.identifier("popFrame"),
                  ),
                  [],
                ),
              ),
            ),
          );
          popFrameStmt.__codePrismLine = true;

          // Error Unwinding Catch Clause (Requirement 1): snapshot stack at point of failure
          const catchBlock = t.blockStatement([
            t.expressionStatement(
              t.logicalExpression(
                "&&",
                t.identifier("__trace"),
                t.logicalExpression(
                  "&&",
                  t.memberExpression(
                    t.identifier("__trace"),
                    t.identifier("recordErrorStack"),
                  ),
                  t.callExpression(
                    t.memberExpression(
                      t.identifier("__trace"),
                      t.identifier("recordErrorStack"),
                    ),
                    [t.identifier("__err")],
                  ),
                ),
              ),
            ),
            t.throwStatement(t.identifier("__err")),
          ]);
          catchBlock.__codePrismBlock = true;
          const catchClause = t.catchClause(t.identifier("__err"), catchBlock);

          const finallyBlock = t.blockStatement([popScopeStmt, popFrameStmt]);
          finallyBlock.__codePrismBlock = true;

          const tryFinally = t.tryStatement(
            t.blockStatement([
              ...(entryLineStmt ? [entryLineStmt] : []),
              ...paramStmts,
              ...path.node.body.body,
            ]),
            catchClause,
            finallyBlock,
          );
          (tryFinally as any).__codePrismOpGuard = true;

          path.node.body.body = [
            createOpGuard(),
            pushScopeStmt,
            pushFrameStmt,
            tryFinally,
          ];
        },

        // Instrument if statements
        IfStatement(path: any) {
          if (path.node.__codePrismVisited || isInsideSkippedFunction(path))
            return;
          path.node.__codePrismVisited = true;

          if (!t.isBlockStatement(path.node.consequent)) {
            const inner = path.node.consequent;
            const block = t.blockStatement([inner]);
            if (inner?.loc) {
              block.loc = inner.loc;
            }
            path.node.consequent = block;
          }
          if (path.node.alternate && !t.isBlockStatement(path.node.alternate)) {
            const inner = path.node.alternate;
            const block = t.blockStatement([inner]);
            if (inner?.loc) {
              block.loc = inner.loc;
            }
            path.node.alternate = block;
          }

          const line = getLine(path.node);
          const lineCall = t.callExpression(
            t.memberExpression(t.identifier("__trace"), t.identifier("line")),
            [t.numericLiteral(line)],
          );
          const targets = extractWatchTargets(path.node.test);
          const gettersAst = buildGettersArrayAst(targets);
          const evalCondCall = t.conditionalExpression(
            t.logicalExpression(
              "&&",
              t.identifier("__trace"),
              t.memberExpression(
                t.identifier("__trace"),
                t.identifier("evalCond"),
              ),
            ),
            t.callExpression(
              t.memberExpression(
                t.identifier("__trace"),
                t.identifier("evalCond"),
              ),
              [path.node.test, t.numericLiteral(line), gettersAst],
            ),
            path.node.test,
          );
          const wrappedCond = t.parenthesizedExpression(evalCondCall);
          path.node.test = t.sequenceExpression([lineCall, wrappedCond]);
        },

        // Track variable declarations: let slow = __trace.setVar('slow', head, line, true, getters)
        VariableDeclarator(path: any) {
          if (path.node.__codePrismVisited || isInsideSkippedFunction(path))
            return;
          path.node.__codePrismVisited = true;

          // Functions assigned to variables (e.g. var isPalindrome = function(head)...)
          // must not be tracked as variables or wrapped in __trace.setVar
          if (
            path.node.init &&
            (t.isFunction(path.node.init) ||
              t.isArrowFunctionExpression(path.node.init))
          ) {
            return;
          }

          if (t.isIdentifier(path.node.id) && path.node.init) {
            const varName = path.node.id.name;
            if (varName.startsWith("_")) return;
            if (!isTraceCall(path.node.init)) {
              const line =
                path.node?.loc?.start?.line ??
                path.parentPath?.node?.loc?.start?.line ??
                1;
              const rhsTargets = extractWatchTargets(path.node.init);
              const allTargets = [
                varName,
                ...rhsTargets.filter((tg) => tg !== varName),
              ];
              const gettersAst = buildGettersArrayAst(allTargets);
              path.node.init = t.callExpression(
                t.memberExpression(
                  t.identifier("__trace"),
                  t.identifier("setVar"),
                ),
                [
                  t.stringLiteral(varName),
                  path.node.init,
                  t.numericLiteral(line),
                  t.booleanLiteral(true),
                  gettersAst,
                ],
              );
            }
          }
        },

        // Track assignments: slow = __trace.setVar('slow', slow.next, line, false, getters)
        // Also tracks compound assignments like count += 1 while preserving assignment expression behavior
        // Skip member assignments like curr.next = prev (handled by Proxy)
        AssignmentExpression(path: any) {
          if (path.node.__codePrismVisited || isInsideSkippedFunction(path))
            return;
          path.node.__codePrismVisited = true;

          // Functions assigned in expressions must not be tracked as variables
          if (
            path.node.right &&
            (t.isFunction(path.node.right) ||
              t.isArrowFunctionExpression(path.node.right))
          ) {
            return;
          }

          if (t.isIdentifier(path.node.left)) {
            const varName = path.node.left.name;
            if (varName.startsWith("_")) return;
            if (!isTraceCall(path.node.right)) {
              const line = getLine(path.node);
              const rhsTargets = extractWatchTargets(path.node.right);
              const allTargets = [
                varName,
                ...rhsTargets.filter((tg) => tg !== varName),
              ];
              const gettersAst = buildGettersArrayAst(allTargets);
              if (path.node.operator === "=") {
                path.node.right = t.callExpression(
                  t.memberExpression(
                    t.identifier("__trace"),
                    t.identifier("setVar"),
                  ),
                  [
                    t.stringLiteral(varName),
                    path.node.right,
                    t.numericLiteral(line),
                    t.booleanLiteral(false),
                    gettersAst,
                  ],
                );
              } else {
                path.replaceWith(
                  t.callExpression(
                    t.memberExpression(
                      t.identifier("__trace"),
                      t.identifier("setVar"),
                    ),
                    [
                      t.stringLiteral(varName),
                      path.node,
                      t.numericLiteral(line),
                      t.booleanLiteral(false),
                      gettersAst,
                    ],
                  ),
                );
              }
            }
          }
        },

        // Track increment/decrement: ++x, --x, x++, x--
        UpdateExpression(path: any) {
          if (path.node.__codePrismVisited || isInsideSkippedFunction(path))
            return;
          path.node.__codePrismVisited = true;

          if (t.isIdentifier(path.node.argument)) {
            const varName = path.node.argument.name;
            if (varName.startsWith("_")) return;
            const line = getLine(path.node);
            const gettersAst = buildGettersArrayAst([varName]);

            if (path.node.prefix) {
              // ++x or --x: evaluates to updated value
              path.replaceWith(
                t.callExpression(
                  t.memberExpression(
                    t.identifier("__trace"),
                    t.identifier("setVar"),
                  ),
                  [
                    t.stringLiteral(varName),
                    path.node,
                    t.numericLiteral(line),
                    t.booleanLiteral(false),
                    gettersAst,
                  ],
                ),
              );
            } else {
              // x++ or x--: evaluates to original value before update
              const tempId = path.scope.generateUidIdentifier("temp");
              path.scope.push({ id: tempId });
              path.replaceWith(
                t.sequenceExpression([
                  t.assignmentExpression("=", tempId, t.identifier(varName)),
                  path.node,
                  t.callExpression(
                    t.memberExpression(
                      t.identifier("__trace"),
                      t.identifier("setVar"),
                    ),
                    [
                      t.stringLiteral(varName),
                      t.identifier(varName),
                      t.numericLiteral(line),
                      t.booleanLiteral(false),
                      gettersAst,
                    ],
                  ),
                  tempId,
                ]),
              );
            }
          }
        },

        // Track return statements: return __trace.returnVal(arg, line, getters)
        ReturnStatement(path: any) {
          if (path.node.__codePrismVisited || isInsideSkippedFunction(path))
            return;
          path.node.__codePrismVisited = true;

          let line = getLine(path.node);
          if (
            (!path.node.loc || line === 1) &&
            path.node.argument?.loc?.start?.line
          ) {
            line = path.node.argument.loc.start.line;
          }
          const arg = path.node.argument ?? t.identifier("undefined");
          const targets = extractWatchTargets(path.node.argument);
          const gettersAst = buildGettersArrayAst(targets);

          path.node.argument = t.callExpression(
            t.memberExpression(
              t.identifier("__trace"),
              t.identifier("returnVal"),
            ),
            [arg, t.numericLiteral(line), gettersAst],
          );
        },

        // Statement line tracking inside block statements
        BlockStatement(path: any) {
          if (path.node.__codePrismBlock || isInsideSkippedFunction(path))
            return;
          path.node.__codePrismBlock = true;

          const newBody: any[] = [];
          for (const stmt of path.node.body) {
            if (
              stmt.__codePrismLine ||
              stmt.__codePrismOpGuard ||
              stmt.__codePrismLineTraceAdded
            ) {
              newBody.push(stmt);
              continue;
            }

            // Function declarations are hoisted and not executed in sequential flow
            if (t.isFunctionDeclaration(stmt)) {
              newBody.push(stmt);
              continue;
            }

            // Variable declarations that only define functions (e.g. var isPalindrome = function...)
            if (
              t.isVariableDeclaration(stmt) &&
              stmt.declarations.every(
                (decl: any) =>
                  decl.init &&
                  (t.isFunction(decl.init) ||
                    t.isArrowFunctionExpression(decl.init)),
              )
            ) {
              newBody.push(stmt);
              continue;
            }

            // Control structures with condition testing already trace their line on evaluation
            if (
              t.isWhileStatement(stmt) ||
              t.isForStatement(stmt) ||
              t.isDoWhileStatement(stmt) ||
              t.isIfStatement(stmt)
            ) {
              newBody.push(stmt);
              continue;
            }

            // Only inject line tracing on statements with authentic source line numbers
            const line = stmt?.loc?.start?.line;
            if (typeof line !== "number" || line < 1) {
              newBody.push(stmt);
              continue;
            }

            const targets = extractWatchTargets(stmt);
            const gettersAst = buildGettersArrayAst(targets);

            const lineStmt = t.expressionStatement(
              t.callExpression(
                t.memberExpression(
                  t.identifier("__trace"),
                  t.identifier("line"),
                ),
                [t.numericLiteral(line), gettersAst],
              ),
            );
            lineStmt.__codePrismLine = true;
            newBody.push(lineStmt);
            newBody.push(stmt);
          }
          path.node.body = newBody;
        },
      },
    };
  };
}

/**
 * Transforms user TypeScript or JavaScript code by stripping types,
 * inserting execution trace hooks, and wrapping it into a dynamic runner.
 *
 * @param sourceCode Raw user code string
 * @param functionName Optional explicit entry function name to call with inputs
 * @param language Optional target language ('typescript' | 'javascript')
 * @param breakpoints Optional active breakpoint lines (empty array indicates auto-step mode)
 * @returns Executable sandboxed JavaScript function string
 */
export function transformUserCode(
  sourceCode: string,
  functionName?: string,
  language?: "typescript" | "javascript" | "cpp",
  breakpoints?: number[],
): string {
  let detectedName = functionName;
  const isAutoStep = Array.isArray(breakpoints) && breakpoints.length === 0;

  const plugin = createCodePrismPlugin(
    functionName,
    (name) => {
      if (!detectedName) {
        detectedName = name;
      }
    },
    isAutoStep,
  );

  let transformedCode = "";

  // Requirement 3: If language is 'javascript', DO NOT apply @babel/preset-typescript.
  // This ensures TS type annotations in JS mode throw a SyntaxError.
  const isJavaScript = language === "javascript";
  const presets = isJavaScript ? [] : ["typescript"];
  const filename = isJavaScript ? "user-code.js" : "user-code.ts";

  try {
    const result = Babel.transform(sourceCode, {
      presets,
      plugins: [plugin],
      parserOpts: {
        plugins: isJavaScript ? [] : ["typescript"],
      },
      filename,
      retainLines: true,
    });
    transformedCode = result?.code || "";
  } catch (err: any) {
    const line = err.loc?.line;
    const column = err.loc?.column;
    throw new TransformError(
      err.message || "Syntax error in user code",
      line,
      column,
    );
  }

  const targetFunction = detectedName || "solve";

  return `(function (__inputs, __trace) {
  var ListNode = (__trace && __trace.__ListNode) || (typeof globalThis !== 'undefined' ? globalThis.ListNode : undefined);
  var TreeNode = (__trace && __trace.__TreeNode) || (typeof globalThis !== 'undefined' ? globalThis.TreeNode : undefined);
  var Node = (__trace && __trace.__Node) || (typeof globalThis !== 'undefined' ? globalThis.Node : ListNode);
  var _Node = Node;
  var __opCount = 0;
  var setTimeout = function() { throw new Error('Async timer APIs (setTimeout/setInterval) are not supported in algorithmic visualizer sandbox'); };
  var setInterval = function() { throw new Error('Async timer APIs (setTimeout/setInterval) are not supported in algorithmic visualizer sandbox'); };
${transformedCode}
  if (typeof ${targetFunction} === 'function') {
    return ${targetFunction}(...__inputs);
  }
  if (typeof solve === 'function') {
    return solve(...__inputs);
  }
  throw new ReferenceError("${targetFunction} is not defined");
})`;
}

/**
 * Strips TypeScript types and annotations from source code without adding any
 * trace hooks or AST stepping instrumentation. Used for fast 'Run' mode.
 */
function createUnwrapExportPlugin() {
  return function ({ types: _t }: { types: any }) {
    return {
      visitor: {
        ExportNamedDeclaration(path: any) {
          if (path.node.declaration) {
            path.replaceWith(path.node.declaration);
          } else {
            path.remove();
          }
        },
        ExportDefaultDeclaration(path: any) {
          if (path.node.declaration) {
            path.replaceWith(path.node.declaration);
          } else {
            path.remove();
          }
        },
      },
    };
  };
}

export function stripTypes(
  sourceCode: string,
  language?: "typescript" | "javascript" | "cpp",
): string {
  const isJavaScript = language === "javascript";
  const presets = isJavaScript ? [] : ["typescript"];
  const filename = isJavaScript ? "user-code.js" : "user-code.ts";

  try {
    const result = Babel.transform(sourceCode, {
      presets,
      plugins: [createUnwrapExportPlugin()],
      parserOpts: {
        plugins: isJavaScript ? [] : ["typescript"],
      },
      filename,
      retainLines: true,
    });
    return result?.code || "";
  } catch (err: any) {
    const line = err.loc?.line;
    const column = err.loc?.column;
    throw new TransformError(
      err.message || "Syntax error in user code",
      line,
      column,
    );
  }
}
