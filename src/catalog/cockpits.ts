import type { CockpitStyle } from '../schemas/project';

export const cockpitStyleLabels: Record<CockpitStyle, string> = {
  conventional: 'Conventional enclosed cabin',
  bubble: 'Bubble canopy / fighter',
  open: 'Open cockpit / biplane',
};

// Generic cockpit proportions shared by new templates and the Add menu.
export function cockpitDefaults(
  body: {
    length: number;
    width: number;
    height: number;
  },
  style: CockpitStyle = 'conventional',
) {
  const height = Math.max(
    0.1,
    Math.min(1.2, (style === 'conventional' ? 0.3 : 0.42) * body.height),
  );
  return {
    position: {
      x: -0.28 * body.length,
      y: 0,
      z: 0.5 * body.height - (style === 'conventional' ? 0.25 * height : 0),
    },
    parameters: {
      length: Math.max(0.3, Math.min(5, 0.16 * body.length)),
      width: Math.max(
        0.2,
        Math.min(3, (style === 'conventional' ? 0.9 : 0.65) * body.width),
      ),
      height,
    },
  };
}
