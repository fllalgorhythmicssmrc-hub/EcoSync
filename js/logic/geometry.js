// geometry.js - shapes and points, all in centimetres.          Features C3, D2, E4
//
// A point is [x, y]. A shape (polygon) is a list of points, in order
// around its edge, like [[0, 0], [100, 0], [100, 50], [0, 50]].

EcoSync.geometry = {
  // Area of a shape, in cm², using the "shoelace formula":
  // walk around the edge, add up (x1 × y2 − x2 × y1) for each side, halve it.
  areaCm2(points) {
    let twice = 0;
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      twice += x1 * y2 - x2 * y1;
    }
    return Math.abs(twice) / 2;
  },

  // 1 m² = 100 cm × 100 cm = 10,000 cm²
  cm2ToM2(cm2) {
    return cm2 / 10000;
  },

  // Is a point inside a shape? Draw a line from the point to the right and
  // count how many edges it crosses: an odd number means inside.
  // A point ON the edge (within 0.5 cm) counts as inside, because a
  // corner clicked onto the boundary line should not be "outside".
  isInside(point, polygon) {
    if (this.distanceToEdge(point, polygon) <= 0.5) return true;
    const [x, y] = point;
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const [xi, yi] = polygon[i];
      const [xj, yj] = polygon[j];
      const crosses = (yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
      if (crosses) inside = !inside;
    }
    return inside;
  },

  // The shortest distance from a point to the edge of a shape.
  distanceToEdge(point, polygon) {
    let best = Infinity;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const [ax, ay] = polygon[j];
      const [bx, by] = polygon[i];
      const lengthSquared = (bx - ax) ** 2 + (by - ay) ** 2;
      // How far along the edge the nearest spot is (0 = start, 1 = end).
      let t = lengthSquared === 0 ? 0 : ((point[0] - ax) * (bx - ax) + (point[1] - ay) * (by - ay)) / lengthSquared;
      t = Math.max(0, Math.min(1, t));
      best = Math.min(best, this.distance(point, [ax + t * (bx - ax), ay + t * (by - ay)]));
    }
    return best;
  },

  // Are all the corners of one shape inside another?
  allInside(points, polygon) {
    return points.every((point) => this.isInside(point, polygon));
  },

  // Straight-line distance between two points (Pythagoras).
  distance(a, b) {
    return Math.hypot(b[0] - a[0], b[1] - a[1]);
  },

  // Round to 1 decimal place.
  round1(number) {
    return Math.round(number * 10) / 10;
  },
};
