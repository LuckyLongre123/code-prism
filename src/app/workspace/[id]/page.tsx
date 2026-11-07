import { Suspense } from "react";
import { unstable_noStore as noStore } from "next/cache";
import { fetchProblemBySlugFromDb } from "@/lib/db/repository";
import { WorkspaceContent } from "./WorkspaceContent";
import WorkspaceSkeleton from "./loading";

interface PageProps {
  params: Promise<{ id: string }>;
}

async function ProblemWorkspace({ slug }: { slug: string }) {
  noStore();
  const dbProblem = await fetchProblemBySlugFromDb(slug);
  return (
    <WorkspaceContent
      key={slug}
      slug={slug}
      problemId={slug}
      initialProblem={dbProblem}
    />
  );
}

export default async function WorkspacePage({ params }: PageProps) {
  const { id } = await params;
  const slug = id;
  return (
    <Suspense key={slug} fallback={<WorkspaceSkeleton key={slug} />}>
      <ProblemWorkspace key={slug} slug={slug} />
    </Suspense>
  );
}
