/**
 * The truck heads of the showroom, one per make. The files come from tools/models/head.py, which puts every head
 * in the same place: nose to +x, front axle at x 6.7, rear axle near x 3.16. The wheels come with the first file.
 *
 * `credit`: the maker of the model on Sketchfab. The licence, CC BY 4.0, asks to name him.
 * `plate`: the front plate. `cover`: a dark sheet under it, over what the model has there.
 * `lamp`: one headlight, for the glow. `emblem` and `name`: middle of the two company signs on the side of the cab,
 * `size` is their width in metres. `low`: how far the tank and batteries sit below those of the MAN.
 */
export const HEADS = {
  man: {
    file: 'truck-model.js',
    credit: {
      title: 'MAN TGX 2010 V8',
      by: 'DevPoly3D',
      id: 'man-tgx-2010-v8-high-detail-semi-truck-34ce748d9a4b4de7b035cfe5cb97f5d1',
    },
    plate: { x: 8.152, y: 0.498, z: 0.013, facing: 1 },
    cover: [0.162, 0.645],
    lamp: [8.06, 1.09, 1.06],
    emblem: { x: 6.4, y: 1.92, size: 0.84 },
    name: { x: 7.385, y: 1.945, size: 0.93 },
  },
  mercedes: {
    file: 'truck-mercedes.js',
    credit: {
      title: 'Mercedes Actros 2018',
      by: 'Hoshang_azad',
      id: 'mercedes-actros-2018-01b8076fd38d4a2e9ba6a375918568c6',
    },
    plate: { x: 8.202, y: 0.49, z: 0, facing: 1 },
    low: 0.18,
    lamp: [8.0, 0.92, 0.98],
    emblem: { x: 6.22, y: 2.05, size: 0.66 },
    name: { x: 7.32, y: 1.93, size: 0.8 },
  },
  volvo: {
    file: 'truck-volvo.js',
    credit: {
      title: 'VOLVO FH 16',
      by: 'gelber',
      id: 'volvo-fh-16-a7c5155c857949548a9687a617702c23',
    },
    plate: { x: 8.152, y: 0.4, z: 0, facing: 1 },
    low: 0.18,
    lamp: [8.0, 0.95, 1.05],
    emblem: { x: 6.31, y: 1.82, size: 0.66 },
    name: { x: 7.425, y: 1.785, size: 0.73 },
  },
};
