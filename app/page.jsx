"use client";

import { useEffect, useRef, useState } from "react";
import { animateSky, cues } from "./sky";
import { createDrones, createFireworkAudio } from "./show-extras";

export default function Home() {
  const canvasRef = useRef(null);
  const backdropRef = useRef(null);

  const droneRef = useRef(null);
  const audioRef = useRef(null);
  const soundTouched = useRef(false);
  const [sound, setSound] = useState(false);
  const [soundError, setSoundError] = useState("");

  useEffect(() => {
    const audio = createFireworkAudio(cues, (running, error) => {
      setSound(running);
      setSoundError(error);
    });
    audioRef.current = audio;
    const drones = createDrones(droneRef.current);
    const stop = animateSky(canvasRef.current, backdropRef.current, t => {
      drones(t);
      audio.tick(t);
    });
    return () => {
      stop();
      audio.close();
      audioRef.current = null;
    };
  }, []);

  async function toggleSound(event) {
    event.stopPropagation();
    if (!audioRef.current) return;
    if (!sound) {
      soundTouched.current = await audioRef.current.enable();
    } else {
      soundTouched.current = true;
      await audioRef.current.toggle();
    }
  }

  async function enableOnStageClick() {
    if (soundTouched.current || !audioRef.current) return;
    const enabled = await audioRef.current.enable();
    if (enabled) soundTouched.current = true;
  }

  return (
    <main className="showcase" aria-label="พลุเหนือสะพานและแม่น้ำยามค่ำคืน" onClick={enableOnStageClick}>
      <canvas ref={backdropRef} className="landscape" aria-hidden="true" />
      <canvas ref={canvasRef} className="fireworks" aria-hidden="true" />
      <canvas ref={droneRef} className="drones" aria-hidden="true" />
      <div className="sound-controls">
        {soundError && <p className="sound-error" role="status">{soundError}</p>}
        <div className="sound-actions">
          <button className="sound-toggle" onClick={toggleSound} aria-pressed={sound}>
            {sound ? "Sound on · Mute" : "Enable sound"}
          </button>
        </div>
      </div>
    </main>
  );
}
