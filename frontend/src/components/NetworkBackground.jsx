import { useEffect, useRef } from "react";
import { useTheme } from "../context/ThemeContext";

/**
 * Serene, nature-inspired animated background featuring:
 * - Soft flowing mist/aurora shapes in Sage, Lime, Forest & Earthy Brown
 * - Drifting botanical leaf silhouettes with delicate midribs
 * - Floating organic seed/pollen motes responding gently to mouse parallax
 * - Smooth organic SVG contour waves at the bottom edge
 */
export default function NetworkBackground() {
  const canvasRef = useRef(null);
  const { isDark } = useTheme();
  const darkRef = useRef(isDark);

  useEffect(() => {
    darkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let rafId = null;
    const mouse = { x: width / 2, y: height / 2, tx: width / 2, ty: height / 2 };

    const leafPaletteLight = [
      "rgba(35, 77, 60, 0.14)", // Forest Green
      "rgba(168, 195, 160, 0.38)", // Sage Green
      "rgba(152, 117, 84, 0.16)", // Earthy Brown
      "rgba(200, 230, 160, 0.38)", // Accent Lime
    ];
    const leafPaletteDark = [
      "rgba(168, 195, 160, 0.18)",
      "rgba(200, 230, 160, 0.16)",
      "rgba(152, 117, 84, 0.2)",
      "rgba(35, 77, 60, 0.42)",
    ];

    const createLeaves = () => {
      const count = Math.max(14, Math.min(24, Math.floor((width * height) / 68000)));
      return Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: 16 + Math.random() * 24,
        speedY: -0.18 - Math.random() * 0.25,
        swayAmp: 0.35 + Math.random() * 0.55,
        swayFreq: 0.008 + Math.random() * 0.01,
        angle: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.006,
        phase: Math.random() * Math.PI * 2,
        depth: 0.3 + Math.random() * 0.7,
        colorIdx: i % 4,
      }));
    };

    const createMotes = () => {
      const count = Math.max(24, Math.min(44, Math.floor((width * height) / 36000)));
      return Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.4 + Math.random() * 2.6,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -0.12 - Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
        depth: 0.2 + Math.random() * 0.8,
        isLime: i % 2 === 0,
      }));
    };

    let leaves = createLeaves();
    let motes = createMotes();

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      leaves = createLeaves();
      motes = createMotes();
    };
    const handleMouseMove = (e) => {
      mouse.tx = e.clientX;
      mouse.ty = e.clientY;
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("mousemove", handleMouseMove);

    const drawLeaf = (x, y, size, angle, color, veinColor) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.65);
      ctx.bezierCurveTo(size * 0.55, -size * 0.35, size * 0.5, size * 0.45, 0, size * 0.68);
      ctx.bezierCurveTo(-size * 0.5, size * 0.45, -size * 0.55, -size * 0.35, 0, -size * 0.65);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      // Delicate leaf midrib
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.48);
      ctx.lineTo(0, size * 0.58);
      ctx.strokeStyle = veinColor;
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();
    };

    let tick = 0;
    const render = () => {
      const dark = darkRef.current;
      tick += 1;
      mouse.x += (mouse.tx - mouse.x) * 0.04;
      mouse.y += (mouse.ty - mouse.y) * 0.04;
      const px = (mouse.x - width / 2) * 0.025;
      const py = (mouse.y - height / 2) * 0.025;

      ctx.clearRect(0, 0, width, height);

      // Gentle flowing organic silk wave ribbons across background
      const waveCount = 3;
      for (let w = 0; w < waveCount; w++) {
        ctx.beginPath();
        const baseY = height * (0.28 + w * 0.27);
        const amp = 26 + w * 10;
        const speed = 0.004 + w * 0.0015;
        ctx.moveTo(0, baseY);
        for (let x = 0; x <= width; x += 48) {
          const y =
            baseY +
            Math.sin(x * 0.0032 + tick * speed + w * 1.4) * amp +
            Math.cos(x * 0.0015 - tick * speed * 0.6) * (amp * 0.45);
          ctx.lineTo(x, y);
        }
        ctx.strokeStyle = dark
          ? `rgba(168, 195, 160, ${(0.09 - w * 0.015).toFixed(3)})`
          : `rgba(35, 77, 60, ${(0.065 - w * 0.01).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Soft botanical leaves drifting upward & swaying gently
      const leafColors = dark ? leafPaletteDark : leafPaletteLight;
      const veinColor = dark ? "rgba(200, 230, 160, 0.2)" : "rgba(22, 56, 43, 0.14)";

      for (const l of leaves) {
        if (!reducedMotion) {
          l.phase += l.swayFreq;
          l.y += l.speedY;
          l.x += Math.sin(l.phase) * l.swayAmp;
          l.angle += l.rotSpeed;
        }
        if (l.y < -60) {
          l.y = height + 60;
          l.x = Math.random() * width;
        }
        if (l.x < -60) l.x = width + 60;
        if (l.x > width + 60) l.x = -60;

        drawLeaf(
          l.x - px * l.depth,
          l.y - py * l.depth,
          l.size,
          l.angle,
          leafColors[l.colorIdx],
          veinColor
        );
      }

      // Organic sunlit pollen / seed motes
      for (const m of motes) {
        if (!reducedMotion) {
          m.phase += 0.016;
          m.y += m.vy;
          m.x += m.vx + Math.sin(m.phase) * 0.18;
        }
        if (m.y < -15) {
          m.y = height + 15;
          m.x = Math.random() * width;
        }
        const mx = m.x + px * m.depth * 0.7;
        const my = m.y + py * m.depth * 0.7;
        const alpha = (0.35 + Math.sin(m.phase) * 0.2) * (dark ? 0.85 : 0.75);

        const g = ctx.createRadialGradient(mx, my, 0, mx, my, m.r * 3.5);
        if (m.isLime) {
          g.addColorStop(0, dark ? `rgba(200, 230, 160, ${alpha})` : `rgba(168, 195, 160, ${alpha})`);
        } else {
          g.addColorStop(0, dark ? `rgba(152, 117, 84, ${alpha})` : `rgba(152, 117, 84, ${alpha * 0.8})`);
        }
        g.addColorStop(1, "rgba(168, 195, 160, 0)");

        ctx.beginPath();
        ctx.arc(mx, my, m.r * 3.5, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
      }

      rafId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-colors duration-500">
      {/* Soft organic botanical mist shapes */}
      <div
        className={`absolute -left-32 -top-28 h-[34rem] w-[34rem] rounded-full blur-3xl animate-mist ${
          isDark ? "bg-forest/55" : "bg-sage/35"
        }`}
      />
      <div
        className={`absolute -right-28 top-1/4 h-[30rem] w-[30rem] rounded-full blur-3xl animate-mist animation-delay-2000 ${
          isDark ? "bg-sage/15" : "bg-lime/35"
        }`}
      />
      <div
        className={`absolute bottom-[-9rem] left-1/4 h-[28rem] w-[28rem] rounded-full blur-3xl animate-mist animation-delay-4000 ${
          isDark ? "bg-earth/20" : "bg-earth/15"
        }`}
      />
      {/* Delicate organic SVG contour arc */}
      <svg
        className="absolute -right-24 -top-24 h-[520px] w-[520px] opacity-20"
        viewBox="0 0 400 400"
        fill="none"
      >
        <circle cx="200" cy="200" r="140" stroke={isDark ? "#A8C3A0" : "#234D3C"} strokeWidth="0.7" strokeDasharray="6 8" />
        <circle cx="200" cy="200" r="185" stroke={isDark ? "#C8E6A0" : "#987554"} strokeWidth="0.6" />
      </svg>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
