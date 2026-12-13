import type { Mesh, Vec3 } from './aircraft';

// A shallow open well and coaming follow the same stations as the point editor.
// Only the forward fifth is glazed; the remaining inset stays open above.
export function openCockpitGeometry(outline: Vec3[]) {
  const vertices: Vec3[] = [];
  const faces: number[][] = [];
  const faceColors: NonNullable<Mesh['faceColors']> = {};
  for (const [x, width, height] of outline) {
    vertices.push(
      [x, -width, -height],
      [x, -width, height],
      [x, -width * 0.8, height * 0.75],
      [x, width * 0.8, height * 0.75],
      [x, width, height],
      [x, width, -height],
    );
  }
  const windshieldEnd =
    outline[0][0] + (outline.at(-1)![0] - outline[0][0]) * 0.2;
  for (let ring = 0; ring < outline.length - 1; ring++) {
    for (let i = 0; i < 6; i++) {
      const next = (i + 1) % 6;
      if (
        i === 2 &&
        (outline[ring][0] + outline[ring + 1][0]) / 2 > windshieldEnd
      )
        faceColors[faces.length] = '#15212b';
      faces.push([
        ring * 6 + i,
        ring * 6 + next,
        (ring + 1) * 6 + next,
        (ring + 1) * 6 + i,
      ]);
    }
  }
  faces.push(
    [0, 1, 2, 3, 4, 5],
    Array.from({ length: 6 }, (_, i) => (outline.length - 1) * 6 + i),
  );
  return { vertices, faces, faceColors };
}
