import type { Metadata } from "next";
import WorkspaceSkeleton from "@/components/workspace/WorkspaceSkeletons";

export const metadata: Metadata = {
  title: "Workspace Preview",
  description:
    "Preview of the interactive CodePrism DSA visualizer workspace loading skeleton and split-pane layout.",
  alternates: {
    canonical: "/test",
  },
};

export default function TestPage() {
  return (
    <main aria-label="Workspace Preview">
      <h1 className="sr-only">CodePrism Workspace Preview</h1>
      <WorkspaceSkeleton />
    </main>
  );
}
