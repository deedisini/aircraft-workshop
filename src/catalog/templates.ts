import { cockpitDefaults } from './cockpits';
import {
  createComponent,
  parseProject,
  type AircraftProject,
  type ComponentKind,
  type OutlineNode,
  type CockpitStyle,
} from '../schemas/project';

interface TemplateComponent {
  kind: ComponentKind;
  name: string;
  position: { x: number; y: number; z: number };
  parameters: Record<string, number>;
  outline?: OutlineNode[];
}
interface AircraftTemplate {
  id: string;
  name: string;
  description: string;
  designation: string;
  components: TemplateComponent[];
  cockpitStyle?: CockpitStyle;
}

export const templates: AircraftTemplate[] = [
  {
    id: 'commuter',
    name: 'Regional turboprop airliner',
    designation: 'AW-18',
    description: 'A straight-wing regional airframe with a conventional tail.',
    components: [
      {
        kind: 'fuselage',
        name: 'Fuselage',
        position: { x: 0, y: 0, z: 0 },
        parameters: { length: 18, width: 2.6, height: 2.8 },
      },
      {
        kind: 'wing',
        name: 'Main wing',
        position: { x: -1.2, y: 0, z: 0.25 },
        parameters: {
          span: 22,
          rootChord: 3.8,
          tipChord: 1.5,
          sweep: 2.2,
          rise: 0.6,
          thickness: 0.25,
        },
      },
      {
        kind: 'wing',
        name: 'Horizontal tail',
        position: { x: 6.5, y: 0, z: 0.5 },
        parameters: {
          span: 8,
          rootChord: 2.2,
          tipChord: 1,
          sweep: 1.2,
          rise: 0.2,
          thickness: 0.15,
        },
      },
      {
        kind: 'fin',
        name: 'Vertical tail',
        position: { x: 6, y: 0, z: 0.8 },
        parameters: {
          height: 3.4,
          rootChord: 3.4,
          tipChord: 1.5,
          sweep: 1.4,
          thickness: 0.2,
        },
      },
    ],
  },
  {
    id: 'trainer',
    name: 'Light sport aircraft',
    designation: 'AW-08',
    description: 'A compact general-aviation concept with broad, level wings.',
    components: [
      {
        kind: 'fuselage',
        name: 'Fuselage',
        position: { x: 0, y: 0, z: 0 },
        parameters: { length: 8.5, width: 1.4, height: 1.6 },
      },
      {
        kind: 'wing',
        name: 'Main wing',
        position: { x: -0.7, y: 0, z: 0.45 },
        parameters: {
          span: 11,
          rootChord: 1.8,
          tipChord: 1.2,
          sweep: 0.2,
          rise: 0.3,
          thickness: 0.15,
        },
      },
      {
        kind: 'wing',
        name: 'Horizontal tail',
        position: { x: 3.2, y: 0, z: 0.2 },
        parameters: {
          span: 3.8,
          rootChord: 1.3,
          tipChord: 0.7,
          sweep: 0.5,
          rise: 0,
          thickness: 0.1,
        },
      },
      {
        kind: 'fin',
        name: 'Vertical tail',
        position: { x: 2.8, y: 0, z: 0.3 },
        parameters: {
          height: 1.9,
          rootChord: 1.8,
          tipChord: 0.7,
          sweep: 0.8,
          thickness: 0.12,
        },
      },
    ],
  },
  {
    id: 'high-wing',
    name: 'High-wing utility aircraft',
    designation: 'AW-09',
    description:
      'High-mounted wings with outboard taper and a compact conventional tail.',
    components: [
      {
        kind: 'fuselage',
        name: 'Fuselage',
        position: { x: 0, y: 0, z: 0 },
        parameters: { length: 8.4, width: 1.2, height: 1.5 },
        outline: [
          { point: [-0.5, 0.15, 0.25] },
          { point: [-0.4, 0.6, 0.55] },
          { point: [-0.22, 1, 1] },
          { point: [0.02, 0.95, 0.9] },
          { point: [0.3, 0.35, 0.35] },
          { point: [0.5, 0.02, 0.08] },
        ],
      },
      {
        kind: 'wing',
        name: 'Main wing',
        position: { x: -0.8, y: 0, z: 0.65 },
        parameters: {
          span: 11,
          rootChord: 1.65,
          tipChord: 1.05,
          sweep: 0.3,
          rise: 0.2,
          thickness: 0.16,
        },
        outline: [
          { point: [0, 0, 0] },
          { point: [0.5, -0.09, 0] },
          { point: [1, 0, 0] },
          { point: [1, 0, 1] },
          { point: [0.5, 0.91, 0] },
          { point: [0, 1, 0] },
        ],
      },
      {
        kind: 'wing',
        name: 'Horizontal tail',
        position: { x: 3, y: 0, z: 0.12 },
        parameters: {
          span: 3.4,
          rootChord: 1.1,
          tipChord: 0.65,
          sweep: 0.3,
          rise: 0,
          thickness: 0.1,
        },
      },
      {
        kind: 'fin',
        name: 'Vertical tail',
        position: { x: 2.7, y: 0, z: 0.2 },
        parameters: {
          height: 1.55,
          rootChord: 1.65,
          tipChord: 0.6,
          sweep: 0.8,
          thickness: 0.12,
        },
      },
    ],
  },
  {
    id: 'utility',
    name: 'Pressurized utility aircraft',
    designation: 'AW-14',
    description: 'A long cabin, tapered low wing and raised horizontal tail.',
    components: [
      {
        kind: 'fuselage',
        name: 'Fuselage',
        position: { x: 0, y: 0, z: 0 },
        parameters: { length: 14.4, width: 1.8, height: 1.9 },
        outline: [
          { point: [-0.5, 0.04, 0.04] },
          { point: [-0.4, 0.5, 0.55] },
          { point: [-0.24, 1, 1] },
          { point: [0.16, 1, 1] },
          { point: [0.35, 0.48, 0.55] },
          { point: [0.5, 0.03, 0.06] },
        ],
      },
      {
        kind: 'wing',
        name: 'Main wing',
        position: { x: -0.6, y: 0, z: -0.6 },
        parameters: {
          span: 16.3,
          rootChord: 2.3,
          tipChord: 0.8,
          sweep: 1,
          rise: 0.5,
          thickness: 0.2,
        },
      },
      {
        kind: 'fin',
        name: 'Vertical tail',
        position: { x: 5.4, y: 0, z: 0.35 },
        parameters: {
          height: 2.5,
          rootChord: 2.5,
          tipChord: 0.85,
          sweep: 1.2,
          thickness: 0.17,
        },
      },
      {
        kind: 'wing',
        name: 'Horizontal tail',
        position: { x: 5.78, y: 0, z: 2.8 },
        parameters: {
          span: 5.2,
          rootChord: 1.5,
          tipChord: 0.6,
          sweep: 0.55,
          rise: 0,
          thickness: 0.12,
        },
      },
    ],
  },
  {
    id: 'airliner',
    cockpitStyle: 'flight-deck',
    name: 'Single-aisle jet airliner',
    designation: 'AW-38',
    description:
      'A long cabin and swept low wings with a distinct trailing-edge break.',
    components: [
      {
        kind: 'fuselage',
        name: 'Fuselage',
        position: { x: 0, y: 0, z: 0 },
        parameters: { length: 38, width: 3.95, height: 4.1 },
        outline: [
          { point: [-0.5, 0.04, 0.08] },
          { point: [-0.46, 0.55, 0.6] },
          { point: [-0.36, 1, 1] },
          { point: [0.28, 1, 1] },
          { point: [0.42, 0.5, 0.55] },
          { point: [0.5, 0.03, 0.06] },
        ],
      },
      {
        kind: 'wing',
        name: 'Main wing',
        position: { x: -1.2, y: 0, z: -1.2 },
        parameters: {
          span: 35.8,
          rootChord: 7,
          tipChord: 1.4,
          sweep: 8.5,
          rise: 1.4,
          thickness: 0.4,
        },
        outline: [
          { point: [0, 0, 0] },
          { point: [1, 0, 0] },
          { point: [1, 0, 1] },
          { point: [0.38, 0.36, 0.38] },
          { point: [0.13, 0.87, 0.13] },
          { point: [0, 1, 0] },
        ],
      },
      {
        kind: 'wing',
        name: 'Horizontal tail',
        position: { x: 14, y: 0, z: 0.45 },
        parameters: {
          span: 12.5,
          rootChord: 4.3,
          tipChord: 1.4,
          sweep: 3.2,
          rise: 0.6,
          thickness: 0.2,
        },
      },
      {
        kind: 'fin',
        name: 'Vertical tail',
        position: { x: 13.5, y: 0, z: 1.1 },
        parameters: {
          height: 6.4,
          rootChord: 6,
          tipChord: 2.1,
          sweep: 3.1,
          thickness: 0.3,
        },
      },
    ],
  },
  {
    id: 'delta-transport',
    name: 'Supersonic delta transport',
    designation: 'AW-62',
    description:
      'A slender body with a curved delta wing and a single vertical tail.',
    components: [
      {
        kind: 'fuselage',
        name: 'Fuselage',
        position: { x: 0, y: 0, z: 0 },
        parameters: { length: 62, width: 2.9, height: 3.1 },
        outline: [
          { point: [-0.5, 0.01, 0.01] },
          { point: [-0.38, 0.55, 0.6] },
          { point: [-0.29, 1, 1] },
          { point: [0.26, 1, 1] },
          { point: [0.42, 0.45, 0.5] },
          { point: [0.5, 0.01, 0.03] },
        ],
      },
      {
        kind: 'wing',
        name: 'Delta wing',
        position: { x: 3, y: 0, z: -0.7 },
        parameters: {
          span: 25.6,
          rootChord: 24,
          tipChord: 0.6,
          sweep: 22,
          rise: 0,
          thickness: 0.3,
        },
        outline: [
          { point: [0, 0, 0], outgoing: [0.1, -0.05, 0] },
          {
            point: [0.45, -0.08, 0],
            incoming: [0.25, -0.1, 0],
            outgoing: [0.65, -0.06, 0],
          },
          { point: [1, 0, 0], incoming: [0.85, -0.03, 0] },
          { point: [1, 0, 1] },
          { point: [0, 1, 0] },
        ],
      },
      {
        kind: 'fin',
        name: 'Vertical tail',
        position: { x: 24, y: 0, z: 0.7 },
        parameters: {
          height: 6,
          rootChord: 6,
          tipChord: 2.3,
          sweep: 3,
          thickness: 0.25,
        },
      },
    ],
  },
  {
    id: 'sailplane',
    cockpitStyle: 'bubble',
    name: 'High-performance sailplane',
    designation: 'AW-10',
    description: 'A slender body, long tapered wings and a small T-tail.',
    components: [
      {
        kind: 'fuselage',
        name: 'Fuselage',
        position: { x: 0, y: 0, z: 0 },
        parameters: { length: 10, width: 0.85, height: 1 },
        outline: [
          { point: [-0.5, 0.08, 0.1] },
          { point: [-0.38, 0.8, 0.85] },
          { point: [-0.23, 1, 1] },
          { point: [-0.04, 0.55, 0.6] },
          { point: [0.18, 0.22, 0.28] },
          { point: [0.5, 0.1, 0.12] },
        ],
      },
      {
        kind: 'wing',
        name: 'Main wing',
        position: { x: -1.1, y: 0, z: 0.25 },
        parameters: {
          span: 22,
          rootChord: 1.35,
          tipChord: 0.35,
          sweep: 0.65,
          rise: 0.75,
          thickness: 0.1,
        },
        outline: [
          { point: [0, 0, 0] },
          { point: [0.6, 0, 0] },
          { point: [1, 0, 0] },
          { point: [1, 0, 1] },
          { point: [0.6, 0.4, 0.6] },
          { point: [0, 1, 0] },
        ],
      },
      {
        kind: 'fin',
        name: 'Vertical tail',
        position: { x: 4.15, y: 0, z: 0.05 },
        parameters: {
          height: 1.3,
          rootChord: 1.3,
          tipChord: 0.45,
          sweep: 0.45,
          thickness: 0.1,
        },
      },
      {
        kind: 'wing',
        name: 'Horizontal tail',
        position: { x: 4.1, y: 0, z: 1.3 },
        parameters: {
          span: 2.8,
          rootChord: 0.7,
          tipChord: 0.3,
          sweep: 0.25,
          rise: 0,
          thickness: 0.06,
        },
      },
    ],
  },
  {
    id: 'widebody',
    cockpitStyle: 'flight-deck',
    name: 'Widebody jet airliner',
    designation: 'AW-68',
    description:
      'A broad passenger airframe with long swept wings and a conventional tail.',
    components: [
      {
        kind: 'fuselage',
        name: 'Fuselage',
        position: { x: 0, y: 0, z: 0 },
        parameters: { length: 68, width: 6.2, height: 6.5 },
        outline: [
          { point: [-0.5, 0.04, 0.06] },
          { point: [-0.46, 0.65, 0.7] },
          { point: [-0.38, 1, 1] },
          { point: [0.27, 1, 1] },
          { point: [0.41, 0.55, 0.6] },
          { point: [0.5, 0.03, 0.05] },
        ],
      },
      {
        kind: 'wing',
        name: 'Main wing',
        position: { x: -4, y: 0, z: -2 },
        parameters: {
          span: 64,
          rootChord: 12,
          tipChord: 1.7,
          sweep: 17,
          rise: 3,
          thickness: 0.65,
        },
        outline: [
          { point: [0, 0, 0] },
          { point: [0.9, 0, 0] },
          { point: [1, 0, 0] },
          { point: [1, 0, 1] },
          { point: [0.38, 0.36, 0.38] },
          { point: [0.12, 0.88, 0.12] },
          { point: [0, 1, 0] },
        ],
      },
      {
        kind: 'wing',
        name: 'Horizontal tail',
        position: { x: 26, y: 0, z: 1.5 },
        parameters: {
          span: 22,
          rootChord: 7,
          tipChord: 2.4,
          sweep: 6,
          rise: 1,
          thickness: 0.35,
        },
      },
      {
        kind: 'fin',
        name: 'Vertical tail',
        position: { x: 24, y: 0, z: 2.2 },
        parameters: {
          height: 10,
          rootChord: 10,
          tipChord: 3.6,
          sweep: 5.5,
          thickness: 0.55,
        },
      },
    ],
  },
  {
    id: 'military-airlifter',
    name: 'Military airlift transport',
    designation: 'AW-44',
    description: 'A deep cargo body, high-mounted wings and a broad T-tail.',
    components: [
      {
        kind: 'fuselage',
        name: 'Fuselage',
        position: { x: 0, y: 0, z: 0 },
        parameters: { length: 44, width: 5.2, height: 5.8 },
        outline: [
          { point: [-0.5, 0.08, 0.16] },
          { point: [-0.43, 0.7, 0.75] },
          { point: [-0.32, 1, 1] },
          { point: [0.22, 1, 1] },
          { point: [0.36, 0.6, 0.7] },
          { point: [0.5, 0.05, 0.12] },
        ],
      },
      {
        kind: 'wing',
        name: 'Main wing',
        position: { x: -2, y: 0, z: 2.4 },
        parameters: {
          span: 46,
          rootChord: 8.5,
          tipChord: 2.4,
          sweep: 7,
          rise: 0.3,
          thickness: 0.55,
        },
      },
      {
        kind: 'fin',
        name: 'Vertical tail',
        position: { x: 16, y: 0, z: 1.7 },
        parameters: {
          height: 7.3,
          rootChord: 7.8,
          tipChord: 2.7,
          sweep: 3.5,
          thickness: 0.45,
        },
      },
      {
        kind: 'wing',
        name: 'Horizontal tail',
        position: { x: 17, y: 0, z: 8.9 },
        parameters: {
          span: 17,
          rootChord: 5,
          tipChord: 1.8,
          sweep: 3,
          rise: 0,
          thickness: 0.28,
        },
      },
    ],
  },
  {
    id: 'amphibious-utility',
    name: 'Amphibious utility aircraft',
    designation: 'AW-17',
    description:
      'A high-wing utility silhouette with a deep central hull and compact tail.',
    components: [
      {
        kind: 'fuselage',
        name: 'Hull fuselage',
        position: { x: 0, y: 0, z: 0 },
        parameters: { length: 12.5, width: 1.8, height: 1.75 },
        outline: [
          { point: [-0.5, 0.05, 0.1] },
          { point: [-0.4, 0.7, 0.7] },
          { point: [-0.22, 1, 1] },
          { point: [0.18, 1, 0.95] },
          { point: [0.37, 0.62, 0.72] },
          { point: [0.5, 0.05, 0.1] },
        ],
      },
      {
        kind: 'wing',
        name: 'High wing',
        position: { x: -0.8, y: 0, z: 0.85 },
        parameters: {
          span: 16.8,
          rootChord: 2.4,
          tipChord: 1.3,
          sweep: 0.6,
          rise: 0.3,
          thickness: 0.2,
        },
      },
      {
        kind: 'wing',
        name: 'Horizontal tail',
        position: { x: 4.8, y: 0, z: 0.15 },
        parameters: {
          span: 4.5,
          rootChord: 1.5,
          tipChord: 0.7,
          sweep: 0.5,
          rise: 0,
          thickness: 0.12,
        },
      },
      {
        kind: 'fin',
        name: 'Vertical tail',
        position: { x: 4.5, y: 0, z: 0.25 },
        parameters: {
          height: 2.2,
          rootChord: 2,
          tipChord: 0.8,
          sweep: 0.8,
          thickness: 0.14,
        },
      },
    ],
  },
  {
    id: 'canard-research',
    cockpitStyle: 'bubble',
    name: 'Canard research aircraft',
    designation: 'AW-X3',
    description:
      'A compact experimental layout with forward surfaces and a swept main wing.',
    components: [
      {
        kind: 'fuselage',
        name: 'Fuselage',
        position: { x: 0, y: 0, z: 0 },
        parameters: { length: 16, width: 1.6, height: 1.7 },
        outline: [
          { point: [-0.5, 0.02, 0.03] },
          { point: [-0.39, 0.65, 0.7] },
          { point: [-0.24, 1, 1] },
          { point: [0.19, 0.88, 0.82] },
          { point: [0.38, 0.55, 0.6] },
          { point: [0.5, 0.03, 0.06] },
        ],
      },
      {
        kind: 'wing',
        name: 'Main wing',
        position: { x: 0.5, y: 0, z: 0.1 },
        parameters: {
          span: 14.2,
          rootChord: 3.9,
          tipChord: 1.25,
          sweep: 3.1,
          rise: 0.35,
          thickness: 0.2,
        },
      },
      {
        kind: 'wing',
        name: 'Forward canard',
        position: { x: -5.4, y: 0, z: 0.45 },
        parameters: {
          span: 4.4,
          rootChord: 1.4,
          tipChord: 0.7,
          sweep: 0.45,
          rise: 0.05,
          thickness: 0.1,
        },
      },
      {
        kind: 'fin',
        name: 'Vertical tail',
        position: { x: 5.5, y: 0, z: 0.2 },
        parameters: {
          height: 2.3,
          rootChord: 2.4,
          tipChord: 0.8,
          sweep: 1.1,
          thickness: 0.14,
        },
      },
    ],
  },
  {
    id: 'blended-research',
    name: 'Blended-wing research aircraft',
    designation: 'AW-X8',
    description:
      'A broad center body flows into a single swept wing with no separate tail.',
    components: [
      {
        kind: 'fuselage',
        name: 'Center body',
        position: { x: 0, y: 0, z: 0 },
        parameters: { length: 24, width: 7.2, height: 3.2 },
        outline: [
          { point: [-0.5, 0.03, 0.08] },
          { point: [-0.38, 0.7, 0.72] },
          { point: [-0.2, 1, 1] },
          { point: [0.18, 1, 0.95] },
          { point: [0.38, 0.7, 0.72] },
          { point: [0.5, 0.03, 0.08] },
        ],
      },
      {
        kind: 'wing',
        name: 'Blended lifting surface',
        position: { x: -1.5, y: 0, z: -0.35 },
        parameters: {
          span: 31,
          rootChord: 11,
          tipChord: 1.5,
          sweep: 10,
          rise: 0.4,
          thickness: 0.42,
        },
        outline: [
          { point: [0, 0, 0] },
          { point: [0.28, -0.08, 0] },
          { point: [1, 0, 0] },
          { point: [1, 0, 1] },
          { point: [0.55, 0.52, 0.48] },
          { point: [0.15, 0.9, 0.12] },
          { point: [0, 1, 0] },
        ],
      },
    ],
  },
  {
    id: 'military-trainer',
    cockpitStyle: 'bubble',
    name: 'Military trainer aircraft',
    designation: 'AW-M2',
    description:
      'A two-seat training silhouette with a straight low wing and conventional tail.',
    components: [
      {
        kind: 'fuselage',
        name: 'Fuselage',
        position: { x: 0, y: 0, z: 0 },
        parameters: { length: 11.2, width: 1.35, height: 1.5 },
        outline: [
          { point: [-0.5, 0.015, 0.03] },
          { point: [-0.36, 0.55, 0.72] },
          { point: [-0.18, 0.85, 1] },
          { point: [0.12, 0.8, 0.85] },
          { point: [0.34, 0.55, 0.62] },
          { point: [0.5, 0.03, 0.08] },
        ],
      },
      {
        kind: 'wing',
        name: 'Main wing',
        position: { x: -0.7, y: 0, z: -0.15 },
        parameters: {
          span: 9.8,
          rootChord: 2.2,
          tipChord: 1.1,
          sweep: 0.8,
          rise: 0.1,
          thickness: 0.16,
        },
      },
      {
        kind: 'wing',
        name: 'Horizontal tail',
        position: { x: 3.7, y: 0, z: 0.2 },
        parameters: {
          span: 3.6,
          rootChord: 1.25,
          tipChord: 0.6,
          sweep: 0.45,
          rise: 0,
          thickness: 0.1,
        },
      },
      {
        kind: 'fin',
        name: 'Vertical tail',
        position: { x: 3.4, y: 0, z: 0.25 },
        parameters: {
          height: 1.9,
          rootChord: 2,
          tipChord: 0.75,
          sweep: 0.9,
          thickness: 0.12,
        },
      },
    ],
  },
  {
    id: 'military-liaison',
    name: 'Military liaison aircraft',
    designation: 'AW-M5',
    description:
      'A compact high-wing utility airframe with a broad cabin and simple tail.',
    components: [
      {
        kind: 'fuselage',
        name: 'Fuselage',
        position: { x: 0, y: 0, z: 0 },
        parameters: { length: 9.6, width: 1.5, height: 1.7 },
        outline: [
          { point: [-0.5, 0.04, 0.08] },
          { point: [-0.4, 0.62, 0.72] },
          { point: [-0.22, 1, 1] },
          { point: [0.14, 0.95, 0.94] },
          { point: [0.34, 0.55, 0.64] },
          { point: [0.5, 0.025, 0.07] },
        ],
      },
      {
        kind: 'wing',
        name: 'High wing',
        position: { x: -0.8, y: 0, z: 0.65 },
        parameters: {
          span: 12.4,
          rootChord: 1.95,
          tipChord: 1.05,
          sweep: 0.35,
          rise: 0.2,
          thickness: 0.17,
        },
      },
      {
        kind: 'wing',
        name: 'Horizontal tail',
        position: { x: 3.5, y: 0, z: 0.15 },
        parameters: {
          span: 3.6,
          rootChord: 1.2,
          tipChord: 0.65,
          sweep: 0.35,
          rise: 0,
          thickness: 0.1,
        },
      },
      {
        kind: 'fin',
        name: 'Vertical tail',
        position: { x: 3.2, y: 0, z: 0.25 },
        parameters: {
          height: 1.8,
          rootChord: 1.8,
          tipChord: 0.7,
          sweep: 0.75,
          thickness: 0.12,
        },
      },
    ],
  },
  {
    id: 'blank',
    name: 'Blank project',
    designation: 'NEW',
    description: 'Start an empty assembly and add your own components.',
    components: [],
  },
];

export function createProject(templateId = 'commuter'): AircraftProject {
  const template = templates.find((item) => item.id === templateId);
  if (!template) throw new Error('Unknown aircraft template.');
  const now = new Date().toISOString();
  const rootId = crypto.randomUUID();
  const project = parseProject({
    schemaVersion: 4,
    id: crypto.randomUUID(),
    name:
      template.id === 'blank'
        ? 'Untitled aircraft'
        : `${template.designation} ${template.name}`,
    createdAt: now,
    updatedAt: now,
    components: template.components.map((component, index) => ({
      ...component,
      id: index === 0 ? rootId : crypto.randomUUID(),
      parentId: index === 0 ? null : rootId,
      visible: true,
      locked: false,
      color: index === 0 ? '#bdcddc' : '#8ca9c4',
    })),
  });
  const body = project.components[0];
  if (body?.kind === 'fuselage') {
    project.components.push({
      ...createComponent('cockpit', body.id),
      kind: 'cockpit',
      style: template.cockpitStyle ?? 'conventional',
      ...cockpitDefaults(body.parameters, template.cockpitStyle),
    });
  }
  return parseProject(project);
}
