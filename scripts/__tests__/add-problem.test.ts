import { describe, it, expect, afterEach } from "bun:test";
import fs from "fs";
import path from "path";
import { execSync } from "child_process";

const ROOT_DIR = path.resolve(__dirname, "..", "..");
const SCRIPT_PATH = path.join(ROOT_DIR, "scripts", "add-problem.js");
const PROBLEMS_DIR = path.join(ROOT_DIR, "src", "problems");
const TEST_SLUG = "mock-generator-test-case";
const GENERATED_FILE = path.join(PROBLEMS_DIR, `${TEST_SLUG}.ts`);

describe("Problem Generator CLI Script", () => {
  afterEach(() => {
    if (fs.existsSync(GENERATED_FILE)) {
      fs.unlinkSync(GENERATED_FILE);
    }
  });

  it("exits with code 1 and prints usage when no arguments are provided", () => {
    try {
      execSync(`node "${SCRIPT_PATH}"`, { stdio: "pipe" });
      expect(true).toBe(false); // Should not reach here
    } catch (error: any) {
      expect(error.status).toBe(1);
      const stdout = error.stdout.toString();
      expect(stdout).toContain("AlgoTrace Problem Generator");
      expect(stdout).toContain("Usage:");
    }
  });

  it("generates a valid problem file with substituted identifiers from template", () => {
    const output = execSync(`node "${SCRIPT_PATH}" ${TEST_SLUG}`, {
      cwd: ROOT_DIR,
      stdio: "pipe",
    }).toString();

    expect(output).toContain("Created new problem file:");
    expect(output).toContain(TEST_SLUG);
    expect(fs.existsSync(GENERATED_FILE)).toBe(true);

    const content = fs.readFileSync(GENERATED_FILE, "utf8");
    expect(content).toContain(`id: '${TEST_SLUG}'`);
    expect(content).toContain(`title: 'Mock Generator Test Case'`);
    expect(content).toContain(`export const mockGeneratorTestCase:`);
    expect(content).toContain(`id: '${TEST_SLUG}-1'`);
  });
});
