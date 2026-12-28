"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import {
  STUDIO_FILLINGS,
  STUDIO_SPONGES,
  type CustomCakeConfiguration,
} from "@/lib/cake-studio-rules";

function shadeHex(hex: string, percent: number): string {
  const num = parseInt(hex.replace("#", ""), 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + percent));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + percent));
  const b = Math.min(255, Math.max(0, (num & 255) + percent));
  return `rgb(${r}, ${g}, ${b})`;
}

function traceShapePath(
  ctx: CanvasRenderingContext2D,
  shape: "ROUND" | "SQUARE" | "HEART",
  cx: number,
  cy: number,
  radius: number
) {
  ctx.beginPath();
  if (shape === "ROUND") {
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  } else if (shape === "SQUARE") {
    const size = radius * 1.78;
    const x = cx - size / 2;
    const y = cy - size / 2;
    const r = Math.max(10, radius * 0.14);
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + size - r, y);
    ctx.quadraticCurveTo(x + size, y, x + size, y + r);
    ctx.lineTo(x + size, y + size - r);
    ctx.quadraticCurveTo(x + size, y + size, x + size - r, y + size);
    ctx.lineTo(x + r, y + size);
    ctx.quadraticCurveTo(x, y + size, x, y + size - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
  } else {
    // Sculpted patisserie heart curve centered cleanly on (cx, cy)
    const s = radius * 0.98;
    const topY = cy - s * 0.28;
    ctx.moveTo(cx, cy + s * 0.92);
    ctx.bezierCurveTo(
      cx - s * 1.25,
      cy + s * 0.25,
      cx - s * 1.15,
      topY - s * 0.72,
      cx,
      topY - s * 0.12
    );
    ctx.bezierCurveTo(
      cx + s * 1.15,
      topY - s * 0.72,
      cx + s * 1.25,
      cy + s * 0.25,
      cx,
      cy + s * 0.92
    );
  }
  ctx.closePath();
}

function samplePerimeterPoint(
  shape: "ROUND" | "SQUARE" | "HEART",
  cx: number,
  cy: number,
  radius: number,
  t: number // 0..1
): { x: number; y: number } {
  const angle = t * Math.PI * 2 - Math.PI / 2;
  if (shape === "ROUND") {
    return {
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    };
  }
  if (shape === "SQUARE") {
    const half = radius * 0.87;
    const seg = (t * 4) % 4;
    const f = seg - Math.floor(seg);
    const edge = Math.floor(seg);
    if (edge === 0) return { x: cx - half + f * half * 2, y: cy - half };
    if (edge === 1) return { x: cx + half, y: cy - half + f * half * 2 };
    if (edge === 2) return { x: cx + half - f * half * 2, y: cy + half };
    return { x: cx - half, y: cy + half - f * half * 2 };
  }
  // Parametric heart perimeter
  const rad = t * Math.PI * 2;
  const hx = 16 * Math.pow(Math.sin(rad), 3);
  const hy = -(
    13 * Math.cos(rad) -
    5 * Math.cos(2 * rad) -
    2 * Math.cos(3 * rad) -
    Math.cos(4 * rad)
  );
  const scale = radius / 18;
  return { x: cx + hx * scale, y: cy + hy * scale - radius * 0.04 };
}

function drawTopView(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: CustomCakeConfiguration,
  isDark: boolean
) {
  const cx = w / 2;
  const cy = h / 2;

  // Atelier limestone / dark cocoa tabletop
  ctx.fillStyle = isDark ? "#1E1714" : "#F3ECE2";
  ctx.fillRect(0, 0, w, h);

  // Soft natural morning window directional vignette
  const lightGrad = ctx.createRadialGradient(
    w * 0.25,
    h * 0.2,
    20,
    cx,
    cy,
    w * 0.72
  );
  lightGrad.addColorStop(
    0,
    isDark ? "rgba(245, 234, 223, 0.06)" : "rgba(255, 255, 255, 0.55)"
  );
  lightGrad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = lightGrad;
  ctx.fillRect(0, 0, w, h);

  // Stoneware ceramic cake stand rim
  const standRadius = Math.min(w, h) * 0.43;
  ctx.save();
  ctx.shadowColor = isDark ? "rgba(0,0,0,0.65)" : "rgba(52,36,31,0.16)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetX = 6;
  ctx.shadowOffsetY = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, standRadius, 0, Math.PI * 2);
  ctx.fillStyle = isDark ? "#312722" : "#E9E1D6";
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, standRadius - 7, 0, Math.PI * 2);
  ctx.strokeStyle = isDark ? "rgba(245,234,223,0.1)" : "rgba(52,36,31,0.08)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Scale base radius cleanly by diameter (12/16/20/24 cm)
  const sizeScale =
    config.diameterCm === 12
      ? 0.74
      : config.diameterCm === 16
      ? 0.84
      : config.diameterCm === 20
      ? 0.92
      : 1.0;
  const baseRadius = Math.min(w, h) * 0.34 * sizeScale;

  // Draw tiers from bottom to top
  const tierRatios =
    config.tiers === 1 ? [1] : config.tiers === 2 ? [1, 0.68] : [1, 0.74, 0.5];

  tierRatios.forEach((ratio, idx) => {
    const r = baseRadius * ratio;
    const isTopTier = idx === tierRatios.length - 1;

    // Tier cast shadow
    ctx.save();
    ctx.shadowColor = isDark ? "rgba(0,0,0,0.48)" : "rgba(52,36,31,0.2)";
    ctx.shadowBlur = idx === 0 ? 22 : 14;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 8;
    traceShapePath(ctx, config.shape, cx, cy, r);
    const fillGrad = ctx.createRadialGradient(
      cx - r * 0.3,
      cy - r * 0.3,
      r * 0.08,
      cx,
      cy,
      r * 1.1
    );
    fillGrad.addColorStop(0, shadeHex(config.creamColorHex, 14));
    fillGrad.addColorStop(0.7, config.creamColorHex);
    fillGrad.addColorStop(1, shadeHex(config.creamColorHex, -18));
    ctx.fillStyle = fillGrad;
    ctx.fill();
    ctx.restore();

    // Subtle artisanal frosting spiral texture
    ctx.save();
    traceShapePath(ctx, config.shape, cx, cy, r);
    ctx.clip();
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1.4;
    if (config.decorationStyle === "sculptural-modern") {
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(cx - r * 0.2 + i * 9, cy + (i % 2 ? 12 : -10), r * 0.55, 0.3, 1.9);
        ctx.stroke();
      }
    } else {
      for (let ring = r * 0.25; ring < r * 0.9; ring += 18) {
        ctx.beginPath();
        ctx.arc(cx, cy, ring, 0.2, Math.PI * 1.75);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Border finish on top and base tiers
    if (isTopTier || idx === 0) {
      const borderRadius = r * 0.92;
      if (config.borderStyle === "pearls") {
        const count = Math.round(r * 0.38);
        for (let i = 0; i < count; i++) {
          const pt = samplePerimeterPoint(config.shape, cx, cy, borderRadius, i / count);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, isTopTier ? 4.4 : 5.2, 0, Math.PI * 2);
          ctx.fillStyle = shadeHex(config.creamColorHex, 18);
          ctx.fill();
          ctx.strokeStyle = "rgba(52,36,31,0.12)";
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      } else if (config.borderStyle === "lambeth" || config.decorationStyle === "vintage-lambeth") {
        const count = 20;
        for (let i = 0; i < count; i++) {
          const pt = samplePerimeterPoint(config.shape, cx, cy, borderRadius * 0.96, i / count);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, isTopTier ? 8.5 : 10, 0, Math.PI * 2);
          ctx.fillStyle = shadeHex(config.creamColorHex, 20);
          ctx.fill();
          ctx.strokeStyle = shadeHex(config.creamColorHex, -22);
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      } else if (config.borderStyle === "ribbon-swirl") {
        ctx.save();
        traceShapePath(ctx, config.shape, cx, cy, borderRadius);
        ctx.strokeStyle = shadeHex(config.creamColorHex, 26);
        ctx.lineWidth = 6;
        ctx.setLineDash([12, 5]);
        ctx.stroke();
        ctx.restore();
      } else if (config.borderStyle === "gold-rim") {
        ctx.save();
        traceShapePath(ctx, config.shape, cx, cy, r * 0.96);
        ctx.strokeStyle = "#C9A354";
        ctx.lineWidth = 3.2;
        ctx.stroke();
        ctx.restore();
      }
    }
  });

  // Top tier radius for crown garnishes & inscription
  const topR = baseRadius * tierRatios[tierRatios.length - 1];
  const crownR = topR * 0.72;

  // Fresh Fruits around crescent or crown
  config.fruits.forEach((fruit, fIdx) => {
    const slots = 5;
    for (let i = 0; i < slots; i++) {
      const t = (0.04 + i * 0.085 + fIdx * 0.31) % 1;
      const pt = samplePerimeterPoint(config.shape, cx, cy, crownR, t);
      ctx.save();
      if (fruit === "strawberries") {
        ctx.fillStyle = "#BF3140";
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y, 10, 7.5, t * 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#F09CA5";
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y, 5, 3, t * 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (fruit === "blueberries") {
        ctx.fillStyle = "#3E4A74";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#7D8CB8";
        ctx.beginPath();
        ctx.arc(pt.x - 1.5, pt.y - 1.5, 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (fruit === "raspberries") {
        ctx.fillStyle = "#AD2847";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 6.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (fruit === "figs") {
        ctx.fillStyle = "#5B3249";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#C76379";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 6.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (fruit === "mango-rose") {
        ctx.fillStyle = "#E6A32E";
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y, 11, 6, t * 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#F5CB69";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();
    }
  });

  // Floral Garnishes
  config.flowers.forEach((flower, flIdx) => {
    const anchors = [0.12 + flIdx * 0.45, 0.2 + flIdx * 0.45, 0.62 + flIdx * 0.25];
    anchors.forEach((t) => {
      const pt = samplePerimeterPoint(config.shape, cx, cy, crownR * 0.94, t % 1);
      ctx.save();
      if (flower === "garden-roses") {
        // Botanical leaf
        ctx.fillStyle = "#8DA17E";
        ctx.beginPath();
        ctx.ellipse(pt.x + 10, pt.y + 6, 9, 4, 0.6, 0, Math.PI * 2);
        ctx.fill();
        // Multi-petal rose spiral
        ctx.fillStyle = "#C98792";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#EED2D7";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 6.5, 0.3, Math.PI * 1.8);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 1.5);
        ctx.stroke();
      } else if (flower === "chamomile") {
        ctx.fillStyle = "#FAF7EE";
        for (let p = 0; p < 7; p++) {
          const a = (p / 7) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(pt.x + Math.cos(a) * 6, pt.y + Math.sin(a) * 6, 4.5, 2.3, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#E3B84F";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (flower === "dried-petals") {
        ctx.fillStyle = "#B36A78";
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y, 7, 4, t * 8, 0, Math.PI * 2);
        ctx.fill();
      } else if (flower === "orchid-spray") {
        ctx.fillStyle = "#FFFDF9";
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(pt.x + Math.cos(a) * 7, pt.y + Math.sin(a) * 7, 7, 5, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#D1949E";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
  });

  // Toppings
  config.toppings.forEach((topping, tIdx) => {
    for (let i = 0; i < 4; i++) {
      const t = (0.36 + i * 0.12 + tIdx * 0.19) % 1;
      const pt = samplePerimeterPoint(config.shape, cx, cy, crownR * 0.86, t);
      ctx.save();
      if (topping === "macarons") {
        ctx.fillStyle = i % 2 === 0 ? "#D8A3AD" : "#B8C7AB";
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y, 11, 7, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.6)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pt.x - 9, pt.y);
        ctx.lineTo(pt.x + 9, pt.y);
        ctx.stroke();
      } else if (topping === "gold-leaf") {
        ctx.fillStyle = "#D5AF5C";
        ctx.beginPath();
        ctx.moveTo(pt.x - 5, pt.y - 3);
        ctx.lineTo(pt.x + 6, pt.y - 5);
        ctx.lineTo(pt.x + 3, pt.y + 5);
        ctx.lineTo(pt.x - 4, pt.y + 3);
        ctx.closePath();
        ctx.fill();
      } else if (topping === "chocolate-shards") {
        ctx.fillStyle = "#3A221A";
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - 10);
        ctx.lineTo(pt.x + 9, pt.y + 7);
        ctx.lineTo(pt.x - 8, pt.y + 5);
        ctx.closePath();
        ctx.fill();
      } else if (topping === "meringue-kisses") {
        ctx.fillStyle = "#FCF8F2";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(52,36,31,0.12)";
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (topping === "sugar-pearls") {
        ctx.fillStyle = "#F4EEE5";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (topping === "crushed-pistachio") {
        ctx.fillStyle = "#7D9566";
        for (let d = 0; d < 5; d++) {
          ctx.fillRect(pt.x + (d - 2) * 4, pt.y + ((d * 3) % 5) - 2, 3, 2.5);
        }
      }
      ctx.restore();
    }
  });

  // Candles indicator dots along top rim
  if (config.candles.length > 0) {
    const pt = samplePerimeterPoint(config.shape, cx, cy, crownR * 0.72, 0.0);
    ctx.save();
    ctx.fillStyle = "#E7D9C1";
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#D98A3C";
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Live Hand-Piped Inscription centered on top tier
  const inscription = config.inscriptionText.trim();
  if (inscription) {
    ctx.save();
    ctx.fillStyle = config.inscriptionColorHex;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const maxLineW = topR * 1.12;
    const fontSize = Math.max(
      14,
      Math.min(24, Math.round(topR * (inscription.length > 26 ? 0.145 : 0.185)))
    );
    ctx.font = `italic 500 ${fontSize}px Georgia, "Times New Roman", serif`;

    // Wrap smoothly across up to 2–3 lines
    const words = inscription.split(/\s+/);
    const lines: string[] = [];
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxLineW || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);

    const lineHeight = fontSize * 1.25;
    const startY = cy - ((lines.length - 1) * lineHeight) / 2;
    lines.slice(0, 3).forEach((line, idx) => {
      ctx.fillText(line, cx, startY + idx * lineHeight);
    });
    ctx.restore();
  }
}

function drawAngleView(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: CustomCakeConfiguration,
  isDark: boolean
) {
  const cx = w / 2;
  ctx.fillStyle = isDark ? "#1E1714" : "#F3ECE2";
  ctx.fillRect(0, 0, w, h);

  // Subtle backdrop studio horizon line
  const tableY = h * 0.74;
  ctx.fillStyle = isDark ? "#261E1A" : "#EBE3D7";
  ctx.fillRect(0, tableY, w, h - tableY);

  // Stoneware pedestal stand
  const standW = w * 0.68;
  const standY = tableY - 22;
  ctx.save();
  ctx.shadowColor = isDark ? "rgba(0,0,0,0.65)" : "rgba(52,36,31,0.18)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = isDark ? "#3A2E28" : "#DFD5C8";
  ctx.beginPath();
  ctx.ellipse(cx, standY + 42, standW * 0.24, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 26, standY + 8, 52, 34);
  ctx.beginPath();
  ctx.ellipse(cx, standY + 6, standW / 2, 22, 0, 0, Math.PI * 2);
  ctx.fillStyle = isDark ? "#463831" : "#EAE2D7";
  ctx.fill();
  ctx.restore();

  const sizeScale =
    config.diameterCm === 12
      ? 0.72
      : config.diameterCm === 16
      ? 0.84
      : config.diameterCm === 20
      ? 0.93
      : 1.0;

  const baseW = w * 0.56 * sizeScale;
  const tiers =
    config.tiers === 1
      ? [{ w: baseW, h: 108 }]
      : config.tiers === 2
      ? [
          { w: baseW, h: 92 },
          { w: baseW * 0.68, h: 76 },
        ]
      : [
          { w: baseW, h: 80 },
          { w: baseW * 0.74, h: 68 },
          { w: baseW * 0.5, h: 58 },
        ];

  let currentBottom = standY + 2;
  tiers.forEach((tier, idx) => {
    const left = cx - tier.w / 2;
    const top = currentBottom - tier.h;
    const rx = tier.w / 2;
    const ry = config.shape === "SQUARE" ? 13 : 19;

    // Cylinder / architectural body gradient
    const sideGrad = ctx.createLinearGradient(left, top, left + tier.w, top);
    sideGrad.addColorStop(0, shadeHex(config.creamColorHex, 10));
    sideGrad.addColorStop(0.55, config.creamColorHex);
    sideGrad.addColorStop(1, shadeHex(config.creamColorHex, -24));

    ctx.save();
    ctx.fillStyle = sideGrad;
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(left, currentBottom);
    ctx.ellipse(cx, currentBottom, rx, ry, 0, Math.PI, 0, true);
    ctx.lineTo(left + tier.w, top);
    ctx.closePath();
    ctx.fill();

    // Top surface ellipse
    ctx.beginPath();
    ctx.ellipse(cx, top, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = shadeHex(config.creamColorHex, 16);
    ctx.fill();
    ctx.strokeStyle = "rgba(52,36,31,0.1)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Border beading along base of tier
    if (config.borderStyle === "pearls" || config.borderStyle === "lambeth") {
      const beads = Math.max(8, Math.round(tier.w / 14));
      for (let i = 0; i <= beads; i++) {
        const angle = Math.PI - (i / beads) * Math.PI;
        const bx = cx + Math.cos(angle) * (rx - 2);
        const by = currentBottom + Math.sin(angle) * (ry - 1);
        ctx.beginPath();
        ctx.arc(bx, by, config.borderStyle === "lambeth" ? 5.5 : 3.8, 0, Math.PI * 2);
        ctx.fillStyle = shadeHex(config.creamColorHex, 24);
        ctx.fill();
        ctx.strokeStyle = "rgba(52,36,31,0.12)";
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
    } else if (config.borderStyle === "gold-rim") {
      ctx.strokeStyle = "#C9A354";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(cx, top, rx, ry, 0, 0, Math.PI);
      ctx.stroke();
    }

    // Heart notch hint on front when HEART selected
    if (config.shape === "HEART") {
      ctx.strokeStyle = "rgba(52,36,31,0.12)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, top + ry);
      ctx.lineTo(cx, currentBottom + ry);
      ctx.stroke();
    }

    ctx.restore();
    currentBottom = top + 4;

    // Top crown garnishes + candles on uppermost tier
    if (idx === tiers.length - 1) {
      // Fruits & roses on top edge
      if (config.fruits.length > 0 || config.flowers.length > 0) {
        const items = [...config.flowers, ...config.fruits].slice(0, 4);
        items.forEach((code, gIdx) => {
          const gx = cx - rx * 0.45 + gIdx * (rx * 0.3);
          const gy = top - 5;
          ctx.beginPath();
          ctx.arc(gx, gy, code === "garden-roses" ? 11 : 7.5, 0, Math.PI * 2);
          ctx.fillStyle =
            code === "strawberries"
              ? "#BF3140"
              : code === "blueberries"
              ? "#3E4A74"
              : code === "mango-rose"
              ? "#E6A32E"
              : code === "chamomile"
              ? "#FAF7EE"
              : "#C98792";
          ctx.fill();
        });
      }

      // Slender artisanal candles rising gracefully
      if (config.candles.length > 0) {
        [-14, 0, 14].forEach((offset, cIdx) => {
          const x = cx + offset;
          const candleH = cIdx === 1 ? 38 : 30;
          ctx.fillStyle = "#E8D9C1";
          ctx.fillRect(x - 2.2, top - candleH, 4.4, candleH);
          // Warm flame
          ctx.fillStyle = "#E39E3B";
          ctx.beginPath();
          ctx.ellipse(x, top - candleH - 6, 3.2, 6, 0, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Live inscription along upper front/top
      if (config.inscriptionText.trim()) {
        ctx.fillStyle = config.inscriptionColorHex;
        ctx.font = `italic 500 13px Georgia, serif`;
        ctx.textAlign = "center";
        ctx.fillText(
          config.inscriptionText.trim().slice(0, 26),
          cx,
          top + tier.h * 0.48
        );
      }
    }
  });

  // Interior Layer Cutaway Legend (bottom-left architectural swatch)
  const spongeHex =
    STUDIO_SPONGES.find((s) => s.code === config.spongeFlavor)?.hex || "#F5E4BE";
  const fillingHex =
    STUDIO_FILLINGS.find((f) => f.code === config.fillingFlavor)?.hex || "#B94452";

  const bx = 22;
  const by = h - 76;
  ctx.fillStyle = isDark ? "rgba(36,28,24,0.9)" : "rgba(255,255,255,0.9)";
  ctx.fillRect(bx, by, 72, 54);
  ctx.strokeStyle = isDark ? "rgba(245,234,223,0.16)" : "rgba(52,36,31,0.14)";
  ctx.strokeRect(bx, by, 72, 54);

  // Stacked sponge / filling / sponge / cream cutaway swatch
  ctx.fillStyle = config.creamColorHex;
  ctx.fillRect(bx + 8, by + 8, 56, 7);
  ctx.fillStyle = spongeHex;
  ctx.fillRect(bx + 8, by + 16, 56, 10);
  ctx.fillStyle = fillingHex;
  ctx.fillRect(bx + 8, by + 27, 56, 7);
  ctx.fillStyle = spongeHex;
  ctx.fillRect(bx + 8, by + 35, 56, 11);
}

export function CakeCanvasPreview({
  config,
  viewMode,
}: {
  config: CustomCakeConfiguration;
  viewMode: "top" | "angle";
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = 520;
    const height = 520;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = resolvedTheme === "dark";
    if (viewMode === "top") {
      drawTopView(ctx, width, height, config, isDark);
    } else {
      drawAngleView(ctx, width, height, config, isDark);
    }
  }, [config, viewMode, resolvedTheme]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Live Interactive Cake Studio preview"
      className="aspect-square w-full max-w-[520px] select-none bg-bg-subtle"
    />
  );
}
