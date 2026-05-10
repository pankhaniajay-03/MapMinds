import React, { useEffect, useRef, useState } from "react";
import Globe from "react-globe.gl";

export default function GlobeHero({ destinations = [], onSelect }) {
  const ref = useRef();
  const wrapRef = useRef();
  const [size, setSize] = useState({ w: 600, h: 600 });

  useEffect(() => {
    const updateSize = () => {
      if (!wrapRef.current) return;
      const r = wrapRef.current.getBoundingClientRect();
      const s = Math.min(r.width, 700);
      setSize({ w: s, h: s });
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  useEffect(() => {
    if (!ref.current) return;
    const c = ref.current.controls();
    if (c) {
      c.autoRotate = true;
      c.autoRotateSpeed = 0.45;
      c.enableZoom = false;
    }
    ref.current.pointOfView({ lat: 25, lng: 10, altitude: 2.2 }, 0);
  }, [size]);

  const points = destinations.map((d) => ({
    ...d,
    size: 0.8,
    color: "#E07A5F",
  }));

  return (
    <div ref={wrapRef} className="w-full flex justify-center" data-testid="globe-hero">
      <Globe
        ref={ref}
        width={size.w}
        height={size.h}
        backgroundColor="rgba(0,0,0,0)"
        globeImageUrl="//unpkg.com/three-globe/example/img/earth-day.jpg"
        bumpImageUrl="//unpkg.com/three-globe/example/img/earth-topology.png"
        showAtmosphere={true}
        atmosphereColor="#8ECAE6"
        atmosphereAltitude={0.22}
        pointsData={points}
        pointLat="lat"
        pointLng="lng"
        pointColor="color"
        pointAltitude={0.04}
        pointRadius={0.55}
        pointLabel={(d) => `
          <div style="background:rgba(255,255,255,0.95);padding:8px 12px;border-radius:12px;font-family:Outfit,sans-serif;color:#2B2D42;box-shadow:0 8px 24px rgba(0,0,0,0.12)">
            <div style="font-weight:600">${d.name}</div>
            <div style="font-size:12px;color:#5C677D">${d.country} · ${d.tagline}</div>
          </div>`}
        onPointClick={(d) => onSelect && onSelect(d)}
        onPointHover={(d) => {
          if (ref.current) {
            const c = ref.current.controls();
            if (c) c.autoRotate = !d;
          }
        }}
      />
    </div>
  );
}
