import { h } from "./dom.js";
import { percent } from "./lib.js";

export function Graph({ points, day, select }) {
  const max = day
    ? Math.max(1, ...points.flatMap((p) => [p.need || 0, p.online]))
    : 100;
  const scale = (n) => ((n || 0) * 100) / max + "%";
  return h(
    "div",
    { className: "plot" },
    points.map((p) => {
      const label =
        p.t +
        " · " +
        (day
          ? "На линии " + p.online + " / нужно " + (p.need ?? "—")
          : percent(p.percent));
      return h(
        "button",
        { title: label, "aria-label": label, onClick: () => select(p) },
        h("span", {
          className: "bar",
          style: { height: scale(day ? p.online : p.percent) },
        }),
        day &&
          p.need != null &&
          h("span", { className: "target", style: { bottom: scale(p.need) } }),
        h("small", null, p.t),
      );
    }),
  );
}
