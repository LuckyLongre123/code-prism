#!/usr/bin/env node

/**
 * AlgoTrace Problem Generator CLI
 *
 * Quickly scaffold new LeetCode problem definitions from src/problems/_template.ts
 *
 * Usage:
 *   node scripts/add-problem.js <problem-slug> [options]
 *   bun run scripts/add-problem.js <problem-slug> [options]
 */

const fs = require("fs");
const path = require("path");

const ROOT_DIR = path.resolve(__dirname, "..");
const TEMPLATE_PATH = path.join(ROOT_DIR, "src", "problems", "_template.ts");
const PROBLEMS_DIR = path.join(ROOT_DIR, "src", "problems");
const REGISTRY_PATH = path.join(PROBLEMS_DIR, "registry.ts");

function printUsage() {
  console.log(`
\x1b[36mAlgoTrace Problem Generator\x1b[0m
────────────────────────────────────────────────────────
Usage:
  node scripts/add-problem.js <problem-slug> [options]
  bun run scripts/add-problem.js <problem-slug> [options]

Arguments:
  <problem-slug>   Kebab-case slug for the problem (e.g. 'reverse-linked-list')

Options:
  --register, -r   Automatically import and add the problem to src/problems/registry.ts
  --force, -f      Overwrite the target file if it already exists
  --help, -h       Display this help message

Examples:
  bun run scripts/add-problem.js reverse-linked-list
  node scripts/add-problem.js palindrome-linked-list --register
`);
}

// Parse command line arguments
const args = process.argv.slice(2);
if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
  printUsage();
  process.exit(args.length === 0 ? 1 : 0);
}

const shouldRegister = args.includes("--register") || args.includes("-r");
const forceOverwrite = args.includes("--force") || args.includes("-f");
const rawSlug = args.find((arg) => !arg.startsWith("-"));

if (!rawSlug) {
  console.error(
    "\x1b[31mError: Missing required <problem-slug> argument.\x1b[0m",
  );
  printUsage();
  process.exit(1);
}

// Normalize slug: strip .ts, slashes, spaces, and ensure lowercase kebab-case
const slug = rawSlug
  .replace(/\.tsx?$/, "")
  .trim()
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-+|-+$/g, "");

if (!slug) {
  console.error("\x1b[31mError: Invalid slug provided.\x1b[0m");
  process.exit(1);
}

// Convert slug to camelCase (e.g., 'reverse-linked-list' -> 'reverseLinkedList')
const camelCase = slug.replace(/-([a-z0-9])/g, (_, char) => char.toUpperCase());

// Convert slug to Title Case (e.g., 'reverse-linked-list' -> 'Reverse Linked List')
const title = slug
  .split("-")
  .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
  .join(" ");

const targetFilePath = path.join(PROBLEMS_DIR, `${slug}.ts`);

// Check if target file already exists
if (fs.existsSync(targetFilePath) && !forceOverwrite) {
  console.error(
    `\x1b[31mError: Target file already exists:\x1b[0m ${path.relative(ROOT_DIR, targetFilePath)}`,
  );
  console.error("Use --force to overwrite.");
  process.exit(1);
}

// Verify template exists
if (!fs.existsSync(TEMPLATE_PATH)) {
  console.error(
    `\x1b[31mError: Master template not found at:\x1b[0m ${TEMPLATE_PATH}`,
  );
  process.exit(1);
}

// Read template and substitute placeholders
let templateContent = fs.readFileSync(TEMPLATE_PATH, "utf8");

// Replace template markers
templateContent = templateContent
  .replace(/id:\s*['"]template-problem['"]/g, `id: '${slug}'`)
  .replace(/title:\s*['"]Template Problem Title['"]/g, `title: '${title}'`)
  .replace(/export const templateProblem:/g, `export const ${camelCase}:`)
  .replace(/id:\s*['"]test-1['"]/g, `id: '${slug}-1'`)
  .replace(/id:\s*['"]test-2['"]/g, `id: '${slug}-2'`)
  .replace(/id:\s*['"]test-3['"]/g, `id: '${slug}-3'`);

// Write the new problem file
fs.writeFileSync(targetFilePath, templateContent, "utf8");
console.log(
  `\x1b[32m✓ Created new problem file:\x1b[0m ${path.relative(ROOT_DIR, targetFilePath)}`,
);

// Auto-register in registry.ts if flag is provided
if (shouldRegister) {
  if (!fs.existsSync(REGISTRY_PATH)) {
    console.warn(
      `\x1b[33mWarning: Registry not found at ${REGISTRY_PATH}; skipping registration.\x1b[0m`,
    );
  } else {
    let registryContent = fs.readFileSync(REGISTRY_PATH, "utf8");

    // Check if already registered
    if (
      registryContent.includes(`'./${slug}'`) ||
      registryContent.includes(`"${slug}"`)
    ) {
      console.log(
        `\x1b[33mProblem '${slug}' already referenced in registry.ts\x1b[0m`,
      );
    } else {
      // 1. Add import statement
      const importStatement = `import { ${camelCase} } from './${slug}';\n`;
      const lastImportIndex = registryContent.lastIndexOf("import ");
      const endOfLastImport = registryContent.indexOf("\n", lastImportIndex);
      registryContent =
        registryContent.slice(0, endOfLastImport + 1) +
        importStatement +
        registryContent.slice(endOfLastImport + 1);

      // 2. Add to problemsList array
      const problemsListRegex =
        /(export\s+const\s+problemsList:\s*ProblemDef\[\]\s*=\s*\[)([\s\S]*?)(\];)/;
      const match = registryContent.match(problemsListRegex);
      if (match) {
        const currentList = match[2].trimEnd();
        const updatedList = `${currentList}\n  ${camelCase},\n`;
        registryContent = registryContent.replace(
          problemsListRegex,
          `$1${updatedList}$3`,
        );
      }

      // 3. Add to export block
      const exportBlockRegex = /(export\s*\{)([\s\S]*?)(\};)/;
      const exportMatch = registryContent.match(exportBlockRegex);
      if (exportMatch) {
        const currentExports = exportMatch[2].trimEnd();
        const updatedExports = `${currentExports}\n  ${camelCase},\n`;
        registryContent = registryContent.replace(
          exportBlockRegex,
          `$1${updatedExports}$3`,
        );
      }

      fs.writeFileSync(REGISTRY_PATH, registryContent, "utf8");
      console.log(
        `\x1b[32m✓ Registered '${camelCase}' in src/problems/registry.ts\x1b[0m`,
      );
    }
  }
} else {
  console.log(`
\x1b[34mNext steps to complete problem integration:\x1b[0m
1. Populate problem details in: \x1b[33m${path.relative(ROOT_DIR, targetFilePath)}\x1b[0m
   - Set accurate category ('Pointer Tracking' | 'Mutation/Reordering' | 'Two Pointers')
   - Set difficulty ('Easy' | 'Medium' | 'Hard')
   - Set description, examples, and constraints from LeetCode
   - Add TypeScript & JavaScript starter code
   - Define test cases, buildInput, and validate logic

2. Register in \x1b[33msrc/problems/registry.ts\x1b[0m (or re-run with \x1b[32m--register\x1b[0m):
   \x1b[90mimport { ${camelCase} } from './${slug}';\x1b[0m
   \x1b[90m// Add ${camelCase} to problemsList array and export block\x1b[0m

3. Run verification:
   \x1b[90mbun x tsc --noEmit && bun test\x1b[0m
`);
}
