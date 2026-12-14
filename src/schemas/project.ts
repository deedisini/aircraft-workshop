import { z } from 'zod';

export interface ParameterSpec {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  default: number;
}

export const parameterSpecs = {
  cockpit: [
    {
      key: 'length',
      label: 'Length',
      min: 0.3,
      max: 12,
      step: 0.05,
      default: 2,
    },
    {
      key: 'width',
      label: 'Width',
      min: 0.2,
      max: 8,
      step: 0.05,
      default: 1.2,
    },
    {
      key: 'height',
      label: 'Height',
      min: 0.1,
      max: 5,
      step: 0.05,
      default: 0.8,
    },
  ],
  fuselage: [
    {
      key: 'length',
      label: 'Length',
      min: 1,
      max: 120,
      step: 0.1,
      default: 18,
    },
    {
      key: 'width',
      label: 'Width',
      min: 0.2,
      max: 25,
      step: 0.1,
      default: 2.6,
    },
    {
      key: 'height',
      label: 'Height',
      min: 0.2,
      max: 25,
      step: 0.1,
      default: 2.8,
    },
  ],
  wing: [
    { key: 'span', label: 'Span', min: 1, max: 120, step: 0.1, default: 22 },
    {
      key: 'rootChord',
      label: 'Root chord',
      min: 0.2,
      max: 40,
      step: 0.1,
      default: 3.8,
    },
    {
      key: 'tipChord',
      label: 'Tip chord',
      min: 0.1,
      max: 30,
      step: 0.1,
      default: 1.5,
    },
    {
      key: 'sweep',
      label: 'Tip sweep offset',
      min: -20,
      max: 40,
      step: 0.1,
      default: 2.2,
    },
    {
      key: 'rise',
      label: 'Tip rise',
      min: -10,
      max: 15,
      step: 0.1,
      default: 0.6,
    },
    {
      key: 'thickness',
      label: 'Thickness',
      min: 0.05,
      max: 3,
      step: 0.05,
      default: 0.25,
    },
  ],
  fin: [
    {
      key: 'height',
      label: 'Height',
      min: 0.2,
      max: 20,
      step: 0.1,
      default: 3.4,
    },
    {
      key: 'rootChord',
      label: 'Root chord',
      min: 0.2,
      max: 30,
      step: 0.1,
      default: 3.4,
    },
    {
      key: 'tipChord',
      label: 'Tip chord',
      min: 0.1,
      max: 20,
      step: 0.1,
      default: 1.5,
    },
    {
      key: 'sweep',
      label: 'Tip sweep offset',
      min: -10,
      max: 20,
      step: 0.1,
      default: 1.4,
    },
    {
      key: 'thickness',
      label: 'Thickness',
      min: 0.05,
      max: 3,
      step: 0.05,
      default: 0.2,
    },
  ],
} satisfies Record<string, ParameterSpec[]>;

export type ComponentKind = keyof typeof parameterSpecs;
export const cockpitStyles = [
  'conventional',
  'bubble',
  'open',
  'flight-deck',
  'flight-deck-roof',
  'open-recess',
] as const;
export type CockpitStyle = (typeof cockpitStyles)[number];
const numberFor = (kind: ComponentKind, key: string) => {
  const spec = parameterSpecs[kind].find((item) => item.key === key);
  if (!spec) throw new Error(`Unknown parameter ${kind}.${key}`);
  return z.number().min(spec.min).max(spec.max);
};
export const maxPoints = { fuselage: 32, cockpit: 32, wing: 128, fin: 128 };
const weight = z.number().min(-4).max(4);
const radius = z.number().min(0).max(3);
function nodes(coords: z.ZodType<[number, number, number]>) {
  return z.array(
    z.strictObject({
      point: coords,
      incoming: coords.optional(),
      outgoing: coords.optional(),
    }),
  );
}
const surfaceOutline = nodes(
  z.tuple([z.number().min(0).max(1.5), weight, weight]),
)
  .min(3)
  .max(maxPoints.wing);
const bodyNode = z.strictObject({
  point: z.tuple([z.number().min(-0.5).max(0.5), radius, radius]),
  incoming: z.tuple([z.number().min(-0.5).max(0.5), radius, radius]).optional(),
  outgoing: z.tuple([z.number().min(-0.5).max(0.5), radius, radius]).optional(),
  // Optional lower-side radius keeps existing symmetric outlines valid while
  // allowing a fuselage section's upper and lower edges to move independently.
  lower: radius.optional(),
});
const bodyOutline = z
  .array(bodyNode)
  .min(2)
  .max(maxPoints.fuselage)
  .refine(
    (outline) =>
      outline[0]?.point[0] === -0.5 &&
      outline.at(-1)?.point[0] === 0.5 &&
      outline.every(({ point: [x], incoming, outgoing }, i) => {
        const prev = outline[i - 1]?.point[0];
        const next = outline[i + 1]?.point[0];
        return (
          (!i || prev < x) &&
          (!incoming || (prev <= incoming[0] && incoming[0] <= x)) &&
          (!outgoing || (x <= outgoing[0] && outgoing[0] <= next))
        );
      }),
    'Keep fuselage stations and handles between their neighbors.',
  );
export type OutlineNode = z.infer<typeof bodyNode>;
const common = {
  id: z.uuid(),
  name: z.string().trim().min(1).max(80),
  parentId: z.uuid().nullable(),
  visible: z.boolean(),
  locked: z.boolean(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  position: z.strictObject({
    x: z.number().min(-200).max(200),
    y: z.number().min(-200).max(200),
    z: z.number().min(-200).max(200),
  }),
};
export const componentSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    ...common,
    kind: z.literal('cockpit'),
    style: z.enum(cockpitStyles),
    outline: bodyOutline.optional(),
    parameters: z.strictObject({
      length: numberFor('cockpit', 'length'),
      width: numberFor('cockpit', 'width'),
      height: numberFor('cockpit', 'height'),
    }),
  }),
  z.strictObject({
    ...common,
    kind: z.literal('fuselage'),
    outline: bodyOutline.optional(),
    parameters: z.strictObject({
      length: numberFor('fuselage', 'length'),
      width: numberFor('fuselage', 'width'),
      height: numberFor('fuselage', 'height'),
    }),
  }),
  z.strictObject({
    ...common,
    kind: z.literal('wing'),
    outline: surfaceOutline.optional(),
    parameters: z.strictObject({
      span: numberFor('wing', 'span'),
      rootChord: numberFor('wing', 'rootChord'),
      tipChord: numberFor('wing', 'tipChord'),
      sweep: numberFor('wing', 'sweep'),
      rise: numberFor('wing', 'rise'),
      thickness: numberFor('wing', 'thickness'),
    }),
  }),
  z.strictObject({
    ...common,
    kind: z.literal('fin'),
    outline: surfaceOutline.optional(),
    parameters: z.strictObject({
      height: numberFor('fin', 'height'),
      rootChord: numberFor('fin', 'rootChord'),
      tipChord: numberFor('fin', 'tipChord'),
      sweep: numberFor('fin', 'sweep'),
      thickness: numberFor('fin', 'thickness'),
    }),
  }),
]);
export const projectSchema = z
  .strictObject({
    schemaVersion: z.literal(4),
    id: z.uuid(),
    name: z.string().trim().min(1).max(100),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
    components: z.array(componentSchema).max(256),
  })
  .superRefine((project, ctx) => {
    const components = new Map(
      project.components.map((component) => [component.id, component]),
    );
    if (components.size !== project.components.length)
      ctx.addIssue({
        code: 'custom',
        message: 'Component IDs must be unique.',
      });
    for (const component of project.components) {
      const visited = new Set<string>([component.id]);
      let parentId = component.parentId;
      while (parentId) {
        if (visited.has(parentId)) {
          ctx.addIssue({
            code: 'custom',
            message: 'Component hierarchy contains a cycle.',
          });
          break;
        }
        visited.add(parentId);
        if (visited.size > 16) {
          ctx.addIssue({
            code: 'custom',
            message: 'Component hierarchy exceeds 16 levels.',
          });
          break;
        }
        const parent = components.get(parentId);
        if (!parent) {
          ctx.addIssue({
            code: 'custom',
            message: 'A component parent is missing.',
          });
          break;
        }
        parentId = parent.parentId;
      }
    }
  });

export type AircraftComponent = z.infer<typeof componentSchema>;
export type AircraftProject = z.infer<typeof projectSchema>;
export type Position = AircraftComponent['position'];

export function isBody(
  c: AircraftComponent,
): c is Extract<AircraftComponent, { kind: 'fuselage' | 'cockpit' }> {
  return c.kind === 'fuselage' || c.kind === 'cockpit';
}

export type SurfaceCockpit = Extract<AircraftComponent, { kind: 'cockpit' }> & {
  style: 'flight-deck' | 'flight-deck-roof' | 'open-recess';
};

export function isSurfaceCockpit(
  component: AircraftComponent,
): component is SurfaceCockpit {
  return (
    component.kind === 'cockpit' &&
    (component.style === 'flight-deck' ||
      component.style === 'flight-deck-roof' ||
      component.style === 'open-recess')
  );
}

export function parseProject(value: unknown): AircraftProject {
  if (typeof value === 'object' && value !== null && 'schemaVersion' in value) {
    if (
      (value.schemaVersion === 1 || value.schemaVersion === 2) &&
      'components' in value &&
      Array.isArray(value.components) &&
      value.components.some(
        (item) => item && typeof item === 'object' && item.kind === 'cockpit',
      )
    )
      throw new Error('Invalid project: cockpits require schema 4.');
    if (value.schemaVersion === 1) {
      if (
        'components' in value &&
        Array.isArray(value.components) &&
        value.components.some(
          (item) => item && typeof item === 'object' && 'outline' in item,
        )
      )
        throw new Error('Invalid project: schema 1 cannot contain outlines.');
      value = { ...value, schemaVersion: 4 };
    } else if (value.schemaVersion === 2) {
      value = { ...value, schemaVersion: 4 };
    } else if (value.schemaVersion === 3) {
      if ('components' in value && Array.isArray(value.components)) {
        value = {
          ...value,
          schemaVersion: 4,
          components: value.components.map((item: unknown) => {
            if (
              item &&
              typeof item === 'object' &&
              'kind' in item &&
              item.kind === 'cockpit'
            ) {
              if ('style' in item)
                throw new Error(
                  'Invalid project: cockpit styles require schema 4.',
                );
              return { ...item, style: 'bubble' };
            }
            return item;
          }),
        };
      }
    } else if (value.schemaVersion !== 4) {
      throw new Error(
        'Unsupported project schema. This release reads versions 1, 2, 3 and 4.',
      );
    }
  }
  const result = projectSchema.safeParse(value);
  if (!result.success)
    throw new Error(`Invalid project: ${result.error.issues[0].message}`);
  return result.data;
}

export function createComponent(
  kind: ComponentKind,
  parentId: string | null = null,
): AircraftComponent {
  return componentSchema.parse({
    id: crypto.randomUUID(),
    kind,
    ...(kind === 'cockpit' ? { style: 'conventional' } : {}),
    name:
      kind === 'wing'
        ? 'Wing pair'
        : kind === 'fin'
          ? 'Vertical fin'
          : kind === 'cockpit'
            ? 'Cockpit'
            : 'Fuselage',
    parentId,
    visible: true,
    locked: false,
    color: kind === 'cockpit' ? '#537f9b' : '#a7bdd2',
    position: { x: 0, y: 0, z: 0 },
    parameters: Object.fromEntries(
      parameterSpecs[kind].map((spec) => [spec.key, spec.default]),
    ),
  });
}

export function cloneProject(project: AircraftProject): AircraftProject {
  const ids = new Map(
    project.components.map((component) => [component.id, crypto.randomUUID()]),
  );
  const now = new Date().toISOString();
  return parseProject({
    ...project,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    components: project.components.map((component) => ({
      ...component,
      id: ids.get(component.id),
      parentId: component.parentId ? ids.get(component.parentId) : null,
    })),
  });
}
