import { Canvas, Path } from '@shopify/react-native-skia';

import { TRACES, TraceName } from './traces';

const SCALE = 0.7;
const STROKE = 5;

/** One of the small figures the student traces in the air while singing a group of notes. */
export function TraceFigure({ name }: { name: TraceName }) {
  const { path, width, height } = TRACES[name];
  return (
    <Canvas style={{ width: (width + 2 * STROKE) * SCALE, height: (height + 2 * STROKE) * SCALE }}>
      <Path
        path={path}
        transform={[{ scale: SCALE }, { translateX: STROKE }, { translateY: STROKE }]}
        style="stroke"
        strokeWidth={STROKE}
        strokeCap="round"
        strokeJoin="round"
        color="#111827"
      />
    </Canvas>
  );
}
