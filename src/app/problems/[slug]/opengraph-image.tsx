import { ImageResponse } from "next/og";
import { formatSlugToTitle } from "@/lib/seo/metadata";
import { getCachedProblemBySlugForSeo } from "@/lib/seo/problem-loader";

export const alt = "CodePrism Problem Visualizer Card";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

function getDifficultyColors(difficulty: string) {
  switch (difficulty) {
    case "Easy":
      return {
        text: "#00b8a3",
        bg: "rgba(0, 184, 163, 0.15)",
        border: "rgba(0, 184, 163, 0.45)",
      };
    case "Hard":
      return {
        text: "#f8615c",
        bg: "rgba(248, 97, 92, 0.15)",
        border: "rgba(248, 97, 92, 0.45)",
      };
    default:
      return {
        text: "#ffa116",
        bg: "rgba(255, 161, 22, 0.15)",
        border: "rgba(255, 161, 22, 0.45)",
      };
  }
}

export default async function ProblemOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const problem = await getCachedProblemBySlugForSeo(slug);
  const title = problem?.title || formatSlugToTitle(slug);
  const difficulty = problem?.difficulty || "Medium";
  const category = problem?.category || problem?.topic || "Algorithms";
  const questionLabel = problem?.questionNumber
    ? `#${problem.questionNumber}`
    : "DSA Problem";
  const badge = getDifficultyColors(difficulty);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px",
        backgroundColor: "#0e1116",
        backgroundImage:
          "radial-gradient(circle at 85% 15%, rgba(0, 184, 163, 0.2), transparent 45%), radial-gradient(circle at 12% 88%, rgba(255, 161, 22, 0.15), transparent 45%)",
        color: "#eff1f6",
        fontFamily: "sans-serif",
      }}
    >
      {/* Top Row: Brand & Problem Number */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
        }}
      >
        <span
          style={{
            fontSize: "30px",
            fontWeight: 800,
            letterSpacing: "-0.03em",
            color: "#ffffff",
            display: "flex",
          }}
        >
          <span>Code</span>
          <span style={{ color: "#ffa116" }}>Prism</span>
        </span>

        <div
          style={{
            display: "flex",
            padding: "8px 18px",
            borderRadius: "999px",
            backgroundColor: "rgba(255, 255, 255, 0.08)",
            border: "1px solid rgba(255, 255, 255, 0.15)",
            color: "#d4d4d8",
            fontSize: "20px",
            fontWeight: 700,
          }}
        >
          {questionLabel}
        </div>
      </div>

      {/* Center Title & Badges */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "24px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
          }}
        >
          <div
            style={{
              display: "flex",
              padding: "8px 20px",
              borderRadius: "999px",
              backgroundColor: badge.bg,
              border: `1px solid ${badge.border}`,
              color: badge.text,
              fontSize: "22px",
              fontWeight: 700,
            }}
          >
            {difficulty}
          </div>
          <div
            style={{
              display: "flex",
              padding: "8px 20px",
              borderRadius: "999px",
              backgroundColor: "rgba(255, 255, 255, 0.08)",
              border: "1px solid rgba(255, 255, 255, 0.15)",
              color: "#eff1f6",
              fontSize: "22px",
              fontWeight: 600,
            }}
          >
            {category}
          </div>
        </div>

        <div
          style={{
            fontSize: "62px",
            fontWeight: 800,
            lineHeight: 1.14,
            letterSpacing: "-0.03em",
            color: "#ffffff",
          }}
        >
          {title}
        </div>
      </div>

      {/* Bottom Caption */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "1px solid rgba(255, 255, 255, 0.1)",
          paddingTop: "24px",
          color: "#a1a1aa",
          fontSize: "22px",
        }}
      >
        <span>Interactive Graph Canvas &amp; Time-Travel Debugger</span>
        <span style={{ color: "#00b8a3", fontWeight: 700 }}>
          /problems/{slug}
        </span>
      </div>
    </div>,
    {
      ...size,
    },
  );
}
