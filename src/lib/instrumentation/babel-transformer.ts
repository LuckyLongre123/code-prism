import * as Babel from '@babel/standalone';

export class TransformError extends Error {
  line?: number;
  column?: number;

  constructor(message: string, line?: number, column?: number) {
    super(message);
    this.name = 'TransformError';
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
      node.type === 'CallExpression' &&
      node.callee &&
      node.callee.type === 'MemberExpression' &&
      node.callee.object &&
      node.callee.object.name === '__trace'
  );
}

/**
 * Creates the Babel plugin that instruments user code with line numbers,
 * variable assignments, condition evaluation, and return value tracking.
 */
function createAlgoTracePlugin(onDetectFunction?: (name: string) => void) {
  return function ({ types: t }: { types: any }) {
    function createOpGuard() {
      const updateExpr = t.updateExpression('++', t.identifier('__opCount'), true);
      (updateExpr as any).__algoTraceVisited = true;

      const binExpr = t.binaryExpression(
        '>',
        updateExpr,
        t.numericLiteral(10000000)
      );
      (binExpr as any).__algoTraceVisited = true;

      const guard = t.ifStatement(
        binExpr,
        t.throwStatement(
          t.newExpression(t.identifier('Error'), [
            t.stringLiteral(
              'Time Limit Exceeded: Execution exceeded 10,000,000 operations without terminating'
            ),
          ])
        )
      );
      (guard as any).__algoTraceVisited = true;
      (guard as any).__algoTraceOpGuard = true;
      return guard;
    }

    return {
      visitor: {
        Program(path: any) {
          const checkDeclaration = (node: any): boolean => {
            if (t.isFunctionDeclaration(node) && node.id) {
              onDetectFunction?.(node.id.name);
              return true;
            }
            if (t.isVariableDeclaration(node)) {
              for (const decl of node.declarations) {
                if (
                  t.isIdentifier(decl.id) &&
                  decl.init &&
                  (t.isFunction(decl.init) || t.isArrowFunctionExpression(decl.init))
                ) {
                  onDetectFunction?.(decl.id.name);
                  return true;
                }
              }
            }
            return false;
          };

          // Detect primary entry function name if top-level (including exported declarations)
          for (const stmt of path.node.body) {
            if (t.isExportNamedDeclaration(stmt) && stmt.declaration) {
              if (checkDeclaration(stmt.declaration)) break;
            } else if (t.isExportDefaultDeclaration(stmt) && stmt.declaration) {
              if (t.isFunctionDeclaration(stmt.declaration) && stmt.declaration.id) {
                onDetectFunction?.(stmt.declaration.id.name);
                break;
              }
            } else {
              if (checkDeclaration(stmt)) break;
            }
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
                path.node.declaration.id = t.identifier('solve');
              }
              onDetectFunction?.(path.node.declaration.id.name);
              path.replaceWith(path.node.declaration);
            } else {
              onDetectFunction?.('solve');
              path.replaceWith(
                t.variableDeclaration('const', [
                  t.variableDeclarator(t.identifier('solve'), path.node.declaration),
                ])
              );
            }
          }
        },

        // Instrument while loops: inject __trace.line(line) into condition test via sequence expression (D-02)
        WhileStatement(path: any) {
          if (path.node.__algoTraceVisited) return;
          path.node.__algoTraceVisited = true;

          if (!t.isBlockStatement(path.node.body)) {
            path.node.body = t.blockStatement([path.node.body]);
          }
          path.node.body.body.unshift(createOpGuard());

          const line = getLine(path.node);
          const lineCall = t.callExpression(
            t.memberExpression(t.identifier('__trace'), t.identifier('line')),
            [t.numericLiteral(line)]
          );
          const wrappedCond = t.parenthesizedExpression(path.node.test);
          path.node.test = t.sequenceExpression([lineCall, wrappedCond]);
        },

        // Instrument do-while loops
        DoWhileStatement(path: any) {
          if (path.node.__algoTraceVisited) return;
          path.node.__algoTraceVisited = true;

          if (!t.isBlockStatement(path.node.body)) {
            path.node.body = t.blockStatement([path.node.body]);
          }
          path.node.body.body.unshift(createOpGuard());

          const line = getLine(path.node);
          const lineCall = t.callExpression(
            t.memberExpression(t.identifier('__trace'), t.identifier('line')),
            [t.numericLiteral(line)]
          );
          const wrappedCond = t.parenthesizedExpression(path.node.test);
          path.node.test = t.sequenceExpression([lineCall, wrappedCond]);
        },

        // Instrument for loops
        ForStatement(path: any) {
          if (path.node.__algoTraceVisited) return;
          path.node.__algoTraceVisited = true;

          if (!t.isBlockStatement(path.node.body)) {
            path.node.body = t.blockStatement([path.node.body]);
          }
          path.node.body.body.unshift(createOpGuard());

          if (path.node.test) {
            const line = getLine(path.node);
            const lineCall = t.callExpression(
              t.memberExpression(t.identifier('__trace'), t.identifier('line')),
              [t.numericLiteral(line)]
            );
            const wrappedCond = t.parenthesizedExpression(path.node.test);
            path.node.test = t.sequenceExpression([lineCall, wrappedCond]);
          }
        },

        // Instrument for..in and for..of loops
        ForInStatement(path: any) {
          if (path.node.__algoTraceVisited) return;
          path.node.__algoTraceVisited = true;

          if (!t.isBlockStatement(path.node.body)) {
            path.node.body = t.blockStatement([path.node.body]);
          }
          path.node.body.body.unshift(createOpGuard());
        },

        ForOfStatement(path: any) {
          if (path.node.__algoTraceVisited) return;
          path.node.__algoTraceVisited = true;

          if (!t.isBlockStatement(path.node.body)) {
            path.node.body = t.blockStatement([path.node.body]);
          }
          path.node.body.body.unshift(createOpGuard());
        },

        // Instrument function bodies for recursion safety
        FunctionDeclaration(path: any) {
          if (path.node.__algoTraceOpChecked) return;
          path.node.__algoTraceOpChecked = true;
          if (t.isBlockStatement(path.node.body)) {
            path.node.body.body.unshift(createOpGuard());
          }
        },

        FunctionExpression(path: any) {
          if (path.node.__algoTraceOpChecked) return;
          path.node.__algoTraceOpChecked = true;
          if (t.isBlockStatement(path.node.body)) {
            path.node.body.body.unshift(createOpGuard());
          }
        },

        ArrowFunctionExpression(path: any) {
          if (path.node.__algoTraceOpChecked) return;
          path.node.__algoTraceOpChecked = true;
          if (t.isBlockStatement(path.node.body)) {
            path.node.body.body.unshift(createOpGuard());
          } else {
            path.node.body = t.blockStatement([
              createOpGuard(),
              t.returnStatement(path.node.body),
            ]);
          }
        },

        // Instrument if statements
        IfStatement(path: any) {
          if (path.node.__algoTraceVisited) return;
          path.node.__algoTraceVisited = true;

          if (!t.isBlockStatement(path.node.consequent)) {
            path.node.consequent = t.blockStatement([path.node.consequent]);
          }
          if (path.node.alternate && !t.isBlockStatement(path.node.alternate)) {
            path.node.alternate = t.blockStatement([path.node.alternate]);
          }

          const line = getLine(path.node);
          const lineCall = t.callExpression(
            t.memberExpression(t.identifier('__trace'), t.identifier('line')),
            [t.numericLiteral(line)]
          );
          const wrappedCond = t.parenthesizedExpression(path.node.test);
          path.node.test = t.sequenceExpression([lineCall, wrappedCond]);
        },

        // Track variable declarations: let slow = __trace.setVar('slow', head, line)
        VariableDeclarator(path: any) {
          if (path.node.__algoTraceVisited) return;
          path.node.__algoTraceVisited = true;

          if (t.isIdentifier(path.node.id) && path.node.init) {
            if (!isTraceCall(path.node.init)) {
              const line = getLine(path.node);
              const varName = path.node.id.name;
              path.node.init = t.callExpression(
                t.memberExpression(t.identifier('__trace'), t.identifier('setVar')),
                [t.stringLiteral(varName), path.node.init, t.numericLiteral(line)]
              );
            }
          }
        },

        // Track assignments: slow = __trace.setVar('slow', slow.next, line)
        // Also tracks compound assignments like count += 1 while preserving assignment expression behavior
        // Skip member assignments like curr.next = prev (handled by Proxy)
        AssignmentExpression(path: any) {
          if (path.node.__algoTraceVisited) return;
          path.node.__algoTraceVisited = true;

          if (t.isIdentifier(path.node.left)) {
            if (!isTraceCall(path.node.right)) {
              const line = getLine(path.node);
              const varName = path.node.left.name;
              if (path.node.operator === '=') {
                path.node.right = t.callExpression(
                  t.memberExpression(t.identifier('__trace'), t.identifier('setVar')),
                  [t.stringLiteral(varName), path.node.right, t.numericLiteral(line)]
                );
              } else {
                path.replaceWith(
                  t.callExpression(
                    t.memberExpression(t.identifier('__trace'), t.identifier('setVar')),
                    [t.stringLiteral(varName), path.node, t.numericLiteral(line)]
                  )
                );
              }
            }
          }
        },

        // Track increment/decrement: ++x, --x, x++, x--
        UpdateExpression(path: any) {
          if (path.node.__algoTraceVisited) return;
          path.node.__algoTraceVisited = true;

          if (t.isIdentifier(path.node.argument)) {
            const varName = path.node.argument.name;
            const line = getLine(path.node);

            if (path.node.prefix) {
              // ++x or --x: evaluates to updated value
              path.replaceWith(
                t.callExpression(
                  t.memberExpression(t.identifier('__trace'), t.identifier('setVar')),
                  [t.stringLiteral(varName), path.node, t.numericLiteral(line)]
                )
              );
            } else {
              // x++ or x--: evaluates to original value before update
              const tempId = path.scope.generateUidIdentifier('temp');
              path.scope.push({ id: tempId });
              path.replaceWith(
                t.sequenceExpression([
                  t.assignmentExpression('=', tempId, t.identifier(varName)),
                  path.node,
                  t.callExpression(
                    t.memberExpression(t.identifier('__trace'), t.identifier('setVar')),
                    [t.stringLiteral(varName), t.identifier(varName), t.numericLiteral(line)]
                  ),
                  tempId,
                ])
              );
            }
          }
        },

        // Track return statements: return __trace.returnVal(arg, line)
        ReturnStatement(path: any) {
          if (path.node.__algoTraceVisited) return;
          path.node.__algoTraceVisited = true;

          const line = getLine(path.node);
          const arg = path.node.argument ?? t.identifier('undefined');
          path.node.argument = t.callExpression(
            t.memberExpression(t.identifier('__trace'), t.identifier('returnVal')),
            [arg, t.numericLiteral(line)]
          );
        },

        // Statement line tracking inside block statements
        BlockStatement(path: any) {
          if (path.node.__algoTraceBlock) return;
          path.node.__algoTraceBlock = true;

          const newBody: any[] = [];
          for (const stmt of path.node.body) {
            if (stmt.__algoTraceLine || stmt.__algoTraceOpGuard) {
              newBody.push(stmt);
              continue;
            }

            // Function declarations are hoisted and not executed in sequential flow
            if (t.isFunctionDeclaration(stmt)) {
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

            const line = getLine(stmt);
            const lineStmt = t.expressionStatement(
              t.callExpression(
                t.memberExpression(t.identifier('__trace'), t.identifier('line')),
                [t.numericLiteral(line)]
              )
            );
            lineStmt.__algoTraceLine = true;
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
 * @returns Executable sandboxed JavaScript function string
 */
export function transformUserCode(
  sourceCode: string,
  functionName?: string
): string {
  let detectedName = functionName;

  const plugin = createAlgoTracePlugin((name) => {
    if (!detectedName) {
      detectedName = name;
    }
  });

  let transformedCode = '';

  try {
    const result = Babel.transform(sourceCode, {
      presets: ['typescript'],
      plugins: [plugin],
      filename: 'user-code.ts',
      retainLines: true,
    });
    transformedCode = result?.code || '';
  } catch (err: any) {
    const line = err.loc?.line;
    const column = err.loc?.column;
    throw new TransformError(
      err.message || 'Syntax error in user code',
      line,
      column
    );
  }

  const targetFunction = detectedName || 'solve';

  return `(function (__inputs, __trace) {
  var ListNode = (__trace && __trace.__ListNode) || (typeof globalThis !== 'undefined' ? globalThis.ListNode : undefined);
  var TreeNode = (__trace && __trace.__TreeNode) || (typeof globalThis !== 'undefined' ? globalThis.TreeNode : undefined);
  var _Node = ListNode;
  var __opCount = 0;
${transformedCode}
  return ${targetFunction}(...__inputs);
})`;
}
