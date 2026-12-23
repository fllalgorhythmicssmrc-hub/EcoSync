// photo-info.js - reads the hidden information inside a photo.     Features A2, A3
//
// Many cameras hide extra information inside each photo, called "metadata"
// (or EXIF). It can hold the time the photo was taken, the GPS position
// and the height. We read it with a free library called exifr.
// Toy drones like the E88 often save none of this, so every value can be
// missing. Missing values are given back as null ("nothing").

EcoSync.photoInfo = {
  // The kinds of file EcoSync accepts, by their ending.
  ALLOWED: [".jpg", ".jpeg", ".png", ".tif", ".tiff"],

  // The ending of a file name, in small letters: "IMG_01.JPG" -> ".jpg"
  extension(fileName) {
    const dot = fileName.lastIndexOf(".");
    return dot === -1 ? "" : fileName.slice(dot).toLowerCase();
  },

  isAllowed(fileName) {
    return this.ALLOWED.includes(this.extension(fileName));
  },

  isTiff(fileName) {
    return [".tif", ".tiff"].includes(this.extension(fileName));
  },

  // A date and time as text, like "2026-12-20T10:30" (the same shape a
  // date-and-time box in a form uses). Gives back null for no date.
  timeText(date) {
    if (!(date instanceof Date) || isNaN(date)) return null;
    const two = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}` +
           `T${two(date.getHours())}:${two(date.getMinutes())}`;
  },

  // Round a number to a few decimal places: round(18.520412, 5) -> 18.52041
  round(number, places) {
    const scale = 10 ** places;
    return Math.round(number * scale) / scale;
  },

  // Read time, GPS and height from a photo file.
  // Always gives back all 4 boxes; each one is null when the photo does not have it.
  async read(file) {
    const info = { takenAt: null, lat: null, lon: null, heightM: null };
    let data;
    try {
      data = await exifr.parse(file, { tiff: true, exif: true, gps: true, xmp: true });
    } catch (error) {
      return info; // no readable metadata at all: everything stays null
    }
    if (!data) return info;

    info.takenAt = this.timeText(data.DateTimeOriginal || data.CreateDate || data.ModifyDate);

    if (typeof data.latitude === "number" && typeof data.longitude === "number") {
      info.lat = this.round(data.latitude, 6);
      info.lon = this.round(data.longitude, 6);
    }

    // Height above the take-off point. Only some drones (like DJI) save this,
    // as "RelativeAltitude". GPS altitude is height above the SEA, not above
    // the ground, so we do not use it as the drone's height.
    const relative = parseFloat(data.RelativeAltitude);
    if (!isNaN(relative)) info.heightM = this.round(relative, 1);

    return info;
  },

  // Load a photo as a picture the browser can draw.
  // Chrome cannot show TIFF photos, so the UTIF library turns them into pixels.
  async loadPicture(file) {
    if (this.isTiff(file.name)) {
      const bytes = await file.arrayBuffer();
      const pages = UTIF.decode(bytes);
      UTIF.decodeImage(bytes, pages[0]);
      const pixels = UTIF.toRGBA8(pages[0]);
      const width = pages[0].width;
      const height = pages[0].height;
      return createImageBitmap(new ImageData(new Uint8ClampedArray(pixels.buffer), width, height));
    }
    return createImageBitmap(file);
  },

  // Draw a picture smaller, and give it back as a JPG file (a Blob).
  async shrink(picture, maxSide) {
    const scale = Math.min(1, maxSide / Math.max(picture.width, picture.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(picture.width * scale);
    canvas.height = Math.round(picture.height * scale);
    canvas.getContext("2d").drawImage(picture, 0, 0, canvas.width, canvas.height);
    return new Promise((done) => canvas.toBlob(done, "image/jpeg", 0.85));
  },

  // Draw a picture smaller and give back its pixels (for the quality checks).
  pixelsOf(picture, maxSide) {
    const scale = Math.min(1, maxSide / Math.max(picture.width, picture.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(picture.width * scale);
    canvas.height = Math.round(picture.height * scale);
    const pen = canvas.getContext("2d", { willReadFrequently: true });
    pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
    return pen.getImageData(0, 0, canvas.width, canvas.height);
  },

  // Make the small picture for the grid (and, for TIFF photos,
  // a bigger picture the browser can show). Also measures the photo:
  // its size, brightness and sharpness.
  async makePictures(file) {
    const picture = await this.loadPicture(file);
    const result = {
      widthPx: picture.width,
      heightPx: picture.height,
      thumb: await this.shrink(picture, 400),
      view: this.isTiff(file.name) ? await this.shrink(picture, 2000) : null,
      measures: EcoSync.photoChecks.measure(this.pixelsOf(picture, 400)),
    };
    picture.close();
    return result;
  },
};
