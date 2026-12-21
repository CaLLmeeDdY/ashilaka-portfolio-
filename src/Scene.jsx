import React, { useEffect, useRef, useState } from "react";
import { photo } from "./store";
import { types } from "./Blocks";
import "./scene.css";
export const geometry = ["Globe", "Grid", "Knot", "Echo", "Sun"];
function Sculpture({ shape, color, motion }) {
  const ref = useRef();
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas.getContext("2d"),
      tau = Math.PI * 2;
    let frame,
      angle = 0.3,
      tilt = -0.25,
      drag = false,
      x = 0,
      y = 0,
      last = 0,
      active = false;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const paths = [];
    for (let i = 0; i < 24; i++) {
      const a = (tau * i) / 24,
        points = [];
      for (let j = 0; j <= 80; j++) {
        const b = (tau * j) / 80,
          c = Math.cos(b),
          s = Math.sin(b),
          u = Math.cos(a),
          v = Math.sin(a);
        if (shape === "Knot") {
          const r = 1 + 0.4 * Math.cos(3 * b) + 0.18 * u;
          points.push([
            r * Math.cos(2 * b),
            r * Math.sin(2 * b),
            0.46 * Math.sin(3 * b) + 0.18 * v,
          ]);
        } else if (shape === "Echo")
          points.push([
            (j / 40 - 1) * 1.62,
            0.64 * Math.sin(2 * b + a * 0.42) * Math.sin(b / 2) ** 2,
            (i / 24 - 0.5) * 1.5,
          ]);
        else if (shape === "Grid")
          points.push([
            (j / 40 - 1) * 1.28,
            0.36 * Math.sin(b + a) * Math.sin(b * 0.5),
            (i / 24 - 0.5) * 2.1,
          ]);
        else if (shape === "Sun")
          points.push([1.3 * c, 1.3 * s * u, 0.47 * s * v]);
        else if (i < 12) points.push([1.24 * c * u, 1.24 * s, 1.24 * c * v]);
        else {
          const lat = (i - 17.5) * 0.24;
          points.push([
            1.24 * c * Math.cos(lat),
            1.24 * Math.sin(lat),
            1.24 * s * Math.cos(lat),
          ]);
        }
      }
      paths.push(points);
    }
    function draw() {
      ctx.clearRect(0, 0, 720, 720);
      ctx.strokeStyle = ctx.fillStyle = color;
      ctx.lineWidth = 1.65;
      const a = Math.cos(angle),
        b = Math.sin(angle),
        c = Math.cos(tilt),
        s = Math.sin(tilt);
      paths.forEach((path, i) => {
        ctx.beginPath();
        let pin;
        path.forEach(([x, y, z], j) => {
          const depth = z * a - x * b,
            k = 188 / (1 - (depth * c + y * s) * 0.16),
            X = 360 + (x * a + z * b) * k,
            Y = 360 + (y * c - depth * s) * k;
          ctx.lineTo(X, Y);
          if (j === (i * 13) % 80) pin = [X, Y];
        });
        ctx.globalAlpha = 0.32 + (0.48 * (i % 4)) / 3;
        ctx.stroke();
        if (i % 2 === 0) {
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.arc(...pin, 4, 0, tau);
          ctx.fill();
        }
      });
    }
    function tick(now) {
      if (!active || !motion || reduce.matches) return;
      if (!drag && now - last > 32) {
        angle += 0.004;
        last = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      draw();
      tick(0);
    }
    const watch = new IntersectionObserver(([e]) => {
      active = e.isIntersecting;
      sync();
    });
    watch.observe(canvas);
    reduce.addEventListener("change", sync);
    canvas.onpointerdown = (e) => {
      drag = true;
      x = e.clientX;
      y = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onlostpointercapture = () => {
      drag = false;
    };
    canvas.onpointermove = (e) => {
      if (drag) {
        angle += (e.clientX - x) * 0.014;
        tilt += (e.clientY - y) * 0.013;
        x = e.clientX;
        y = e.clientY;
        draw();
      }
    };
    canvas.onkeydown = (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        angle += e.key === "ArrowLeft" ? -0.18 : 0.18;
        draw();
      }
    };
    return () => {
      watch.disconnect();
      reduce.removeEventListener("change", sync);
      cancelAnimationFrame(frame);
    };
  }, [shape, color, motion]);
  return (
    <canvas
      ref={ref}
      width="720"
      height="720"
      tabIndex={0}
      aria-label="Rotate the sculpture by dragging or using left and right arrow keys"
    />
  );
}
export default function Scene({ d, frozen=false }) {
  const [index, choose] = useState(0),
    [paused, pause] = useState(false);
  const shape = d.artwork || d.scene;
  const sculpt = geometry.includes(shape) && d.motion !== false;
  const slides = [[photo(d.portrait), d.first]];
  for (const b of d.blocks || []) {
    if (b.page || b.hidden) continue;
    const col = types[b.type]?.indexOf("Photo");
    if (col >= 0)
      for (const row of b.items) {
        const url = photo(row[col]);
        if (url && !slides.some((x) => x[0] === url))
          slides.push([url, row[col === 0 ? 1 : 0]]);
      }
  }
  const at = index % slides.length,
    [url, title] = slides[at],
    model = sculpt && !at;
  return (
    <div
      className={"stage" + (model ? " model" : "")}
      onPointerMove={(e) => {
        if (frozen || !d.motion || e.pointerType === "touch") return;
        const el = e.currentTarget,
          r = el.getBoundingClientRect();
        el.style.setProperty(
          "--pan",
          ((e.clientX - r.left) / r.width - 0.5) * 6 + "deg",
        );
        el.style.setProperty(
          "--rise",
          ((e.clientY - r.top) / r.height - 0.5) * -6 + "deg",
        );
      }}
      onPointerLeave={(e) => {
        e.currentTarget.style.removeProperty("--pan");
        e.currentTarget.style.removeProperty("--rise");
      }}
    >
      <div className="lens">
        {url && (
          <img
            key={url}
            src={url}
            alt={title || ""}
            onError={(e) => (e.currentTarget.hidden = true)}
          />
        )}
        {model && (
          <Sculpture shape={shape} color={d.accent} motion={!paused && !frozen} />
        )}
      </div>
      <div className="reel">
        {model && !frozen && (
          <button
            onClick={() => pause(!paused)}
            aria-label={paused ? "Resume rotation" : "Pause rotation"}
          >
            {paused ? "▶" : "Ⅱ"}
          </button>
        )}
        <span aria-live="polite">
          {model
            ? "Drag to rotate"
            : at
              ? title
              : "01 / " + String(slides.length).padStart(2, "0")}
        </span>
        {slides.length > 1 && (
          <>
            <button
              aria-label="Previous photograph"
              onClick={() => choose((at + slides.length - 1) % slides.length)}
            >
              ←
            </button>
            <button
              aria-label="Next photograph"
              onClick={() => choose((at + 1) % slides.length)}
            >
              →
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export function ArtworkChoice({d, patch}) {
  return <label>Hero artwork
    <select value={d.artwork || (geometry.includes(d.scene) ? d.scene : "Photo")}
      onChange={e=>patch({artwork:e.target.value, motion:true})}>
      <option value="Photo">Photo gallery</option>
      {geometry.map(shape=><option key={shape} value={shape}>{shape} · 3D</option>)}
    </select>
  </label>
}
