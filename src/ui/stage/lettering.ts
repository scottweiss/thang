/** Block lettering for the stage. Every glyph is a solid slab with a few
 * slits, so it can be any width at any height while the slits stay even,
 * and it has a flat top to stand on. Drawn here instead of set in a font. */

/** x, y and an optional corner radius. */
type Point = [x: number, y: number, r?: number];

export interface Glyph {
  /** An SVG path, y down, from the top left of the glyph. */
  path: string;
  /** Steps along the top from left to right: up to `x` the slab starts at `y`. */
  ledge: { x: number; y: number }[];
  /** Where a glyph ends that does not reach the ground. */
  hem?: number;
}

export interface Letter extends Glyph {
  char: string;
  x: number;
  width: number;
}

const n = (value: number) => String(Math.round(value * 100) / 100);

/** A closed outline with its corners rounded off. */
function outline(points: Point[]): string {
  const count = points.length;
  let path = '';
  points.forEach(([x, y, r = 0], i) => {
    const [ax, ay] = points[(i + count - 1) % count];
    const [bx, by] = points[(i + 1) % count];
    const before = Math.hypot(ax - x, ay - y);
    const after = Math.hypot(bx - x, by - y);
    const cut = Math.min(r, before / 2, after / 2);
    if (cut < 0.5) {
      path += `${i ? 'L' : 'M'}${n(x)} ${n(y)}`;
      return;
    }
    const from = [x + (ax - x) / before * cut, y + (ay - y) / before * cut];
    const to = [x + (bx - x) / after * cut, y + (by - y) / after * cut];
    // Close to a circular arc for a right angle, and safe for any other.
    const k = 0.5523;
    const c1 = [from[0] + (x - from[0]) * k, from[1] + (y - from[1]) * k];
    const c2 = [to[0] + (x - to[0]) * k, to[1] + (y - to[1]) * k];
    path += `${i ? 'L' : 'M'}${n(from[0])} ${n(from[1])}C${n(c1[0])} ${n(c1[1])} ${n(c2[0])} ${n(c2[1])} ${n(to[0])} ${n(to[1])}`;
  });
  return path + 'Z';
}

/** Glyph widths relative to an average letter. */
const WIDTHS: Record<string, number> = {
  I: 0.5, '-': 0.62, ' ': 0.3, M: 1.24, W: 1.24, L: 0.9, T: 0.96, E: 0.9, F: 0.88,
  0: 0.96, 1: 0.68, '!': 0.46, '.': 0.36, "'": 0.34, '+': 0.8, '♥': 1.16,
};

/** `s` is the slit, `e` softens the hard corners. */
function draw(char: string, w: number, h: number, s: number, e: number): Glyph {
  const R = Math.min(w * 0.5, h * 0.42);
  const c = w / 2;
  const half = s / 2;
  const slot = (x: number, top: number, bottom: number) => outline([
    [x - half, top], [x - half, bottom], [x + half, bottom], [x + half, top],
  ]);
  const bar = (y: number, left: number, right: number) => outline([
    [left, y - half], [left, y + half], [right, y + half], [right, y - half],
  ]);
  const flat = [{ x: w, y: 0 }];
  const glyph = (path: string, ledge = flat): Glyph => ({ path, ledge });
  switch (char) {
    case 'A': return glyph(outline([
      [0, 0, R], [w, 0, R], [w, h, e], [c + half, h], [c + half, h * 0.7], [c - half, h * 0.7], [c - half, h], [0, h, e],
    ]) + slot(c, h * 0.28, h * 0.48));
    case 'B': return glyph(outline([
      [0, 0, e], [w * 0.94, 0, R * 0.86], [w * 0.94, h * 0.5, R * 0.5], [w * 0.8, h * 0.5], [w, h * 0.5, R * 0.5], [w, h, R * 0.92], [0, h, e],
    ]) + bar(h * 0.29, w * 0.36, w * 0.6) + bar(h * 0.73, w * 0.36, w * 0.63));
    case 'C': return glyph(outline([
      [0, 0, R], [w, 0, R], [w, h * 0.5 - half], [w * 0.42, h * 0.5 - half], [w * 0.42, h * 0.5 + half], [w, h * 0.5 + half], [w, h, R], [0, h, R],
    ]));
    case 'D': return glyph(outline([[0, 0, e], [w, 0, R * 1.05], [w, h, R * 1.05], [0, h, e]]) + slot(c, h * 0.27, h * 0.73));
    case 'E': return glyph(outline([
      [0, 0, e], [w, 0, e], [w, h * 0.335 - half], [w * 0.4, h * 0.335 - half], [w * 0.4, h * 0.335 + half], [w, h * 0.335 + half],
      [w, h * 0.665 - half], [w * 0.4, h * 0.665 - half], [w * 0.4, h * 0.665 + half], [w, h * 0.665 + half], [w, h, e], [0, h, e],
    ]));
    case 'F': {
      // A stem as wide as it is high would be a step.
      const slit = Math.min(w * 0.44, h * 0.8), stem = Math.min(w * 0.52, h * 0.95);
      return glyph(outline([
        [0, 0, e], [w, 0, e], [w, h * 0.335 - half], [slit, h * 0.335 - half], [slit, h * 0.335 + half], [w * 0.92, h * 0.335 + half],
        [w * 0.92, h * 0.66, e], [stem, h * 0.66], [stem, h, e], [0, h, e],
      ]));
    }
    case 'G': return glyph(outline([
      [0, 0, R], [w, 0, R], [w, h * 0.4 - half], [w * 0.42, h * 0.4 - half], [w * 0.42, h * 0.66], [w * 0.42 + s, h * 0.66],
      [w * 0.42 + s, h * 0.4 + half], [w, h * 0.4 + half], [w, h, R], [0, h, R],
    ]));
    case 'H': return glyph(outline([
      [0, 0, e], [c - half, 0], [c - half, h * 0.39], [c + half, h * 0.39], [c + half, 0], [w, 0, e], [w, h, e],
      [c + half, h], [c + half, h * 0.61], [c - half, h * 0.61], [c - half, h], [0, h, e],
    ]));
    case 'I': {
      // Pulled wide, only serifs tell it from a brick.
      const cut = w > h * 1.3 ? (w - h * 0.7) / 2 : 0;
      return glyph(outline(cut ? [
        [0, 0, e], [w, 0, e], [w, h * 0.3, e], [w - cut, h * 0.3], [w - cut, h * 0.7], [w, h * 0.7, e], [w, h, e], [0, h, e],
        [0, h * 0.7, e], [cut, h * 0.7], [cut, h * 0.3], [0, h * 0.3, e],
      ] : [[0, 0, e], [w, 0, e], [w, h, e], [0, h, e]]));
    }
    case 'J': return glyph(outline([
      [0, 0, e], [w, 0, e], [w, h, R], [0, h, R], [0, h * 0.58, e], [w * 0.42 - s, h * 0.58, e], [w * 0.42 - s, h * 0.76], [w * 0.42, h * 0.76], [w * 0.42, h * 0.3], [0, h * 0.3, e],
    ]));
    case 'K': return glyph(outline([
      [0, 0, e], [w * 0.52, 0], [w * 0.44, h * 0.38], [w * 0.44 + s, h * 0.38], [w * 0.52 + s * 1.15, 0], [w, 0, e],
      [w * 0.76, h * 0.5], [w, h, e], [w * 0.52 + s * 1.15, h], [w * 0.44 + s, h * 0.62], [w * 0.44, h * 0.62], [w * 0.52, h], [0, h, e],
    ]));
    case 'L': return glyph(outline([[0, 0, e], [w * 0.56, 0, e], [w * 0.56, h * 0.6], [w, h * 0.6, e], [w, h, e], [0, h, e]]),
      [{ x: w * 0.56, y: 0 }, { x: w, y: h * 0.6 }]);
    case 'M': return glyph(outline([
      [0, 0, e], [w * 0.36, 0], [c, h * 0.17], [w * 0.64, 0], [w, 0, e], [w, h, e], [w * 0.67 + half, h], [w * 0.67 + half, h * 0.42], [w * 0.67 - half, h * 0.42], [w * 0.67 - half, h],
      [w * 0.33 + half, h], [w * 0.33 + half, h * 0.42], [w * 0.33 - half, h * 0.42], [w * 0.33 - half, h], [0, h, e],
    ]));
    case 'N': return glyph(outline([
      [0, 0, e], [w * 0.65 - half, 0], [w * 0.65 - half, h * 0.62], [w * 0.65 + half, h * 0.62], [w * 0.65 + half, 0], [w, 0, e], [w, h, e],
      [w * 0.35 + half, h], [w * 0.35 + half, h * 0.38], [w * 0.35 - half, h * 0.38], [w * 0.35 - half, h], [0, h, e],
    ]));
    case 'O': return glyph(outline([[0, 0, R], [w, 0, R], [w, h, R], [0, h, R]]) + slot(c, h * 0.29, h * 0.71));
    case 'P': return glyph(outline([
      [0, 0, e], [w, 0, R], [w, h * 0.7, R], [w * 0.54, h * 0.7], [w * 0.54, h, e], [0, h, e],
    ]) + bar(h * 0.35, w * 0.4, w * 0.64));
    case 'Q': return glyph(outline([
      [0, 0, R], [w, 0, R], [w, h, e], [w * 0.76 + half, h], [w * 0.62 + half, h * 0.76], [w * 0.62 - half, h * 0.76], [w * 0.76 - half, h], [0, h, R],
    ]) + slot(c * 0.94, h * 0.29, h * 0.62));
    case 'R': return glyph(outline([
      [0, 0, e], [w, 0, R * 0.9], [w, h * 0.56, R * 0.5], [w * 0.86, h * 0.56], [w, h * 0.56 + w * 0.12, R * 0.3], [w, h, e], [c + half, h], [c + half, h * 0.7], [c - half, h * 0.7], [c - half, h], [0, h, e],
    ]) + bar(h * 0.3, w * 0.38, w * 0.63));
    case 'S': return glyph(outline([
      [0, 0, R], [w, 0, R], [w, h * 0.335 - half], [w * 0.4, h * 0.335 - half], [w * 0.4, h * 0.335 + half], [w, h * 0.335 + half, R * 0.7],
      [w, h, R], [0, h, R], [0, h * 0.665 + half], [w * 0.6, h * 0.665 + half], [w * 0.6, h * 0.665 - half], [0, h * 0.665 - half, R * 0.7],
    ]));
    case 'T': return glyph(outline([
      [0, 0, e], [w, 0, e], [w, h * 0.38, e], [w * 0.76, h * 0.38], [w * 0.76, h, e], [w * 0.24, h, e], [w * 0.24, h * 0.38], [0, h * 0.38, e],
    ]));
    case 'U': return glyph(outline([
      [0, 0, e], [c - half, 0], [c - half, h * 0.66], [c + half, h * 0.66], [c + half, 0], [w, 0, e], [w, h, R], [0, h, R],
    ]));
    case 'V': return glyph(outline([
      [0, 0, e], [w * 0.5 - half, 0], [c, h * 0.62], [w * 0.5 + half, 0], [w, 0, e], [w * 0.74, h, e], [w * 0.26, h, e],
    ]));
    case 'W': return glyph(outline([
      [0, 0, e], [w * 0.33 - half, 0], [w * 0.33 - half, h * 0.58], [w * 0.33 + half, h * 0.58], [w * 0.33 + half, 0],
      [w * 0.67 - half, 0], [w * 0.67 - half, h * 0.58], [w * 0.67 + half, h * 0.58], [w * 0.67 + half, 0], [w, 0, e], [w, h, e],
      [w * 0.64, h], [c, h * 0.83], [w * 0.36, h], [0, h, e],
    ]));
    case 'X': return glyph(outline([
      [0, 0, e], [w * 0.38, 0], [c, h * 0.3], [w * 0.62, 0], [w, 0, e], [w * 0.76, h * 0.5], [w, h, e], [w * 0.62, h], [c, h * 0.7], [w * 0.38, h], [0, h, e], [w * 0.24, h * 0.5],
    ]));
    case 'Y': return glyph(outline([
      [0, 0, e], [c - half, 0], [c - half, h * 0.36], [c + half, h * 0.36], [c + half, 0], [w, 0, e], [w, h * 0.62, R * 0.7],
      [w * 0.76, h * 0.62], [w * 0.76, h, e], [w * 0.24, h, e], [w * 0.24, h * 0.62], [0, h * 0.62, R * 0.7],
    ]));
    case 'Z': return glyph(outline([
      [0, 0, e], [w, 0, e], [w, h * 0.42], [w * 0.52, h * 0.665 - half], [w, h * 0.665 - half], [w, h, e], [0, h, e], [0, h * 0.58], [w * 0.48, h * 0.335 + half], [0, h * 0.335 + half],
    ]));
    case '&': return glyph(outline([
      [w * 0.08, 0, R * 0.8], [w * 0.82, 0, R * 0.8], [w * 0.82, h * 0.44, R * 0.5], [w * 0.7, h * 0.5], [w * 0.84, h * 0.6], [w, h * 0.5], [w, h * 0.74], [w * 0.92, h * 0.8], [w, h, e], [w * 0.74, h], [w * 0.68, h * 0.94], [w * 0.55, h, R * 0.4], [0, h, R], [0, h * 0.5, R * 0.6], [w * 0.14, h * 0.46], [w * 0.08, h * 0.42],
    ]) + bar(h * 0.27, w * 0.32, w * 0.56) + bar(h * 0.72, w * 0.28, w * 0.52));
    // An O with a smaller eye
    case '0': return glyph(outline([[0, 0, R], [w, 0, R], [w, h, R], [0, h, R]]) + slot(c, h * 0.4, h * 0.6));
    case '1': return glyph(outline([
      [0, 0, e], [w * 0.74, 0, e], [w * 0.74, h * 0.72], [w, h * 0.72, e], [w, h, e], [0, h, e], [0, h * 0.72, e], [w * 0.24, h * 0.72], [w * 0.24, h * 0.3], [0, h * 0.3, e],
    ]), [{ x: w * 0.74, y: 0 }, { x: w, y: h * 0.72 }]);
    case '2': return glyph(outline([
      [0, 0, R], [w, 0, R], [w, h * 0.665 - half, R * 0.7], [w * 0.4, h * 0.665 - half], [w * 0.4, h * 0.665 + half], [w, h * 0.665 + half, e],
      [w, h, e], [0, h, e], [0, h * 0.335 + half, R * 0.7], [w * 0.6, h * 0.335 + half], [w * 0.6, h * 0.335 - half], [0, h * 0.335 - half],
    ]));
    case '3': return glyph(outline([
      [0, 0, e], [w * 0.96, 0, R * 0.9], [w * 0.96, h * 0.5, R * 0.4], [w * 0.86, h * 0.5], [w, h * 0.5, R * 0.4], [w, h, R], [0, h, e],
      [0, h * 0.665 + half], [w * 0.6, h * 0.665 + half], [w * 0.6, h * 0.665 - half], [w * 0.14, h * 0.665 - half], [w * 0.14, h * 0.335 + half],
      [w * 0.6, h * 0.335 + half], [w * 0.6, h * 0.335 - half], [0, h * 0.335 - half],
    ]));
    case '4': return glyph(outline([
      [0, 0, e], [c - half, 0], [c - half, h * 0.44], [c + half, h * 0.44], [c + half, 0], [w, 0, e], [w, h, e], [w * 0.48, h, e], [w * 0.48, h * 0.74], [0, h * 0.74, e],
    ]));
    case '5': return glyph(outline([
      [0, 0, e], [w, 0, e], [w, h * 0.335 - half], [w * 0.4, h * 0.335 - half], [w * 0.4, h * 0.335 + half], [w, h * 0.335 + half, R * 0.7],
      [w, h, R], [0, h, R], [0, h * 0.665 + half], [w * 0.6, h * 0.665 + half], [w * 0.6, h * 0.665 - half], [0, h * 0.665 - half],
    ]));
    case '6': return glyph(outline([
      [0, 0, R], [w, 0, R], [w, h * 0.335 - half], [w * 0.4, h * 0.335 - half], [w * 0.4, h * 0.335 + half], [w, h * 0.335 + half, R * 0.7], [w, h, R], [0, h, R],
    ]) + bar(h * 0.68, w * 0.36, w * 0.64));
    case '7': return glyph(outline([[0, 0, e], [w, 0, e], [w, h * 0.4], [w * 0.7, h, e], [w * 0.16, h, e], [w * 0.45, h * 0.4], [0, h * 0.4, e]]));
    case '8': return glyph(outline([
      [w * 0.05, 0, R * 0.86], [w * 0.95, 0, R * 0.86], [w * 0.95, h * 0.5, R * 0.45], [w * 0.84, h * 0.5], [w, h * 0.5, R * 0.45], [w, h, R * 0.95],
      [0, h, R * 0.95], [0, h * 0.5, R * 0.45], [w * 0.16, h * 0.5], [w * 0.05, h * 0.5, R * 0.45],
    ]) + bar(h * 0.29, w * 0.38, w * 0.62) + bar(h * 0.73, w * 0.36, w * 0.64));
    case '9': return glyph(outline([
      [0, 0, R], [w, 0, R], [w, h, R], [0, h, R], [0, h * 0.665 + half], [w * 0.6, h * 0.665 + half], [w * 0.6, h * 0.665 - half], [0, h * 0.665 - half, R * 0.7],
    ]) + bar(h * 0.32, w * 0.36, w * 0.64));
    case '!': return glyph(outline([[0, 0, e], [w, 0, e], [w * 0.84, h * 0.7 - half], [w * 0.16, h * 0.7 - half]])
      + outline([[w * 0.1, h * 0.7 + half], [w * 0.9, h * 0.7 + half], [w * 0.9, h, e], [w * 0.1, h, e]]));
    case '?': return glyph(outline([
      [0, 0, R * 0.7], [w, 0, R], [w, h * 0.54, R * 0.8], [w * 0.74, h * 0.6], [w * 0.74, h * 0.7 - half], [w * 0.26, h * 0.7 - half], [w * 0.26, h * 0.4 + half], [w * 0.6, h * 0.4 + half],
      [w * 0.6, h * 0.4 - half], [0, h * 0.4 - half],
    ]) + outline([[w * 0.26, h * 0.7 + half], [w * 0.74, h * 0.7 + half], [w * 0.74, h, e], [w * 0.26, h, e]]));
    case '.': return glyph(outline([[0, h * 0.7, e], [w, h * 0.7, e], [w, h, e], [0, h, e]]), [{ x: w, y: h * 0.7 }]);
    case "'": return { ...glyph(outline([[0, 0, e], [w, 0, e], [w * 0.8, h * 0.4, e], [w * 0.2, h * 0.4, e]])), hem: h * 0.4 };
    case '+': return {
      path: outline([
        [w * 0.3, h * 0.2, e], [w * 0.7, h * 0.2, e], [w * 0.7, h * 0.4], [w, h * 0.4, e], [w, h * 0.68, e], [w * 0.7, h * 0.68], [w * 0.7, h * 0.88, e],
        [w * 0.3, h * 0.88, e], [w * 0.3, h * 0.68], [0, h * 0.68, e], [0, h * 0.4, e], [w * 0.3, h * 0.4],
      ]),
      ledge: [{ x: w * 0.3, y: h * 0.4 }, { x: w * 0.7, y: h * 0.2 }, { x: w, y: h * 0.4 }],
      hem: h * 0.88,
    };
    case '♥': {
      const dip = Math.min(w * 0.14, h * 0.22);
      return glyph(outline([
        [0, 0, R], [c - dip, 0, R], [c, h * 0.34], [c + dip, 0, R], [w, 0, R], [w, h * 0.5, R * 0.7], [c, h], [0, h * 0.5, R * 0.7],
      ]));
    }
    case '-': return {
      path: outline([[0, h * 0.42, e], [w, h * 0.42, e], [w, h * 0.7, e], [0, h * 0.7, e]]),
      ledge: [{ x: w, y: h * 0.42 }],
      hem: h * 0.7,
    };
    default: return glyph('', [{ x: w, y: h }]);
  }
}

/** Set a line exactly `width` wide and `height` high. */
export function setLine(text: string, width: number, height: number, slit = Math.max(2, height * 0.034)): Letter[] {
  const chars = Array.from(text.toUpperCase());
  const spaces = chars.filter(char => char === ' ').length;
  const room = width - slit * (chars.length - 1);
  const total = chars.reduce((sum, char) => sum + (WIDTHS[char] ?? 1), 0);
  // Between two short words, a gap as wide as the letters would be a pit.
  const gap = Math.min(room / total * WIDTHS[' '], height * 0.38);
  const unit = (room - spaces * gap) / (total - spaces * WIDTHS[' ']);
  let x = 0;
  return chars.map(char => {
    const w = char === ' ' ? gap : (WIDTHS[char] ?? 1) * unit;
    const letter = { char, x, width: w, ...draw(char, w, height, slit, Math.min(4, height * 0.02)) };
    x += w + slit;
    return letter;
  }).filter(letter => letter.path);
}

/** How far below the top of the line someone at `x` stands. */
export function footing(line: Letter[], x: number, height: number): number {
  const letter = line.find(l => x >= l.x - 2 && x <= l.x + l.width + 2);
  if (!letter) return height;
  return letter.ledge.find(step => x - letter.x <= step.x)?.y ?? 0;
}

/** Letters as an SVG, for signs and for browsers without WebGL. */
export function engrave(letters: Pick<Letter, 'path' | 'x'>[], width: number, height: number, depth: number): string {
  const shape = letters.map(({ path, x }) => `<path transform="translate(${n(x)})" d="${path}"/>`).join('');
  const side = Array.from({ length: depth }, (_, i) => `<g transform="translate(0 ${i})">${shape}</g>`).join('');
  return `<svg class="sign" width="${n(width)}" height="${n(height + depth)}" viewBox="0 0 ${n(width)} ${n(height + depth)}" fill-rule="evenodd" aria-hidden="true">`
    + `<g class="sign-top">${side}</g><g class="sign-face" transform="translate(0 ${depth})">${shape}</g></svg>`;
}

export function sign(text: string, height: number, depth: number, width: number): string {
  return engrave(setLine(text, width, height, Math.max(1.5, height * 0.06)), width, height, depth);
}
