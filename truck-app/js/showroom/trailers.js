/**
 * The six trailers of the showroom, built part by part in metres: x forward, y up, z to the side.
 *
 * Every part touches the part that carries it: suspension on the beams, lamps in the tail frame, guards on posts.
 * All parts of one finish become one mesh with a colour per point, so a whole trailer takes a handful of draw calls.
 */

/** Same place for every trailer, so that the king pin sits in the fifth wheel of the head. */
const NOSE = 4.75,
  TAIL = -8.35,
  MID = (NOSE + TAIL) / 2,
  LENGTH = NOSE - TAIL,
  PIN = 3.3,
  AXLES = [-4.3, -5.6, -6.9],
  WHEEL_Z = 0.93,
  BEAM_Z = 0.5;

const INK = {
  frame: 0x343a41,
  dark: 0x1d2024,
  rubber: 0x18191b,
  steel: 0x9aa3ad,
  zinc: 0xb7bec6,
  chrome: 0xe6eaef,
  white: 0xeceef0,
  offWhite: 0xd9dcdf,
  red: 0xb5161f,
  tapeRed: 0xc3161c,
  tapeWhite: 0xf4f4f2,
  orange: 0xff7a1a,
  canvas: 0x3f4a3c,
};
const WOOD = [0x9b7448, 0x8e6a42, 0xa57d50, 0x937049];

/** Axles the camera and the taps need: middle and last axle. */
export const TRAILER_SPOTS = { trail: AXLES[1], tbrake: AXLES[2] };

/** Where the number plate goes, on the white plate of the tail frame. */
const tailPlate = (y) => ({ x: TAIL - 0.013, y, width: 0.54, height: 0.13, facing: -1 });
export const TRAILER_PLATES = { normal: tailPlate(1.31), low: tailPlate(0.79) };

/** Tyre radius: small wheels under the two low decks. */
const wheelRadius = (kind) => (kind === 'low' || kind === 'cars' ? 0.42 : 0.52);

const both = (draw) => {
  draw(1);
  draw(-1);
};

/** Collects parts by finish and joins each finish into one mesh. */
function createBatch(T, log) {
  const parts = {},
    matrix = new T.Matrix4(),
    turn = new T.Quaternion(),
    euler = new T.Euler(),
    one = new T.Vector3(1, 1, 1),
    linear = {};
  const colourOf = (c) => (linear[c] ??= new T.Color(c).convertSRGBToLinear());

  /** Add points with their normals and triangles, moved to a place. */
  function add(finish, colour, position, normal, index, at, rotation) {
    const p = (parts[finish] ??= { position: [], normal: [], color: [], index: [] }),
      first = p.position.length / 3,
      reach = log && new T.Box3(),
      c = colourOf(colour),
      v = new T.Vector3();
    turn.setFromEuler(euler.set(...(rotation || [0, 0, 0])));
    matrix.compose(new T.Vector3(...at), turn, one);
    for (let i = 0; i < position.length; i += 3) {
      v.set(position[i], position[i + 1], position[i + 2]).applyMatrix4(matrix);
      p.position.push(v.x, v.y, v.z);
      reach?.expandByPoint(v);
      v.set(normal[i], normal[i + 1], normal[i + 2]).applyQuaternion(turn);
      p.normal.push(v.x, v.y, v.z);
      p.color.push(c.r, c.g, c.b);
    }
    for (const i of index) p.index.push(first + i);
    log?.push(reach);
  }

  const addGeometry = (finish, colour, g, at, rotation) => {
    const { position, normal } = g.attributes;
    add(
      finish,
      colour,
      position.array,
      normal.array,
      g.index ? g.index.array : [...Array(position.count).keys()],
      at,
      rotation,
    );
    g.dispose();
  };

  /** Box with worked edges, so that the light catches them. 24 points, 44 triangles. */
  function box(x, y, z, w, h, d, colour, finish = 'matte', rotation) {
    const size = [w / 2, h / 2, d / 2],
      edge = Math.min(0.018, w / 4, h / 4, d / 4),
      position = [],
      normal = [],
      index = [],
      id = (corner, axis) => corner * 3 + axis,
      sign = (corner, axis) => ((corner >> axis) & 1 ? 1 : -1);
    for (let corner = 0; corner < 8; corner++)
      for (let axis = 0; axis < 3; axis++)
        for (let k = 0; k < 3; k++) {
          position.push(sign(corner, k) * (size[k] - (k === axis ? 0 : edge)));
          normal.push(k === axis ? sign(corner, k) : 0);
        }
    /** Triangle that faces outwards. */
    const triangle = (a, b, c) => {
      const P = (i) => new T.Vector3(position[i * 3], position[i * 3 + 1], position[i * 3 + 2]),
        out = P(b)
          .sub(P(a))
          .cross(P(c).sub(P(a))),
        way = [a, b, c].reduce(
          (s, i) => s + out.x * normal[i * 3] + out.y * normal[i * 3 + 1] + out.z * normal[i * 3 + 2],
          0,
        );
      index.push(a, ...(way > 0 ? [b, c] : [c, b]));
    };
    const quad = (a, b, c, e) => {
      triangle(a, b, c);
      triangle(a, c, e);
    };
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis + 1) % 3,
        v = (axis + 2) % 3;
      for (const s of [0, 1]) {
        const at = (a, b) => (s << axis) | (a << u) | (b << v);
        quad(id(at(0, 0), axis), id(at(1, 0), axis), id(at(1, 1), axis), id(at(0, 1), axis));
        for (const t of [0, 1])
          quad(id(at(t, 0), axis), id(at(t, 1), axis), id(at(t, 1), u), id(at(t, 0), u)); // edge between two faces
      }
    }
    for (let corner = 0; corner < 8; corner++) triangle(id(corner, 0), id(corner, 1), id(corner, 2));
    add(finish, colour, position, normal, index, [x, y, z], rotation);
  }

  /** Cylinder along one axis. */
  const rod = (x, y, z, r, length, axis, colour, finish = 'matte', sides = 14, r2 = r) =>
    addGeometry(
      finish,
      colour,
      new T.CylinderGeometry(r, r2, length, sides),
      [x, y, z],
      axis === 'z' ? [Math.PI / 2, 0, 0] : axis === 'x' ? [0, 0, -Math.PI / 2] : undefined,
    );

  /** Round bar between two points, for braces and rails. */
  function bar(from, to, r, colour, finish = 'matte', sides = 8) {
    const a = new T.Vector3(...from),
      b = new T.Vector3(...to),
      g = new T.CylinderGeometry(r, r, a.distanceTo(b), sides);
    turn.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    g.applyMatrix4(matrix.makeRotationFromQuaternion(turn));
    addGeometry(finish, colour, g, a.add(b).multiplyScalar(0.5).toArray());
  }

  /** Plate whose top runs between two points seen from the side. */
  const plate = ([x1, y1], [x2, y2], z, width, thick, colour, finish) =>
    box(
      (x1 + x2) / 2,
      (y1 + y2) / 2 - thick / 2,
      z,
      Math.hypot(x2 - x1, y2 - y1),
      thick,
      width,
      colour,
      finish,
      [0, 0, Math.atan2(y2 - y1, x2 - x1)],
    );

  /** Side outline cut from a sheet. */
  function sheet(points, z, thick, colour, finish) {
    const shape = new T.Shape(points.map((p) => new T.Vector2(...p)));
    addGeometry(
      finish || 'matte',
      colour,
      new T.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }),
      [0, 0, z - thick / 2],
    );
  }

  /** Meshes of all finishes. */
  function meshes(materials) {
    return Object.entries(parts).map(([finish, p]) => {
      const g = new T.BufferGeometry();
      for (const k of ['position', 'normal', 'color'])
        g.setAttribute(k, new T.Float32BufferAttribute(p[k], 3));
      g.setIndex(p.index);
      const mesh = new T.Mesh(g, materials[finish]);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.keep = 1;
      return mesh;
    });
  }
  return { box, rod, bar, plate, sheet, addGeometry, meshes };
}

/**
 * Build a trailer.
 * kit: { T, real, texture(w, h, draw), mark(ctx, x, y, size), logo: { ratio of mark(), aspect of its texture, texture() } }
 * kit.log: optional list that receives the space each part takes; the tests use it to find loose parts.
 * Returns the group, its wheels, the lamps to brighten and the point where the air hoses plug in.
 */
export function buildTrailer(kit, { kind, paint, alone }) {
  const { T, real } = kit,
    batch = createBatch(T, kit.log),
    { box, rod, bar, plate, sheet } = batch,
    R = wheelRadius(kind),
    isLow = R < 0.5,
    colour = new T.Color(paint).getHex(),
    group = new T.Group(),
    wheels = [];
  /** Underside of the main beams over the axles, and where the floor lies on them. */
  const beamBottom = isLow ? 0.64 : 1.02,
    beamTop = isLow ? 0.9 : 1.44;

  // ——— Parts that every trailer has ———

  /** Two welded beams from nose to tail, cross members, king pin and its plate. */
  function chassis() {
    const back = TAIL + 0.1,
      front = NOSE - 0.05,
      neck = isLow ? 1.35 : 1.1, // where the full depth starts
      under = [
        [front, 1.24],
        [isLow ? 2.15 : 1.75, 1.24],
        [neck, beamBottom],
        [back, beamBottom],
      ],
      over = isLow
        ? [
            [back, beamTop],
            [0.95, beamTop],
            [1.72, 1.44],
            [front, 1.44],
          ]
        : [
            [back, beamTop],
            [front, beamTop],
          ];
    both((s) => {
      sheet([...under, ...over], s * BEAM_Z, 0.02, INK.frame);
      for (const line of [under, over])
        for (let i = 1; i < line.length; i++)
          plate(
            line[i][0] < line[i - 1][0] ? line[i] : line[i - 1],
            line[i][0] < line[i - 1][0] ? line[i - 1] : line[i],
            s * BEAM_Z,
            0.15,
            0.024,
            INK.frame,
          );
    });
    for (let x = TAIL + 0.45; x < NOSE - 0.1; x += 0.62) {
      const y = !isLow || x > 1.75 ? 1.4 : x < 0.9 ? 0.86 : 0;
      if (y) box(x, y, 0, 0.05, 0.08, 2.32, INK.frame);
    }
    box(NOSE - 0.08, 1.34, 0, 0.1, 0.18, 2.32, INK.frame);
    box(3.5, 1.22, 0, 1.9, 0.04, 1.06, INK.steel, 'metal');
    rod(PIN, 1.13, 0, 0.045, 0.16, 'y', INK.chrome, 'metal');
  }

  /** Axle on air suspension: hanger, trailing arm, air bag, brake drum and chamber. */
  function axle(x) {
    const pivot = isLow ? 0.5 : 0.66,
      hang = x + 0.52;
    rod(x, R, 0, 0.065, 1.75, 'z', INK.frame);
    both((s) => {
      const z = s * BEAM_Z;
      box(hang, (beamBottom + pivot) / 2 - 0.03, z, 0.14, beamBottom - pivot + 0.1, 0.12, INK.frame);
      plate([x - 0.44, R + 0.11], [hang + 0.05, pivot + 0.02], z, 0.09, 0.07, INK.dark);
      box(x, R + 0.03, z, 0.18, 0.16, 0.14, INK.dark);
      rod(x - 0.36, (R + 0.09 + beamBottom) / 2, z, 0.125, beamBottom - R - 0.09, 'y', INK.rubber);
      rod(x, R, s * 0.64, R * 0.42, 0.14, 'z', INK.dark, 'matte', 20);
      rod(x + 0.16, R + 0.1, s * 0.32, 0.075, 0.16, 'x', INK.dark);
      bar([x + 0.14, R + 0.04, s * 0.42], [x + 0.32, beamBottom + 0.02, s * 0.44], 0.026, INK.zinc, 'metal');
      wheels.push({ x, y: R, z: s * WHEEL_Z, R, side: s });
    });
  }

  /** Curved cover over a wheel, on a bracket from the beam. */
  function fender(x) {
    const shape = new T.Shape(),
      r = R + 0.075;
    shape.absarc(0, 0, r + 0.02, 0.2, Math.PI - 0.2, false);
    shape.absarc(0, 0, r, Math.PI - 0.2, 0.2, true);
    both((s) => {
      batch.addGeometry(
        'matte',
        INK.dark,
        new T.ExtrudeGeometry(shape, { depth: 0.62, bevelEnabled: false, curveSegments: 14 }),
        [x, R, s * WHEEL_Z - 0.31],
      );
      box(x, R + r + 0.04, s * 0.72, 0.06, 0.05, 0.4, INK.frame);
    });
  }

  /** Mud flaps hang from a bar that is fixed to the beams. */
  function mudFlaps() {
    const x = AXLES[2] - R - 0.2,
      y = beamBottom + 0.05,
      h = isLow ? 0.4 : 0.66;
    rod(x, y, 0, 0.028, 2.44, 'z', INK.frame);
    both((s) => {
      box(x - 0.01, y - h / 2, s * WHEEL_Z, 0.02, h, 0.6, INK.rubber);
      box(x - 0.022, y - h + 0.1, s * WHEEL_Z, 0.006, 0.07, 0.42, INK.tapeWhite);
    });
  }

  /** Tail frame with the lamps set in it, number plate, and the bumper on two posts. */
  function tail(top = 1.5) {
    const h = isLow ? 0.26 : 0.3,
      y = top - h / 2,
      low = isLow ? 0.44 : 0.52;
    box(TAIL + 0.06, y, 0, 0.12, h, 2.48, INK.frame);
    both((s) => {
      rod(TAIL - 0.005, y, s * 1.06, 0.082, 0.05, 'x', INK.tapeRed, 'red', 18);
      rod(TAIL - 0.005, y, s * 0.86, 0.082, 0.05, 'x', INK.tapeRed, 'red', 18);
      rod(TAIL - 0.005, y, s * 0.66, 0.082, 0.05, 'x', INK.orange, 'amber', 18);
      rod(TAIL - 0.01, y, s * 0.47, 0.07, 0.04, 'x', INK.tapeWhite, 'matte', 18);
      box(
        TAIL + 0.22,
        (beamBottom + low) / 2 + 0.03,
        s * 0.56,
        0.09,
        beamBottom - low + 0.1,
        0.09,
        INK.frame,
      );
      bar([TAIL + 0.22, low + 0.05, s * 0.56], [TAIL + 0.7, beamBottom + 0.02, s * BEAM_Z], 0.025, INK.frame);
    });
    box(TAIL - 0.004, y, 0, 0.012, 0.13, 0.54, INK.tapeWhite);
    box(TAIL + 0.16, low, 0, 0.1, 0.12, 2.42, INK.frame);
    for (let i = 0; i < 8; i++)
      box(TAIL + 0.108, low, -1.05 + i * 0.3, 0.008, 0.07, 0.29, i % 2 ? INK.tapeWhite : INK.tapeRed);
  }

  /** Landing gear: down on the floor when the trailer stands alone, wound up behind a head. */
  function landingGear(x = 0.55) {
    const foot = alone ? 0.03 : 0.34,
      joint = isLow ? 0.5 : 0.66,
      top = beamTop - 0.04;
    both((s) => {
      const z = s * 0.72;
      box(x, (top + joint) / 2, z, 0.14, top - joint, 0.14, INK.frame);
      box(x, (joint + 0.1 + foot) / 2, z, 0.1, joint + 0.1 - foot, 0.1, INK.steel, 'metal');
      box(x, foot, z, 0.32, 0.04, 0.3, INK.frame);
      box(x, top - 0.14, s * 0.6, 0.26, 0.24, 0.14, INK.frame);
      bar([x, joint + 0.06, z], [x - 0.75, beamBottom + 0.02, s * BEAM_Z], 0.026, INK.frame);
    });
    rod(x, joint + 0.12, 0, 0.03, 1.44, 'z', INK.frame);
    bar([x, joint + 0.2, 0.78], [x, joint + 0.2, 1.1], 0.016, INK.zinc, 'metal');
    bar([x, joint + 0.2, 1.1], [x, joint + 0.42, 1.1], 0.016, INK.zinc, 'metal');
  }

  /** Air tanks across the beams, on straps. */
  function airTanks(x = -2.75) {
    const y = beamBottom - 0.13;
    for (const at of [x, x - 0.38]) {
      rod(at, y, 0, 0.13, 1.3, 'z', INK.dark, 'matte', 18);
      both((s) => box(at, y + 0.08, s * 0.44, 0.05, 0.22, 0.05, INK.zinc, 'metal'));
    }
  }

  /** Side guard: two rails on posts that come down from the cross members. */
  function sideGuards(from = -3.0, to = 0.1) {
    both((s) => {
      for (const y of [0.52, 0.8]) box((from + to) / 2, y, s * 1.21, to - from, 0.1, 0.03, INK.zinc, 'metal');
      for (const t of [0.08, 0.5, 0.92]) {
        const x = from + (to - from) * t;
        box(x, 0.94, s * 1.17, 0.06, 0.96, 0.05, INK.frame);
        box(x, 1.39, s * 0.85, 0.06, 0.07, 0.68, INK.frame);
      }
    });
  }

  /** Red and white reflectors, flat on a side. */
  function tape(z, y, from, to, step = 0.9) {
    both((s) => {
      for (let x = from, i = 0; x < to; x += step, i++)
        box(x, y, s * z, 0.3, 0.05, 0.008, i % 2 ? INK.tapeWhite : INK.tapeRed);
    });
  }

  /** Small amber lamps along the side. */
  const sideLamps = (z, y, list) =>
    both((s) => list.forEach((x) => box(x, y, s * z, 0.09, 0.04, 0.025, INK.orange, 'amber')));

  /** Company logo on both sides. */
  function logo(x, y, z, width) {
    const map = kit.logo.texture(),
      height = width / kit.logo.aspect;
    both((s) => {
      const m = new T.Mesh(
        new T.PlaneGeometry(width, height),
        new T.MeshStandardMaterial({
          map,
          transparent: true,
          roughness: 0.45,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        }),
      );
      m.position.set(x, y, s * z);
      if (s < 0) m.rotation.y = Math.PI;
      m.userData.keep = 1;
      group.add(m);
    });
  }

  // ——— One function per type ———

  const TYPES = {
    flat() {
      const deck = 1.46;
      WOOD.concat(WOOD).forEach((c, i) =>
        box(MID, deck + 0.02, -1.05 + i * 0.3, LENGTH - 0.12, 0.06, 0.292, c),
      );
      both((s) => {
        box(MID, deck - 0.03, s * 1.235, LENGTH, 0.18, 0.06, colour, 'paint');
        box(MID, deck - 0.115, s * 1.3, LENGTH - 0.1, 0.035, 0.02, INK.zinc, 'metal');
        for (let x = TAIL + 0.3; x < NOSE; x += 0.9)
          box(x, deck - 0.045, s * 1.278, 0.12, 0.17, 0.045, colour, 'paint');
      });
      tape(1.267, deck, TAIL + 0.75, NOSE - 0.2);
      // strap winches under the rail
      for (let x = TAIL + 1.2; x < 2.4; x += 1.35) {
        box(x, 1.31, 1.2, 0.2, 0.1, 0.05, INK.frame);
        rod(x, 1.25, 1.2, 0.045, 0.17, 'x', INK.zinc, 'metal', 10);
      }
      // headboard
      box(NOSE - 0.03, 2.08, 0, 0.04, 1.16, 2.44, colour, 'paint');
      for (const z of [-1.2, -0.6, 0, 0.6, 1.2]) box(NOSE + 0.02, 2.05, z, 0.07, 1.2, 0.07, colour, 'paint');
      for (const y of [1.6, 2.13, 2.68]) box(NOSE + 0.03, y, 0, 0.08, 0.07, 2.5, colour, 'paint');
      both((s) => {
        box(-1.55, 1.08, s * 0.96, 1.05, 0.5, 0.5, INK.dark);
        box(-1.55, 1.08, s * 1.215, 0.97, 0.42, 0.012, INK.frame);
        for (const x of [-1.85, -1.25]) box(x, 1.24, s * 1.225, 0.1, 0.07, 0.02, INK.zinc, 'metal');
      });
    },

    low() {
      const top = 0.98;
      plate([1.74, 1.5], [NOSE, 1.5], 0, 2.5, 0.06, INK.steel, 'metal');
      plate([0.98, top], [1.76, 1.5], 0, 2.5, 0.06, INK.steel, 'metal');
      box((TAIL + 1) / 2, top - 0.03, 0, 1 - TAIL, 0.06, 2.56, INK.steel, 'metal');
      both((s) => {
        for (const z of [0.72, 0.98])
          box((TAIL + 1) / 2, top + 0.012, s * z, 0.8 - TAIL, 0.045, 0.22, WOOD[(z * 50) & 3]);
        box((TAIL + 1) / 2, top - 0.075, s * 1.29, 1 - TAIL, 0.17, 0.06, colour, 'paint');
        box((NOSE + 1.74) / 2, 1.43, s * 1.25, NOSE - 1.74, 0.15, 0.05, colour, 'paint');
        // lashing eyes
        for (let x = TAIL + 0.9; x < 0.7; x += 1.15)
          box(x, top + 0.02, s * 1.2, 0.09, 0.07, 0.03, INK.zinc, 'metal');
        // ramp: hinged on the tail, held by a strut
        const foot = [TAIL - 0.07, 0.92],
          tip = [TAIL - 0.34, 2.55],
          at = (t) => [foot[0] + (tip[0] - foot[0]) * t, foot[1] + (tip[1] - foot[1]) * t];
        rod(TAIL - 0.05, 0.9, s * 0.78, 0.045, 0.92, 'z', INK.zinc, 'metal');
        for (const z of [0.42, 1.14])
          box((foot[0] + tip[0]) / 2, (foot[1] + tip[1]) / 2, s * z, 0.12, 1.68, 0.05, INK.frame, 'matte', [
            0,
            0,
            Math.atan2(foot[0] - tip[0], tip[1] - foot[1]),
          ]);
        for (let i = 0; i < 9; i++) {
          const [x, y] = at(0.05 + i * 0.112);
          box(x, y, s * 0.78, 0.07, 0.05, 0.7, INK.steel, 'metal');
        }
        bar([...at(0.55), s * 1.14], [TAIL + 0.45, top, s * 1.2], 0.022, INK.zinc, 'metal');
      });
      tape(1.324, top - 0.07, TAIL + 0.4, 0.8);
      sideLamps(1.28, 1.43, [2.2, 4.3]);
    },

    cars() {
      const low = 1.0,
        high = 2.86,
        posts = [NOSE - 0.12, 1.95, -1.9, -5.1, TAIL + 0.16],
        floorAt = (x) => (x > 1.7 ? 1.42 : 0.92);
      both((s) => {
        // lower tracks, up over the neck
        const track = (a, b, y = 0) =>
          plate([a[0], a[1] + y], [b[0], b[1] + y], s * 0.82, 0.56, 0.05, INK.zinc, 'metal');
        track([TAIL, low], [1.0, low]);
        track([0.98, low], [1.76, 1.52]);
        track([1.74, 1.52], [NOSE, 1.52]);
        box((TAIL + 1) / 2, 0.9, s * 1.2, 1 - TAIL, 0.18, 0.08, colour, 'paint');
        plate([0.96, 0.99], [1.78, 1.5], s * 1.2, 0.08, 0.18, colour, 'paint');
        box((NOSE + 1.74) / 2, 1.41, s * 1.2, NOSE - 1.74, 0.18, 0.08, colour, 'paint');
        // upper deck
        box(MID, high, s * 0.82, LENGTH + 0.1, 0.05, 0.56, INK.zinc, 'metal');
        box(MID, high - 0.1, s * 1.2, LENGTH + 0.1, 0.2, 0.08, colour, 'paint');
        for (const x of posts)
          box(x, (floorAt(x) + high) / 2 - 0.05, s * 1.2, 0.13, high - floorAt(x) - 0.06, 0.09, INK.frame);
        // hand rail above
        for (let x = TAIL + 0.1; x <= NOSE; x += LENGTH / 8)
          rod(x, high + 0.27, s * 1.2, 0.016, 0.54, 'y', INK.zinc, 'metal', 6);
        for (const y of [0.3, 0.53])
          bar([TAIL + 0.1, high + y, s * 1.2], [NOSE - 0.02, high + y, s * 1.2], 0.012, INK.zinc, 'metal', 6);
        // braces and lifting cylinders, end to end between the two decks
        bar([-5.02, low, s * 1.2], [-1.98, high - 0.2, s * 1.2], 0.035, INK.frame);
        const root = [1.82, 1.5, s * 1.2],
          head = [0.35, high - 0.16, s * 1.2],
          joint = root.map((v, i) => v + (head[i] - v) * 0.55);
        bar(root, joint, 0.06, INK.dark, 'matte', 12);
        bar(joint, head, 0.038, INK.chrome, 'metal', 12);
        bar([-8.1, low, s * 1.2], [-6.9, high - 0.2, s * 1.2], 0.06, INK.dark, 'matte', 12);
        for (const [x, y] of [
          [-7.2, low],
          [-3.4, low],
          [-6.6, high + 0.03],
          [-2.4, high + 0.03],
          [1.9, high + 0.03],
        ])
          box(x, y + 0.03, s * 0.82, 0.16, 0.09, 0.44, INK.dark);
      });
      for (const x of posts) box(x, high - 0.11, 0, 0.1, 0.14, 2.4, INK.frame);
      for (let x = TAIL + 0.9; x < NOSE - 0.5; x += 1.25) box(x, high - 0.05, 0, 0.06, 0.06, 2.3, INK.frame);
      tape(1.244, 0.9, TAIL + 0.7, 0.8);
      sideLamps(1.244, high - 0.1, [-7.6, -4, -0.4, 3.4]);
    },

    tank() {
      const y0 = 2.36,
        halfW = 1.22,
        halfH = 0.95,
        back = -7.95,
        front = 4.35,
        N = 48,
        point = (angle, k) => {
          const c = Math.cos(angle),
            s = Math.sin(angle);
          return [
            Math.sign(s) * Math.abs(s) ** 0.72 * halfH * k,
            Math.sign(c) * Math.abs(c) ** 0.72 * halfW * k,
          ];
        };
      /** Skin through rings [x, scale, place in the picture]. */
      const lathe = (rings) => {
        const position = [],
          uv = [],
          index = [];
        for (const [x, k, u] of rings)
          for (let i = 0; i <= N; i++) {
            const [y, z] = point(Math.PI / 2 - (i / N) * Math.PI * 2, k);
            position.push(x, y0 + y, z);
            uv.push(u, 1 - i / N);
          }
        for (let r = 0; r < rings.length - 1; r++)
          for (let i = 0; i < N; i++) {
            const a = r * (N + 1) + i,
              b = a + N + 1;
            index.push(a, a + 1, b, b, a + 1, b + 1);
          }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
        g.setIndex(index);
        g.computeVertexNormals();
        return g;
      };
      const dome = [
          [0.4, 0.001],
          [0.385, 0.35],
          [0.34, 0.62],
          [0.25, 0.82],
          [0.13, 0.94],
          [0, 1],
        ],
        skin = new T.Mesh(
          lathe([
            ...dome.map(([d, k]) => [back - d, k, 0.004]),
            [back + 0.05, 1, 0.01],
            [front - 0.05, 1, 0.99],
            ...dome.map(([d, k]) => [front + d, k, 0.996]).reverse(),
          ]),
          real(
            new T.MeshPhysicalMaterial({
              map: kit.texture(2048, 1024, (x, w, h) => tankPicture(kit, x, w, h)),
              roughness: 0.4,
              metalness: 0.12,
              clearcoat: 1,
              clearcoatRoughness: 0.05,
            }),
            { wave: 0.03, tr: 1, deck: 1.3 },
          ),
        );
      skin.material.side = T.DoubleSide;
      skin.castShadow = skin.receiveShadow = true;
      skin.userData.keep = 1;
      group.add(skin);
      // saddles under the tank, and bands beside the logo
      for (const x of [-7.2, -4.4, -1.8, 0.9, 3.7]) box(x, 1.47, 0, 0.16, 0.16, 1.7, INK.frame);
      for (const x of [back, -4.95, 1.35, front]) {
        const g = lathe([
          [x - 0.035, 1, 0],
          [x - 0.03, 1.012, 0],
          [x + 0.03, 1.012, 0],
          [x + 0.035, 1, 0],
        ]);
        batch.addGeometry('metal', INK.zinc, g, [0, 0, 0]);
      }
      // walkway, covers and hand rails
      const from = back + 0.25,
        to = front - 0.35,
        walk = y0 + halfH + 0.05;
      box((from + to) / 2, walk, 0, to - from, 0.035, 0.8, INK.steel, 'metal');
      for (let x = from + 0.1; x < to; x += 1.05) box(x, walk - 0.04, 0, 0.05, 0.07, 0.7, INK.steel, 'metal');
      for (const x of [-6.4, -3.35, -0.25, 2.8]) {
        rod(x, walk + 0.08, 0, 0.25, 0.15, 'y', INK.steel, 'metal', 20);
        rod(x, walk + 0.17, 0, 0.21, 0.05, 'y', INK.dark, 'matte', 20);
        box(x + 0.23, walk + 0.17, 0, 0.12, 0.04, 0.05, INK.zinc, 'metal');
      }
      both((s) => {
        const n = 8;
        for (let i = 0; i <= n; i++)
          rod(
            from + 0.05 + ((to - from - 0.1) * i) / n,
            walk + 0.27,
            s * 0.39,
            0.016,
            0.54,
            'y',
            INK.zinc,
            'metal',
            6,
          );
        for (const h of [0.28, 0.53])
          bar(
            [from + 0.05, walk + h, s * 0.39],
            [to - 0.05, walk + h, s * 0.39],
            0.016,
            INK.zinc,
            'metal',
            6,
          );
        // ladder: from the tail frame, over the end of the tank, to the walkway
        const z = s * 0.24,
          x = TAIL - 0.12;
        bar([x, 0.5, z], [x, 3.12, z], 0.022, INK.zinc, 'metal');
        bar([x, 0.52, z], [TAIL + 0.14, 0.52, z], 0.022, INK.zinc, 'metal');
        bar([x, 3.12, z], [from + 0.05, walk + 0.28, z], 0.022, INK.zinc, 'metal');
        bar([from + 0.05, walk + 0.28, z], [from + 0.05, walk, z], 0.022, INK.zinc, 'metal');
        bar([x, 1.36, z], [TAIL + 0.04, 1.36, z], 0.022, INK.zinc, 'metal');
        bar([x, 2.45, z], [TAIL + 0.06, 2.45, z], 0.022, INK.zinc, 'metal');
        // hose tube and valve box, hung from the cross members
        rod(1.05, 1.24, s * 1.05, 0.09, 2.0, 'x', INK.zinc, 'metal', 16);
        for (const x1 of [0.25, 1.85]) box(x1, 1.33, s * 1.05, 0.05, 0.14, 0.2, INK.frame);
        box(-1.35, 1.0, s * 1.02, 1.5, 0.56, 0.4, INK.white, 'paint');
        for (const x1 of [-1.95, -0.75]) box(x1, 1.32, s * 1.0, 0.06, 0.14, 0.3, INK.frame);
        for (const x1 of [-1.72, -1.35, -0.98])
          box(x1, 1.0, s * 1.224, 0.33, 0.44, 0.012, INK.offWhite, 'paint');
        box(-1.35, 0.73, s * 1.21, 1.5, 0.03, 0.03, INK.zinc, 'metal');
        box(-0.42, 1.02, s * 1.222, 0.3, 0.3, 0.012, INK.orange, 'matte', [0, 0, Math.PI / 4]);
        box(-0.42, 1.18, s * 1.2, 0.05, 0.42, 0.03, INK.frame);
        // fire extinguisher in its holder
        rod(-2.45, 1.02, s * 1.12, 0.085, 0.46, 'y', INK.red, 'paint', 16);
        box(-2.45, 1.2, s * 1.08, 0.2, 0.36, 0.05, INK.frame);
      });
      for (let y = 0.72; y < 3.1; y += 0.3) rod(TAIL - 0.12, y, 0, 0.018, 0.48, 'z', INK.zinc, 'metal', 8);
      AXLES.forEach(fender);
      tape(1.215, 1.4, TAIL + 0.5, NOSE - 0.3);
      both((s) => box(MID, 1.4, s * 1.19, LENGTH - 0.1, 0.09, 0.04, INK.frame));
    },

    reefer() {
      const floor = 1.48,
        roof = 4.1,
        front = 4.3,
        mid = (TAIL + front) / 2,
        long = front - TAIL;
      box(mid, (floor + roof) / 2, 0, long - 0.04, roof - floor, 2.5, INK.white, 'paint');
      both((s) => {
        box(mid, floor + 0.06, s * 1.262, long, 0.16, 0.04, INK.zinc, 'metal');
        box(mid, roof - 0.03, s * 1.255, long, 0.12, 0.05, INK.zinc, 'metal');
        for (const x of [TAIL + 0.05, front - 0.04])
          box(x, (floor + roof) / 2, s * 1.25, 0.1, roof - floor, 0.06, INK.zinc, 'metal');
        for (let x = TAIL + 1.05; x < front - 0.4; x += 1.05)
          box(x, (floor + roof) / 2, s * 1.2515, 0.014, roof - floor - 0.26, 0.008, INK.offWhite);
        // rear doors: hinges, locking bars, keepers and handles
        const x = TAIL - 0.012;
        box(x, (floor + roof) / 2, s * 0.61, 0.03, roof - floor - 0.22, 1.17, INK.offWhite, 'paint');
        for (const z of [0.28, 0.82]) {
          rod(x - 0.04, (floor + roof) / 2, s * z, 0.02, roof - floor - 0.16, 'y', INK.zinc, 'metal', 10);
          for (const y of [floor + 0.12, 2.4, 3.2, roof - 0.12])
            box(x - 0.03, y, s * z, 0.06, 0.07, 0.11, INK.steel, 'metal');
          box(x - 0.055, 2.05, s * (z - 0.12), 0.02, 0.035, 0.3, INK.steel, 'metal');
        }
        for (const y of [1.8, 2.5, 3.2, 3.85])
          box(x - 0.015, y, s * 1.16, 0.035, 0.08, 0.17, INK.steel, 'metal');
      });
      box(TAIL + 0.02, roof - 0.04, 0, 0.1, 0.16, 2.5, INK.zinc, 'metal');
      box(TAIL + 0.02, floor + 0.04, 0, 0.1, 0.14, 2.5, INK.zinc, 'metal');
      both((s) => box(TAIL - 0.035, roof - 0.03, s * 1.05, 0.02, 0.05, 0.12, INK.tapeRed, 'red'));
      // cooling unit
      box(front + 0.24, 3.2, 0, 0.5, 1.7, 2.02, INK.white, 'paint');
      box(front + 0.2, 2.28, 0, 0.42, 0.2, 1.8, INK.dark);
      box(front + 0.488, 3.42, 0, 0.02, 1.0, 1.62, INK.dark);
      for (let i = 0; i < 9; i++)
        box(front + 0.505, 3.0 + i * 0.105, 0, 0.025, 0.035, 1.6, INK.steel, 'metal', [0, 0, 0.5]);
      both((s) => rod(front + 0.49, 2.66, s * 0.5, 0.2, 0.03, 'x', INK.dark, 'matte', 24));
      logo(-2.1, 2.86, 1.258, 6.2);
      tape(1.284, floor + 0.06, TAIL + 0.6, front - 0.3, 1.05);
      sideLamps(1.285, roof - 0.03, [-7.9, -3.9, 0, 3.8]);
      // its diesel tank
      rod(-1.45, 0.98, -0.86, 0.26, 1.1, 'x', INK.zinc, 'metal', 24);
      for (const x of [-1.8, -1.1]) {
        rod(x, 0.98, -0.86, 0.268, 0.05, 'x', INK.dark, 'matte', 24);
        box(x, 1.3, -0.86, 0.06, 0.16, 0.3, INK.frame);
      }
      box(-1.45, 1.1, 0.92, 1.1, 0.5, 0.5, INK.dark);
      AXLES.forEach(fender);
    },

    tipper() {
      const floor = 1.52,
        rim = 3.12,
        back = TAIL + 0.08,
        front = 4.0,
        mid = (back + front) / 2,
        long = front - back,
        wall = (floor + rim) / 2,
        h = rim - floor;
      box(mid, floor + 0.03, 0, long, 0.1, 2.44, INK.offWhite, 'paint');
      both((s) => box(mid, floor - 0.04, s * BEAM_Z, long - 0.2, 0.08, 0.16, INK.frame));
      both((s) => {
        box(mid, wall, s * 1.2, long, h, 0.06, INK.white, 'paint');
        for (let i = 0; i <= 12; i++) {
          const x = back + 0.08 + ((long - 0.16) * i) / 12;
          if (i > 3 && i < 9) continue; // the logo panel stands here
          box(x, wall, s * 1.255, 0.12, h - 0.06, 0.07, INK.white, 'paint');
        }
        box(back + 0.08 + ((long - 0.16) * 6) / 12, wall, s * 1.25, 5.3, h - 0.2, 0.06, INK.white, 'paint');
        box(mid, rim, s * 1.23, long + 0.04, 0.16, 0.16, colour, 'paint');
        box(mid, floor + 0.05, s * 1.25, long, 0.12, 0.08, INK.white, 'paint');
        // hinge of the body and hinge of the tail door
        box(back + 0.35, 1.45, s * BEAM_Z, 0.34, 0.16, 0.2, INK.frame);
        rod(back + 0.02, rim + 0.02, s * 1.12, 0.05, 0.26, 'z', INK.zinc, 'metal');
        box(back + 0.02, floor + 0.2, s * 1.26, 0.26, 0.05, 0.04, INK.zinc, 'metal');
      });
      logo(back + 0.08 + ((long - 0.16) * 6) / 12, wall, 1.284, 4.5);
      box(front - 0.03, wall + 0.06, 0, 0.07, h + 0.12, 2.44, INK.white, 'paint');
      for (const z of [-0.8, 0.8]) box(front + 0.03, wall, z, 0.09, h, 0.12, INK.white, 'paint');
      box(front, rim + 0.02, 0, 0.16, 0.16, 2.6, colour, 'paint');
      // tail door with its ribs
      box(back - 0.03, wall + 0.02, 0, 0.07, h - 0.02, 2.4, INK.white, 'paint');
      for (const z of [-1.12, -0.56, 0, 0.56, 1.12])
        box(back - 0.08, wall, z, 0.06, h - 0.1, 0.1, INK.white, 'paint');
      for (const y of [floor + 0.12, rim - 0.12]) box(back - 0.085, y, 0, 0.06, 0.1, 2.4, INK.white, 'paint');
      // lifting cylinder between the beams and the front wall
      box(front + 0.36, 1.36, 0, 0.36, 0.16, 1.1, INK.frame);
      for (const [y, r, l] of [
        [1.85, 0.15, 0.95],
        [2.4, 0.125, 0.4],
        [2.68, 0.1, 0.3],
      ])
        rod(
          front + 0.36,
          y,
          0,
          r,
          l,
          'y',
          r > 0.14 ? INK.dark : INK.chrome,
          r > 0.14 ? 'matte' : 'metal',
          20,
        );
      box(front + 0.2, 2.8, 0, 0.5, 0.12, 0.34, INK.frame);
      // rolled cover
      rod(mid, rim + 0.15, -1.2, 0.075, long - 0.1, 'x', INK.canvas, 'matte', 12);
      for (const x of [back + 0.2, mid, front - 0.2]) box(x, rim + 0.1, -1.2, 0.05, 0.1, 0.18, INK.frame);
      tape(1.294, floor + 0.05, back + 0.5, front - 0.3, 1.05);
      AXLES.forEach(fender);
    },
  };

  chassis();
  AXLES.forEach(axle);
  mudFlaps();
  tail(isLow ? 0.92 : 1.46);
  landingGear(isLow ? 0.35 : 0.55);
  airTanks();
  if (!isLow && kind !== 'flat') sideGuards();
  (TYPES[kind] || TYPES.flat)();

  // plate with the three plugs of the air hoses
  const plug = { x: NOSE + 0.02, y: 1.34 };
  box(NOSE - 0.02, plug.y, 0, 0.05, 0.2, 0.66, INK.dark);

  // ——— Finishes ———
  const deck = isLow ? 0.9 : 1.42,
    shade = { tr: 1, deck, un: 0.42 },
    vertexColors = true,
    lamp = (c, glow) =>
      new T.MeshStandardMaterial({
        vertexColors,
        roughness: 0.3,
        emissive: new T.Color(c).convertSRGBToLinear(),
        emissiveIntensity: glow,
      }),
    red = lamp(0xc3101a, 0.6),
    amber = lamp(0xff8a10, 0.5);
  batch
    .meshes({
      paint: real(
        new T.MeshPhysicalMaterial({
          vertexColors,
          roughness: 0.42,
          metalness: 0.1,
          clearcoat: 1,
          clearcoatRoughness: 0.06,
        }),
        { ...shade, wave: 0.03 },
      ),
      metal: real(new T.MeshStandardMaterial({ vertexColors, roughness: 0.36, metalness: 0.85 }), {
        ...shade,
        br: 2.5,
      }),
      matte: real(new T.MeshStandardMaterial({ vertexColors, roughness: 0.62, metalness: 0.15 }), shade),
      red,
      amber,
    })
    .forEach((mesh) => group.add(mesh));
  return {
    group,
    wheels,
    plug,
    lamps: [
      [red, 0.6, 2.6],
      [amber, 0.5, 1.8],
    ],
  };
}

/** Paint of the tank as on the company's trucks: white, with a red front and belly, and the logo on both sides. */
function tankPicture(kit, x, W, H) {
  x.fillStyle = '#f5f6f7';
  x.fillRect(0, 0, W, H);
  const side = () => {
    const g = x.createLinearGradient(0, 0, 0, H / 2);
    g.addColorStop(0, '#c9202c');
    g.addColorStop(1, '#a5121d');
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(W, 0);
    x.lineTo(W * 0.9, 0);
    x.bezierCurveTo(W * 0.8, H * 0.2, W * 0.74, H * 0.3, W * 0.62, H * 0.36);
    x.lineTo(0, H * 0.4);
    x.lineTo(0, H * 0.5);
    x.lineTo(W, H * 0.5);
    x.fill();
    x.strokeStyle = '#ffffff';
    x.lineWidth = 7;
    x.beginPath();
    x.moveTo(W * 0.885, 0);
    x.bezierCurveTo(W * 0.785, H * 0.195, W * 0.73, H * 0.285, W * 0.61, H * 0.345);
    x.lineTo(0, H * 0.385);
    x.stroke();
  };
  side();
  x.save();
  x.translate(0, H);
  x.scale(1, -1);
  side();
  x.restore();
  const size = 190;
  x.fillStyle = '#f5f6f7';
  x.fillRect(0, 0, W * 0.0075, H); // the rear end is white
  kit.mark(x, W * 0.3, H * 0.235 - size / 2, size);
  x.save();
  x.translate(W * 0.3 + size * kit.logo.ratio, H * 0.765 + size / 2);
  x.rotate(Math.PI);
  kit.mark(x, 0, 0, size);
  x.restore();
}
