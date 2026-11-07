import { describe, it, expect } from "bun:test";
import { linkedListCycle } from "@/problems/linked-list-cycle";
import { linkedListCycleII } from "@/problems/linked-list-cycle-ii";
import { findTheDuplicateNumber } from "@/problems/find-the-duplicate-number";
import { happyNumber } from "@/problems/happy-number";

describe("Custom Testcase Constraint Validation (D-25, D-26)", () => {
  it("validates linkedListCycle constraints: rejects length > 20 and out-of-range pos", () => {
    const valid = linkedListCycle.validateInput?.({
      list: [3, 2, 0, -4],
      pos: 1,
    });
    expect(valid?.isValid).toBe(true);
    expect(valid?.error).toBeUndefined();

    const tooLong = linkedListCycle.validateInput?.({
      list: new Array(25).fill(1),
      pos: 0,
    });
    expect(tooLong?.isValid).toBe(false);
    expect(tooLong?.error).toMatch(/20/i);

    const invalidPos = linkedListCycle.validateInput?.({
      list: [1, 2, 3],
      pos: 5,
    });
    expect(invalidPos?.isValid).toBe(false);
    expect(invalidPos?.error).toMatch(/pos/i);
  });

  it("validates linkedListCycleII constraints: rejects invalid pos < -1 or >= list.length", () => {
    const valid = linkedListCycleII.validateInput?.({ list: [1, 2], pos: 0 });
    expect(valid?.isValid).toBe(true);

    const negativePos = linkedListCycleII.validateInput?.({
      list: [1, 2],
      pos: -2,
    });
    expect(negativePos?.isValid).toBe(false);
    expect(negativePos?.error).toMatch(/pos/i);
  });

  it("validates findTheDuplicateNumber constraints: rejects out-of-range elements and invalid lengths", () => {
    const valid = findTheDuplicateNumber.validateInput?.({
      nums: [1, 3, 4, 2, 2],
    });
    expect(valid?.isValid).toBe(true);

    const tooShort = findTheDuplicateNumber.validateInput?.({ nums: [1] });
    expect(tooShort?.isValid).toBe(false);

    const outOfRange = findTheDuplicateNumber.validateInput?.({
      nums: [1, 5, 2, 2],
    }); // n = 3, element 5 > 3
    expect(outOfRange?.isValid).toBe(false);
    expect(outOfRange?.error).toMatch(/between 1 and 3/i);
  });

  it("validates happyNumber constraints: rejects negative, zero, and floats", () => {
    const valid = happyNumber.validateInput?.({ n: 19 });
    expect(valid?.isValid).toBe(true);

    const zero = happyNumber.validateInput?.({ n: 0 });
    expect(zero?.isValid).toBe(false);

    const negative = happyNumber.validateInput?.({ n: -5 });
    expect(negative?.isValid).toBe(false);

    const float = happyNumber.validateInput?.({ n: 3.14 });
    expect(float?.isValid).toBe(false);
  });
});
