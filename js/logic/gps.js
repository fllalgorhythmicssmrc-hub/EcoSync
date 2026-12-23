// gps.js - turns x, y in cm into GPS latitude and longitude.          Feature C1
//
// We know the GPS of marker O (from a phone). One degree of latitude is
// about 111,320 metres everywhere. One degree of longitude gets shorter
// towards the poles, so we multiply by cos(latitude).
//
// Phone GPS is only good to a few metres - bigger than our whole plot.
// So these numbers are for the world map and the history, not for Seedbot.
// Seedbot always uses x and y in cm.

EcoSync.gps = {
  METRES_PER_DEGREE: 111320,

  // bearingDeg: the compass direction from O to the Y marker (0 = north,
  // 90 = east). If it is not known, we assume the Y marker is north of O.
  toLatLon(xCm, yCm, lat0, lon0, bearingDeg) {
    const turn = ((bearingDeg || 0) * Math.PI) / 180;
    const xM = xCm / 100;
    const yM = yCm / 100;
    // How far north and east the point is from O, in metres.
    const north = yM * Math.cos(turn) - xM * Math.sin(turn);
    const east = yM * Math.sin(turn) + xM * Math.cos(turn);

    const lat = lat0 + north / this.METRES_PER_DEGREE;
    const lon = lon0 + east / (this.METRES_PER_DEGREE * Math.cos((lat0 * Math.PI) / 180));
    return { lat: Math.round(lat * 1e7) / 1e7, lon: Math.round(lon * 1e7) / 1e7 };
  },
};
