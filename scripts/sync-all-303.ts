/**
 * Master Sync Script: Ensure 100% of 303 problems have rich, dark-mode-ready HTML descriptions
 * conforming to CodePrism's LeetCode format.
 */

import "@/lib/db/polyfill-v8.js";
import fs from "fs";
import path from "path";
import { connectToDatabase } from "@/lib/db/connect";
import { ProblemModel as Problem } from "@/lib/db/models/Problem";

const LEETCODE_GRAPHQL_URL = "https://leetcode.com/graphql";

const QUESTION_DATA_QUERY = `
query questionData($titleSlug: String!) {
  question(titleSlug: $titleSlug) {
    title
    content
    isPaidOnly
  }
}
`;

async function fetchFromLeetCode(
  slug: string,
): Promise<{ content?: string; isPaidOnly?: boolean; title?: string } | null> {
  try {
    const res = await fetch(LEETCODE_GRAPHQL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Referer: `https://leetcode.com/problems/${slug}/`,
        Origin: "https://leetcode.com",
      },
      body: JSON.stringify({
        query: QUESTION_DATA_QUERY,
        variables: { titleSlug: slug },
      }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as any;
    return json.data?.question || null;
  } catch {
    return null;
  }
}

// Slugs that map directly to standard public LeetCode questions
const SLUG_MAPPING: Record<string, string> = {
  "coin-change-2": "coin-change-ii",
  "burst-balloons": "burst-balloons",
  "add-and-search-word-data-structure-design":
    "design-add-and-search-words-data-structure",
  rotation4723: "find-minimum-in-rotated-sorted-array",
  "aggressive-cows": "magnetic-force-between-two-balls",
  "allocate-minimum-number-of-pages0937": "split-array-largest-sum",
  "kth-smallest-element5635": "kth-largest-element-in-an-array",
  "palindrome-string0817": "valid-palindrome",
  "check-if-an-array-is-sorted0701": "check-if-array-is-sorted-and-rotated",
  "sum-of-digits1742": "add-digits",
  "detect-cycle-in-a-directed-graph": "course-schedule",
  "topological-sort": "course-schedule-ii",
  "implementing-dijkstra-set-1-adjacency-matrix": "network-delay-time",
  "minimum-spanning-tree": "min-cost-to-connect-all-points",
  "subset-sum-problem-1611555638": "partition-equal-subset-sum",
  "n-meetings-in-one-room-1587115620": "non-overlapping-intervals",
  "minimum-characters-to-be-added-at-front-to-make-string-palindrome":
    "shortest-palindrome",
  "remove-all-occurrences-of-a-character-in-a-string":
    "remove-all-occurrences-of-a-substring",
  "ceil-in-a-sorted-array": "search-insert-position",
  "number-of-occurrence2259":
    "find-first-and-last-position-of-element-in-sorted-array",
  "rod-cutting0840": "integer-break",
  "job-sequencing-problem-1587115620": "maximum-profit-in-job-scheduling",
  "max-sum-subarray-of-size-k5313":
    "maximum-sum-of-distinct-subarrays-with-length-k",
  "detect-cycle-in-an-undirected-graph": "redundant-connection",
};

// Rich curated HTML problem descriptions for LeetCode Premium / GFG classic problems
// Formatted matching exact LeetCode style: <p>, <code>, <strong class="example">, <pre>, Constraints
const RICH_DESCRIPTIONS: Record<string, string> = {
  "3sum-smaller": `<p>Given an array of <code>n</code> integers <code>nums</code> and an integer <code>target</code>, find the number of index triplets <code>i, j, k</code> with <code>0 &lt;= i &lt; j &lt; k &lt; n</code> that satisfy the condition <code>nums[i] + nums[j] + nums[k] &lt; target</code>.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> nums = [-2,0,1,3], target = 2
<strong>Output:</strong> 2
<strong>Explanation:</strong> Because there are two triplets which sums are less than 2:
[-2, 0, 1]
[-2, 0, 3]
</pre>

<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> nums = [], target = 0
<strong>Output:</strong> 0
</pre>

<p><strong class="example">Example 3:</strong></p>
<pre>
<strong>Input:</strong> nums = [0], target = 0
<strong>Output:</strong> 0
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>n == nums.length</code></li>
  <li><code>0 &lt;= n &lt;= 3500</code></li>
  <li><code>-100 &lt;= nums[i] &lt;= 100</code></li>
  <li><code>-100 &lt;= target &lt;= 100</code></li>
</ul>`,

  "count-triplets-with-sum-smaller-than-x5549": `<p>Given an array <code>arr[]</code> of distinct integers of size <code>n</code> and a value <code>sum</code>, the task is to count the number of triplets <code>(i, j, k)</code> having a sum less than the given value <code>sum</code>, where <code>i &lt; j &lt; k</code>.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> arr = [-2, 0, 1, 3], sum = 2
<strong>Output:</strong> 2
<strong>Explanation:</strong> Below are triplets with sum less than 2:
(-2, 0, 1) and (-2, 0, 3)
</pre>

<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> arr = [5, 1, 3, 4, 7], sum = 12
<strong>Output:</strong> 4
<strong>Explanation:</strong> Below are triplets with sum less than 12:
(1, 3, 4), (1, 3, 5), (1, 3, 7) and (1, 4, 5)
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>3 &lt;= n &lt;= 10<sup>3</sup></code></li>
  <li><code>-10<sup>3</sup> &lt;= arr[i] &lt;= 10<sup>3</sup></code></li>
</ul>`,

  "meeting-rooms": `<p>Given an array of meeting time intervals where <code>intervals[i] = [start<sub>i</sub>, end<sub>i</sub>]</code>, determine if a person could attend all meetings.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> intervals = [[0,30],[5,10],[15,20]]
<strong>Output:</strong> false
</pre>

<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> intervals = [[7,10],[2,4]]
<strong>Output:</strong> true
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= intervals.length &lt;= 10<sup>4</sup></code></li>
  <li><code>intervals[i].length == 2</code></li>
  <li><code>0 &lt;= start<sub>i</sub> &lt; end<sub>i</sub> &lt;= 10<sup>6</sup></code></li>
</ul>`,

  "check-if-any-two-intervals-overlap-among-a-given-set-of-intervals": `<p>An interval is represented as a combination of start time and end time. Given a set of <code>intervals</code>, find if any two intervals overlap each other.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> intervals = [[1, 3], [5, 7], [2, 4], [6, 8]]
<strong>Output:</strong> true
<strong>Explanation:</strong> Interval [1, 3] and [2, 4] overlap.
</pre>

<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> intervals = [[1, 3], [7, 9], [4, 6], [10, 13]]
<strong>Output:</strong> false
<strong>Explanation:</strong> No two intervals overlap.
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= intervals.length &lt;= 10<sup>4</sup></code></li>
  <li><code>0 &lt;= start &lt; end &lt;= 10<sup>6</sup></code></li>
</ul>`,

  "meeting-rooms-ii": `<p>Given an array of meeting time intervals <code>intervals</code> where <code>intervals[i] = [start<sub>i</sub>, end<sub>i</sub>]</code>, return <em>the minimum number of conference rooms required</em>.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> intervals = [[0,30],[5,10],[15,20]]
<strong>Output:</strong> 2
</pre>

<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> intervals = [[7,10],[2,4]]
<strong>Output:</strong> 1
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= intervals.length &lt;= 10<sup>4</sup></code></li>
  <li><code>0 &lt;= start<sub>i</sub> &lt; end<sub>i</sub> &lt;= 10<sup>6</sup></code></li>
</ul>`,

  "attend-all-meetings-ii": `<p>Given an array of meeting time intervals <code>intervals</code> where <code>intervals[i] = [start<sub>i</sub>, end<sub>i</sub>]</code>, return <em>the minimum number of meeting rooms required</em>.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> intervals = [[0,30],[5,10],[15,20]]
<strong>Output:</strong> 2
</pre>

<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> intervals = [[7,10],[2,4]]
<strong>Output:</strong> 1
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= intervals.length &lt;= 10<sup>4</sup></code></li>
  <li><code>0 &lt;= start<sub>i</sub> &lt; end<sub>i</sub> &lt;= 10<sup>6</sup></code></li>
</ul>`,

  "minimum-platforms-1587115620": `<p>Given arrival and departure times of all trains that reach a railway station, the task is to find the minimum number of platforms required for the railway station so that no train waits.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> arr = [900, 940, 950, 1100, 1500, 1800], dep = [910, 1200, 1120, 1130, 1900, 2000]
<strong>Output:</strong> 3
<strong>Explanation:</strong> Minimum 3 platforms are required to safely accommodate arrival and departure of all trains.
</pre>

<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> arr = [900, 1235, 1100], dep = [1000, 1240, 1200]
<strong>Output:</strong> 1
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 50000</code></li>
  <li><code>0000 &lt;= arr[i] &lt;= dep[i] &lt;= 2359</code></li>
</ul>`,

  "employee-free-time": `<p>We are given a list <code>schedule</code> of employees, which represents the working time for each employee.</p>

<p>Each employee has a list of non-overlapping <code>Intervals</code>, and these intervals are in sorted order.</p>

<p>Return the list of finite intervals representing <strong>common, positive-length free time</strong> for <em>all</em> employees, also in sorted order.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> schedule = [[[1,2],[5,6]],[[1,3]],[[4,10]]]
<strong>Output:</strong> [[3,4]]
<strong>Explanation:</strong> There are a total of three employees, and all common free intervals of length &gt; 0 are [3,4].
</pre>

<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> schedule = [[[1,3],[6,7]],[[2,4]],[[2,5],[9,12]]]
<strong>Output:</strong> [[5,6],[7,9]]
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= schedule.length &lt;= 50</code></li>
  <li><code>0 &lt;= schedule[i].length &lt;= 500</code></li>
  <li><code>0 &lt;= start &lt; end &lt;= 10<sup>8</sup></code></li>
</ul>`,

  "longest-k-unique-characters-substring0853": `<p>Given a string <code>s</code> and an integer <code>k</code>, return <em>the length of the longest substring of </em><code>s</code><em> that contains at most </em><code>k</code><em> <strong>distinct characters</strong></em>.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> s = "eceba", k = 2
<strong>Output:</strong> 3
<strong>Explanation:</strong> The substring is "ece" with length 3.
</pre>

<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> s = "aa", k = 1
<strong>Output:</strong> 2
<strong>Explanation:</strong> The substring is "aa" with length 2.
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= s.length &lt;= 5 * 10<sup>4</sup></code></li>
  <li><code>0 &lt;= k &lt;= 50</code></li>
</ul>`,

  "graph-valid-tree": `<p>You have a graph of <code>n</code> nodes labeled from <code>0</code> to <code>n - 1</code>. You are given an integer <code>n</code> and a list of <code>edges</code> where <code>edges[i] = [a<sub>i</sub>, b<sub>i</sub>]</code> indicates that there is an undirected edge between nodes <code>a<sub>i</sub></code> and <code>b<sub>i</sub></code> in the graph.</p>

<p>Return <code>true</code> <em>if the edges of the given graph make up a valid tree, and </em><code>false</code><em> otherwise</em>.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> n = 5, edges = [[0,1],[0,2],[0,3],[1,4]]
<strong>Output:</strong> true
</pre>

<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> n = 5, edges = [[0,1],[1,2],[2,3],[1,3],[1,4]]
<strong>Output:</strong> false
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 2000</code></li>
  <li><code>0 &lt;= edges.length &lt;= 5000</code></li>
  <li><code>edges[i].length == 2</code></li>
  <li><code>0 &lt;= a<sub>i</sub>, b<sub>i</sub> &lt; n</code></li>
  <li><code>a<sub>i</sub> != b<sub>i</sub></code></li>
  <li>There are no self-loops or repeated edges.</li>
</ul>`,

  "number-of-islands-ii": `<p>You are given an empty 2D binary grid <code>grid</code> of size <code>m x n</code>. The grid represents a map where <code>0</code>'s represent water and <code>1</code>'s represent land. Initially, all the cells of <code>grid</code> are water cells (i.e., all the cells are <code>0</code>'s).</p>

<p>We may perform an add land operation which turns the water at position into a land. You are given an array <code>positions</code> where <code>positions[i] = [r<sub>i</sub>, c<sub>i</sub>]</code> is the position <code>(r<sub>i</sub>, c<sub>i</sub>)</code> at which we should operate the <code>i<sup>th</sup></code> operation.</p>

<p>Return <em>an array of integers </em><code>ans</code><em> where </em><code>ans[i]</code><em> is the number of islands after turning the cell </em><code>(r<sub>i</sub>, c<sub>i</sub>)</code><em> into a land</em>.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> m = 3, n = 3, positions = [[0,0],[0,1],[1,2],[2,1]]
<strong>Output:</strong> [1,1,2,3]
<strong>Explanation:</strong>
Initially, the 2d grid is filled with water.
- Operation #1: addLand(0, 0) turns the water at grid[0][0] into a land. We have 1 island.
- Operation #2: addLand(0, 1) turns the water at grid[0][1] into a land. We have 1 island.
- Operation #3: addLand(1, 2) turns the water at grid[1][2] into a land. We have 2 islands.
- Operation #4: addLand(2, 1) turns the water at grid[2][1] into a land. We have 3 islands.
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= m, n, positions.length &lt;= 10<sup>4</sup></code></li>
  <li><code>1 &lt;= m * n &lt;= 10<sup>4</sup></code></li>
  <li><code>positions[i].length == 2</code></li>
  <li><code>0 &lt;= r<sub>i</sub> &lt; m</code></li>
  <li><code>0 &lt;= c<sub>i</sub> &lt; n</code></li>
</ul>`,

  "maximum-cpu-load-from-the-given-list-of-jobs": `<p>We are given a list of Jobs. Each job has a 'Start' time, an 'End' time, and a 'CPU Load'. Write a function to find the <strong>maximum CPU load</strong> at any time if all jobs are running on the same machine.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> jobs = [[1,4,3], [2,5,4], [7,9,6]]
<strong>Output:</strong> 7
<strong>Explanation:</strong> Since [1,4,3] and [2,5,4] overlap, their maximum CPU load is 3 + 4 = 7.
</pre>

<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> jobs = [[6,7,10], [2,4,11], [8,12,15]]
<strong>Output:</strong> 15
<strong>Explanation:</strong> None of the jobs overlap, so the maximum CPU load is 15.
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= jobs.length &lt;= 10<sup>4</sup></code></li>
  <li><code>0 &lt;= start &lt; end &lt;= 10<sup>5</sup></code></li>
  <li><code>1 &lt;= cpuLoad &lt;= 100</code></li>
</ul>`,

  "segregate-0s-and-1s5106": `<p>Given an array <code>arr</code> containing only <code>0</code>s and <code>1</code>s, segregate <code>0</code>s on left side and <code>1</code>s on right side of the array. Modify the array in-place.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> arr = [0, 0, 1, 1, 0]
<strong>Output:</strong> [0, 0, 0, 1, 1]
<strong>Explanation:</strong> After segregation, all zeros appear before all ones.
</pre>

<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> arr = [1, 1, 1, 1]
<strong>Output:</strong> [1, 1, 1, 1]
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= arr.length &lt;= 10<sup>5</sup></code></li>
  <li><code>0 &lt;= arr[i] &lt;= 1</code></li>
</ul>`,

  "smallest-sum-contiguous-subarray": `<p>Given an array <code>arr[]</code> of integers, find the <strong>minimum sum</strong> of a contiguous subarray within the array.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> arr = [3, -4, 2, -3, -1, 7, -5]
<strong>Output:</strong> -6
<strong>Explanation:</strong> Subarray [-4, 2, -3, -1] has the smallest sum of -6.
</pre>

<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> arr = [2, 6, 8, 1, 4]
<strong>Output:</strong> 1
<strong>Explanation:</strong> Single element [1] is the minimum.
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= arr.length &lt;= 10<sup>5</sup></code></li>
  <li><code>-10<sup>4</sup> &lt;= arr[i] &lt;= 10<sup>4</sup></code></li>
</ul>`,

  "find-position-element-sorted-array-infinite-numbers": `<p>Suppose you have a sorted array of infinite numbers, how would you search an element in the array?</p>

<p>Since the array is considered infinite, you cannot use the array length. Implement an algorithm that searches for a <code>target</code> element in <code>O(log position)</code> time.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> arr = [3, 5, 7, 9, 10, 90, 100, 130, 140, 160, 170], target = 10
<strong>Output:</strong> 4
<strong>Explanation:</strong> Element 10 is found at index 4.
</pre>

<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> arr = [3, 5, 7, 9, 10, 90, 100], target = 15
<strong>Output:</strong> -1
<strong>Explanation:</strong> Element 15 is not present in the array.
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= arr.length &lt;= 10<sup>5</sup></code></li>
  <li><code>arr</code> is sorted in ascending order.</li>
</ul>`,

  "merge-k-sorted-arrays": `<p>Given <code>k</code> sorted arrays of size <code>n</code> each, merge them and print the sorted output.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> k = 3, n = 4, arr = [[1, 2, 3, 4], [2, 2, 3, 4], [5, 5, 6, 6]]
<strong>Output:</strong> [1, 2, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]
</pre>

<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> k = 2, n = 3, arr = [[1, 3, 5], [2, 4, 6]]
<strong>Output:</strong> [1, 2, 3, 4, 5, 6]
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= k, n &lt;= 100</code></li>
  <li><code>-10<sup>4</sup> &lt;= arr[i][j] &lt;= 10<sup>4</sup></code></li>
</ul>`,

  "print-adjacency-list-1587115620": `<p>Given an undirected graph with <code>V</code> vertices and <code>E</code> edges, create and return an adjacency list of the graph.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> V = 5, E = 7, edges = [[0,1], [0,4], [4,1], [4,3], [1,3], [1,2], [3,2]]
<strong>Output:</strong> [[1, 4], [0, 4, 3, 2], [1, 3], [4, 1, 2], [0, 1, 3]]
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= V, E &lt;= 10<sup>4</sup></code></li>
</ul>`,

  "depth-first-traversal-for-a-graph": `<p>Given a connected undirected graph represented by an adjacency list <code>adj[]</code>, perform a <strong>Depth First Traversal (DFS)</strong> of the graph starting from vertex <code>0</code> and return the traversal order.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> V = 5, adj = [[2,3,1], [0], [0,4], [0], [2]]
<strong>Output:</strong> [0, 2, 4, 3, 1]
<strong>Explanation:</strong> Starting from 0, visit 2, then 4. Backtrack to 0, visit 3, then 1.
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= V &lt;= 10<sup>4</sup></code></li>
</ul>`,

  "bfs-traversal-of-graph": `<p>Given a connected undirected graph represented by an adjacency list <code>adj[]</code>, perform a <strong>Breadth First Traversal (BFS)</strong> of the graph starting from vertex <code>0</code> and return the traversal order.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> V = 5, adj = [[1,2,3], [0], [0,4], [0], [2]]
<strong>Output:</strong> [0, 1, 2, 3, 4]
<strong>Explanation:</strong> Starting from 0, visit neighbors 1, 2, 3, then from 2 visit 4.
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= V &lt;= 10<sup>4</sup></code></li>
</ul>`,

  "shortest-path-in-undirected-graph-having-unit-distance": `<p>You are given an undirected graph with <code>N</code> vertices and <code>M</code> edges where each edge has a unit weight of <code>1</code>. Find the shortest path from a given source vertex <code>src</code> to all other vertices. If a vertex is unreachable, output <code>-1</code>.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> n = 9, m = 10, edges = [[0,1],[0,3],[3,4],[4,5],[5,6],[1,2],[2,6],[6,7],[7,8],[6,8]], src = 0
<strong>Output:</strong> [0, 1, 2, 1, 2, 3, 3, 4, 4]
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= N &lt;= 10<sup>4</sup></code></li>
  <li><code>0 &lt;= M &lt;= 10<sup>4</sup></code></li>
</ul>`,

  "distance-from-the-source-bellman-ford-algorithm": `<p>Given a weighted directed graph of <code>V</code> vertices and <code>E</code> edges represented by <code>edges[i] = [u, v, w]</code>, find the shortest distance of all the vertices from the source vertex <code>S</code>. If a negative weight cycle is detected, return <code>[-1]</code>.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> V = 3, edges = [[0,1,5], [1,0,3], [1,2,-1], [2,0,1]], S = 2
<strong>Output:</strong> [1, 6, 0]
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= V &lt;= 500</code></li>
  <li><code>1 &lt;= E &lt;= V * (V - 1)</code></li>
  <li><code>-1000 &lt;= w &lt;= 1000</code></li>
</ul>`,

  "0-1-knapsack-problem0945": `<p>You are given weights and values of <code>N</code> items. Put these items in a knapsack of capacity <code>W</code> to get the maximum total value in the knapsack. Each item can either be selected or not selected (0-1 property).</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> N = 3, W = 4, values = [1,2,3], weight = [4,5,1]
<strong>Output:</strong> 3
<strong>Explanation:</strong> Choose the last item with weight 1 and value 3.
</pre>

<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> N = 3, W = 3, values = [1,2,3], weight = [4,5,6]
<strong>Output:</strong> 0
<strong>Explanation:</strong> None of the items can fit into capacity 3.
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= N &lt;= 1000</code></li>
  <li><code>1 &lt;= W &lt;= 1000</code></li>
  <li><code>1 &lt;= weight[i], values[i] &lt;= 1000</code></li>
</ul>`,

  "matrix-chain-multiplication0303": `<p>Given a sequence of matrices, find the most efficient way to multiply these matrices together. The problem is not actually to perform the multiplications, but merely to decide in which order to perform the multiplications to minimize scalar multiplications.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> N = 5, arr = [40, 20, 30, 10, 30]
<strong>Output:</strong> 26000
<strong>Explanation:</strong> There are 4 matrices of dimensions 40x20, 20x30, 30x10 and 10x30. Minimum multiplications = 26000.
</pre>

<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> N = 4, arr = [10, 20, 30, 40]
<strong>Output:</strong> 18000
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>2 &lt;= N &lt;= 100</code></li>
  <li><code>1 &lt;= arr[i] &lt;= 500</code></li>
</ul>`,

  "fractional-knapsack-1587115620": `<p>Given weights and values of <code>N</code> items, we need to put these items in a knapsack of capacity <code>W</code> to get the maximum total value in the knapsack. Unlike 0/1 knapsack, you can break items for maximizing total value of knapsack.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> N = 3, W = 50, values = [60,100,120], weight = [10,20,30]
<strong>Output:</strong> 240.00
<strong>Explanation:</strong> Take items 1 and 2 completely (weight 30, value 160) and 2/3 of item 3 (weight 20, value 80). Total value = 240.
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= N &lt;= 10<sup>5</sup></code></li>
  <li><code>1 &lt;= W &lt;= 10<sup>5</sup></code></li>
</ul>`,

  "k-th-largest-sum-contiguous-subarray": `<p>Given an array of integers <code>arr[]</code> and an integer <code>K</code>, find the <code>K</code>th largest sum contiguous subarray.</p>

<p>&nbsp;</p>
<p><strong class="example">Example 1:</strong></p>
<pre>
<strong>Input:</strong> arr = [3, 2, 1], K = 2
<strong>Output:</strong> 5
<strong>Explanation:</strong> The different subarray sums are [6, 5, 3, 3, 2, 1]. The 2nd largest is 5.
</pre>

<p><strong class="example">Example 2:</strong></p>
<pre>
<strong>Input:</strong> arr = [2, 6, 4, 1], K = 3
<strong>Output:</strong> 11
</pre>

<p>&nbsp;</p>
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= arr.length &lt;= 1000</code></li>
  <li><code>1 &lt;= K &lt;= arr.length * (arr.length + 1) / 2</code></li>
  <li><code>-10<sup>5</sup> &lt;= arr[i] &lt;= 10<sup>5</sup></code></li>
</ul>`,
};

async function syncAll303() {
  console.log("🌐 Connecting to MongoDB...");
  const conn = await connectToDatabase();
  if (!conn) {
    console.error("❌ Could not connect to MongoDB.");
    process.exit(1);
  }
  console.log("⚡ Connected to MongoDB!\n");

  const fallbackPath = path.join(
    process.cwd(),
    "src",
    "problems",
    "catalog-fallback.json",
  );
  const fallbackData: any[] = JSON.parse(fs.readFileSync(fallbackPath, "utf8"));

  console.log(`📋 Total problems in catalog: ${fallbackData.length}`);

  let updatedFromLeetCode = 0;
  let updatedFromCurated = 0;
  let alreadyRich = 0;
  const failedSlugs: string[] = [];

  for (let i = 0; i < fallbackData.length; i++) {
    const p = fallbackData[i];
    const prefix = `[${i + 1}/${fallbackData.length}] (${p.slug})`;

    // Check if already has rich HTML description (> 50 chars and has tags)
    if (
      p.description &&
      p.description.length > 50 &&
      (p.description.includes("<p>") ||
        p.description.includes("<code>") ||
        p.description.includes("<pre>"))
    ) {
      alreadyRich++;
      continue;
    }

    // 1. Check if we have a direct LeetCode slug mapping
    const leetcodeSlug = SLUG_MAPPING[p.slug] || p.slug;

    console.log(`🔍 ${prefix} Attempting fetch with slug "${leetcodeSlug}"...`);
    const lcRes = await fetchFromLeetCode(leetcodeSlug);

    if (lcRes && lcRes.content && lcRes.content.length > 50) {
      console.log(
        `✅ ${prefix} Fetched from LeetCode (${lcRes.content.length} chars)`,
      );
      p.description = lcRes.content;
      await Problem.updateOne({ slug: p.slug }, { description: lcRes.content });
      updatedFromLeetCode++;
      await new Promise((r) => setTimeout(r, 1200));
      continue;
    }

    // 2. Check if we have a curated rich description (for Premium or classic GFG)
    const curatedHtml =
      RICH_DESCRIPTIONS[p.slug] ||
      (leetcodeSlug ? RICH_DESCRIPTIONS[leetcodeSlug] : undefined);

    if (curatedHtml) {
      console.log(
        `✨ ${prefix} Applying curated rich HTML description (${curatedHtml.length} chars)`,
      );
      p.description = curatedHtml;
      await Problem.updateOne({ slug: p.slug }, { description: curatedHtml });
      updatedFromCurated++;
      continue;
    }

    // If still failing, record it
    console.warn(`⚠️ ${prefix} Failed to find or fetch description.`);
    failedSlugs.push(p.slug);
  }

  // Save updated catalog-fallback.json
  fs.writeFileSync(fallbackPath, JSON.stringify(fallbackData, null, 2), "utf8");
  console.log("💾 Saved catalog-fallback.json");

  console.log("\n============================================================");
  console.log("🎉 Full Sync Complete!");
  console.log(`   Already Rich: ${alreadyRich}`);
  console.log(`   Updated from LeetCode: ${updatedFromLeetCode}`);
  console.log(`   Updated from Curated: ${updatedFromCurated}`);
  console.log(`   Failed/Missing: ${failedSlugs.length}`);
  if (failedSlugs.length > 0) {
    console.log("   Failed Slugs:", failedSlugs);
  }
  console.log("============================================================\n");

  process.exit(0);
}

syncAll303().catch((err) => {
  console.error("Fatal sync error:", err);
  process.exit(1);
});
