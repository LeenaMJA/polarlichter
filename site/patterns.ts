// Original finder sketches, using Hipparcos numbers from the HYG catalog.
// A path joins neighboring entries. Repeating the first HIP closes a shape.
// Some sketches are asterisms spanning parts of one or several constellations.
export const patterns: { name: string; paths: number[][] }[] = [
  { name: "Big Dipper", paths: [[67301, 65378, 62956, 59774, 58001, 53910, 54061, 59774]] },
  { name: "Little Dipper", paths: [[11767, 85822, 82080, 77055, 72607, 75097, 79822, 77055]] },
  { name: "Cassiopeia", paths: [[746, 3179, 4427, 6686, 8886]] },
  { name: "Cepheus", paths: [[116727, 106032, 105199, 109492, 112724, 116727], [106032, 112724]] },
  { name: "Draco’s Head", paths: [[85670, 85829, 87585, 87833, 85670]] },

  { name: "Great Square", paths: [[113881, 113963, 1067, 677, 113881]] },
  { name: "Andromeda", paths: [[677, 3092, 5447, 9640], [5447, 4436]] },
  { name: "Triangulum", paths: [[8796, 10064, 10670, 8796]] },
  { name: "Perseus", paths: [[13268, 14328, 15863, 17358, 18532, 18614, 18246], [15863, 14668, 14576]] },

  { name: "Auriga", paths: [[24608, 28360, 28380, 25428, 23015, 24608]] },
  { name: "Taurus", paths: [[25428, 20889, 20455, 20205, 20894, 21421, 26451]] },
  { name: "Orion", paths: [
    [27989, 26207, 25336, 25930, 24436, 27366, 26727, 27989],
    [25930, 26311, 26727], [26311, 26241],
  ] },
  { name: "Gemini", paths: [[36850, 36046, 32246, 30343, 29655], [37826, 36962, 35550, 34088, 31681], [36046, 36962]] },
  { name: "Canis Major", paths: [[30324, 32349, 33977, 34444, 35904], [34444, 33579, 30122]] },

  { name: "Leo", paths: [[47908, 48455, 50335, 50583, 49583, 49669, 54879, 57632, 54872, 50583], [54872, 54879]] },
  { name: "Virgo", paths: [[57757, 60129, 61941, 63090, 63608], [61941, 65474, 66249, 63090]] },
  { name: "Boötes", paths: [[67927, 69673, 72105, 74666, 73555, 71075, 71053, 69673]] },
  { name: "Northern Crown", paths: [[76127, 75695, 76267, 76952, 77512, 78159, 78493]] },

  { name: "Keystone", paths: [[81833, 81693, 83207, 84380, 81833]] },
  { name: "Lyra", paths: [[91262, 91971, 92420, 93194, 92791, 91971]] },
  { name: "Northern Cross", paths: [[102098, 100453, 98110, 95947], [97165, 100453, 102488]] },
  { name: "Delphinus", paths: [[101421, 101769, 101958, 102532, 102281, 101769]] },
  { name: "Aquila", paths: [[97278, 97649, 98036], [97649, 95501, 93805], [93747, 95501, 97804, 99473]] },
  { name: "Teapot", paths: [[90185, 89931, 90496, 92041, 93506, 90185], [89931, 88635, 90185], [89931, 92041, 92855, 93864, 93506]] },
];
