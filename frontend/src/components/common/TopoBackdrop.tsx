import { motion, useReducedMotion } from 'framer-motion';

/*
  TopoBackdrop — ambient linework behind the sign-in column.
  Concentric, slightly irregular rings suggest the contour lines of
  the Margalla Hills on a survey map — drawn at whisper opacity and
  drifting almost imperceptibly, so the paper side of the page feels
  like a living map sheet rather than a flat form. Pure decoration:
  hidden from assistive tech, frozen for reduced-motion users.
*/

function blobPoints(
  cx: number,
  cy: number,
  r: number,
  wobble: number,
  seed: number,
): string {
  const points: string[] = [];
  const steps = 56;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const rr =
      r *
      (1 +
        wobble * Math.sin(a * 3 + seed) +
        wobble * 0.6 * Math.sin(a * 5 + seed * 2.1));
    points.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * 0.82 * Math.sin(a)).toFixed(1)}`);
  }
  return points.join(' ');
}

function ContourCluster({
  cx,
  cy,
  base,
  seed,
  stroke,
}: {
  cx: number;
  cy: number;
  base: number;
  seed: number;
  stroke: string;
}) {
  const rings = [0.45, 0.75, 1.05, 1.38, 1.72];
  return (
    <g fill="none" stroke={stroke} strokeWidth="1.1">
      {rings.map((k, i) => (
        <polyline
          key={k}
          points={blobPoints(cx, cy, base * k, 0.05, seed + i * 1.7)}
          strokeOpacity={0.1 - i * 0.012}
        />
      ))}
    </g>
  );
}

export default function TopoBackdrop() {
  const reduceMotion = useReducedMotion();

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* soft brand wash, top corner */}
      <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-tint blur-3xl" />
      <motion.svg
        className="absolute -left-40 top-0 h-[130%] w-[150%] max-w-none"
        viewBox="0 0 600 800"
        preserveAspectRatio="xMidYMid slice"
        animate={
          reduceMotion ? undefined : { x: [0, -16, 0], y: [0, 12, 0] }
        }
        transition={{ duration: 48, repeat: Infinity, ease: 'easeInOut' }}
      >
        <ContourCluster cx={140} cy={150} base={95} seed={0.6} stroke="#183747" />
        <ContourCluster cx={520} cy={620} base={110} seed={2.4} stroke="#087e78" />
        <ContourCluster cx={470} cy={90} base={52} seed={4.1} stroke="#183747" />
      </motion.svg>
    </div>
  );
}
