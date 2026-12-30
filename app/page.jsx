"use client";

import { useEffect, useRef, useState } from "react";
import { places } from "./places";
import { animateSky } from "./sky";

export default function Home() {
  const canvasRef = useRef(null);
  const backdropRef = useRef(null);
  const [selected, setSelected] = useState(0);
  const [controlsVisible, setControlsVisible] = useState(false);
  const place = places[selected];
  const kind = getSceneKind(place);

  useEffect(() => animateSky(canvasRef.current, backdropRef.current, selected + 1, kind), [selected, kind]);

  const changePlace = (index) => setSelected((index + places.length) % places.length);

  return (
    <main className="showcase">
      <canvas ref={backdropRef} className="landscape" aria-hidden="true" />
      <SceneBackdrop kind={kind} />
      <canvas className="fireworks" ref={canvasRef} aria-hidden="true" />
      <button className="controls-toggle" onClick={() => setControlsVisible(value => !value)} aria-expanded={controlsVisible} aria-controls="province-controls">
        {controlsVisible ? "ซ่อนเมนู" : "เลือกจังหวัด"}
      </button>
      {controlsVisible && (
        <section className="location" id="province-controls" aria-label="เลือกฉากจังหวัด">
          <p className="location-name" aria-live="polite">{place[0]} <span>· {place[2]}</span></p>
          <div className="location-controls">
            <select value={selected} onChange={(event) => changePlace(Number(event.target.value))} aria-label="เลือกจังหวัด">
              {places.map((item, index) => <option value={index} key={item[0]}>{item[0]} — {item[2]}</option>)}
            </select>
            <button onClick={() => changePlace(selected + 1)} aria-label="จังหวัดถัดไป">→</button>
          </div>
        </section>
      )}
    </main>
  );
}

function SceneBackdrop({ kind }) {
  return (
    <svg className="landmark" viewBox="0 0 1440 460" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="landmarkGlow" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#ffe2bb" stopOpacity=".58" /><stop offset="1" stopColor="#e5ab9a" stopOpacity=".1" /></linearGradient></defs>
      {kind === "bridge" && <BridgeScene />}
      {kind === "temple" && <TempleScene />}
      {kind === "city" && <CityScene />}
    </svg>
  );
}

function selectedKind(place, water, mountain, temple) {
  if (place[0] === "กรุงเทพมหานคร") return "bridge";
  if (water) return "water";
  if (mountain) return "mountain";
  if (temple) return "temple";
  if (["ภาคกลาง", "ภาคตะวันออก"].includes(place[1])) return "city";
  return "mountain";
}

function getSceneKind(place) {
  const landmark = place[2];
  const water = /เกาะ|ทะเล|หาด|อ่าว|น้ำตก|เขื่อน|บึง|กว๊าน|ตลาดน้ำ|คลอง/.test(landmark);
  const mountain = /ภู|ดอย|ผา|เขา|ป่า|น้ำตก|ถ้ำ/.test(landmark);
  const temple = /วัด|พระธาตุ|มหาธาตุ|มัสยิด|พระปรางค์|ปราสาท|เจดีย์/.test(landmark);
  return selectedKind(place, water, mountain, temple);
}

function BridgeScene() {
  return (
    <g><path d="M0 336 Q220 322 420 336 M420 336 Q720 74 1000 336 M1000 336 Q1190 321 1440 336" fill="none" stroke="#ded8ca" strokeOpacity=".49" strokeWidth="1.4" /><path d="M420 336V75 M1000 336V75" fill="none" stroke="url(#landmarkGlow)" strokeWidth="3" /><path d="M0 352H1440" stroke="#e1d5bd" strokeOpacity=".4" /></g>
  );
}

function TempleScene() { return <g fill="none" stroke="#ddd4c3" strokeOpacity=".42"><path d="M515 347V257l205-105 205 105v90M575 347V265l145-67 145 67v82M674 347V280l46-31 46 31v67" /><path d="M720 151l-31 18h62zM720 121l-12 30h24z" fill="#d8c9a8" fillOpacity=".52" /><path d="M480 347h480M550 290h340" strokeWidth="2" /><path d="M495 263l225-116 225 116" strokeWidth="1" /></g>; }
function CityScene() { return <g fill="#0d141d" stroke="#c7c9c5" strokeOpacity=".28"><path d="M130 347v-82h73v82m26 0V218h112v129m30 0V278h96v69m34 0V194h95v153m22 0V242h132v105m20 0V213h83v134m30 0v-91h115v91m26 0V241h80v106" /><path d="M255 238v-9m30 9v-9m118 52v-10m38 10v-10m90-65v-9m38 9v-9m158 53v-9m42 9v-9m126 42v-9m42 9v-9" fill="none" /></g>; }
