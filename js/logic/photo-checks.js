// photo-checks.js - spots photos with problems.                 Features A6, A7, A8
//
//   Duplicate:   the same photo added twice (same "fingerprint")
//   Cannot open: a broken (corrupted) file
//   Too dark, too bright, blurry or too small: poor quality
//
// A flag is a warning, not a "no": the photo is kept, and people decide.

EcoSync.photoChecks = {
  // The limits. Change them here if the team finds they flag too much or too little.
  LIMITS: {
    darkBelow: 45,        // average brightness (0 = black, 255 = white)
    brightAbove: 215,
    blurryBelow: 40,      // "sharpness": how strongly neighbouring pixels differ
    smallerThanPx: 400,   // the shorter side of the photo, in pixels
  },

  // A fingerprint is a long code made from every byte of the file.
  // Two files with the same fingerprint are the same photo, even if renamed.
  // (SHA-256 is built into every browser.)
  async fingerprint(file) {
    const bytes = await file.arrayBuffer();
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
  },

  // Measure brightness and sharpness from a small copy of the photo.
  // "pixels" is the canvas ImageData of that small copy.
  measure(pixels) {
    const { width, height, data } = pixels;

    // 1. Turn each pixel into one grey number (0 to 255).
    const grey = new Float32Array(width * height);
    let total = 0;
    for (let i = 0; i < width * height; i++) {
      const value = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
      grey[i] = value;
      total += value;
    }
    const brightness = total / (width * height);

    // 2. Sharpness: for each pixel, compare it with its 4 neighbours
    //    (this is called a "Laplacian"). Sharp photos have big differences;
    //    blurry photos have small ones. We take the variance of the differences.
    let sum = 0;
    let sumSquares = 0;
    let count = 0;
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const i = y * width + x;
        const edge = 4 * grey[i] - grey[i - 1] - grey[i + 1] - grey[i - width] - grey[i + width];
        sum += edge;
        sumSquares += edge * edge;
        count += 1;
      }
    }
    const mean = sum / count;
    const sharpness = sumSquares / count - mean * mean;

    return { brightness: Math.round(brightness), sharpness: Math.round(sharpness) };
  },

  // Turn the measurements into flags (words people read).
  flags(measures, widthPx, heightPx) {
    const limits = this.LIMITS;
    const list = [];
    if (measures.brightness < limits.darkBelow) list.push("Too dark");
    if (measures.brightness > limits.brightAbove) list.push("Too bright");
    // A photo that is almost all one colour (very dark or very bright) has
    // no detail anyway, so we only call it blurry when the brightness is OK.
    if (list.length === 0 && measures.sharpness < limits.blurryBelow) list.push("Blurry");
    if (Math.min(widthPx, heightPx) < limits.smallerThanPx) list.push("Too small");
    return list;
  },
};
