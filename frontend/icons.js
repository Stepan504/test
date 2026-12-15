// Lucide icon artwork. See LICENSE-icons.txt.
import { h } from "./dom.js";
export function ArrowRight({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M5 12h14" }),
    h("path", { d: "m12 5 7 7-7 7" }),
  );
}

export function ChevronRight({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "m9 18 6-6-6-6" }),
  );
}

export function Clock3({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M12 6v6h4" }),
    h("circle", { cx: "12", cy: "12", r: "10" }),
  );
}

export function Save({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", {
      d: "M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z",
    }),
    h("path", { d: "M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7" }),
    h("path", { d: "M7 3v4a1 1 0 0 0 1 1h7" }),
  );
}

export function Sparkles({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", {
      d: "M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z",
    }),
    h("path", { d: "M20 2v4" }),
    h("path", { d: "M22 4h-4" }),
    h("circle", { cx: "4", cy: "20", r: "2" }),
  );
}

export function ChartPie({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", {
      d: "M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z",
    }),
    h("path", { d: "M21.21 15.89A10 10 0 1 1 8 2.83" }),
  );
}

export function TrendingDown({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M16 17h6v-6" }),
    h("path", { d: "m22 17-8.5-8.5-5 5L2 7" }),
  );
}

export function TrendingUp({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M16 7h6v6" }),
    h("path", { d: "m22 7-8.5 8.5-5-5L2 17" }),
  );
}

export function LockKeyhole({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("circle", { cx: "12", cy: "16", r: "1" }),
    h("rect", { x: "3", y: "10", width: "18", height: "12", rx: "2" }),
    h("path", { d: "M7 10V7a5 5 0 0 1 10 0v3" }),
  );
}

export function Upload({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M12 3v12" }),
    h("path", { d: "m17 8-5-5-5 5" }),
    h("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }),
  );
}

export function FileSpreadsheet({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", {
      d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z",
    }),
    h("path", { d: "M14 2v5a1 1 0 0 0 1 1h5" }),
    h("path", { d: "M8 13h2" }),
    h("path", { d: "M14 13h2" }),
    h("path", { d: "M8 17h2" }),
    h("path", { d: "M14 17h2" }),
  );
}

export function Download({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M12 15V3" }),
    h("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }),
    h("path", { d: "m7 10 5 5 5-5" }),
  );
}

export function UserRoundCheck({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M2 21a8 8 0 0 1 13.292-6" }),
    h("circle", { cx: "10", cy: "8", r: "5" }),
    h("path", { d: "m16 19 2 2 4-4" }),
  );
}

export function PenLine({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M13 21h8" }),
    h("path", {
      d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
    }),
  );
}

export function ArrowUpDown({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "m21 16-4 4-4-4" }),
    h("path", { d: "M17 20V4" }),
    h("path", { d: "m3 8 4-4 4 4" }),
    h("path", { d: "M7 4v16" }),
  );
}

export function CalendarDays({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M8 2v4" }),
    h("path", { d: "M16 2v4" }),
    h("rect", { width: "18", height: "18", x: "3", y: "4", rx: "2" }),
    h("path", { d: "M3 10h18" }),
    h("path", { d: "M8 14h.01" }),
    h("path", { d: "M12 14h.01" }),
    h("path", { d: "M16 14h.01" }),
    h("path", { d: "M8 18h.01" }),
    h("path", { d: "M12 18h.01" }),
    h("path", { d: "M16 18h.01" }),
  );
}

export function UsersRound({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M18 21a8 8 0 0 0-16 0" }),
    h("circle", { cx: "10", cy: "8", r: "5" }),
    h("path", { d: "M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3" }),
  );
}

export function CalendarCheck2({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M8 2v4" }),
    h("path", { d: "M16 2v4" }),
    h("path", {
      d: "M21 14V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8",
    }),
    h("path", { d: "M3 10h18" }),
    h("path", { d: "m16 20 2 2 4-4" }),
  );
}

export function SlidersHorizontal({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M10 5H3" }),
    h("path", { d: "M12 19H3" }),
    h("path", { d: "M14 3v4" }),
    h("path", { d: "M16 17v4" }),
    h("path", { d: "M21 12h-9" }),
    h("path", { d: "M21 19h-5" }),
    h("path", { d: "M21 5h-7" }),
    h("path", { d: "M8 10v4" }),
    h("path", { d: "M8 12H3" }),
  );
}

export function RefreshCw({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" }),
    h("path", { d: "M21 3v5h-5" }),
    h("path", { d: "M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" }),
    h("path", { d: "M8 16H3v5" }),
  );
}

export function X({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M18 6 6 18" }),
    h("path", { d: "m6 6 12 12" }),
  );
}

export function ChevronDown({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "m6 9 6 6 6-6" }),
  );
}

export function ChevronLeft({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "m15 18-6-6 6-6" }),
  );
}

export function Search({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "m21 21-4.34-4.34" }),
    h("circle", { cx: "11", cy: "11", r: "8" }),
  );
}

export function Building2({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M10 12h4" }),
    h("path", { d: "M10 8h4" }),
    h("path", { d: "M14 21v-3a2 2 0 0 0-4 0v3" }),
    h("path", {
      d: "M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2",
    }),
    h("path", { d: "M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" }),
  );
}

export function TreePalm({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M13 8c0-2.76-2.46-5-5.5-5S2 5.24 2 8h2l1-1 1 1h4" }),
    h("path", {
      d: "M13 7.14A5.82 5.82 0 0 1 16.5 6c3.04 0 5.5 2.24 5.5 5h-3l-1-1-1 1h-3",
    }),
    h("path", {
      d: "M5.89 9.71c-2.15 2.15-2.3 5.47-.35 7.43l4.24-4.25.7-.7.71-.71 2.12-2.12c-1.95-1.96-5.27-1.8-7.42.35",
    }),
    h("path", { d: "M11 15.5c.5 2.5-.17 4.5-1 6.5h4c2-5.5-.5-12-1-14" }),
  );
}

export function Cross({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", {
      d: "M4 9a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h4a1 1 0 0 1 1 1v4a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2v-4a1 1 0 0 1 1-1h4a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2h-4a1 1 0 0 1-1-1V4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4a1 1 0 0 1-1 1z",
    }),
  );
}

export function ChartColumn({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M3 3v16a2 2 0 0 0 2 2h16" }),
    h("path", { d: "M18 17V9" }),
    h("path", { d: "M13 17V5" }),
    h("path", { d: "M8 17v-3" }),
  );
}

export function ChartNoAxesCombined({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M12 16v5" }),
    h("path", { d: "M16 14v7" }),
    h("path", { d: "M20 10v11" }),
    h("path", {
      d: "m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15",
    }),
    h("path", { d: "M4 18v3" }),
    h("path", { d: "M8 14v7" }),
  );
}

export function Layers({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", {
      d: "M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z",
    }),
    h("path", {
      d: "M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12",
    }),
    h("path", {
      d: "M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17",
    }),
  );
}

export function Settings2({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M14 17H5" }),
    h("path", { d: "M19 7h-9" }),
    h("circle", { cx: "17", cy: "17", r: "3" }),
    h("circle", { cx: "7", cy: "7", r: "3" }),
  );
}

export function CircleHelp({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("circle", { cx: "12", cy: "12", r: "10" }),
    h("path", { d: "M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" }),
    h("path", { d: "M12 17h.01" }),
  );
}

export function Menu({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M4 5h16" }),
    h("path", { d: "M4 12h16" }),
    h("path", { d: "M4 19h16" }),
  );
}

export function Plus({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M5 12h14" }),
    h("path", { d: "M12 5v14" }),
  );
}

export function Check({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("path", { d: "M20 6 9 17l-5-5" }),
  );
}

export function PanelLeftClose({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("rect", { width: "18", height: "18", x: "3", y: "3", rx: "2" }),
    h("path", { d: "M9 3v18" }),
    h("path", { d: "m16 15-3-3 3-3" }),
  );
}

export function PanelLeftOpen({ size = 24, className = "" }) {
  return h(
    "svg",
    {
      className,
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    h("rect", { width: "18", height: "18", x: "3", y: "3", rx: "2" }),
    h("path", { d: "M9 3v18" }),
    h("path", { d: "m14 9 3 3-3 3" }),
  );
}
