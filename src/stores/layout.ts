import { create } from 'zustand';
import { z } from 'zod';

export const LAYOUT_KEY = 'aircraft-workshop.layout.v1';
const layoutSchema = z
  .record(z.string().max(80), z.number().min(0).max(100))
  .refine(
    (layout) =>
      Object.keys(layout).length <= 4 &&
      Math.abs(
        Object.values(layout).reduce((sum, value) => sum + value, 0) - 100,
      ) < 0.1,
  );
const panelIds: Record<string, string[]> = {
  'workspace-11': ['assembly', 'canvas', 'properties'],
  'workspace-10': ['assembly', 'canvas'],
  'workspace-01': ['canvas', 'properties'],
  'view-rows': ['upper', 'lower'],
  'view-upper': ['top', 'front'],
  'view-lower': ['side', 'bottom'],
};
const settingsSchema = z.strictObject({
  version: z.literal(1),
  locked: z.boolean(),
  layouts: z.record(z.string().max(80), layoutSchema).refine((layouts) =>
    Object.entries(layouts).every(([group, layout]) => {
      if (!Object.hasOwn(panelIds, group)) return false;
      const expected = panelIds[group];
      return (
        Object.keys(layout).length === expected.length &&
        expected.every((id) => Object.hasOwn(layout, id))
      );
    }),
  ),
});
type Layout = Record<string, number>;
type Settings = z.infer<typeof settingsSchema>;
const defaults: Settings = { version: 1, locked: false, layouts: {} };

export function readLayout(raw: string | null): Settings {
  return raw === null ? defaults : settingsSchema.parse(JSON.parse(raw));
}
function initial() {
  try {
    return { ...readLayout(localStorage.getItem(LAYOUT_KEY)), warning: null };
  } catch {
    return {
      ...defaults,
      warning:
        'Saved workspace layout could not be read. Default sizes are in use.',
    };
  }
}
interface LayoutState extends Settings {
  epoch: number;
  warning: string | null;
  remember: (id: string, layout: Layout) => void;
  toggleLock: () => void;
  reset: () => void;
  dismissWarning: () => void;
}
export const useLayout = create<LayoutState>()((set, get) => {
  const persist = () => {
    const { locked, layouts } = get();
    try {
      localStorage.setItem(
        LAYOUT_KEY,
        JSON.stringify({ version: 1, locked, layouts }),
      );
    } catch {
      set({
        warning:
          'Workspace sizes could not be saved. They will last for this session only.',
      });
    }
  };
  return {
    ...initial(),
    epoch: 0,
    remember: (id, layout) => {
      const valid = layoutSchema.safeParse(layout);
      if (!valid.success) {
        set({
          warning:
            'The requested layout was invalid. Previous sizes were kept.',
        });
        return;
      }
      set({ layouts: { ...get().layouts, [id]: valid.data } });
      persist();
    },
    toggleLock: () => {
      set({ locked: !get().locked });
      persist();
    },
    reset: () => {
      set({ ...defaults, epoch: get().epoch + 1, warning: null });
      persist();
    },
    dismissWarning: () => set({ warning: null }),
  };
});
