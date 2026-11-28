import { useEffect, useRef } from 'react';
import { director } from '../lib/scene';

/* The sky behind the chart: one soft gradient per chapter, cross-faded by
   the scene director as the reader moves between chapters (opacity only —
   cheap for the GPU).

   The curtain is the deep water of the dark chapters (Risk, footer). It is
   clipped, every frame, to exactly where that chapter is on screen — so it
   reads like the chapter's own ground, with the chart still drawn over it. */
const LAYERS = 8;

export default function Atmosphere() {
  const refs = useRef([]);
  const curtainRef = useRef(null);
  useEffect(() => {
    director.bindLayers(refs.current, curtainRef.current);
  }, []);
  return (
    <div className="atmos" aria-hidden="true">
      {Array.from({ length: LAYERS }, (_, i) => (
        <div
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className={`atmos__layer atmos__layer--${i}`}
        />
      ))}
      <div ref={curtainRef} className="atmos__curtain" />
    </div>
  );
}
