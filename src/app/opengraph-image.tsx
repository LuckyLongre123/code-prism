import { ImageResponse } from "next/og";

export const alt = "CodePrism - The Premium Visual DSA Platform";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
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
          "radial-gradient(circle at 82% 18%, rgba(0, 184, 163, 0.22), transparent 45%), radial-gradient(circle at 18% 82%, rgba(255, 161, 22, 0.16), transparent 45%)",
        color: "#eff1f6",
        fontFamily: "sans-serif",
      }}
    >
      {/* Top Brand Wordmark */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontSize: "34px",
            fontWeight: 800,
            letterSpacing: "-0.03em",
            color: "#ffffff",
            display: "flex",
          }}
        >
          <span>Code</span>
          <span style={{ color: "#ffa116" }}>Prism</span>
        </span>
      </div>

      {/* Center Headline */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "20px",
          maxWidth: "960px",
        }}
      >
        <div
          style={{
            fontSize: "64px",
            fontWeight: 800,
            lineHeight: 1.12,
            letterSpacing: "-0.03em",
            color: "#ffffff",
          }}
        >
          Visual DSA Execution &amp; Time-Travel Debugger
        </div>
        <div
          style={{
            fontSize: "28px",
            lineHeight: 1.4,
            color: "#a1a1aa",
          }}
        >
          Watch pointers, HashMaps, cycles, and call stacks evolve step by step
          in an isolated Web Worker sandbox.
        </div>
      </div>

      {/* Bottom Feature Badges */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "16px",
        }}
      >
        <div
          style={{
            display: "flex",
            padding: "10px 20px",
            borderRadius: "999px",
            backgroundColor: "rgba(0, 184, 163, 0.14)",
            border: "1px solid rgba(0, 184, 163, 0.35)",
            color: "#00b8a3",
            fontSize: "20px",
            fontWeight: 700,
          }}
        >
          Step-by-Step Replay
        </div>
        <div
          style={{
            display: "flex",
            padding: "10px 20px",
            borderRadius: "999px",
            backgroundColor: "rgba(255, 255, 255, 0.08)",
            border: "1px solid rgba(255, 255, 255, 0.15)",
            color: "#eff1f6",
            fontSize: "20px",
            fontWeight: 600,
          }}
        >
          Pointer &amp; Cycle Graph
        </div>
        <div
          style={{
            display: "flex",
            padding: "10px 20px",
            borderRadius: "999px",
            backgroundColor: "rgba(255, 161, 22, 0.14)",
            border: "1px solid rgba(255, 161, 22, 0.35)",
            color: "#ffa116",
            fontSize: "20px",
            fontWeight: 700,
          }}
        >
          TypeScript &amp; JavaScript
        </div>
      </div>
    </div>,
    {
      ...size,
    },
  );
}
