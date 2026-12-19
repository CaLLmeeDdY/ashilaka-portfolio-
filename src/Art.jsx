import React from "react";
export default function Art({ kind }) {
  const motifs = {
    Hotel: (
      <>
        <circle cx="265" cy="115" r="63" />
        <path d="M0 218 Q120 150 226 211 T460 197 V370 H0" opacity=".4" />
        {[0, 1, 2, 3, 4].map((n) => (
          <path
            key={n}
            d="M0 222 Q120 170 226 222 T460 207"
            transform={"translate(0 " + n * 23 + ")"}
            stroke="currentColor"
            strokeWidth="6"
            fill="none"
          />
        ))}
      </>
    ),
    Restaurant: (
      <>
        <circle
          cx="220"
          cy="215"
          r="119"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
        />
        <path d="M70 190H370Q352 316 220 316T70 190" />
        {[160, 220, 280].map((x) => (
          <path
            key={x}
            d={"M" + x + " 155 q-26 -20 0 -48 t0 -49"}
            fill="none"
            stroke="currentColor"
            strokeWidth="10"
            strokeLinecap="round"
          />
        ))}
      </>
    ),
    Marketplace: (
      <>
        <path d="M96 130H155V170C155 191 193 199 193 258Q193 308 162 308H86Q50 304 50 258C50 199 96 191 96 170Z" />
        <path
          d="M232 63H318Q294 150 340 184Q422 260 350 308H204Q167 252 214 194Q263 142 232 63Z"
          opacity=".65"
        />
        <path
          d="M50 240H190M205 243H376M212 217H360"
          stroke="var(--ink)"
          strokeWidth="8"
        />
      </>
    ),
    Business: (
      <>
        {[
          [90, 90],
          [330, 68],
          [319, 295],
          [84, 267],
          [220, 180],
        ].map(([x, y]) => (
          <g key={x}>
            <path
              d={"M220 180L" + x + " " + y}
              stroke="currentColor"
              strokeWidth="5"
            />
            <circle cx={x} cy={y} r="32" />
            <circle cx={x} cy={y} r="13" fill="var(--ink)" />
          </g>
        ))}
      </>
    ),
    Marketing: (
      <>
        {[0, 1, 2, 3].map((i) => (
          <rect
            key={i}
            x={60 + 85 * i}
            y={230 - 53 * i}
            width="64"
            height={80 + 53 * i}
            rx="32"
            opacity={0.4 + i * 0.2}
          />
        ))}
      </>
    ),
    Portfolio: (
      <>
        {Array.from({ length: 12 }, (_, i) => (
          <ellipse
            key={i}
            cx="220"
            cy="180"
            rx="152"
            ry="58"
            transform={"rotate(" + 15 * i + " 220 180)"}
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
          />
        ))}
      </>
    ),
  };
  return (
    <svg
      className="starter-art"
      viewBox="0 0 440 360"
      aria-hidden="true"
      fill="currentColor"
    >
      {motifs[kind]}
    </svg>
  );
}
