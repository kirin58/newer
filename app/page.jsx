"use client";

import { useEffect, useRef } from "react";
import { animateSky, cues } from "./sky";
import { createDrones, createFireworkAudio } from "./show-extras";

export default function Home() {
  const canvasRef = useRef(null);
  const backdropRef = useRef(null);
  const droneRef = useRef(null);
  const curtainRef = useRef(null);

  useEffect(() => {
    const audio = createFireworkAudio(cues);
    const bgm = new Audio("/show-music.m4a");
    bgm.loop = true;
    bgm.preload = "auto";
    // Mastered to 390s at balanced RMS (0.22) to match SHOW_PERIOD and sit cleanly under fireworks.
    bgm.volume = 0.42;
    bgm.setAttribute("playsinline", "");
    let disposed = false;

    const startMusic = async () => {
      if (disposed || document.hidden) return false;
      if (!bgm.paused) return true;
      try {
        await bgm.play();
        return true;
      } catch {
        return false;
      }
    };

    const gestures = ["pointerdown", "touchstart", "click", "keydown"];
    const attach = () => gestures.forEach(name => window.addEventListener(name, unlock, { passive: true }));
    const detach = () => gestures.forEach(name => window.removeEventListener(name, unlock));
    const unlock = async () => {
      if (disposed) return;
      const [sfxReady, musicReady] = await Promise.all([audio.enable(), startMusic()]);
      if (sfxReady && musicReady) detach();
    };
    const onVisibility = async () => {
      if (disposed) return;
      if (document.hidden) {
        bgm.pause();
        return;
      }
      const [sfxReady, musicReady] = await Promise.all([
        audio.isRunning() ? true : audio.enable(),
        startMusic(),
      ]);
      if (!sfxReady || !musicReady) attach();
    };
    // Try to start music and firework SFX immediately on load; if blocked by
    // autoplay policy, the first interaction anywhere unlocks both seamlessly.
    attach();
    unlock();
    document.addEventListener("visibilitychange", onVisibility);
    const drones = createDrones(droneRef.current);
    let lastDarkness = -1;
    const stop = animateSky(canvasRef.current, backdropRef.current, (t, darkness) => {
      drones(t);
      audio.tick(t);
      if (darkness !== lastDarkness) {
        lastDarkness = darkness;
        curtainRef.current.style.opacity = String(darkness);
        bgm.volume = 0.42 * (1 - darkness);
      }
    });
    return () => {
      disposed = true;
      detach();
      document.removeEventListener("visibilitychange", onVisibility);
      bgm.pause();
      bgm.removeAttribute("src");
      bgm.load();
      stop();
      audio.close();
    };
  }, []);

  return (
    <main className="showcase" aria-label="พลุเหนือสะพานและแม่น้ำยามค่ำคืน">
      <canvas ref={backdropRef} className="landscape" aria-hidden="true" />
      <canvas ref={canvasRef} className="fireworks" aria-hidden="true" />
      <canvas ref={droneRef} className="drones" aria-hidden="true" />
      <div ref={curtainRef} className="curtain" aria-hidden="true" />
    </main>
  );
}
