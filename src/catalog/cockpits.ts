import type { CockpitStyle } from '../schemas/project';

export const cockpitStyleLabels: Record<CockpitStyle, string> = {
  conventional: 'Conventional enclosed cabin',
  bubble: 'Bubble canopy / fighter',
  open: 'Open cockpit (legacy)',
  'flight-deck': 'Integrated flight deck',
  'flight-deck-roof': 'Integrated flight deck / roof wrap',
  'open-recess': 'Open cockpit / biplane',
};

export function cockpitDefaults(
  body: {
    length: number;
    width: number;
    height: number;
  },
  style: CockpitStyle = 'conventional',
) {
  const integrated = style === 'flight-deck' || style === 'flight-deck-roof';

  const broad = style === 'conventional' || integrated;

  const height = Math.max(
    0.1,
    Math.min(1.2, (broad ? 0.3 : 0.42) * body.height),
  );

  return {
    position: {
      x: (integrated ? -0.38 : -0.28) * body.length,
      y: 0,
      z: 0.5 * body.height - (style === 'conventional' ? 0.25 * height : 0),
    },

    parameters: {
      length: Math.max(0.3, Math.min(5, 0.16 * body.length)),

      width: Math.max(0.2, Math.min(3, (broad ? 0.9 : 0.65) * body.width)),

      height,
    },
  };
}
