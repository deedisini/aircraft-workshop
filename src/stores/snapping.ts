import { create } from 'zustand';
import type { SnapMode, SnapOptions } from '../geometry/snapping';

export const snapLabels: Record<SnapMode, string> = {
  grid: 'Metric grid',
  datum: 'Local axes',
  align: 'Align points',
  square: 'Right angles',
  anchors: 'Part anchors',
  edges: 'Part edges',
};
export const useSnapping = create<SnapOptions>(() => ({
  enabled: true,
  spacing: 0.1,
  grid: true,
  datum: true,
  align: true,
  square: false,
  anchors: false,
  edges: false,
}));
export function toggleSnaps() {
  useSnapping.setState((state) => ({ enabled: !state.enabled }));
}
