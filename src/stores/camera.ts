import { create } from 'zustand';
import type { View } from '../geometry/aircraft';

export interface Camera {
  x: number;
  y: number;
  zoom: number;
  panMode: boolean;
  editPoints: boolean;
}
export const defaultCamera: Camera = {
  x: 0,
  y: 0,
  zoom: 1,
  panMode: false,
  editPoints: false,
};
interface Cameras {
  session: string;
  views: Partial<Record<View, Camera>>;
  update: (session: string, view: View, change: Partial<Camera>) => void;
}
export const useCameras = create<Cameras>((set, get) => ({
  session: '',
  views: {},
  update: (session, view, change) => {
    const state = get();
    const views = state.session === session ? state.views : {};
    const camera = { ...(views[view] ?? defaultCamera), ...change };
    set({ session, views: { ...views, [view]: camera } });
  },
}));
