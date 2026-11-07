# AlgoTrace — Problem Backlog & Reference Catalog

This backlog catalogs all Linked List and Fast/Slow pointer problems curated for AlgoTrace. It provides platform tags, canonical identifiers, difficulty ratings, URLs, visualizer categories, and rollout status to guide future ProblemDef implementations (especially for Phase 5: Full Problem Library & Implicit Lists).

---

## Overview Summary

| Total Problems | Easy | Medium | Hard | Configured (Phase 1) | Planned (Phase 5) | Backlog Extension |
| :------------: | :--: | :----: | :--: | :------------------: | :---------------: | :---------------: |
|     **20**     |  6   |   13   |  1   |          3           |         4         |        13         |

---

## Problem Backlog Table

| #   | Source Tag   | Title & LC Number                           | ID / Slug                             | Difficulty | Category                   |  Target Phase  | Official URL                                                                   |
| --- | ------------ | ------------------------------------------- | ------------------------------------- | :--------: | -------------------------- | :------------: | ------------------------------------------------------------------------------ |
| 1   | `[LeetCode]` | Add Two Numbers (#2)                        | `add-two-numbers`                     |   Medium   | Mutation/Reordering        |    Backlog     | [LeetCode](https://leetcode.com/problems/add-two-numbers/)                     |
| 2   | `[LeetCode]` | Circular Array Loop (#457)                  | `circular-array-loop`                 |   Medium   | Implicit Linked Lists      |    Backlog     | [LeetCode](https://leetcode.com/problems/circular-array-loop/)                 |
| 3   | `[LeetCode]` | Copy List with Random Pointer (#138)        | `copy-list-with-random-pointer`       |   Medium   | Complex Pointer Structures |    Backlog     | [LeetCode](https://leetcode.com/problems/copy-list-with-random-pointer/)       |
| 4   | `[LeetCode]` | Find the Duplicate Number (#287)            | `find-the-duplicate-number`           |   Medium   | Implicit Linked Lists      |    Phase 5     | [LeetCode](https://leetcode.com/problems/find-the-duplicate-number/)           |
| 5   | `[LeetCode]` | Happy Number (#202)                         | `happy-number`                        |    Easy    | Implicit Linked Lists      |    Phase 5     | [LeetCode](https://leetcode.com/problems/happy-number/)                        |
| 6   | `[LeetCode]` | LinkedList Cycle (#141)                     | `linked-list-cycle`                   |    Easy    | Pointer Tracking           | Phase 1 (Done) | [LeetCode](https://leetcode.com/problems/linked-list-cycle/)                   |
| 7   | `[LeetCode]` | LRU Cache (#146)                            | `lru-cache`                           |   Medium   | Complex Pointer Structures |    Backlog     | [LeetCode](https://leetcode.com/problems/lru-cache/)                           |
| 8   | `[LeetCode]` | Merge Two Sorted Lists (#21)                | `merge-two-sorted-lists`              |    Easy    | Mutation/Reordering        |    Backlog     | [LeetCode](https://leetcode.com/problems/merge-two-sorted-lists/)              |
| 9   | `[LeetCode]` | Middle of the LinkedList (#876)             | `middle-of-the-linked-list`           |    Easy    | Pointer Tracking           | Phase 1 (Done) | [LeetCode](https://leetcode.com/problems/middle-of-the-linked-list/)           |
| 10  | `[LeetCode]` | Palindrome LinkedList (#234)                | `palindrome-linked-list`              |    Easy    | Pointer Tracking           |    Phase 5     | [LeetCode](https://leetcode.com/problems/palindrome-linked-list/)              |
| 11  | `[LeetCode]` | Partition List (#86)                        | `partition-list`                      |   Medium   | Mutation/Reordering        |    Backlog     | [LeetCode](https://leetcode.com/problems/partition-list/)                      |
| 12  | `[LeetCode]` | Remove Nth Node From End of List (#19)      | `remove-nth-node-from-end-of-list`    |   Medium   | Pointer Tracking           |    Backlog     | [LeetCode](https://leetcode.com/problems/remove-nth-node-from-end-of-list/)    |
| 13  | `[LeetCode]` | Reorder List (#143)                         | `reorder-list`                        |   Medium   | Mutation/Reordering        | Phase 1 (Done) | [LeetCode](https://leetcode.com/problems/reorder-list/)                        |
| 14  | `[LeetCode]` | Reverse a LinkedList (#206)                 | `reverse-linked-list`                 |    Easy    | Mutation/Reordering        |    Backlog     | [LeetCode](https://leetcode.com/problems/reverse-linked-list/)                 |
| 15  | `[LeetCode]` | Reverse Linked List II (Sub-list) (#92)     | `reverse-linked-list-ii`              |   Medium   | Mutation/Reordering        |    Backlog     | [LeetCode](https://leetcode.com/problems/reverse-linked-list-ii/)              |
| 16  | `[LeetCode]` | Reverse nodes in EVEN Length Groups (#2074) | `reverse-nodes-in-even-length-groups` |   Medium   | Mutation/Reordering        |    Backlog     | [LeetCode](https://leetcode.com/problems/reverse-nodes-in-even-length-groups/) |
| 17  | `[LeetCode]` | Reverse Nodes in k-Group (#25)              | `reverse-nodes-in-k-group`            |    Hard    | Mutation/Reordering        |    Backlog     | [LeetCode](https://leetcode.com/problems/reverse-nodes-in-k-group/)            |
| 18  | `[LeetCode]` | Rotate List (#61)                           | `rotate-list`                         |   Medium   | Mutation/Reordering        |    Backlog     | [LeetCode](https://leetcode.com/problems/rotate-list/)                         |
| 19  | `[LeetCode]` | Start of LinkedList Cycle (Cycle II) (#142) | `linked-list-cycle-ii`                |   Medium   | Pointer Tracking           |    Phase 5     | [LeetCode](https://leetcode.com/problems/linked-list-cycle-ii/)                |
| 20  | `[LeetCode]` | Swap Nodes in Pairs (#24)                   | `swap-nodes-in-pairs`                 |   Medium   | Mutation/Reordering        |    Backlog     | [LeetCode](https://leetcode.com/problems/swap-nodes-in-pairs/)                 |

---

## Detailed Category Breakdown

### 1. Pointer Tracking (Fast & Slow / Multi-Pointer)

Problems focusing on identifying structural invariants without mutating node connections.

- **[LeetCode 141] [LinkedList Cycle](https://leetcode.com/problems/linked-list-cycle/)** — _Easy_ — `linked-list-cycle` (Configured in Phase 1)
- **[LeetCode 142] [Start of LinkedList Cycle (Cycle II)](https://leetcode.com/problems/linked-list-cycle-ii/)** — _Medium_ — `linked-list-cycle-ii` (Phase 5)
- **[LeetCode 876] [Middle of the LinkedList](https://leetcode.com/problems/middle-of-the-linked-list/)** — _Easy_ — `middle-of-the-linked-list` (Configured in Phase 1)
- **[LeetCode 234] [Palindrome LinkedList](https://leetcode.com/problems/palindrome-linked-list/)** — _Easy_ — `palindrome-linked-list` (Phase 5)
- **[LeetCode 19] [Remove Nth Node From End of List](https://leetcode.com/problems/remove-nth-node-from-end-of-list/)** — _Medium_ — `remove-nth-node-from-end-of-list`

### 2. Mutation & In-Place Reordering

Problems where pointers (`.next`) are actively mutated, reversed, swapped, or spliced.

- **[LeetCode 143] [Reorder List](https://leetcode.com/problems/reorder-list/)** — _Medium_ — `reorder-list` (Configured in Phase 1)
- **[LeetCode 206] [Reverse a LinkedList](https://leetcode.com/problems/reverse-linked-list/)** — _Easy_ — `reverse-linked-list`
- **[LeetCode 92] [Reverse Linked List II (Sub-list)](https://leetcode.com/problems/reverse-linked-list-ii/)** — _Medium_ — `reverse-linked-list-ii`
- **[LeetCode 24] [Swap Nodes in Pairs](https://leetcode.com/problems/swap-nodes-in-pairs/)** — _Medium_ — `swap-nodes-in-pairs`
- **[LeetCode 25] [Reverse Nodes in k-Group](https://leetcode.com/problems/reverse-nodes-in-k-group/)** — _Hard_ — `reverse-nodes-in-k-group`
- **[LeetCode 61] [Rotate List](https://leetcode.com/problems/rotate-list/)** — _Medium_ — `rotate-list`
- **[LeetCode 86] [Partition List](https://leetcode.com/problems/partition-list/)** — _Medium_ — `partition-list`
- **[LeetCode 21] [Merge Two Sorted Lists](https://leetcode.com/problems/merge-two-sorted-lists/)** — _Easy_ — `merge-two-sorted-lists`
- **[LeetCode 2] [Add Two Numbers](https://leetcode.com/problems/add-two-numbers/)** — _Medium_ — `add-two-numbers`
- **[LeetCode 2074] [Reverse nodes in EVEN Length Groups](https://leetcode.com/problems/reverse-nodes-in-even-length-groups/)** — _Medium_ — `reverse-nodes-in-even-length-groups`

### 3. Implicit Linked Lists

Abstract pointer transitions (array index hops, digit sum sequences) visualized as linked list transitions via `getNext(x)`.

- **[LeetCode 202] [Happy Number](https://leetcode.com/problems/happy-number/)** — _Easy_ — `happy-number` (Phase 5)
- **[LeetCode 287] [Find the Duplicate Number](https://leetcode.com/problems/find-the-duplicate-number/)** — _Medium_ — `find-the-duplicate-number` (Phase 5)
- **[LeetCode 457] [Circular Array Loop](https://leetcode.com/problems/circular-array-loop/)** — _Medium_ — `circular-array-loop`

### 4. Complex Pointer Structures

Advanced data structures built with pointers (doubly linked lists, arbitrary random pointers).

- **[LeetCode 138] [Copy List with Random Pointer](https://leetcode.com/problems/copy-list-with-random-pointer/)** — _Medium_ — `copy-list-with-random-pointer`
- **[LeetCode 146] [LRU Cache](https://leetcode.com/problems/lru-cache/)** — _Medium_ — `lru-cache`
