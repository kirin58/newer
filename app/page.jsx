"use client";

import { useEffect, useRef } from "react";
import { animateSky, cues } from "./sky";
import { createDrones, createFireworkAudio } from "./show-extras";

export default function Home() {
  const canvasRef = useRef(null);
  const backdropRef = useRef(null);
  const droneRef = useRef(null);

  useEffect(() => {
    const audio = createFireworkAudio(cues);
    const gestures = ["pointerdown", "touchstart", "click", "keydown"];
    const attach = () => gestures.forEach(name => window.addEventListener(name, unlock, { passive: true }));
    const detach = () => gestures.forEach(name => window.removeEventListener(name, unlock));
    const unlock = async () => {
      if (await audio.enable()) detach();
    };
    const onVisibility = async () => {
      if (!document.hidden && !audio.isRunning() && !(await audio.enable())) attach();
    };
    // Try to start audio immediately on load; if blocked by browser autoplay
    // policy, the first interaction anywhere unlocks it without showing a button.
    attach();
    unlock();
    document.addEventListener("visibilitychange", onVisibility);
    const drones = createDrones(droneRef.current);
    const stop = animateSky(canvasRef.current, backdropRef.current, t => {
      drones(t);
      audio.tick(t);
    });
    return () => {
      gestures.forEach(name => window.removeEventListener(name, unlock));
      document.removeEventListener("visibilitychange", onVisibility);
      stop();
      audio.close();
    };
  }, []);

  return (
    <main className="showcase" aria-label="พลุเหนือสะพานและแม่น้ำยามค่ำคืน">
      <canvas ref={backdropRef} className="landscape" aria-hidden="true" />
      <canvas ref={canvasRef} className="fireworks" aria-hidden="true" />
      <canvas ref={droneRef} className="drones" aria-hidden="true" />
    </main>
  );
}
