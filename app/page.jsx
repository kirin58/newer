"use client";

import { useEffect, useRef } from "react";
import { animateSky } from "./sky";

export default function Home() {
  const canvasRef = useRef(null);
  const backdropRef = useRef(null);

  useEffect(() => animateSky(canvasRef.current, backdropRef.current), []);

  return (
    <main className="showcase" aria-label="พลุเหนือสะพานและแม่น้ำยามค่ำคืน">
      <canvas ref={backdropRef} className="landscape" aria-hidden="true" />
      <canvas ref={canvasRef} className="fireworks" aria-hidden="true" />
    </main>
  );
}
