import React, { useState } from "react";

// GST-13 : Regrouper les quantités par jour pour les deux courbes
export default function Chart({ movements }) {
  const [days, setDays] = useState(7);
  const [hover, setHover] = useState(null);
  const points = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const point = {
      label: date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }),
      in: 0,
      out: 0,
    };
    for (const m of movements)
      if (new Date(m.date).toDateString() === date.toDateString()) point[m.type] += m.quantity;
    points.push(point);
  }
  const max = Math.max(5, ...points.map((p) => Math.max(p.in, p.out)));
  const step = Math.max(1, Math.ceil(max / 25) * 5);
  const x = (i) => (i * 600) / (days - 1);
  const y = (n) => 200 - (n * 40) / step;
  // Relier les points sans dépasser les valeurs mesurées
  function curve(type) {
    return points
      .map((p, i) => {
        if (!i) return "M0 " + y(p[type]);
        const mid = (x(i - 1) + x(i)) / 2;
        return (
          " C" +
          mid +
          " " +
          y(points[i - 1][type]) +
          " " +
          mid +
          " " +
          y(p[type]) +
          " " +
          x(i) +
          " " +
          y(p[type])
        );
      })
      .join("");
  }
  return (
    <section className="card chart">
      <div className="sectionHead">
        <h2>Évolution du stock</h2>
        <select aria-label="Période" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          {[7, 14, 30].map((n) => (
            <option key={n} value={n}>
              {n} derniers jours
            </option>
          ))}
        </select>
      </div>
      <div className="legend">
        <i />
        Entrées
        <i />
        Sorties
      </div>
      <div
        className="plot"
        onPointerLeave={() => setHover(null)}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          setHover(
            Math.max(
              0,
              Math.min(days - 1, Math.round(((e.clientX - box.left) / box.width) * (days - 1))),
            ),
          );
        }}
      >
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div className="grid" key={i} style={{ bottom: i * 20 + "%" }}>
            <span>{(i * step).toLocaleString("fr", { notation: "compact" })}</span>
          </div>
        ))}
        <svg width="100%" height="100%" viewBox="0 0 600 200" preserveAspectRatio="none">
          {["in", "out"].map((type, index) => {
            const color = index ? "#f49242" : "#119873";
            return (
              <g key={type}>
                <defs>
                  <linearGradient id={type} x2="0" y2="1">
                    <stop stopColor={color} stopOpacity=".17" />
                    <stop offset="100%" stopColor={color} stopOpacity=".01" />
                  </linearGradient>
                </defs>
                <path d={curve(type) + " L600 200 H0 Z"} fill={"url(#" + type + ")"} />
                <path
                  d={curve(type)}
                  stroke={color}
                  strokeWidth="2.8"
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                />
                {points.map((p, i) => (
                  <circle
                    key={i}
                    cx={x(i)}
                    cy={y(p[type])}
                    r={i === hover ? 6 : 4}
                    stroke="white"
                    strokeWidth="1.7"
                    fill={color}
                  />
                ))}
              </g>
            );
          })}
        </svg>
        {points.map(
          (p, i) =>
            i % Math.ceil(days / 7) === 0 && (
              <span className="tick" key={i} style={{ left: x(i) / 6 + "%" }}>
                {p.label}
              </span>
            ),
        )}
        {hover !== null && (
          <div className="hint" style={{ left: Math.min(75, Math.max(25, x(hover) / 6)) + "%" }}>
            {points[hover].label}
            <br />
            Entrées : {points[hover].in}
            <br />
            Sorties : {points[hover].out}
          </div>
        )}
      </div>
    </section>
  );
}
