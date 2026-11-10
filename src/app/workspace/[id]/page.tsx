import type { Metadata } from "next";
import { Suspense } from "react";
import { unstable_noStore as noStore } from "next/cache";
import { WorkspaceContent } from "./WorkspaceContent";
import WorkspaceSkeleton from "./loading";
import {
  buildProblemJsonLd,
  buildProblemMetadata,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo/metadata";
import { getCachedProblemBySlugForSeo } from "@/lib/seo/problem-loader";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id: slug } = await params;
  const problem = await getCachedProblemBySlugForSeo(slug);
  return buildProblemMetadata({
    slug,
    problem,
    siteUrl: getSiteUrl(),
  });
}

async function ProblemWorkspace({ slug }: { slug: string }) {
  noStore();
  const dbProblem = await getCachedProblemBySlugForSeo(slug);
  const problemJsonLd = buildProblemJsonLd({
    slug,
    problem: dbProblem,
    siteUrl: getSiteUrl(),
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(problemJsonLd),
        }}
      />
      <WorkspaceContent
        key={slug}
        slug={slug}
        problemId={slug}
        initialProblem={dbProblem}
      />
    </>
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
