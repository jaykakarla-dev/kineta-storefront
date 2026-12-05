import { Layers, Pause, Play, RotateCcw, SunMedium } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type LightRig = "studio" | "warm" | "cobalt";

interface Product3DViewerProps {
  title: string;
  categorySlug: string;
  colorHex: string;
  finishName: string;
}

function shadeColor(hex: string, factor: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#8a8d96";
  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

function projectPoint(
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch: number,
  cx: number,
  cy: number,
  fov = 540,
) {
  const cyaw = Math.cos(yaw);
  const syaw = Math.sin(yaw);
  const cpitch = Math.cos(pitch);
  const spitch = Math.sin(pitch);

  const x1 = x * cyaw + z * syaw;
  const z1 = -x * syaw + z * cyaw;
  const y2 = y * cpitch - z1 * spitch;
  const z2 = y * spitch + z1 * cpitch + 360;

  const scale = fov / Math.max(120, z2);
  return { x: cx + x1 * scale, y: cy + y2 * scale, z: z2, scale };
}

export function Product3DViewer({
  title,
  categorySlug,
  colorHex,
  finishName,
}: Product3DViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotRef = useRef({ yaw: 0.55, pitch: 0.34, velY: 0.008 });
  const draggingRef = useRef(false);
  const lastPtrRef = useRef({ x: 0, y: 0 });
  const zoomRef = useRef(1);

  const [autoSpin, setAutoSpin] = useState(true);
  const [exploded, setExploded] = useState(false);
  const [lightRig, setLightRig] = useState<LightRig>("studio");
  const explodeProgress = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;

    const renderFrame = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cssW = canvas.clientWidth || 500;
      const cssH = canvas.clientHeight || 500;
      if (canvas.width !== cssW * dpr || canvas.height !== cssH * dpr) {
        canvas.width = cssW * dpr;
        canvas.height = cssH * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      if (!draggingRef.current && autoSpin) {
        rotRef.current.yaw += 0.011;
      }

      const targetExplode = exploded ? 1 : 0;
      explodeProgress.current += (targetExplode - explodeProgress.current) * 0.1;
      const exp = explodeProgress.current;

      const { yaw, pitch } = rotRef.current;
      const zoom = zoomRef.current;
      const cx = cssW / 2;
      const cy = cssH / 2 + 6;
      const fov = 560 * zoom;

      // Ambient Studio Background
      const bgGrad = ctx.createRadialGradient(
        cx,
        cy * 0.85,
        24,
        cx,
        cy,
        cssW * 0.72,
      );
      if (lightRig === "warm") {
        bgGrad.addColorStop(0, "#3a2813");
        bgGrad.addColorStop(0.55, "#15120e");
        bgGrad.addColorStop(1, "#080809");
      } else if (lightRig === "cobalt") {
        bgGrad.addColorStop(0, "#122959");
        bgGrad.addColorStop(0.55, "#0b111d");
        bgGrad.addColorStop(1, "#07080b");
      } else {
        bgGrad.addColorStop(0, "#242320");
        bgGrad.addColorStop(0.6, "#111112");
        bgGrad.addColorStop(1, "#070708");
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cssW, cssH);

      // Perspective Turntable Base Rings
      for (let r = 90; r <= 185; r += 32) {
        ctx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const a = (i / 48) * Math.PI * 2;
          const pt = projectPoint(Math.cos(a) * r, 86 + exp * 22, Math.sin(a) * r, yaw, pitch, cx, cy, fov);
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.strokeStyle =
          lightRig === "cobalt"
            ? "rgba(59,111,216,0.22)"
            : "rgba(230,198,120,0.18)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      const rigAccent =
        lightRig === "warm" ? "#f6c96e" : lightRig === "cobalt" ? "#5f93f8" : "#e6c678";

      const drawCylinder = (
        yTop: number,
        yBot: number,
        radius: number,
        baseHex: string,
        segments = 28,
        knurl = false,
      ) => {
        const faces: Array<{ pts: Array<{ x: number; y: number }>; z: number; light: number }> = [];
        for (let i = 0; i < segments; i++) {
          const a0 = (i / segments) * Math.PI * 2;
          const a1 = ((i + 1) / segments) * Math.PI * 2;
          const p0 = projectPoint(Math.cos(a0) * radius, yTop, Math.sin(a0) * radius, yaw, pitch, cx, cy, fov);
          const p1 = projectPoint(Math.cos(a1) * radius, yTop, Math.sin(a1) * radius, yaw, pitch, cx, cy, fov);
          const p2 = projectPoint(Math.cos(a1) * radius, yBot, Math.sin(a1) * radius, yaw, pitch, cx, cy, fov);
          const p3 = projectPoint(Math.cos(a0) * radius, yBot, Math.sin(a0) * radius, yaw, pitch, cx, cy, fov);
          const midA = (a0 + a1) / 2 + yaw;
          const light = 0.48 + 0.52 * Math.max(-0.4, Math.cos(midA - 0.65));
          const stripe = knurl && i % 2 === 0 ? 0.86 : 1;
          faces.push({
            pts: [p0, p1, p2, p3],
            z: (p0.z + p1.z + p2.z + p3.z) / 4,
            light: light * stripe,
          });
        }
        faces.sort((a, b) => b.z - a.z);
        for (const f of faces) {
          ctx.beginPath();
          ctx.moveTo(f.pts[0]!.x, f.pts[0]!.y);
          ctx.lineTo(f.pts[1]!.x, f.pts[1]!.y);
          ctx.lineTo(f.pts[2]!.x, f.pts[2]!.y);
          ctx.lineTo(f.pts[3]!.x, f.pts[3]!.y);
          ctx.closePath();
          ctx.fillStyle = shadeColor(baseHex, f.light);
          ctx.fill();
        }
        // Top Cap
        ctx.beginPath();
        for (let i = 0; i <= segments; i++) {
          const a = (i / segments) * Math.PI * 2;
          const pt = projectPoint(Math.cos(a) * radius, yTop, Math.sin(a) * radius, yaw, pitch, cx, cy, fov);
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.fillStyle = shadeColor(baseHex, 1.15);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.lineWidth = 1;
        ctx.stroke();
      };

      const drawBox = (
        w: number,
        h: number,
        d: number,
        yOffset: number,
        baseHex: string,
      ) => {
        const hw = w / 2;
        const hh = h / 2;
        const hd = d / 2;
        const raw = [
          [-hw, -hh + yOffset, -hd],
          [hw, -hh + yOffset, -hd],
          [hw, hh + yOffset, -hd],
          [-hw, hh + yOffset, -hd],
          [-hw, -hh + yOffset, hd],
          [hw, -hh + yOffset, hd],
          [hw, hh + yOffset, hd],
          [-hw, hh + yOffset, hd],
        ];
        const pts = raw.map(([x, y, z]) => projectPoint(x!, y!, z!, yaw, pitch, cx, cy, fov));
        const quads: Array<{ idx: number[]; shade: number }> = [
          { idx: [0, 1, 2, 3], shade: 0.72 },
          { idx: [4, 5, 6, 7], shade: 0.96 },
          { idx: [0, 1, 5, 4], shade: 1.15 },
          { idx: [3, 2, 6, 7], shade: 0.55 },
          { idx: [0, 3, 7, 4], shade: 0.65 },
          { idx: [1, 2, 6, 5], shade: 0.85 },
        ];
        const sorted = quads
          .map((q) => ({
            ...q,
            z: q.idx.reduce((s, id) => s + pts[id]!.z, 0) / 4,
          }))
          .sort((a, b) => b.z - a.z);

        for (const q of sorted) {
          ctx.beginPath();
          q.idx.forEach((id, k) => {
            const p = pts[id]!;
            if (k === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.closePath();
          ctx.fillStyle = shadeColor(baseHex, q.shade);
          ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,0.16)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      };

      // Category-Specific 3D Extruded Hardware Model + Exploded Core Geometry
      if (categorySlug === "audio-tech") {
        drawBox(164, 34, 128, 32 + exp * 28, colorHex || "#27272a");
        if (exp > 0.08) {
          drawBox(120, 10, 92, 2 - exp * 4, "#3b6fd8"); // Copper/Blue QMK PCB layer
        }
        drawCylinder(-32 - exp * 46, 12 - exp * 20, 48, "#d4a64a", 32, true);
        drawCylinder(-40 - exp * 54, -30 - exp * 54, 44, "#1e1f24", 32, false);
      } else if (categorySlug === "ambient-lighting") {
        // Warm glow wash around brass dome
        const glow = ctx.createRadialGradient(cx, cy - 10, 14, cx, cy, 175);
        glow.addColorStop(0, "rgba(255, 224, 148, 0.45)");
        glow.addColorStop(1, "rgba(255, 224, 148, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, cssW, cssH);

        drawCylinder(46 + exp * 20, 62 + exp * 20, 56, "#cfa248", 32);
        drawCylinder(-22, 46 + exp * 20, 11, colorHex || "#b88a32", 20);
        if (exp > 0.08) {
          drawCylinder(-26 - exp * 18, -16 - exp * 18, 34, "#fff2cf", 24);
        }
        drawCylinder(-64 - exp * 44, -22 - exp * 34, 78, "#cfa248", 32, true);
      } else if (categorySlug === "modular-carry") {
        drawBox(152, 92, 64, 10 + exp * 16, colorHex || "#232830");
        drawBox(128, 22, 72, -16 - exp * 36, "#c69b42"); // Fidlock bridge latch
        if (exp > 0.08) {
          drawBox(120, 56, 32, 4 + exp * 38, "#3b6fd8"); // Ripstop divider core
        }
      } else if (categorySlug === "studio-vessels") {
        drawCylinder(28 + exp * 24, 58 + exp * 24, 46, colorHex || "#2b2a27", 28);
        if (exp > 0.08) {
          drawCylinder(-12, 22, 34, "#e6c678", 24);
        }
        drawCylinder(-56 - exp * 36, 10 - exp * 12, 58, "#e8e3d6", 30, true);
      } else {
        // Machined Desk (Bolt Pen / Billet Instrument Upright Assembly)
        drawCylinder(44 + exp * 28, 72 + exp * 28, 22, "#222428", 28); // Weighted desk dock
        drawCylinder(-16, 44, 15, colorHex || "#8e939c", 28, true); // Knurled barrel
        if (exp > 0.08) {
          drawCylinder(-52 - exp * 18, -14 - exp * 6, 7, "#e6c678", 20); // Precision brass spring core
        }
        drawCylinder(-72 - exp * 42, -24 - exp * 32, 16, "#d4d7de", 28, false); // Bolt sleeve cap
        ctx.beginPath();
        const pip = projectPoint(18, -52 - exp * 40, 0, yaw, pitch, cx, cy, fov);
        ctx.arc(pip.x, pip.y, 6.5 * pip.scale, 0, Math.PI * 2);
        ctx.fillStyle = rigAccent;
        ctx.fill();
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [categorySlug, colorHex, exploded, autoSpin, lightRig]);

  return (
    <div className="relative h-full w-full select-none overflow-hidden rounded-[22px] bg-[#0B0B0C]">
      <canvas
        ref={canvasRef}
        aria-label={`Interactive 3D viewport of ${title}`}
        onPointerDown={(e) => {
          draggingRef.current = true;
          lastPtrRef.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          const dx = e.clientX - lastPtrRef.current.x;
          const dy = e.clientY - lastPtrRef.current.y;
          lastPtrRef.current = { x: e.clientX, y: e.clientY };
          rotRef.current.yaw += dx * 0.012;
          rotRef.current.pitch = Math.max(-0.55, Math.min(0.85, rotRef.current.pitch + dy * 0.008));
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerLeave={() => {
          draggingRef.current = false;
        }}
        onWheel={(e) => {
          e.preventDefault();
          zoomRef.current = Math.max(0.75, Math.min(1.45, zoomRef.current - e.deltaY * 0.0008));
        }}
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* Compact HUD Label */}
      <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/15 bg-black/70 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#E6C678] backdrop-blur-md">
        {finishName} · 3D Orbit
      </div>

      {/* Interactive 3D Toolbar Controls */}
      <div className="absolute left-3.5 bottom-3.5 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setExploded((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold backdrop-blur-md transition ${
            exploded
              ? "bg-[#E6C678] text-[#0B0B0C]"
              : "border border-white/20 bg-black/60 text-white hover:bg-white/15"
          }`}
        >
          <Layers size={12} />
          <span>{exploded ? "Assemble" : "Explode Core"}</span>
        </button>

        <button
          type="button"
          onClick={() => setAutoSpin((v) => !v)}
          aria-label={autoSpin ? "Pause orbit" : "Play orbit"}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:bg-white/15"
        >
          {autoSpin ? <Pause size={12} /> : <Play size={12} />}
        </button>

        <button
          type="button"
          onClick={() => {
            setLightRig((prev) =>
              prev === "studio" ? "warm" : prev === "warm" ? "cobalt" : "studio",
            );
          }}
          className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/60 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white/15"
        >
          <SunMedium size={12} className="text-[#E6C678]" />
          <span className="capitalize">{lightRig}</span>
        </button>

        <button
          type="button"
          aria-label="Reset 3D camera"
          onClick={() => {
            rotRef.current = { yaw: 0.55, pitch: 0.34, velY: 0.008 };
            zoomRef.current = 1;
            setExploded(false);
          }}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:bg-white/15"
        >
          <RotateCcw size={12} />
        </button>
      </div>
    </div>
  );
}
