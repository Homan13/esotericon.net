/**
 * Geometry for the squared circle and the marks drawn from it (SPEC.md §4, ADR 0006).
 * Used by the SquaredCircle and Mark components and by `scripts/brand.ts`, which renders
 * the favicons and share image, so they can never drift apart.
 *
 * All shapes are centred on the origin.
 */

export type Point = [x: number, y: number];

const round = (n: number) => +n.toFixed(2);

export function point(radius: number, degrees: number): Point {
  const radians = (degrees * Math.PI) / 180;
  return [round(radius * Math.cos(radians)), round(radius * Math.sin(radians))];
}

/**
 * A triangle inscribed in a circle of `radius`, its incircle (half the circumradius for an
 * equilateral triangle) and a square inscribed in that incircle.
 */
export function squaredCircle(radius: number) {
  const triangle = [-90, 30, 150].map((angle) => point(radius, angle));
  const incircle = radius / 2;
  const s = round(incircle / Math.SQRT2);
  return {
    trianglePath: `M${triangle.map(([x, y]) => `${x} ${y}`).join(' L')} Z`,
    incircle: round(incircle),
    squarePath: `M${-s} ${-s} L${s} ${-s} L${s} ${s} L${-s} ${s} Z`,
  };
}

/** The full figure, in a 500 × 500 box. */
export const FIGURE = {
  viewBox: '-250 -250 500 500',
  outer: 240, // outer edge of the planetary band
  inner: 196, // inner edge of the band; the triangle is inscribed in this circle
  centre: 3,
};

export const FIGURE_DESCRIPTION =
  'A square within a circle within a triangle, enclosed by a ring bearing the signs of the seven classical planets.';

/*
 * The seven classical planets in the Chaldean order (slowest to fastest), clockwise from
 * the top. Each sign is drawn on a 24-unit grid centred on the origin.
 */
const PLANET_SIGNS = [
  {
    name: 'Saturn',
    paths: ['M-4 -11 L-4 4', 'M-8 -7 L0 -7', 'M-4 -1 C-1 -5 6 -4 5 1 C4 5 1 7 4 10'],
  },
  {
    name: 'Jupiter',
    paths: ['M-8 -7 C-8 -12 1 -12 1 -6 C1 -2 -4 2 -8 4 L9 4', 'M4 -10 L4 11'],
  },
  {
    name: 'Mars',
    paths: ['M-2 -4 A6 6 0 1 0 -2 8 A6 6 0 1 0 -2 -4 Z', 'M2.24 -2.24 L9 -9', 'M3 -9 L9 -9 L9 -3'],
  },
  { name: 'Sun', paths: ['M0 -7 A7 7 0 1 0 0 7 A7 7 0 1 0 0 -7 Z'], dot: true },
  {
    name: 'Venus',
    paths: ['M0 -9 A6 6 0 1 0 0 3 A6 6 0 1 0 0 -9 Z', 'M0 3 L0 11', 'M-4 7 L4 7'],
  },
  {
    name: 'Mercury',
    paths: [
      'M-5 -11 A5 5 0 0 0 5 -11',
      'M0 -6 A5 5 0 1 0 0 4 A5 5 0 1 0 0 -6 Z',
      'M0 4 L0 11',
      'M-4 8 L4 8',
    ],
  },
  { name: 'Moon', paths: ['M2 -7.7 A8 8 0 1 0 2 7.7 A9 9 0 0 1 2 -7.7 Z'] },
];

export const PLANETS = PLANET_SIGNS.map((planet, index) => {
  const [x, y] = point((FIGURE.outer + FIGURE.inner) / 2, -90 + (index * 360) / 7);
  return { ...planet, dot: planet.dot ?? false, x, y, index };
});

export const PLANET_SCALE = 1.15;

/**
 * The permanent Esotericon mark: the figure reduced to what survives at small sizes
 * (circle, triangle, square, centre point), on a 32-unit grid. The planets are left out.
 */
export const MARK = {
  viewBox: '-16 -16 32 32',
  circle: 14.25,
  centre: 1.4,
  stroke: 1.5,
};

/** The favicon drops the square too and thickens the lines, to read at 16px. */
export const FAVICON = {
  viewBox: '-16 -16 32 32',
  circle: 13.5,
  centre: 2.25,
  stroke: 2.5,
};

const GILT = '#c8a24a';
const VERDIGRIS = '#5e9484';
const LAPIS_NIGHT = '#0f1a33';

/** Standalone SVG source for the favicon (written to public/ by scripts/brand.ts). */
export function faviconSvg(): string {
  const { trianglePath } = squaredCircle(FAVICON.circle);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${FAVICON.viewBox}">`,
    `<circle r="16" fill="${LAPIS_NIGHT}"/>`,
    `<g fill="none" stroke="${GILT}" stroke-width="${FAVICON.stroke}" stroke-linejoin="round">`,
    `<circle r="${FAVICON.circle}"/><path d="${trianglePath}"/></g>`,
    `<circle r="${FAVICON.centre}" fill="${GILT}"/>`,
    `</svg>`,
  ].join('');
}

/**
 * Static (unanimated) SVG markup of the mark, for rendering images. Large renders want a
 * thinner stroke than the header's, which is tuned for about 32px.
 */
export function markSvg(size: number, stroke = MARK.stroke): string {
  const { trianglePath, squarePath } = squaredCircle(MARK.circle);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${MARK.viewBox}" width="${size}" height="${size}">`,
    `<g fill="none" stroke-width="${stroke}" stroke-linejoin="round">`,
    `<circle r="${MARK.circle}" stroke="${GILT}"/><path d="${trianglePath}" stroke="${GILT}"/>`,
    `<path d="${squarePath}" stroke="${VERDIGRIS}"/></g>`,
    `<circle r="${MARK.centre}" fill="${GILT}"/>`,
    `</svg>`,
  ].join('');
}

/**
 * Static (unanimated) SVG markup of the full figure, for rendering images. Share previews
 * are shown small, so the share image uses a heavier stroke than the page.
 */
export function figureSvg(size: number, stroke = 1.5): string {
  const { trianglePath, incircle, squarePath } = squaredCircle(FIGURE.inner);
  const planets = PLANETS.map(
    (planet) =>
      `<g transform="translate(${planet.x} ${planet.y}) scale(${PLANET_SCALE})" stroke-width="${round(stroke * 0.87)}">` +
      planet.paths.map((d) => `<path d="${d}"/>`).join('') +
      (planet.dot ? `<circle r="${round(stroke)}" fill="${GILT}" stroke="none"/>` : '') +
      `</g>`,
  ).join('');
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${FIGURE.viewBox}" width="${size}" height="${size}">`,
    `<g fill="none" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">`,
    `<g stroke="${GILT}"><circle r="${FIGURE.outer}"/><circle r="${FIGURE.inner}"/><path d="${trianglePath}"/>${planets}</g>`,
    `<g stroke="${VERDIGRIS}"><circle r="${incircle}"/><path d="${squarePath}"/></g>`,
    `</g>`,
    `<circle r="${FIGURE.centre}" fill="${GILT}"/>`,
    `</svg>`,
  ].join('');
}
