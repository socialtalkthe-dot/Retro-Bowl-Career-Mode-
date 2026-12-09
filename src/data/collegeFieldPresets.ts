import { LeagueTeam } from '../types/career';

export interface CollegeFieldPreset {
  uid: number;
  endzoneBg: string;
  endzoneTextColor: string;
  endzoneBorderColor: string;
  endzoneText: string;
  turfPrimary?: string;
  turfSecondary?: string;
  mowedStripes?: boolean;
  surface?: 'GRASS' | 'TURF';
}

export const COLLEGE_FIELD_PRESETS_BY_UID: Record<number, CollegeFieldPreset> = {
  "32": {
    "uid": 32,
    "endzoneBg": "#98002E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#BC9B6A",
    "endzoneText": "EAGLES"
  },
  "33": {
    "uid": 33,
    "endzoneBg": "#F56600",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#522D80",
    "endzoneText": "TIGERS"
  },
  "34": {
    "uid": 34,
    "endzoneBg": "#012169",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "BLUE DEVILS"
  },
  "35": {
    "uid": 35,
    "endzoneBg": "#782F40",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#CEB888",
    "endzoneText": "SEMINOLES"
  },
  "36": {
    "uid": 36,
    "endzoneBg": "#B3A369",
    "endzoneTextColor": "#003057",
    "endzoneBorderColor": "#003057",
    "endzoneText": "YELLOW JACKETS"
  },
  "37": {
    "uid": 37,
    "endzoneBg": "#AD0000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "CARDINALS"
  },
  "38": {
    "uid": 38,
    "endzoneBg": "#005030",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F47321",
    "endzoneText": "HURRICANES"
  },
  "39": {
    "uid": 39,
    "endzoneBg": "#CC0000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "WOLFPACK"
  },
  "40": {
    "uid": 40,
    "endzoneBg": "#4B9CD3",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "TAR HEELS"
  },
  "41": {
    "uid": 41,
    "endzoneBg": "#003594",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFB81C",
    "endzoneText": "PANTHERS"
  },
  "42": {
    "uid": 42,
    "endzoneBg": "#D44500",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000E54",
    "endzoneText": "ORANGE",
    "surface": "TURF"
  },
  "43": {
    "uid": 43,
    "endzoneBg": "#232D4B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F84C1E",
    "endzoneText": "CAVALIERS"
  },
  "44": {
    "uid": 44,
    "endzoneBg": "#630031",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#CF4420",
    "endzoneText": "HOKIES"
  },
  "45": {
    "uid": 45,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#9E7E38",
    "endzoneText": "DEMON DEACONS"
  },
  "46": {
    "uid": 46,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#E00122",
    "endzoneText": "BEARCATS"
  },
  "47": {
    "uid": 47,
    "endzoneBg": "#592A8A",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FDC82F",
    "endzoneText": "PIRATES"
  },
  "48": {
    "uid": 48,
    "endzoneBg": "#C8102E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "COUGARS"
  },
  "49": {
    "uid": 49,
    "endzoneBg": "#003087",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#898D8D",
    "endzoneText": "TIGERS"
  },
  "50": {
    "uid": 50,
    "endzoneBg": "#00205B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#B5A67C",
    "endzoneText": "MIDSHIPMEN"
  },
  "51": {
    "uid": 51,
    "endzoneBg": "#C60C30",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#0033A0",
    "endzoneText": "MUSTANGS"
  },
  "52": {
    "uid": 52,
    "endzoneBg": "#006747",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#CFC493",
    "endzoneText": "BULLS"
  },
  "53": {
    "uid": 53,
    "endzoneBg": "#9E1B32",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#C0C0C0",
    "endzoneText": "OWLS"
  },
  "54": {
    "uid": 54,
    "endzoneBg": "#008E97",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#005837",
    "endzoneText": "GREEN WAVE"
  },
  "55": {
    "uid": 55,
    "endzoneBg": "#007AC1",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#C5B783",
    "endzoneText": "GOLDEN HURRICA"
  },
  "56": {
    "uid": 56,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#BA9B37",
    "endzoneText": "KNIGHTS"
  },
  "57": {
    "uid": 57,
    "endzoneBg": "#154733",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFB81C",
    "endzoneText": "BEARS"
  },
  "58": {
    "uid": 58,
    "endzoneBg": "#C8102E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F1BE48",
    "endzoneText": "CYCLONES"
  },
  "59": {
    "uid": 59,
    "endzoneBg": "#0051BA",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#E8000D",
    "endzoneText": "JAYHAWKS"
  },
  "60": {
    "uid": 60,
    "endzoneBg": "#512888",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "WILDCATS"
  },
  "61": {
    "uid": 61,
    "endzoneBg": "#841617",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FDF9D8",
    "endzoneText": "SOONERS"
  },
  "62": {
    "uid": 62,
    "endzoneBg": "#FF7300",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "COWBOYS"
  },
  "63": {
    "uid": 63,
    "endzoneBg": "#4D1979",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "HORNED FROGS"
  },
  "64": {
    "uid": 64,
    "endzoneBg": "#BF5700",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "LONGHORNS"
  },
  "65": {
    "uid": 65,
    "endzoneBg": "#C8102E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "RED RAIDERS"
  },
  "66": {
    "uid": 66,
    "endzoneBg": "#EAAA00",
    "endzoneTextColor": "#002855",
    "endzoneBorderColor": "#002855",
    "endzoneText": "MOUNTAINEERS"
  },
  "67": {
    "uid": 67,
    "endzoneBg": "#E84A27",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#13294B",
    "endzoneText": "FIGHTING ILLIN"
  },
  "68": {
    "uid": 68,
    "endzoneBg": "#990000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#EEEDEB",
    "endzoneText": "HOOSIERS"
  },
  "69": {
    "uid": 69,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFCD00",
    "endzoneText": "HAWKEYES"
  },
  "70": {
    "uid": 70,
    "endzoneBg": "#E03A3E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFD520",
    "endzoneText": "TERRAPINS"
  },
  "71": {
    "uid": 71,
    "endzoneBg": "#00274C",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFCB05",
    "endzoneText": "WOLVERINES"
  },
  "72": {
    "uid": 72,
    "endzoneBg": "#18453B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "SPARTANS"
  },
  "73": {
    "uid": 73,
    "endzoneBg": "#7A0019",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFCC33",
    "endzoneText": "GOLDEN GOPHERS"
  },
  "74": {
    "uid": 74,
    "endzoneBg": "#D00000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "CORNHUSKERS"
  },
  "75": {
    "uid": 75,
    "endzoneBg": "#4E2A84",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "WILDCATS"
  },
  "76": {
    "uid": 76,
    "endzoneBg": "#BB0000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#666666",
    "endzoneText": "BUCKEYES"
  },
  "77": {
    "uid": 77,
    "endzoneBg": "#041E42",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "NITTANY LIONS"
  },
  "78": {
    "uid": 78,
    "endzoneBg": "#C28E0E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "BOILERMAKERS"
  },
  "79": {
    "uid": 79,
    "endzoneBg": "#CC0033",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "SCARLET KNIGHT"
  },
  "80": {
    "uid": 80,
    "endzoneBg": "#C5050C",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "BADGERS"
  },
  "81": {
    "uid": 81,
    "endzoneBg": "#154734",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#B9975B",
    "endzoneText": "49ERS"
  },
  "82": {
    "uid": 82,
    "endzoneBg": "#081E3F",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#B6862C",
    "endzoneText": "PANTHERS"
  },
  "83": {
    "uid": 83,
    "endzoneBg": "#002855",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#CC0000",
    "endzoneText": "OWLS"
  },
  "84": {
    "uid": 84,
    "endzoneBg": "#0046AD",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#E31B23",
    "endzoneText": "BULLDOGS"
  },
  "85": {
    "uid": 85,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#00A862",
    "endzoneText": "THUNDERING HER"
  },
  "86": {
    "uid": 86,
    "endzoneBg": "#005DAA",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "BLUE RAIDERS"
  },
  "87": {
    "uid": 87,
    "endzoneBg": "#00853E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "MEAN GREEN"
  },
  "88": {
    "uid": 88,
    "endzoneBg": "#041E42",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#7C878E",
    "endzoneText": "MONARCHS"
  },
  "89": {
    "uid": 89,
    "endzoneBg": "#00205B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#C0C0C0",
    "endzoneText": "OWLS"
  },
  "90": {
    "uid": 90,
    "endzoneBg": "#FFC72C",
    "endzoneTextColor": "#000000",
    "endzoneBorderColor": "#000000",
    "endzoneText": "GOLDEN EAGLES"
  },
  "91": {
    "uid": 91,
    "endzoneBg": "#006A4D",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#CC8A00",
    "endzoneText": "BLAZERS"
  },
  "92": {
    "uid": 92,
    "endzoneBg": "#041E42",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FF8200",
    "endzoneText": "MINERS"
  },
  "93": {
    "uid": 93,
    "endzoneBg": "#0C2340",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F15A22",
    "endzoneText": "ROADRUNNERS",
    "surface": "TURF"
  },
  "94": {
    "uid": 94,
    "endzoneBg": "#D50032",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#A2A4A3",
    "endzoneText": "HILLTOPPERS"
  },
  "95": {
    "uid": 95,
    "endzoneBg": "#A6192E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#C41230",
    "endzoneText": "FLAMES"
  },
  "96": {
    "uid": 96,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#BFAF80",
    "endzoneText": "BLACK KNIGHTS"
  },
  "97": {
    "uid": 97,
    "endzoneBg": "#002E5D",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#0062B8",
    "endzoneText": "COUGARS"
  },
  "98": {
    "uid": 98,
    "endzoneBg": "#862633",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#97999B",
    "endzoneText": "AGGIES"
  },
  "99": {
    "uid": 99,
    "endzoneBg": "#0C2340",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#AE9142",
    "endzoneText": "FIGHTING IRISH"
  },
  "100": {
    "uid": 100,
    "endzoneBg": "#041E42",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#E4002B",
    "endzoneText": "HUSKIES"
  },
  "101": {
    "uid": 101,
    "endzoneBg": "#881C1C",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#971B2F",
    "endzoneText": "MINUTEMEN"
  },
  "102": {
    "uid": 102,
    "endzoneBg": "#041E42",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#A89968",
    "endzoneText": "ZIPS"
  },
  "103": {
    "uid": 103,
    "endzoneBg": "#BA0C2F",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "CARDINALS"
  },
  "104": {
    "uid": 104,
    "endzoneBg": "#FE5000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#4F2C1D",
    "endzoneText": "FALCONS"
  },
  "105": {
    "uid": 105,
    "endzoneBg": "#005BBB",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "BULLS"
  },
  "106": {
    "uid": 106,
    "endzoneBg": "#6A0032",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFC82E",
    "endzoneText": "CHIPPEWAS"
  },
  "107": {
    "uid": 107,
    "endzoneBg": "#006633",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "EAGLES",
    "turfPrimary": "#64748B",
    "turfSecondary": "#475569",
    "mowedStripes": true,
    "surface": "TURF"
  },
  "108": {
    "uid": 108,
    "endzoneBg": "#FDC82F",
    "endzoneTextColor": "#0F172A",
    "endzoneBorderColor": "#EAAB00",
    "endzoneText": "GOLDEN FLASHES"
  },
  "109": {
    "uid": 109,
    "endzoneBg": "#BA0C2F",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "REDHAWKS"
  },
  "110": {
    "uid": 110,
    "endzoneBg": "#C8102E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#8A8D8F",
    "endzoneText": "HUSKIES"
  },
  "111": {
    "uid": 111,
    "endzoneBg": "#006A4D",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#CDA077",
    "endzoneText": "BOBCATS"
  },
  "112": {
    "uid": 112,
    "endzoneBg": "#15397F",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFDA00",
    "endzoneText": "ROCKETS"
  },
  "113": {
    "uid": 113,
    "endzoneBg": "#5A3825",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#B5A167",
    "endzoneText": "BRONCOS"
  },
  "114": {
    "uid": 114,
    "endzoneBg": "#0033A0",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "FALCONS"
  },
  "115": {
    "uid": 115,
    "endzoneBg": "#D64309",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#D64309",
    "endzoneText": "BRONCOS",
    "turfPrimary": "#0033A0",
    "turfSecondary": "#00277A",
    "mowedStripes": true,
    "surface": "TURF"
  },
  "116": {
    "uid": 116,
    "endzoneBg": "#2A6833",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#C8C372",
    "endzoneText": "RAMS"
  },
  "117": {
    "uid": 117,
    "endzoneBg": "#D50032",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#002E6D",
    "endzoneText": "BULLDOGS"
  },
  "118": {
    "uid": 118,
    "endzoneBg": "#024731",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "RAINBOW WARRIO"
  },
  "119": {
    "uid": 119,
    "endzoneBg": "#003366",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#807F84",
    "endzoneText": "WOLF PACK"
  },
  "120": {
    "uid": 120,
    "endzoneBg": "#D50032",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#A7A8AA",
    "endzoneText": "LOBOS"
  },
  "121": {
    "uid": 121,
    "endzoneBg": "#A6192E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "AZTECS"
  },
  "122": {
    "uid": 122,
    "endzoneBg": "#0055A2",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#E5A823",
    "endzoneText": "SPARTANS"
  },
  "123": {
    "uid": 123,
    "endzoneBg": "#BA0C2F",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#CAC8C8",
    "endzoneText": "REBELS"
  },
  "124": {
    "uid": 124,
    "endzoneBg": "#041E42",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#8A8D8F",
    "endzoneText": "AGGIES"
  },
  "125": {
    "uid": 125,
    "endzoneBg": "#FFC72C",
    "endzoneTextColor": "#492F24",
    "endzoneBorderColor": "#492F24",
    "endzoneText": "COWBOYS"
  },
  "126": {
    "uid": 126,
    "endzoneBg": "#CC0033",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#003559",
    "endzoneText": "WILDCATS"
  },
  "127": {
    "uid": 127,
    "endzoneBg": "#8C1D40",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFC627",
    "endzoneText": "SUN DEVILS"
  },
  "128": {
    "uid": 128,
    "endzoneBg": "#003262",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FDB515",
    "endzoneText": "GOLDEN BEARS"
  },
  "129": {
    "uid": 129,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#CFB87C",
    "endzoneText": "BUFFALOES"
  },
  "130": {
    "uid": 130,
    "endzoneBg": "#154733",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FEE123",
    "endzoneText": "DUCKS"
  },
  "131": {
    "uid": 131,
    "endzoneBg": "#DC4405",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "BEAVERS"
  },
  "132": {
    "uid": 132,
    "endzoneBg": "#8C1515",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "CARDINAL"
  },
  "133": {
    "uid": 133,
    "endzoneBg": "#2774AE",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F2A900",
    "endzoneText": "BRUINS"
  },
  "134": {
    "uid": 134,
    "endzoneBg": "#9D2235",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFCC00",
    "endzoneText": "TROJANS"
  },
  "135": {
    "uid": 135,
    "endzoneBg": "#CC0000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "UTES"
  },
  "136": {
    "uid": 136,
    "endzoneBg": "#4B2E83",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#B7A57A",
    "endzoneText": "HUSKIES"
  },
  "137": {
    "uid": 137,
    "endzoneBg": "#981E32",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#5E6A71",
    "endzoneText": "COUGARS"
  },
  "138": {
    "uid": 138,
    "endzoneBg": "#9E1B32",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "CRIMSON TIDE"
  },
  "139": {
    "uid": 139,
    "endzoneBg": "#9D2235",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "RAZORBACKS"
  },
  "140": {
    "uid": 140,
    "endzoneBg": "#0C2340",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#E87722",
    "endzoneText": "TIGERS"
  },
  "141": {
    "uid": 141,
    "endzoneBg": "#0021A5",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FA4616",
    "endzoneText": "GATORS"
  },
  "142": {
    "uid": 142,
    "endzoneBg": "#BA0C2F",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "BULLDOGS"
  },
  "143": {
    "uid": 143,
    "endzoneBg": "#0033A0",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "WILDCATS"
  },
  "144": {
    "uid": 144,
    "endzoneBg": "#FDD023",
    "endzoneTextColor": "#461D7C",
    "endzoneBorderColor": "#461D7C",
    "endzoneText": "TIGERS"
  },
  "145": {
    "uid": 145,
    "endzoneBg": "#660000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "BULLDOGS"
  },
  "146": {
    "uid": 146,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F1B82D",
    "endzoneText": "TIGERS"
  },
  "147": {
    "uid": 147,
    "endzoneBg": "#CE1126",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#14213D",
    "endzoneText": "REBELS"
  },
  "148": {
    "uid": 148,
    "endzoneBg": "#73000A",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "GAMECOCKS"
  },
  "149": {
    "uid": 149,
    "endzoneBg": "#FF8200",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "VOLUNTEERS"
  },
  "150": {
    "uid": 150,
    "endzoneBg": "#500000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "AGGIES"
  },
  "151": {
    "uid": 151,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#866D4B",
    "endzoneText": "COMMODORES"
  },
  "152": {
    "uid": 152,
    "endzoneBg": "#FFCC00",
    "endzoneTextColor": "#000000",
    "endzoneBorderColor": "#000000",
    "endzoneText": "MOUNTAINEERS"
  },
  "153": {
    "uid": 153,
    "endzoneBg": "#CC092F",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "RED WOLVES"
  },
  "154": {
    "uid": 154,
    "endzoneBg": "#006F71",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#A27752",
    "endzoneText": "CHANTICLEERS",
    "turfPrimary": "#006F71",
    "turfSecondary": "#005254",
    "mowedStripes": true,
    "surface": "TURF"
  },
  "155": {
    "uid": 155,
    "endzoneBg": "#041E42",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#A3AAAE",
    "endzoneText": "EAGLES"
  },
  "156": {
    "uid": 156,
    "endzoneBg": "#0033A0",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#C60C30",
    "endzoneText": "PANTHERS"
  },
  "157": {
    "uid": 157,
    "endzoneBg": "#D50032",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "RAGIN' CAJUNS"
  },
  "158": {
    "uid": 158,
    "endzoneBg": "#862633",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FDB913",
    "endzoneText": "WARHAWKS"
  },
  "159": {
    "uid": 159,
    "endzoneBg": "#041E42",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#BF0D3E",
    "endzoneText": "JAGUARS"
  },
  "160": {
    "uid": 160,
    "endzoneBg": "#501214",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#9DA6AB",
    "endzoneText": "BOBCATS"
  },
  "161": {
    "uid": 161,
    "endzoneBg": "#841617",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "TROJANS"
  },
  "162": {
    "uid": 162,
    "endzoneBg": "#450084",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#CBB677",
    "endzoneText": "DUKES"
  },
  "163": {
    "uid": 163,
    "endzoneBg": "#C41E3A",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "GOVERNORS"
  },
  "164": {
    "uid": 164,
    "endzoneBg": "#4F2D7F",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#818A8F",
    "endzoneText": "BEARS",
    "turfPrimary": "#4F2D7F",
    "turfSecondary": "#818A8F",
    "mowedStripes": true,
    "surface": "TURF"
  },
  "165": {
    "uid": 165,
    "endzoneBg": "#660819",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "COLONELS"
  },
  "166": {
    "uid": 166,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#A30D26",
    "endzoneText": "GAMECOCKS"
  },
  "167": {
    "uid": 167,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFCC00",
    "endzoneText": "OWLS"
  },
  "168": {
    "uid": 168,
    "endzoneBg": "#46166B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#DB9F11",
    "endzoneText": "LIONS"
  },
  "169": {
    "uid": 169,
    "endzoneBg": "#1E4D2B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFE395",
    "endzoneText": "MUSTANGS"
  },
  "170": {
    "uid": 170,
    "endzoneBg": "#231F20",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#6D6E71",
    "endzoneText": "EAGLES",
    "turfPrimary": "#A10022",
    "turfSecondary": "#85001C",
    "mowedStripes": true,
    "surface": "TURF"
  },
  "171": {
    "uid": 171,
    "endzoneBg": "#B3995D",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#EAAB00",
    "endzoneText": "VANDALS",
    "surface": "TURF"
  },
  "172": {
    "uid": 172,
    "endzoneBg": "#FF671F",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F9A81A",
    "endzoneText": "BENGALS",
    "surface": "TURF"
  },
  "173": {
    "uid": 173,
    "endzoneBg": "#660033",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "GRIZZLIES"
  },
  "174": {
    "uid": 174,
    "endzoneBg": "#00205B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#B9975B",
    "endzoneText": "BOBCATS"
  },
  "175": {
    "uid": 175,
    "endzoneBg": "#003466",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFD200",
    "endzoneText": "LUMBERJACKS",
    "surface": "TURF"
  },
  "176": {
    "uid": 176,
    "endzoneBg": "#013C65",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F6B000",
    "endzoneText": "BEARS"
  },
  "177": {
    "uid": 177,
    "endzoneBg": "#154734",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "VIKINGS"
  },
  "178": {
    "uid": 178,
    "endzoneBg": "#043927",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#C4B581",
    "endzoneText": "HORNETS"
  },
  "179": {
    "uid": 179,
    "endzoneBg": "#002855",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#B3A369",
    "endzoneText": "AGGIES"
  },
  "180": {
    "uid": 180,
    "endzoneBg": "#4B2682",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#A1A1A4",
    "endzoneText": "WILDCATS"
  },
  "181": {
    "uid": 181,
    "endzoneBg": "#231F20",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#69BB8C",
    "endzoneText": "BULLDOGS"
  },
  "182": {
    "uid": 182,
    "endzoneBg": "#FF8931",
    "endzoneTextColor": "#0F172A",
    "endzoneBorderColor": "#FFFF00",
    "endzoneText": "FIGHTING CAMEL"
  },
  "183": {
    "uid": 183,
    "endzoneBg": "#2E3192",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "BUCCANEERS"
  },
  "184": {
    "uid": 184,
    "endzoneBg": "#C12535",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFA800",
    "endzoneText": "RUNNIN' BULLDO"
  },
  "185": {
    "uid": 185,
    "endzoneBg": "#F3B237",
    "endzoneTextColor": "#003D6D",
    "endzoneBorderColor": "#003D6D",
    "endzoneText": "AGGIES"
  },
  "186": {
    "uid": 186,
    "endzoneBg": "#00214D",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#A6192E",
    "endzoneText": "COLONIALS"
  },
  "187": {
    "uid": 187,
    "endzoneBg": "#3D2777",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#EEB211",
    "endzoneText": "GREAT DANES"
  },
  "188": {
    "uid": 188,
    "endzoneBg": "#00539F",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFDD31",
    "endzoneText": "BLUE HENS"
  },
  "189": {
    "uid": 189,
    "endzoneBg": "#73000A",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#B59A57",
    "endzoneText": "PHOENIX"
  },
  "190": {
    "uid": 190,
    "endzoneBg": "#0067AC",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "PIRATES"
  },
  "191": {
    "uid": 191,
    "endzoneBg": "#127DBE",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#B0D7FF",
    "endzoneText": "BLACK BEARS"
  },
  "192": {
    "uid": 192,
    "endzoneBg": "#004990",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#BBBCBC",
    "endzoneText": "WILDCATS"
  },
  "193": {
    "uid": 193,
    "endzoneBg": "#3691C6",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#003559",
    "endzoneText": "RAMS"
  },
  "194": {
    "uid": 194,
    "endzoneBg": "#9E0712",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#003256",
    "endzoneText": "SPIDERS"
  },
  "195": {
    "uid": 195,
    "endzoneBg": "#990000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#16243E",
    "endzoneText": "SEAWOLVES"
  },
  "196": {
    "uid": 196,
    "endzoneBg": "#FFC229",
    "endzoneTextColor": "#3C3C3C",
    "endzoneBorderColor": "#3C3C3C",
    "endzoneText": "TIGERS"
  },
  "197": {
    "uid": 197,
    "endzoneBg": "#00205B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#13B5EA",
    "endzoneText": "WILDCATS"
  },
  "198": {
    "uid": 198,
    "endzoneBg": "#115740",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F0B323",
    "endzoneText": "TRIBE"
  },
  "199": {
    "uid": 199,
    "endzoneBg": "#4E3629",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#7C2529",
    "endzoneText": "BEARS"
  },
  "200": {
    "uid": 200,
    "endzoneBg": "#003865",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#9BCBEB",
    "endzoneText": "LIONS"
  },
  "201": {
    "uid": 201,
    "endzoneBg": "#B31B1B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#5E3920",
    "endzoneText": "BIG RED"
  },
  "202": {
    "uid": 202,
    "endzoneBg": "#046A38",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "BIG GREEN"
  },
  "203": {
    "uid": 203,
    "endzoneBg": "#A51C30",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "CRIMSON"
  },
  "204": {
    "uid": 204,
    "endzoneBg": "#011F5B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "QUAKERS"
  },
  "205": {
    "uid": 205,
    "endzoneBg": "#FF671F",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "TIGERS"
  },
  "206": {
    "uid": 206,
    "endzoneBg": "#00356B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "BULLDOGS"
  },
  "207": {
    "uid": 207,
    "endzoneBg": "#FF3630",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#72CDF4",
    "endzoneText": "HORNETS"
  },
  "208": {
    "uid": 208,
    "endzoneBg": "#9E0B0E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#E51937",
    "endzoneText": "BISON"
  },
  "209": {
    "uid": 209,
    "endzoneBg": "#014786",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F47937",
    "endzoneText": "BEARS"
  },
  "210": {
    "uid": 210,
    "endzoneBg": "#046546",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F3D03E",
    "endzoneText": "SPARTANS"
  },
  "211": {
    "uid": 211,
    "endzoneBg": "#880023",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#8E9093",
    "endzoneText": "EAGLES"
  },
  "212": {
    "uid": 212,
    "endzoneBg": "#7D1315",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#001A72",
    "endzoneText": "BULLDOGS"
  },
  "213": {
    "uid": 213,
    "endzoneBg": "#CE1126",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F9DD16",
    "endzoneText": "REDBIRDS"
  },
  "214": {
    "uid": 214,
    "endzoneBg": "#00669A",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "SYCAMORES"
  },
  "215": {
    "uid": 215,
    "endzoneBg": "#5E0009",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F1B82D",
    "endzoneText": "BEARS"
  },
  "216": {
    "uid": 216,
    "endzoneBg": "#00A26B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#AAAEAD",
    "endzoneText": "FIGHTING HAWKS",
    "surface": "TURF"
  },
  "217": {
    "uid": 217,
    "endzoneBg": "#0A5640",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFC72A",
    "endzoneText": "BISON",
    "surface": "TURF"
  },
  "218": {
    "uid": 218,
    "endzoneBg": "#473282",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFCC00",
    "endzoneText": "PANTHERS",
    "surface": "TURF"
  },
  "219": {
    "uid": 219,
    "endzoneBg": "#AD0000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#B4B4B4",
    "endzoneText": "COYOTES",
    "surface": "TURF"
  },
  "220": {
    "uid": 220,
    "endzoneBg": "#005DAB",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFD100",
    "endzoneText": "JACKRABBITS"
  },
  "221": {
    "uid": 221,
    "endzoneBg": "#85283D",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "SALUKIS"
  },
  "222": {
    "uid": 222,
    "endzoneBg": "#4E1E8A",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFCC00",
    "endzoneText": "LEATHERNECKS"
  },
  "223": {
    "uid": 223,
    "endzoneBg": "#E51936",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F3D54E",
    "endzoneText": "PENGUINS"
  },
  "224": {
    "uid": 224,
    "endzoneBg": "#1B49A2",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#CFD4D8",
    "endzoneText": "BLUE DEVILS"
  },
  "225": {
    "uid": 225,
    "endzoneBg": "#002D62",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#BA0C2F",
    "endzoneText": "DUKES"
  },
  "226": {
    "uid": 226,
    "endzoneBg": "#69B3E7",
    "endzoneTextColor": "#0F172A",
    "endzoneBorderColor": "#FFC72C",
    "endzoneText": "SHARKS"
  },
  "227": {
    "uid": 227,
    "endzoneBg": "#003767",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FDB813",
    "endzoneText": "WARRIORS"
  },
  "228": {
    "uid": 228,
    "endzoneBg": "#A40012",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#B1B3B6",
    "endzoneText": "PIONEERS"
  },
  "229": {
    "uid": 229,
    "endzoneBg": "#BD1F25",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "RED FLASH"
  },
  "230": {
    "uid": 230,
    "endzoneBg": "#2F2975",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "SKYHAWKS"
  },
  "231": {
    "uid": 231,
    "endzoneBg": "#00483A",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#B9BBBD",
    "endzoneText": "SEAHAWKS"
  },
  "232": {
    "uid": 232,
    "endzoneBg": "#0675D0",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#004B83",
    "endzoneText": "PANTHERS"
  },
  "233": {
    "uid": 233,
    "endzoneBg": "#101820",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#B5A26A",
    "endzoneText": "LIONS"
  },
  "234": {
    "uid": 234,
    "endzoneBg": "#002148",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFCD00",
    "endzoneText": "RACERS"
  },
  "235": {
    "uid": 235,
    "endzoneBg": "#CC0000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#C8102E",
    "endzoneText": "REDHAWKS"
  },
  "236": {
    "uid": 236,
    "endzoneBg": "#383C84",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "TIGERS"
  },
  "237": {
    "uid": 237,
    "endzoneBg": "#5A4099",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFDD00",
    "endzoneText": "GOLDEN EAGLES"
  },
  "238": {
    "uid": 238,
    "endzoneBg": "#FF6700",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#002A5B",
    "endzoneText": "SKYHAWKS"
  },
  "239": {
    "uid": 239,
    "endzoneBg": "#000060",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#E87722",
    "endzoneText": "BISON"
  },
  "240": {
    "uid": 240,
    "endzoneBg": "#8B011D",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#5A646E",
    "endzoneText": "RAIDERS"
  },
  "241": {
    "uid": 241,
    "endzoneBg": "#830032",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "RAMS"
  },
  "242": {
    "uid": 242,
    "endzoneBg": "#110E42",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#8D817B",
    "endzoneText": "HOYAS"
  },
  "243": {
    "uid": 243,
    "endzoneBg": "#602D89",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "CRUSADERS"
  },
  "244": {
    "uid": 244,
    "endzoneBg": "#790000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#98002E",
    "endzoneText": "LEOPARDS"
  },
  "245": {
    "uid": 245,
    "endzoneBg": "#6C2B2A",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "MOUNTAIN HAWKS"
  },
  "246": {
    "uid": 246,
    "endzoneBg": "#0D1361",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#D1E0D7",
    "endzoneText": "BULLDOGS"
  },
  "247": {
    "uid": 247,
    "endzoneBg": "#E51937",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FF0000",
    "endzoneText": "WILDCATS"
  },
  "248": {
    "uid": 248,
    "endzoneBg": "#004B8D",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "FLYERS"
  },
  "249": {
    "uid": 249,
    "endzoneBg": "#004477",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#00A3E0",
    "endzoneText": "BULLDOGS"
  },
  "250": {
    "uid": 250,
    "endzoneBg": "#E53730",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#B2B2B2",
    "endzoneText": "RED FOXES"
  },
  "251": {
    "uid": 251,
    "endzoneBg": "#094FA3",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#005EB8",
    "endzoneText": "EAGLES"
  },
  "252": {
    "uid": 252,
    "endzoneBg": "#194896",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#9D2235",
    "endzoneText": "BLUE HOSE"
  },
  "253": {
    "uid": 253,
    "endzoneBg": "#512773",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F4BD47",
    "endzoneText": "TOMMIES"
  },
  "254": {
    "uid": 254,
    "endzoneBg": "#2F99D4",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#84BCE8",
    "endzoneText": "TOREROS"
  },
  "255": {
    "uid": 255,
    "endzoneBg": "#18581C",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#00523E",
    "endzoneText": "HATTERS"
  },
  "256": {
    "uid": 256,
    "endzoneBg": "#794500",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFD204",
    "endzoneText": "BEACONS"
  },
  "257": {
    "uid": 257,
    "endzoneBg": "#00386B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#E0AA0F",
    "endzoneText": "MOCS"
  },
  "258": {
    "uid": 258,
    "endzoneBg": "#002B5C",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#1F3A60",
    "endzoneText": "BULLDOGS"
  },
  "259": {
    "uid": 259,
    "endzoneBg": "#002D61",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFC72C",
    "endzoneText": "BUCCANEERS"
  },
  "260": {
    "uid": 260,
    "endzoneBg": "#4A2184",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FA4616",
    "endzoneText": "PALADINS"
  },
  "261": {
    "uid": 261,
    "endzoneBg": "#FF7F29",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "BEARS"
  },
  "262": {
    "uid": 262,
    "endzoneBg": "#005485",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#C4161D",
    "endzoneText": "BULLDOGS"
  },
  "263": {
    "uid": 263,
    "endzoneBg": "#492F91",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#C1A875",
    "endzoneText": "CATAMOUNTS"
  },
  "264": {
    "uid": 264,
    "endzoneBg": "#533B23",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#C7B37F",
    "endzoneText": "TERRIERS"
  },
  "265": {
    "uid": 265,
    "endzoneBg": "#E52D37",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFD520",
    "endzoneText": "KEYDETS"
  },
  "266": {
    "uid": 266,
    "endzoneBg": "#273A80",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#C64027",
    "endzoneText": "HUSKIES"
  },
  "267": {
    "uid": 267,
    "endzoneBg": "#CB333B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FF0000",
    "endzoneText": "CARDINALS"
  },
  "268": {
    "uid": 268,
    "endzoneBg": "#ED1B2E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "CARDINALS"
  },
  "269": {
    "uid": 269,
    "endzoneBg": "#00529C",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFD204",
    "endzoneText": "COWBOYS"
  },
  "270": {
    "uid": 270,
    "endzoneBg": "#C41230",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#72808A",
    "endzoneText": "COLONELS"
  },
  "271": {
    "uid": 271,
    "endzoneBg": "#492F91",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FF6600",
    "endzoneText": "DEMONS"
  },
  "272": {
    "uid": 272,
    "endzoneBg": "#007550",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FAAA00",
    "endzoneText": "LIONS"
  },
  "273": {
    "uid": 273,
    "endzoneBg": "#003865",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F1B20F",
    "endzoneText": "LIONS"
  },
  "274": {
    "uid": 274,
    "endzoneBg": "#660000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "BULLDOGS"
  },
  "275": {
    "uid": 275,
    "endzoneBg": "#E9A900",
    "endzoneTextColor": "#231F20",
    "endzoneBorderColor": "#231F20",
    "endzoneText": "HORNETS"
  },
  "276": {
    "uid": 276,
    "endzoneBg": "#7B1831",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#6F263D",
    "endzoneText": "WILDCATS"
  },
  "277": {
    "uid": 277,
    "endzoneBg": "#EE7624",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#1B5633",
    "endzoneText": "RATTLERS"
  },
  "278": {
    "uid": 278,
    "endzoneBg": "#123297",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#008ED6",
    "endzoneText": "TIGERS"
  },
  "279": {
    "uid": 279,
    "endzoneBg": "#005328",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#E51937",
    "endzoneText": "DELTA DEVILS"
  },
  "280": {
    "uid": 280,
    "endzoneBg": "#4B0058",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#4B306A",
    "endzoneText": "BRAVES"
  },
  "281": {
    "uid": 281,
    "endzoneBg": "#E0AA0F",
    "endzoneTextColor": "#E31837",
    "endzoneBorderColor": "#E31837",
    "endzoneText": "GOLDEN LIONS"
  },
  "282": {
    "uid": 282,
    "endzoneBg": "#EE8601",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#101008",
    "endzoneText": "TIGERS"
  },
  "283": {
    "uid": 283,
    "endzoneBg": "#5A185C",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFCC33",
    "endzoneText": "PANTHERS"
  },
  "284": {
    "uid": 284,
    "endzoneBg": "#004B97",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFCE34",
    "endzoneText": "JAGUARS"
  },
  "285": {
    "uid": 285,
    "endzoneBg": "#6A0403",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#9DA6AB",
    "endzoneText": "TIGERS"
  },
  "286": {
    "uid": 286,
    "endzoneBg": "#4F2170",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#C5C5C5",
    "endzoneText": "WILDCATS"
  },
  "287": {
    "uid": 287,
    "endzoneBg": "#E35205",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "BEARKATS"
  },
  "288": {
    "uid": 288,
    "endzoneBg": "#C41425",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFA800",
    "endzoneText": "THUNDERBIRDS"
  },
  "289": {
    "uid": 289,
    "endzoneBg": "#393996",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "LUMBERJACKS"
  },
  "290": {
    "uid": 290,
    "endzoneBg": "#472783",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "TEXANS"
  },
  "291": {
    "uid": 291,
    "endzoneBg": "#BA1C21",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#003058",
    "endzoneText": "TRAILBLAZERS"
  },
  "292": {
    "uid": 292,
    "endzoneBg": "#051844",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#53565A",
    "endzoneText": "HAWKS"
  },
  "293": {
    "uid": 293,
    "endzoneBg": "#07594D",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "LAKERS"
  },
  "294": {
    "uid": 294,
    "endzoneBg": "#0065A6",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#E22B28",
    "endzoneText": "WOLVES"
  },
  "295": {
    "uid": 295,
    "endzoneBg": "#041E42",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFC72C",
    "endzoneText": "CHARGERS"
  },
  "296": {
    "uid": 296,
    "endzoneBg": "#FFA300",
    "endzoneTextColor": "#646469",
    "endzoneBorderColor": "#646469",
    "endzoneText": "VAQUEROS"
  },
  "297": {
    "uid": 297,
    "endzoneBg": "#006666",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#767676",
    "endzoneText": "MAROONS"
  },
  "298": {
    "uid": 298,
    "endzoneBg": "#007DC3",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#00A346",
    "endzoneText": "ARGONAUTS"
  },
  "299": {
    "uid": 299,
    "endzoneBg": "#13294B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#B9975B",
    "endzoneText": "BIG BLUES"
  },
  "300": {
    "uid": 300,
    "endzoneBg": "#010101",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#EAAA00",
    "endzoneText": "BULLDOGS"
  },
  "301": {
    "uid": 301,
    "endzoneBg": "#0039A6",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "VIKINGS"
  },
  "302": {
    "uid": 302,
    "endzoneBg": "#1468B2",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "BRONCOS"
  },
  "303": {
    "uid": 303,
    "endzoneBg": "#051C2C",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F1C400",
    "endzoneText": "GOLDEN BULLS"
  },
  "304": {
    "uid": 304,
    "endzoneBg": "#001674",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FF6D00",
    "endzoneText": "LIONS"
  },
  "305": {
    "uid": 305,
    "endzoneBg": "#8DB9CA",
    "endzoneTextColor": "#010101",
    "endzoneBorderColor": "#010101",
    "endzoneText": "BLUE BEARS"
  },
  "306": {
    "uid": 306,
    "endzoneBg": "#862633",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#CC8A00",
    "endzoneText": "BEARS"
  },
  "307": {
    "uid": 307,
    "endzoneBg": "#E35205",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#003087",
    "endzoneText": "TROJANS"
  },
  "308": {
    "uid": 308,
    "endzoneBg": "#9B2743",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#8D9093",
    "endzoneText": "PANTHERS"
  },
  "309": {
    "uid": 309,
    "endzoneBg": "#C8102E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "RAMS"
  },
  "310": {
    "uid": 310,
    "endzoneBg": "#992244",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFD200",
    "endzoneText": "GOLDEN EAGLES"
  },
  "311": {
    "uid": 311,
    "endzoneBg": "#74033B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#86949F",
    "endzoneText": "MOUNTAIN LIONS"
  },
  "312": {
    "uid": 312,
    "endzoneBg": "#6F313C",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "FIGHTING FALCO"
  },
  "313": {
    "uid": 313,
    "endzoneBg": "#BA0C2F",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#010101",
    "endzoneText": "BOBCATS"
  },
  "314": {
    "uid": 314,
    "endzoneBg": "#0051BA",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "PIONEERS"
  },
  "315": {
    "uid": 315,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFCD32",
    "endzoneText": "HILLTOPPERS"
  },
  "316": {
    "uid": 316,
    "endzoneBg": "#CFAB2B",
    "endzoneTextColor": "#010101",
    "endzoneBorderColor": "#010101",
    "endzoneText": "YELLOW JACKETS"
  },
  "317": {
    "uid": 317,
    "endzoneBg": "#FF4C00",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#010101",
    "endzoneText": "BOBCATS"
  },
  "318": {
    "uid": 318,
    "endzoneBg": "#E71636",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FCBF17",
    "endzoneText": "CARDINALS"
  },
  "319": {
    "uid": 319,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFB60F",
    "endzoneText": "YELLOW JACKETS"
  },
  "320": {
    "uid": 320,
    "endzoneBg": "#004B87",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "GREYHOUNDS"
  },
  "321": {
    "uid": 321,
    "endzoneBg": "#1B5FAA",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#88898A",
    "endzoneText": "FALCONS"
  },
  "322": {
    "uid": 322,
    "endzoneBg": "#A91938",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#6D6E71",
    "endzoneText": "RAVENS"
  },
  "323": {
    "uid": 323,
    "endzoneBg": "#002D72",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFC72C",
    "endzoneText": "SETTERS"
  },
  "324": {
    "uid": 324,
    "endzoneBg": "#632D4F",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FF8300",
    "endzoneText": "EAGLES"
  },
  "325": {
    "uid": 325,
    "endzoneBg": "#002B5C",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "HAWKS"
  },
  "326": {
    "uid": 326,
    "endzoneBg": "#001489",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#485CC7",
    "endzoneText": "OWLS"
  },
  "327": {
    "uid": 327,
    "endzoneBg": "#860037",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FED356",
    "endzoneText": "HUSKIES"
  },
  "328": {
    "uid": 328,
    "endzoneBg": "#DA291C",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "VULCANS"
  },
  "329": {
    "uid": 329,
    "endzoneBg": "#003366",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#97824A",
    "endzoneText": "GOLDEN EAGLES"
  },
  "330": {
    "uid": 330,
    "endzoneBg": "#DB0436",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "WARRIORS"
  },
  "331": {
    "uid": 331,
    "endzoneBg": "#BA1418",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#808080",
    "endzoneText": "FIGHTING SCOTS"
  },
  "332": {
    "uid": 332,
    "endzoneBg": "#B20838",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FCB041",
    "endzoneText": "GOLDEN KNIGHTS"
  },
  "333": {
    "uid": 333,
    "endzoneBg": "#AB2941",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#E4E4E4",
    "endzoneText": "CRIMSON HAWKS"
  },
  "334": {
    "uid": 334,
    "endzoneBg": "#6F1A31",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#9C9B65",
    "endzoneText": "GOLDEN BEARS"
  },
  "335": {
    "uid": 335,
    "endzoneBg": "#8F001E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "BALD EAGLES"
  },
  "336": {
    "uid": 336,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#EEB111",
    "endzoneText": "MARAUDERS"
  },
  "337": {
    "uid": 337,
    "endzoneBg": "#CF1141",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFD87D",
    "endzoneText": "GRIFFINS"
  },
  "338": {
    "uid": 338,
    "endzoneBg": "#081F3F",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#C1B45E",
    "endzoneText": "RAMS"
  },
  "339": {
    "uid": 339,
    "endzoneBg": "#EE3A43",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#0D223F",
    "endzoneText": "RAIDERS"
  },
  "340": {
    "uid": 340,
    "endzoneBg": "#016F54",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "THE ROCK"
  },
  "341": {
    "uid": 341,
    "endzoneBg": "#621B7B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F9B118",
    "endzoneText": "GOLDEN RAMS"
  },
  "342": {
    "uid": 342,
    "endzoneBg": "#003082",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "BULLDOGS"
  },
  "343": {
    "uid": 343,
    "endzoneBg": "#002C5F",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "HAWKS"
  },
  "344": {
    "uid": 344,
    "endzoneBg": "#782F40",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#B8A46A",
    "endzoneText": "FLYING FLEET"
  },
  "345": {
    "uid": 345,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#B4975A",
    "endzoneText": "PANTHERS"
  },
  "346": {
    "uid": 346,
    "endzoneBg": "#D60036",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#231F20",
    "endzoneText": "TRAILBLAZERS"
  },
  "347": {
    "uid": 347,
    "endzoneBg": "#2F63B7",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "HAWKS"
  },
  "348": {
    "uid": 348,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#947843",
    "endzoneText": "BRAVES"
  },
  "349": {
    "uid": 349,
    "endzoneBg": "#010101",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#8C714C",
    "endzoneText": "TROJANS"
  },
  "350": {
    "uid": 350,
    "endzoneBg": "#F4731C",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#0C2950",
    "endzoneText": "EAGLES"
  },
  "351": {
    "uid": 351,
    "endzoneBg": "#002969",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#CF142B",
    "endzoneText": "INDIANS"
  },
  "352": {
    "uid": 352,
    "endzoneBg": "#002D72",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFC72C",
    "endzoneText": "WASPS"
  },
  "353": {
    "uid": 353,
    "endzoneBg": "#810027",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "BEARS"
  },
  "354": {
    "uid": 354,
    "endzoneBg": "#222861",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#EEC61A",
    "endzoneText": "LIONS"
  },
  "355": {
    "uid": 355,
    "endzoneBg": "#CE0E2D",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#898A8D",
    "endzoneText": "WOLVES"
  },
  "356": {
    "uid": 356,
    "endzoneBg": "#F25424",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "PIONEERS"
  },
  "357": {
    "uid": 357,
    "endzoneBg": "#CC0033",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#636363",
    "endzoneText": "CAVALIERS"
  },
  "358": {
    "uid": 358,
    "endzoneBg": "#0A0F2D",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#C5B358",
    "endzoneText": "BULLDOGS"
  },
  "359": {
    "uid": 359,
    "endzoneBg": "#0039A6",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#EAAB00",
    "endzoneText": "GOLDEN RAMS"
  },
  "360": {
    "uid": 360,
    "endzoneBg": "#025399",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F3CF3E",
    "endzoneText": "YELLOW JACKETS"
  },
  "361": {
    "uid": 361,
    "endzoneBg": "#800080",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFD700",
    "endzoneText": "TIGERS"
  },
  "362": {
    "uid": 362,
    "endzoneBg": "#46132D",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#E8C31C",
    "endzoneText": "MARAUDERS"
  },
  "363": {
    "uid": 363,
    "endzoneBg": "#E91D25",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "PANTHERS"
  },
  "364": {
    "uid": 364,
    "endzoneBg": "#782A81",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#EC6728",
    "endzoneText": "TIGERS"
  },
  "365": {
    "uid": 365,
    "endzoneBg": "#205097",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#EAAA00",
    "endzoneText": "WILDCATS"
  },
  "366": {
    "uid": 366,
    "endzoneBg": "#056839",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFDE16",
    "endzoneText": "THOROBREDS"
  },
  "367": {
    "uid": 367,
    "endzoneBg": "#C51F33",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#0C314C",
    "endzoneText": "DRAGONS"
  },
  "368": {
    "uid": 368,
    "endzoneBg": "#4D2165",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#D8D10F",
    "endzoneText": "GOLDEN BEARS"
  },
  "369": {
    "uid": 369,
    "endzoneBg": "#8B2433",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "MAROON TIGERS"
  },
  "370": {
    "uid": 370,
    "endzoneBg": "#002395",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FF5800",
    "endzoneText": "TIGERS"
  },
  "371": {
    "uid": 371,
    "endzoneBg": "#A32035",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#EBA900",
    "endzoneText": "GOLDEN TIGERS"
  },
  "372": {
    "uid": 372,
    "endzoneBg": "#00753E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "STATESMEN"
  },
  "373": {
    "uid": 373,
    "endzoneBg": "#DA1A32",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "BLAZERS"
  },
  "374": {
    "uid": 374,
    "endzoneBg": "#A6192E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "TIGERS"
  },
  "375": {
    "uid": 375,
    "endzoneBg": "#D5160C",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "PANTHERS"
  },
  "376": {
    "uid": 376,
    "endzoneBg": "#BA0C2F",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FCC917",
    "endzoneText": "BULLDOGS"
  },
  "377": {
    "uid": 377,
    "endzoneBg": "#0033A0",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "LAKERS"
  },
  "378": {
    "uid": 378,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFCD00",
    "endzoneText": "HUSKIES"
  },
  "379": {
    "uid": 379,
    "endzoneBg": "#095339",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFC425",
    "endzoneText": "WILDCATS"
  },
  "380": {
    "uid": 380,
    "endzoneBg": "#008852",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#414142",
    "endzoneText": "LAKERS"
  },
  "381": {
    "uid": 381,
    "endzoneBg": "#AC162A",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "CARDINALS"
  },
  "382": {
    "uid": 382,
    "endzoneBg": "#008168",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#D4A637",
    "endzoneText": "WARRIORS"
  },
  "383": {
    "uid": 383,
    "endzoneBg": "#AB0033",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#BCBCBC",
    "endzoneText": "GREYHOUNDS"
  },
  "384": {
    "uid": 384,
    "endzoneBg": "#182744",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "BLUE TIGERS"
  },
  "385": {
    "uid": 385,
    "endzoneBg": "#592C82",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#BA9D17",
    "endzoneText": "BEARCATS"
  },
  "386": {
    "uid": 386,
    "endzoneBg": "#124734",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#D1B888",
    "endzoneText": "MINERS"
  },
  "387": {
    "uid": 387,
    "endzoneBg": "#512C1E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFC658",
    "endzoneText": "HAWKS"
  },
  "388": {
    "uid": 388,
    "endzoneBg": "#4A217E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#C2C6C9",
    "endzoneText": "BEARCATS"
  },
  "389": {
    "uid": 389,
    "endzoneBg": "#510C76",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#00A8E2",
    "endzoneText": "BULLDOGS"
  },
  "390": {
    "uid": 390,
    "endzoneBg": "#90C7E7",
    "endzoneTextColor": "#001F60",
    "endzoneBorderColor": "#001F60",
    "endzoneText": "PEACOCKS"
  },
  "391": {
    "uid": 391,
    "endzoneBg": "#E4002B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFC72C",
    "endzoneText": "CARDINALS"
  },
  "392": {
    "uid": 392,
    "endzoneBg": "#5C0F8C",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFC72A",
    "endzoneText": "EAGLES"
  },
  "393": {
    "uid": 393,
    "endzoneBg": "#101820",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#EE7624",
    "endzoneText": "OILERS"
  },
  "394": {
    "uid": 394,
    "endzoneBg": "#003A70",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "CHARGERS"
  },
  "395": {
    "uid": 395,
    "endzoneBg": "#392082",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#A7A8AA",
    "endzoneText": "PANTHERS"
  },
  "396": {
    "uid": 396,
    "endzoneBg": "#124734",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "STORM"
  },
  "397": {
    "uid": 397,
    "endzoneBg": "#041E42",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#9BCBEB",
    "endzoneText": "TIMBERWOLVES"
  },
  "398": {
    "uid": 398,
    "endzoneBg": "#101820",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFC72A",
    "endzoneText": "PANTHERS"
  },
  "399": {
    "uid": 399,
    "endzoneBg": "#003594",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#8C8F91",
    "endzoneText": "SAINTS"
  },
  "400": {
    "uid": 400,
    "endzoneBg": "#154734",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#DAAA00",
    "endzoneText": "DRAGONS"
  },
  "401": {
    "uid": 401,
    "endzoneBg": "#6D0020",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#B39759",
    "endzoneText": "CAVALIERS"
  },
  "402": {
    "uid": 402,
    "endzoneBg": "#0E1B3B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FCD006",
    "endzoneText": "VIKINGS"
  },
  "403": {
    "uid": 403,
    "endzoneBg": "#004D43",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "BEAVERS"
  },
  "404": {
    "uid": 404,
    "endzoneBg": "#0A3154",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#DDAD25",
    "endzoneText": "GOLDEN BEARS"
  },
  "405": {
    "uid": 405,
    "endzoneBg": "#E86725",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#231F20",
    "endzoneText": "JIMMIES"
  },
  "406": {
    "uid": 406,
    "endzoneBg": "#082E6D",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FB671D",
    "endzoneText": "MARAUDERS"
  },
  "407": {
    "uid": 407,
    "endzoneBg": "#8E0A26",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FAB937",
    "endzoneText": "BULLDOGS"
  },
  "408": {
    "uid": 408,
    "endzoneBg": "#480059",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F7E400",
    "endzoneText": "MAVERICKS"
  },
  "409": {
    "uid": 409,
    "endzoneBg": "#CE142C",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "DRAGONS"
  },
  "410": {
    "uid": 410,
    "endzoneBg": "#2A684B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#CC0033",
    "endzoneText": "BEAVERS"
  },
  "411": {
    "uid": 411,
    "endzoneBg": "#990033",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFCC66",
    "endzoneText": "WOLVES"
  },
  "412": {
    "uid": 412,
    "endzoneBg": "#492F91",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "COUGARS"
  },
  "413": {
    "uid": 413,
    "endzoneBg": "#381507",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#AC923C",
    "endzoneText": "MUSTANGS"
  },
  "414": {
    "uid": 414,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFC72C",
    "endzoneText": "WILDCATS"
  },
  "415": {
    "uid": 415,
    "endzoneBg": "#4B08A1",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "WARRIORS"
  },
  "416": {
    "uid": 416,
    "endzoneBg": "#115740",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFCD00",
    "endzoneText": "WONDER BOYS"
  },
  "417": {
    "uid": 417,
    "endzoneBg": "#2B7051",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "BOLL WEEVILS"
  },
  "418": {
    "uid": 418,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FF4E00",
    "endzoneText": "TIGERS"
  },
  "419": {
    "uid": 419,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#C9A978",
    "endzoneText": "BISONS"
  },
  "420": {
    "uid": 420,
    "endzoneBg": "#A32136",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#949698",
    "endzoneText": "REDDIES"
  },
  "421": {
    "uid": 421,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#CF102D",
    "endzoneText": "RANGERS"
  },
  "422": {
    "uid": 422,
    "endzoneBg": "#007A33",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F3D03E",
    "endzoneText": "BISON"
  },
  "423": {
    "uid": 423,
    "endzoneBg": "#4D008C",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFCE00",
    "endzoneText": "TIGERS"
  },
  "424": {
    "uid": 424,
    "endzoneBg": "#1A428A",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFDA27",
    "endzoneText": "SAVAGE STORM"
  },
  "425": {
    "uid": 425,
    "endzoneBg": "#0047BB",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFCE00",
    "endzoneText": "MULERIDERS"
  },
  "426": {
    "uid": 426,
    "endzoneBg": "#802629",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "CRIMSON STORM"
  },
  "427": {
    "uid": 427,
    "endzoneBg": "#003A70",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "BULLDOGS"
  },
  "428": {
    "uid": 428,
    "endzoneBg": "#245397",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F0C33B",
    "endzoneText": "RAMS"
  },
  "429": {
    "uid": 429,
    "endzoneBg": "#A30F32",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "WILDCATS"
  },
  "430": {
    "uid": 430,
    "endzoneBg": "#166936",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#A7A9AC",
    "endzoneText": "GREYHOUNDS"
  },
  "431": {
    "uid": 431,
    "endzoneBg": "#872434",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#ECAC00",
    "endzoneText": "MUSTANGS"
  },
  "432": {
    "uid": 432,
    "endzoneBg": "#E4002B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#8A8A8A",
    "endzoneText": "LOBOS"
  },
  "433": {
    "uid": 433,
    "endzoneBg": "#005DAA",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FCC01F",
    "endzoneText": "JAVELINAS"
  },
  "434": {
    "uid": 434,
    "endzoneBg": "#E35205",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "FALCONS"
  },
  "435": {
    "uid": 435,
    "endzoneBg": "#581818",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "BUFFALOES"
  },
  "436": {
    "uid": 436,
    "endzoneBg": "#42196F",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FEBE10",
    "endzoneText": "MUSTANGS"
  },
  "437": {
    "uid": 437,
    "endzoneBg": "#E31837",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "WOLVES"
  },
  "438": {
    "uid": 438,
    "endzoneBg": "#CF202E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#000000",
    "endzoneText": "MULES"
  },
  "439": {
    "uid": 439,
    "endzoneBg": "#002D62",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFD200",
    "endzoneText": "BRONCHOS"
  },
  "440": {
    "uid": 440,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#BB8D0A",
    "endzoneText": "HORNETS"
  },
  "441": {
    "uid": 441,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F7A800",
    "endzoneText": "TIGERS"
  },
  "442": {
    "uid": 442,
    "endzoneBg": "#00693E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#F5CF47",
    "endzoneText": "LIONS"
  },
  "443": {
    "uid": 443,
    "endzoneBg": "#000000",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFC700",
    "endzoneText": "GRIFFONS"
  },
  "444": {
    "uid": 444,
    "endzoneBg": "#002F6C",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#CC8A00",
    "endzoneText": "LOPERS"
  },
  "445": {
    "uid": 445,
    "endzoneBg": "#006A4E",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "BEARCATS"
  },
  "446": {
    "uid": 446,
    "endzoneBg": "#CC0C2F",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FCD116",
    "endzoneText": "GORILLAS"
  },
  "447": {
    "uid": 447,
    "endzoneBg": "#003A70",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "ICHABODS"
  },
  "448": {
    "uid": 448,
    "endzoneBg": "#00452A",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "GRIZZLIES"
  },
  "449": {
    "uid": 449,
    "endzoneBg": "#006233",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFC726",
    "endzoneText": "YELLOW JACKETS"
  },
  "450": {
    "uid": 450,
    "endzoneBg": "#660033",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#D9D9D9",
    "endzoneText": "EAGLES"
  },
  "451": {
    "uid": 451,
    "endzoneBg": "#5D0022",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FBCE04",
    "endzoneText": "MAVERICKS"
  },
  "452": {
    "uid": 452,
    "endzoneBg": "#243F65",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#BFBEBE",
    "endzoneText": "OREDIGGERS"
  },
  "453": {
    "uid": 453,
    "endzoneBg": "#00205B",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#CC0033",
    "endzoneText": "THUNDERWOLVES"
  },
  "454": {
    "uid": 454,
    "endzoneBg": "#004B8D",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FDBB30",
    "endzoneText": "SKYHAWKS"
  },
  "455": {
    "uid": 455,
    "endzoneBg": "#502D7F",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "COWBOYS"
  },
  "456": {
    "uid": 456,
    "endzoneBg": "#071D49",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#B3A369",
    "endzoneText": "HARDROCKERS"
  },
  "457": {
    "uid": 457,
    "endzoneBg": "#A71930",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#565A5C",
    "endzoneText": "MOUNTAINEERS"
  },
  "458": {
    "uid": 458,
    "endzoneBg": "#276444",
    "endzoneTextColor": "#FFFFFF",
    "endzoneBorderColor": "#FFFFFF",
    "endzoneText": "RIVERHAWKS"
  }
};

const COLLEGE_UID_BY_NAME: Record<string, number> = {
  "bostoncollege": 32,
  "clemson": 33,
  "duke": 34,
  "floridastate": 35,
  "georgiatech": 36,
  "louisville": 37,
  "miami": 38,
  "ncstate": 39,
  "northcarolina": 40,
  "pitt": 41,
  "syracuse": 42,
  "virginia": 43,
  "virginiatech": 44,
  "wakeforest": 45,
  "cincinnati": 46,
  "eastcarolina": 47,
  "houston": 48,
  "memphis": 49,
  "navy": 50,
  "smu": 51,
  "southflorida": 52,
  "temple": 53,
  "tulane": 54,
  "tulsa": 55,
  "ucf": 56,
  "baylor": 57,
  "iowastate": 58,
  "kansas": 59,
  "kansasstate": 60,
  "oklahoma": 61,
  "oklahomastate": 62,
  "tcu": 63,
  "texas": 64,
  "texastech": 65,
  "westvirginia": 66,
  "illinois": 67,
  "indiana": 68,
  "iowa": 69,
  "maryland": 70,
  "michigan": 71,
  "michiganst": 72,
  "minnesota": 73,
  "nebraska": 74,
  "northwestern": 75,
  "ohiostate": 76,
  "pennstate": 77,
  "purdue": 78,
  "rutgers": 79,
  "wisconsin": 80,
  "charlotte": 81,
  "fiu": 82,
  "floridaatlantic": 83,
  "louisianatech": 84,
  "marshall": 85,
  "middletennessee": 86,
  "northtexas": 87,
  "olddominion": 88,
  "rice": 89,
  "southernmiss": 90,
  "uab": 91,
  "utep": 92,
  "utsa": 93,
  "westernkentucky": 94,
  "liberty": 95,
  "army": 96,
  "byu": 97,
  "newmexicostate": 98,
  "notredame": 99,
  "uconn": 100,
  "umass": 101,
  "akron": 102,
  "ballstate": 103,
  "bowlinggreen": 104,
  "buffalo": 105,
  "centralmichigan": 106,
  "easternmichigan": 107,
  "kentstate": 108,
  "miamioh": 109,
  "northernillinois": 110,
  "ohio": 111,
  "toledo": 112,
  "westernmichigan": 113,
  "airforce": 114,
  "boisestate": 115,
  "coloradostate": 116,
  "fresnostate": 117,
  "hawaii": 118,
  "nevada": 119,
  "newmexico": 120,
  "sandiegostate": 121,
  "sanjosestate": 122,
  "unlv": 123,
  "utahstate": 124,
  "wyoming": 125,
  "arizona": 126,
  "arizonastate": 127,
  "california": 128,
  "colorado": 129,
  "oregon": 130,
  "oregonstate": 131,
  "stanford": 132,
  "ucla": 133,
  "usc": 134,
  "utah": 135,
  "washington": 136,
  "washingtonstate": 137,
  "alabama": 138,
  "arkansas": 139,
  "auburn": 140,
  "florida": 141,
  "georgia": 142,
  "kentucky": 143,
  "lsu": 144,
  "mississippistate": 145,
  "missouri": 146,
  "olemiss": 147,
  "southcarolina": 148,
  "tennessee": 149,
  "texasam": 150,
  "vanderbilt": 151,
  "appstate": 152,
  "arkansasstate": 153,
  "coastalcarolina": 154,
  "georgiasouthern": 155,
  "georgiastate": 156,
  "louisiana": 157,
  "ulmonroe": 158,
  "southalabama": 159,
  "texasstate": 160,
  "troy": 161,
  "jamesmadison": 162,
  "austinpeay": 163,
  "centralarkansas": 164,
  "easternkentucky": 165,
  "jacksonvillestate": 166,
  "kennesawstate": 167,
  "northalabama": 168,
  "calpoly": 169,
  "easternwashington": 170,
  "idaho": 171,
  "idahostate": 172,
  "montana": 173,
  "montanastate": 174,
  "northernarizona": 175,
  "northerncolorado": 176,
  "portlandstate": 177,
  "sacramentostate": 178,
  "ucdavis": 179,
  "weberstate": 180,
  "bryant": 181,
  "campbell": 182,
  "charlestonsouthern": 183,
  "gardnerwebb": 184,
  "northcarolinaat": 185,
  "robertmorris": 186,
  "albany": 187,
  "delaware": 188,
  "elon": 189,
  "hampton": 190,
  "maine": 191,
  "newhampshire": 192,
  "rhodeisland": 193,
  "richmond": 194,
  "stonybrook": 195,
  "towson": 196,
  "villanova": 197,
  "williammary": 198,
  "brown": 199,
  "columbia": 200,
  "cornell": 201,
  "dartmouth": 202,
  "harvard": 203,
  "penn": 204,
  "princeton": 205,
  "yale": 206,
  "delawarest": 207,
  "howard": 208,
  "morganst": 209,
  "norfolkst": 210,
  "nccentral": 211,
  "southcarolinastate": 212,
  "illinoisst": 213,
  "indianast": 214,
  "missouristate": 215,
  "northdakota": 216,
  "northdakotastate": 217,
  "northerniowa": 218,
  "southdakota": 219,
  "southdakotastate": 220,
  "southernillinois": 221,
  "westernillinois": 222,
  "youngstownstate": 223,
  "centralconnecticut": 224,
  "duquesne": 225,
  "liu": 226,
  "merrimack": 227,
  "sacredheart": 228,
  "saintfrancis": 229,
  "stonehill": 230,
  "wagner": 231,
  "easternillinois": 232,
  "lindenwood": 233,
  "murraystate": 234,
  "southeastmissouristate": 235,
  "tennesseestate": 236,
  "tennesseetech": 237,
  "utmartin": 238,
  "bucknell": 239,
  "colgate": 240,
  "fordham": 241,
  "georgetown": 242,
  "holycross": 243,
  "lafayette": 244,
  "lehigh": 245,
  "butler": 246,
  "davidson": 247,
  "dayton": 248,
  "drake": 249,
  "marist": 250,
  "moreheadstate": 251,
  "presbyterian": 252,
  "stthomas": 253,
  "sandiego": 254,
  "stetson": 255,
  "valparaiso": 256,
  "chattanooga": 257,
  "thecitadel": 258,
  "easttennesseestate": 259,
  "furman": 260,
  "mercer": 261,
  "samford": 262,
  "westerncarolina": 263,
  "wofford": 264,
  "vmi": 265,
  "houstonchristian": 266,
  "incarnateword": 267,
  "lamar": 268,
  "mcneese": 269,
  "nicholls": 270,
  "northwesternstate": 271,
  "southeasternlouisiana": 272,
  "easttexasam": 273,
  "alabamaam": 274,
  "alabamastate": 275,
  "bethunecookman": 276,
  "floridaam": 277,
  "jacksonstate": 278,
  "mississippivalleystate": 279,
  "alcornstate": 280,
  "arkansaspinebluff": 281,
  "grambling": 282,
  "prairieviewam": 283,
  "southern": 284,
  "texassouthern": 285,
  "abilenechristian": 286,
  "samhouston": 287,
  "southernutah": 288,
  "stephenfaustin": 289,
  "tarletonstate": 290,
  "utahtech": 291,
  "monmouth": 292,
  "mercyhurst": 293,
  "westgeorgia": 294,
  "newhaven": 295,
  "utriograndevalley": 296,
  "chicago": 297,
  "westflorida": 298,
  "bluefieldstate": 299,
  "bowiestate": 300,
  "elizabethcitystate": 301,
  "fayettevillestate": 302,
  "johnsoncsmith": 303,
  "lincolnpa": 304,
  "livingstone": 305,
  "shaw": 306,
  "virginiastate": 307,
  "virginiaunion": 308,
  "winstonsalemstate": 309,
  "charlestonwv": 310,
  "concord": 311,
  "fairmontstate": 312,
  "frostburgstate": 313,
  "glenvillestate": 314,
  "westliberty": 315,
  "westvirginiastate": 316,
  "westvirginiawesleyan": 317,
  "wheeling": 318,
  "americaninternational": 319,
  "assumption": 320,
  "bentley": 321,
  "franklinpierce": 322,
  "pace": 323,
  "post": 324,
  "saintanselm": 325,
  "southernconnecticut": 326,
  "bloomsburg": 327,
  "californiapa": 328,
  "clarion": 329,
  "eaststroudsburg": 330,
  "edinboro": 331,
  "gannon": 332,
  "iup": 333,
  "kutztown": 334,
  "lockhaven": 335,
  "millersville": 336,
  "setonhill": 337,
  "shepherd": 338,
  "shippensburg": 339,
  "slipperyrock": 340,
  "westchester": 341,
  "barton": 342,
  "chowan": 343,
  "erskine": 344,
  "ferrum": 345,
  "northgreenville": 346,
  "shorter": 347,
  "uncpembroke": 348,
  "andersonsc": 349,
  "carsonnewman": 350,
  "catawba": 351,
  "emoryhenry": 352,
  "lenoirrhyne": 353,
  "marshill": 354,
  "newberry": 355,
  "tusculum": 356,
  "uvawise": 357,
  "wingate": 358,
  "albanystate": 359,
  "allen": 360,
  "benedict": 361,
  "centralstate": 362,
  "clarkatlanta": 363,
  "edwardwaters": 364,
  "fortvalleystate": 365,
  "kentuckystate": 366,
  "lane": 367,
  "miles": 368,
  "morehouse": 369,
  "savannahstate": 370,
  "tuskegee": 371,
  "deltastate": 372,
  "valdostastate": 373,
  "westalabama": 374,
  "davenport": 375,
  "ferrisstate": 376,
  "grandvalleystate": 377,
  "michigantech": 378,
  "northernmichigan": 379,
  "roosevelt": 380,
  "saginawvalleystate": 381,
  "waynestatemi": 382,
  "indianapolis": 383,
  "lincolnmo": 384,
  "mckendree": 385,
  "missourist": 386,
  "quincy": 387,
  "southwestbaptist": 388,
  "trumanstate": 389,
  "upperiowa": 390,
  "williamjewell": 391,
  "ashland": 392,
  "findlay": 393,
  "hillsdale": 394,
  "kentuckywesleyan": 395,
  "lakeerie": 396,
  "northwood": 397,
  "ohiodominican": 398,
  "thomasmore": 399,
  "tiffin": 400,
  "walsh": 401,
  "augustanasd": 402,
  "bemidjistate": 403,
  "concordiastpaul": 404,
  "jamestown": 405,
  "mary": 406,
  "minnesotaduluth": 407,
  "minnesotastate": 408,
  "minnesotastatemoorhead": 409,
  "minotstate": 410,
  "northernstate": 411,
  "siouxfalls": 412,
  "southwestminnesotastate": 413,
  "waynestatene": 414,
  "winonastate": 415,
  "arkansastech": 416,
  "arkansasmonticello": 417,
  "eastcentral": 418,
  "harding": 419,
  "hendersonstate": 420,
  "northwesternoklahomastate": 421,
  "oklahomabaptist": 422,
  "ouachitabaptist": 423,
  "southeasternoklahomastate": 424,
  "southernarkansas": 425,
  "southernnazarene": 426,
  "southwesternoklahomastate": 427,
  "angelostate": 428,
  "centralwashington": 429,
  "easternnewmexico": 430,
  "midwesternstate": 431,
  "sulrossstate": 432,
  "texasamkingsville": 433,
  "utpermianbasin": 434,
  "westtexasam": 435,
  "westernnewmexico": 436,
  "westernoregon": 437,
  "centralmissouri": 438,
  "centraloklahoma": 439,
  "emporiastate": 440,
  "forthaysstate": 441,
  "missourisouthern": 442,
  "missouriwestern": 443,
  "nebraskakearney": 444,
  "northwestmissouristate": 445,
  "pittsburgstate": 446,
  "washburn": 447,
  "adamsstate": 448,
  "blackhillsstate": 449,
  "chadronstate": 450,
  "coloradomesa": 451,
  "coloradomines": 452,
  "csupueblo": 453,
  "fortlewis": 454,
  "newmexicohighlands": 455,
  "southdakotamines": 456,
  "westerncolorado": 457,
  "northeasternstate": 458
};

export function getCollegeFieldPreset(
  team: Pick<LeagueTeam, 'collegeUid' | 'name' | 'era'>
): CollegeFieldPreset | null {
  if (team.era !== 'COLLEGE') return null;
  if (typeof team.collegeUid === 'number' && COLLEGE_FIELD_PRESETS_BY_UID[team.collegeUid]) {
    return COLLEGE_FIELD_PRESETS_BY_UID[team.collegeUid];
  }
  const clean = (team.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const uidExact = COLLEGE_UID_BY_NAME[clean];
  if (uidExact && COLLEGE_FIELD_PRESETS_BY_UID[uidExact]) {
    return COLLEGE_FIELD_PRESETS_BY_UID[uidExact];
  }
  for (const [k, uid] of Object.entries(COLLEGE_UID_BY_NAME)) {
    if (clean.startsWith(k) && COLLEGE_FIELD_PRESETS_BY_UID[uid]) {
      return COLLEGE_FIELD_PRESETS_BY_UID[uid];
    }
  }
  return null;
}
