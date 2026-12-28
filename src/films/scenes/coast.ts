/** Küsten in Grad (Länge, Breite), von Hand grob gezeichnet. Für den Film genau genug, keine Landkarte. */
const COASTS: number[][] = [
  // Afrika
  [-6,36, 10,37, 11,33, 20,31, 25,32, 32,31, 34,28, 37,21, 43,12, 51,12, 47,4, 41,-2, 39,-7, 41,-15, 35,-20,
    35,-24, 32,-29, 27,-34, 18,-34, 15,-27, 12,-17, 14,-11, 9,-1, 9,4, 5,6, -4,5, -8,4, -13,8, -17,14, -17,21, -13,28, -9,32],
  // Madagaskar
  [49,-12, 50,-16, 47,-25, 44,-25, 44,-20, 44,-16],
  // Europa und Asien
  [-9,37, -9,43, -2,43, -1,46, -5,48, 2,51, 8,54, 8,57, 10,58, 11,54, 20,54, 24,58, 30,60, 22,60, 25,65, 21,65,
    17,61, 18,59, 13,55, 11,59, 6,58, 5,62, 14,68, 25,71, 40,67, 44,66, 44,68, 60,69, 70,73, 80,73, 104,77, 113,74,
    140,73, 160,70, 179,69, 179,65, 177,62, 165,60, 162,56, 157,51, 156,57, 160,61, 155,59, 142,59, 135,54, 141,52,
    138,46, 131,43, 127,39, 129,36, 126,34, 126,38, 122,40, 118,39, 122,37, 119,35, 122,31, 120,26, 114,22, 108,21,
    106,18, 109,13, 105,9, 102,13, 100,13, 100,8, 104,1, 101,3, 98,9, 98,16, 94,16, 92,22, 87,21, 80,15, 80,11,
    77,8, 73,17, 72,21, 67,25, 57,26, 52,28, 48,30, 51,25, 56,25, 60,22, 55,17, 45,13, 43,14, 39,21, 35,28, 35,33,
    36,37, 30,36, 27,38, 29,41, 36,42, 41,42, 37,46, 33,46, 28,43, 24,41, 23,37, 20,40, 14,45, 13,43, 18,40, 16,38,
    12,42, 9,44, 4,43, 0,40, -2,37],
  // Britannien, Japan, Sri Lanka
  [-5,50, 1,51, 0,54, -2,57, -5,58, -4,54],
  [131,32, 136,34, 140,36, 142,40, 140,41, 137,37, 131,34],
  [80,9, 82,7, 80,6],
  // Sumatra, Java, Borneo, Neuguinea
  [95,5, 104,-2, 106,-6, 101,-2],
  [105,-6, 114,-7, 114,-9, 106,-7],
  [109,1, 114,5, 118,6, 118,1, 116,-4, 110,-2],
  [131,-1, 141,-3, 147,-6, 150,-10, 143,-9, 138,-8, 133,-4],
  // Australien, Neuseeland
  [114,-22, 122,-18, 129,-15, 137,-12, 136,-15, 140,-17, 142,-11, 146,-19, 153,-26, 150,-37, 144,-39, 138,-35, 131,-32, 124,-33, 115,-34],
  [173,-35, 178,-38, 171,-46, 167,-46, 173,-40],
  // Südamerika, Nordamerika, Grönland
  [-80,-2, -78,8, -72,12, -62,10, -50,1, -35,-6, -39,-17, -48,-27, -57,-37, -65,-43, -69,-52, -74,-52, -73,-38, -70,-18, -76,-14, -81,-6],
  [-168,66, -156,71, -125,70, -95,69, -82,68, -94,60, -82,52, -78,62, -65,59, -56,52, -66,45, -75,38, -81,31, -81,25,
    -84,30, -97,27, -95,18, -88,21, -83,10, -78,8, -86,12, -105,20, -113,30, -118,34, -124,42, -124,48, -140,60, -158,57, -166,61],
  [-55,82, -20,82, -20,73, -43,60, -53,67, -60,76],
  // Antarktis
  [-180,-78, -150,-76, -100,-73, -70,-72, -58,-64, -62,-74, -30,-78, 0,-70, 40,-69, 90,-66, 140,-66, 170,-71, 180,-78],
];

const RAD = Math.PI / 180;

/** Ort auf der Einheitskugel: Norden oben, Länge 0 vorn */
export function onGlobe(lon: number, lat: number, radius = 1): [number, number, number] {
  const c = Math.cos(lat * RAD) * radius;
  return [c * Math.sin(lon * RAD), Math.sin(lat * RAD) * radius, c * Math.cos(lon * RAD)];
}

export function isLand(lon: number, lat: number): boolean {
  if (lat < -78) return true;
  return COASTS.some(coast => {
    let inside = false;
    const n = coast.length / 2;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const xi = coast[2 * i], yi = coast[2 * i + 1], xj = coast[2 * j], yj = coast[2 * j + 1];
      if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  });
}

/** Küstenlinien, fein genug unterteilt, um der Kugel zu folgen */
export function coastLines(radius: number): number[][] {
  return COASTS.map(coast => {
    const points: number[] = [];
    const n = coast.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const [x0, y0, x1, y1] = [coast[2 * i], coast[2 * i + 1], coast[2 * j], coast[2 * j + 1]];
      // Die Antarktis schließt sich über den Rand der Karte hinweg
      const steps = Math.abs(x1 - x0) > 180 ? 1 : Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2));
      for (let k = 0; k < steps; k++) {
        points.push(...onGlobe(x0 + ((x1 - x0) * k) / steps, y0 + ((y1 - y0) * k) / steps, radius));
      }
    }
    points.push(points[0], points[1], points[2]);
    return points;
  });
}
