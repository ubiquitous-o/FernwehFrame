// 地名と座標の辞書。geocache から学習した結果もここに混ざる（geocode.js が追記）。

export const LOCATION_COORDS = {
  // LOCATIONS array cities
  'Tokyo': [35.68, 139.69], 'New York': [40.71, -74.01], 'Paris': [48.86, 2.35],
  'London': [51.51, -0.13], 'Bangkok': [13.76, 100.50], 'Dubai': [25.20, 55.27],
  'Sydney': [-33.87, 151.21], 'Rio de Janeiro': [-22.91, -43.17], 'Istanbul': [41.01, 28.98],
  'Rome': [41.90, 12.50], 'Barcelona': [41.39, 2.17], 'Amsterdam': [52.37, 4.90],
  'Seoul': [37.57, 126.98], 'Singapore': [1.35, 103.82], 'Hong Kong': [22.32, 114.17],
  'Mumbai': [19.08, 72.88], 'Cairo': [30.04, 31.24], 'Cape Town': [-33.93, 18.42],
  'Buenos Aires': [-34.60, -58.38], 'Mexico City': [19.43, -99.13],
  'Vancouver': [49.28, -123.12], 'Reykjavik': [64.15, -21.94], 'Oslo': [59.91, 10.75],
  'Helsinki': [60.17, 24.94], 'Prague': [50.08, 14.44], 'Vienna': [48.21, 16.37],
  'Zurich': [47.38, 8.54], 'Havana': [23.11, -82.37], 'Lisbon': [38.72, -9.14],
  'Athens': [37.98, 23.73], 'Santorini': [36.39, 25.46], 'Bali': [-8.34, 115.09],
  'Maldives': [3.20, 73.22], 'Hawaii': [21.31, -157.86], 'Alaska': [61.22, -149.90],
  'Norway': [59.91, 10.75], 'Iceland': [64.15, -21.94], 'Finland': [61.92, 25.75],
  'Sweden': [59.33, 18.07], 'Denmark': [55.68, 12.57], 'Germany': [52.52, 13.41],
  'France': [48.86, 2.35], 'Spain': [40.42, -3.70], 'Portugal': [38.72, -9.14],
  'Greece': [37.98, 23.73], 'Turkey': [41.01, 28.98], 'Tanzania': [-6.37, 34.89],
  'Peru': [-12.05, -77.04], 'Nepal': [27.72, 85.32],
  'New Zealand': [-41.29, 174.78], 'Scotland': [55.95, -3.19], 'Croatia': [45.81, 15.98],
  'Morocco': [33.97, -6.85], 'Vietnam': [21.03, 105.85],
  'Japan': [35.68, 139.69], 'Italy': [41.90, 12.50], 'Switzerland': [46.95, 7.45],
  'Canada': [45.42, -75.70], 'Australia': [-33.87, 151.21],
  // Common place names found in titles
  'Venice': [45.44, 12.32], 'Venice Beach': [33.99, -118.47], 'San Diego': [32.72, -117.16],
  'San Francisco': [37.77, -122.42], 'Los Angeles': [34.05, -118.24],
  'Chicago': [41.88, -87.63], 'Miami': [25.76, -80.19], 'Seattle': [47.61, -122.33],
  'Las Vegas': [36.17, -115.14], 'Washington': [38.91, -77.04],
  'Berlin': [52.52, 13.41], 'Munich': [48.14, 11.58], 'Hamburg': [53.55, 9.99],
  'Madrid': [40.42, -3.70], 'Milan': [45.46, 9.19], 'Naples': [40.85, 14.27],
  'Dublin': [53.35, -6.26], 'Edinburgh': [55.95, -3.19], 'Stockholm': [59.33, 18.07],
  'Copenhagen': [55.68, 12.57], 'Warsaw': [52.23, 21.01], 'Budapest': [47.50, 19.04],
  'Moscow': [55.76, 37.62], 'Beijing': [39.90, 116.40], 'Shanghai': [31.23, 121.47],
  'Taipei': [25.03, 121.57], 'Osaka': [34.69, 135.50], 'Kyoto': [35.01, 135.77],
  'Hokkaido': [43.06, 141.35], 'Sapporo': [43.06, 141.35], 'Okinawa': [26.34, 127.77],
  'Nagoya': [35.18, 136.91], 'Yokohama': [35.44, 139.64], 'Kobe': [34.69, 135.20],
  'Busan': [35.18, 129.08], 'Phuket': [7.88, 98.39], 'Kuala Lumpur': [3.14, 101.69],
  'Jakarta': [-6.21, 106.85], 'Manila': [14.60, 120.98], 'Hanoi': [21.03, 105.85],
  'Nairobi': [-1.29, 36.82], 'Johannesburg': [-26.20, 28.05],
  'Kruger': [-24.01, 31.49], 'Serengeti': [-2.33, 34.83],
  'Anchorage': [61.22, -149.90], 'Honolulu': [21.31, -157.86],
  'Yellowstone': [44.46, -110.83], 'Yosemite': [37.75, -119.59],
  'Niagara': [43.09, -79.07], 'Grand Canyon': [36.11, -112.11],
  'Mt. Fuji': [35.36, 138.73], 'Fuji': [35.36, 138.73], 'Fujisan': [35.36, 138.73],
  'Kilimanjaro': [-3.07, 37.35], 'Everest': [27.99, 86.93],
  'Galveston': [29.30, -94.80], 'Gatlinburg': [35.71, -83.51],
  'Monterey': [36.60, -121.89], 'Florida': [27.99, -81.76],
  'Texas': [31.97, -99.90], 'California': [36.78, -119.42],
  'Kenya': [-0.02, 37.91], 'South Africa': [-30.56, 22.94],
  'Botswana': [-22.33, 24.68], 'Namibia': [-22.96, 18.49],
  'Curacao': [12.17, -68.98], 'Jamaica': [18.11, -77.30],
  'Bahamas': [25.03, -77.40], 'Caribbean': [15.41, -61.37],
  'Thailand': [15.87, 100.99], 'Korea': [37.57, 126.98],
  'Brasov': [45.65, 25.61], 'Transylvania': [46.77, 23.60],
  'Niseko': [42.86, 140.69], 'Hakone': [35.23, 139.11],
  'Levi': [67.80, 24.81], 'Etosha': [-18.86, 16.00],
  // 主要国名
  'Russia': [55.76, 37.62], 'China': [39.90, 116.40], 'India': [28.61, 77.21],
  'Brazil': [-15.83, -47.88], 'Mexico': [19.43, -99.13], 'Argentina': [-34.60, -58.38],
  'Colombia': [4.71, -74.07], 'Chile': [-33.45, -70.67], 'Ecuador': [-0.23, -78.52],
  'Costa Rica': [9.93, -84.08], 'Panama': [8.98, -79.52],
  'United States': [38.90, -77.04], 'United Kingdom': [51.51, -0.13],
  'England': [51.51, -0.13], 'Ireland': [53.35, -6.26], 'Belgium': [50.85, 4.35],
  'Netherlands': [52.37, 4.90], 'Poland': [52.23, 21.01], 'Ukraine': [50.45, 30.52],
  'Romania': [44.43, 26.10], 'Hungary': [47.50, 19.04], 'Serbia': [44.82, 20.46],
  'Bulgaria': [42.70, 23.32], 'Austria': [48.21, 16.37], 'Slovenia': [46.06, 14.51],
  'Cyprus': [35.13, 33.43], 'Malta': [35.90, 14.51], 'Georgia': [41.72, 44.83],
  'Indonesia': [-6.21, 106.85], 'Philippines': [14.60, 120.98],
  'Malaysia': [3.14, 101.69], 'Cambodia': [11.56, 104.93], 'Myanmar': [16.87, 96.20],
  'Sri Lanka': [6.93, 79.85], 'Mongolia': [47.91, 106.90],
  'Israel': [31.77, 35.21], 'Jordan': [31.95, 35.93], 'Lebanon': [33.89, 35.50],
  'Saudi Arabia': [24.71, 46.68], 'Iran': [35.69, 51.39],
  'Egypt': [30.04, 31.24], 'Ethiopia': [-9.03, 38.75], 'Ghana': [5.55, -0.20],
  'Nigeria': [9.08, 7.40], 'Uganda': [0.35, 32.58],
  'Fiji': [-18.13, 178.06], 'Seychelles': [-4.68, 55.49], 'Mauritius': [-20.16, 57.50],
  'Madagascar': [-18.88, 47.51], 'Greenland': [64.18, -51.69],
  'Dominican Republic': [18.49, -69.93], 'Puerto Rico': [18.47, -66.11],
  'Bermuda': [32.32, -64.76], 'Tahiti': [-17.53, -149.57],
  // Discovered from live cam data
  'Loch Arkaig': [56.94, -5.14], 'Deerfield Beach': [26.32, -80.10],
  'Sarapiquí': [10.45, -84.01], 'Homosassa Springs': [28.80, -82.58],
  'Turpentine Creek': [36.28, -93.73], 'Utila': [16.10, -86.90],
  'Big Bear': [34.24, -116.91], 'Toronto': [43.65, -79.38],
  'La Grange': [38.41, -85.38], 'St. Augustine': [29.89, -81.31],
  'Burlington': [44.48, -73.21], 'Winter Garden': [28.57, -81.59],
  'Revelstoke': [50.98, -118.20], 'Ashland': [37.76, -77.48],
  'Mt Katahdin': [45.90, -68.91], 'Drammen': [59.74, 10.20],
  'Runde': [62.40, 5.63], 'Posio': [65.99, 28.17], 'Iisalmi': [63.56, 27.19],
  'St. Petersburg': [59.95, 30.34], 'Auckland': [-36.85, 174.76],
  'Rovaniemi': [66.54, 25.85], 'Hoedspruit': [-24.35, 30.97],
  'Borneo': [-1.35, 116.85], 'Grand Cayman': [19.30, -81.38],
  'Ilulissat': [69.22, -51.10], 'Mt. Etna': [37.75, 14.99],
  'Grindavík': [63.84, -22.43], 'Þorbjörn': [63.86, -22.44],
  'Pipeline': [21.66, -158.05], 'Banzai Pipeline': [21.66, -158.05],
  'Frying Pan Tower': [33.49, -77.59], 'Narvik': [68.43, 17.43],
  'Hafjell': [61.24, 10.53], 'Myrkdalen': [60.88, 6.46],
  'Beitostølen': [61.25, 8.92], 'Voss': [60.63, 6.42],
  'Måløy': [61.93, 5.11], 'Skarsvåg': [71.11, 25.84],
  'Helgoland': [54.18, 7.89], 'Sint-Niklaas': [51.16, 4.14],
  'Chengdu': [30.66, 104.06], 'Davao City': [7.07, 125.61],
  'Ocho Rios': [18.41, -77.10], 'May Pen': [17.97, -77.25],
  'Kingston': [18.01, -76.80], 'Jackson Hole': [43.48, -110.76],
  'Baltimore': [39.29, -76.61], 'Funchal': [32.65, -16.91],
  'Madeira': [32.65, -16.91], 'Ottawa': [45.42, -75.70],
  'Monterosso': [44.15, 9.65], 'Lorain': [41.47, -82.18],
  'Ōamaru': [-45.10, 170.97], 'Churchill': [58.77, -94.17],
  'Saint-Félicien': [48.65, -72.44], 'Volcán de Fuego': [14.47, -90.88],
  // 米国の州名
  'Alabama': [33.26, -86.83], 'Arizona': [34.05, -111.09],
  'Arkansas': [35.20, -91.83], 'Colorado': [39.55, -105.78], 'Connecticut': [41.60, -72.76],
  'Delaware': [38.91, -75.53], 'Georgia US': [33.75, -84.39],
  'Idaho': [44.07, -114.74], 'Illinois': [40.63, -89.40], 'Indiana': [40.33, -86.17],
  'Iowa': [42.01, -93.21], 'Kansas': [39.01, -98.48], 'Kentucky': [37.84, -84.27],
  'Louisiana': [30.98, -91.96], 'Maine': [45.25, -69.45], 'Maryland': [39.05, -76.64],
  'Massachusetts': [42.41, -71.38], 'Michigan': [44.31, -85.60], 'Minnesota': [46.73, -94.69],
  'Mississippi': [32.35, -89.40], 'Missouri': [38.57, -92.60], 'Montana': [46.88, -110.36],
  'Nebraska': [41.49, -99.90], 'Nevada': [38.80, -116.42], 'New Hampshire': [43.19, -71.57],
  'New Jersey': [40.06, -74.41], 'New Mexico': [35.68, -105.94], 'North Carolina': [35.76, -79.02],
  'North Dakota': [47.55, -101.00], 'Ohio': [40.42, -82.91], 'Oklahoma': [35.47, -97.52],
  'Oregon': [43.80, -120.55], 'Pennsylvania': [41.20, -77.19], 'Rhode Island': [41.58, -71.48],
  'South Carolina': [34.00, -81.03], 'South Dakota': [43.97, -99.90], 'Tennessee': [35.52, -86.58],
  'Utah': [39.32, -111.09], 'Vermont': [44.56, -72.58], 'Virginia': [37.43, -78.66],
  'Washington State': [47.75, -120.74], 'West Virginia': [38.60, -80.45],
  'Wisconsin': [43.78, -88.79], 'Wyoming': [43.08, -107.29],
  'Ozarks': [36.50, -93.00], 'Wales': [52.29, -3.74],
  'Zimbabwe': [-17.83, 31.05], 'Mana Pools': [-15.76, 29.39],
  'Cat Tien': [11.45, 107.32], 'Kilauea': [19.42, -155.29],
  'Reykjavík': [64.15, -21.94], 'Hollywood Beach': [26.01, -80.12],
};

// 表示ラベル: キー（マッチ用）→ "地名, 国名/州名" フォーマット
// ここに無いキーはそのまま表示される（Tokyo, Paris等の有名都市）
export const LOCATION_LABELS = {
  // 米国の都市・州
  'New York': 'New York, USA', 'Los Angeles': 'Los Angeles, USA',
  'San Francisco': 'San Francisco, USA', 'San Diego': 'San Diego, USA',
  'Chicago': 'Chicago, USA', 'Miami': 'Miami, USA', 'Seattle': 'Seattle, USA',
  'Las Vegas': 'Las Vegas, USA', 'Washington': 'Washington, USA',
  'Anchorage': 'Anchorage, Alaska', 'Honolulu': 'Honolulu, Hawaii',
  'Galveston': 'Galveston, Texas', 'Gatlinburg': 'Gatlinburg, Tennessee',
  'Monterey': 'Monterey, California', 'Venice Beach': 'Venice Beach, California',
  'Yellowstone': 'Yellowstone, USA', 'Yosemite': 'Yosemite, USA',
  'Niagara': 'Niagara Falls, USA', 'Grand Canyon': 'Grand Canyon, USA',
  'Deerfield Beach': 'Deerfield Beach, Florida', 'Homosassa Springs': 'Homosassa Springs, Florida',
  'Big Bear': 'Big Bear, California', 'La Grange': 'La Grange, Kentucky',
  'St. Augustine': 'St. Augustine, Florida', 'Burlington': 'Burlington, Vermont',
  'Winter Garden': 'Winter Garden, Florida', 'Ashland': 'Ashland, Virginia',
  'Mt Katahdin': 'Mt Katahdin, Maine', 'Jackson Hole': 'Jackson Hole, Wyoming',
  'Baltimore': 'Baltimore, Maryland', 'Lorain': 'Lorain, Ohio',
  'Turpentine Creek': 'Turpentine Creek, Arkansas',
  'Frying Pan Tower': 'Frying Pan Tower, NC',
  'Pipeline': 'Banzai Pipeline, Hawaii', 'Banzai Pipeline': 'Banzai Pipeline, Hawaii',
  'Hollywood Beach': 'Hollywood Beach, Florida',
  'Alabama': 'Alabama, USA', 'Alaska': 'Alaska, USA', 'Arizona': 'Arizona, USA',
  'Arkansas': 'Arkansas, USA', 'California': 'California, USA', 'Colorado': 'Colorado, USA',
  'Connecticut': 'Connecticut, USA', 'Delaware': 'Delaware, USA',
  'Florida': 'Florida, USA', 'Georgia US': 'Georgia, USA', 'Hawaii': 'Hawaii, USA',
  'Idaho': 'Idaho, USA', 'Illinois': 'Illinois, USA', 'Indiana': 'Indiana, USA',
  'Iowa': 'Iowa, USA', 'Kansas': 'Kansas, USA', 'Kentucky': 'Kentucky, USA',
  'Louisiana': 'Louisiana, USA', 'Maine': 'Maine, USA', 'Maryland': 'Maryland, USA',
  'Massachusetts': 'Massachusetts, USA', 'Michigan': 'Michigan, USA', 'Minnesota': 'Minnesota, USA',
  'Mississippi': 'Mississippi, USA', 'Missouri': 'Missouri, USA', 'Montana': 'Montana, USA',
  'Nebraska': 'Nebraska, USA', 'Nevada': 'Nevada, USA', 'New Hampshire': 'New Hampshire, USA',
  'New Jersey': 'New Jersey, USA', 'New Mexico': 'New Mexico, USA', 'North Carolina': 'North Carolina, USA',
  'North Dakota': 'North Dakota, USA', 'Ohio': 'Ohio, USA', 'Oklahoma': 'Oklahoma, USA',
  'Oregon': 'Oregon, USA', 'Pennsylvania': 'Pennsylvania, USA', 'Rhode Island': 'Rhode Island, USA',
  'South Carolina': 'South Carolina, USA', 'South Dakota': 'South Dakota, USA', 'Tennessee': 'Tennessee, USA',
  'Texas': 'Texas, USA', 'Utah': 'Utah, USA', 'Vermont': 'Vermont, USA', 'Virginia': 'Virginia, USA',
  'Washington State': 'Washington State, USA', 'West Virginia': 'West Virginia, USA',
  'Wisconsin': 'Wisconsin, USA', 'Wyoming': 'Wyoming, USA',
  'Ozarks': 'Ozarks, Missouri',
  // カナダ
  'Vancouver': 'Vancouver, Canada', 'Toronto': 'Toronto, Canada',
  'Ottawa': 'Ottawa, Canada', 'Revelstoke': 'Revelstoke, BC',
  'Churchill': 'Churchill, Manitoba', 'Saint-Félicien': 'Saint-Félicien, Quebec',
  // ヨーロッパ
  'Paris': 'Paris, France', 'London': 'London, England',
  'Istanbul': 'Istanbul, Turkey', 'Rome': 'Rome, Italy', 'Barcelona': 'Barcelona, Spain',
  'Amsterdam': 'Amsterdam, Netherlands', 'Prague': 'Prague, Czech Republic',
  'Vienna': 'Vienna, Austria', 'Zurich': 'Zurich, Switzerland',
  'Lisbon': 'Lisbon, Portugal', 'Athens': 'Athens, Greece',
  'Oslo': 'Oslo, Norway', 'Helsinki': 'Helsinki, Finland',
  'Venice': 'Venice, Italy', 'Milan': 'Milan, Italy', 'Naples': 'Naples, Italy',
  'Monterosso': 'Monterosso, Italy', 'Mt. Etna': 'Mt. Etna, Sicily',
  'Dublin': 'Dublin, Ireland', 'Edinburgh': 'Edinburgh, Scotland',
  'Stockholm': 'Stockholm, Sweden', 'Copenhagen': 'Copenhagen, Denmark',
  'Warsaw': 'Warsaw, Poland', 'Budapest': 'Budapest, Hungary',
  'Moscow': 'Moscow, Russia', 'St. Petersburg': 'St. Petersburg, Russia',
  'Brasov': 'Brașov, Romania', 'Transylvania': 'Transylvania, Romania',
  'Grindavík': 'Grindavík, Iceland', 'Þorbjörn': 'Þorbjörn, Iceland',
  'Reykjavík': 'Reykjavík, Iceland', 'Reykjavik': 'Reykjavik, Iceland',
  'Levi': 'Levi, Finland', 'Rovaniemi': 'Rovaniemi, Finland',
  'Posio': 'Posio, Finland', 'Iisalmi': 'Iisalmi, Finland',
  'Narvik': 'Narvik, Norway', 'Hafjell': 'Hafjell, Norway',
  'Myrkdalen': 'Myrkdalen, Norway', 'Beitostølen': 'Beitostølen, Norway',
  'Voss': 'Voss, Norway', 'Drammen': 'Drammen, Norway',
  'Måløy': 'Måløy, Norway', 'Skarsvåg': 'Skarsvåg, Norway',
  'Runde': 'Runde, Norway', 'Helgoland': 'Helgoland, Germany',
  'Munich': 'Munich, Germany', 'Hamburg': 'Hamburg, Germany', 'Berlin': 'Berlin, Germany',
  'Madrid': 'Madrid, Spain', 'Santorini': 'Santorini, Greece',
  'Sint-Niklaas': 'Sint-Niklaas, Belgium',
  // アジア・オセアニア
  'Tokyo': 'Tokyo, Japan', 'Osaka': 'Osaka, Japan', 'Kyoto': 'Kyoto, Japan', 'Sapporo': 'Sapporo, Japan',
  'Nagoya': 'Nagoya, Japan', 'Yokohama': 'Yokohama, Japan', 'Kobe': 'Kobe, Japan',
  'Okinawa': 'Okinawa, Japan', 'Hokkaido': 'Hokkaido, Japan',
  'Mt. Fuji': 'Mt. Fuji, Japan', 'Fuji': 'Fuji, Japan', 'Fujisan': 'Fujisan, Japan',
  'Niseko': 'Niseko, Japan', 'Hakone': 'Hakone, Japan',
  'Seoul': 'Seoul, South Korea', 'Busan': 'Busan, South Korea', 'Taipei': 'Taipei, Taiwan',
  'Bangkok': 'Bangkok, Thailand', 'Phuket': 'Phuket, Thailand', 'Chengdu': 'Chengdu, China',
  'Beijing': 'Beijing, China', 'Shanghai': 'Shanghai, China',
  'Singapore': 'Singapore', 'Hong Kong': 'Hong Kong, China',
  'Mumbai': 'Mumbai, India', 'Dubai': 'Dubai, UAE',
  'Kuala Lumpur': 'Kuala Lumpur, Malaysia', 'Manila': 'Manila, Philippines',
  'Davao City': 'Davao City, Philippines', 'Hanoi': 'Hanoi, Vietnam',
  'Jakarta': 'Jakarta, Indonesia', 'Bali': 'Bali, Indonesia',
  'Sydney': 'Sydney, Australia',
  'Auckland': 'Auckland, New Zealand', 'Ōamaru': 'Ōamaru, New Zealand',
  'Borneo': 'Borneo, Indonesia',
  // 中南米・カリブ
  'Rio de Janeiro': 'Rio de Janeiro, Brazil', 'Buenos Aires': 'Buenos Aires, Argentina',
  'Mexico City': 'Mexico City, Mexico', 'Havana': 'Havana, Cuba',
  'Ocho Rios': 'Ocho Rios, Jamaica', 'May Pen': 'May Pen, Jamaica',
  'Kingston': 'Kingston, Jamaica', 'Utila': 'Utila, Honduras',
  'Sarapiquí': 'Sarapiquí, Costa Rica', 'Volcán de Fuego': 'Volcán de Fuego, Guatemala',
  'Grand Cayman': 'Grand Cayman, Cayman Islands',
  // アフリカ
  'Cairo': 'Cairo, Egypt', 'Cape Town': 'Cape Town, South Africa',
  'Nairobi': 'Nairobi, Kenya', 'Johannesburg': 'Johannesburg, South Africa',
  'Kruger': 'Kruger, South Africa', 'Hoedspruit': 'Hoedspruit, South Africa',
  'Serengeti': 'Serengeti, Tanzania', 'Etosha': 'Etosha, Namibia',
  'Kilimanjaro': 'Kilimanjaro, Tanzania', 'Mana Pools': 'Mana Pools, Zimbabwe',
  // ランドマーク
  'Loch Arkaig': 'Loch Arkaig, Scotland', 'Kilauea': 'Kīlauea, Hawaii',
  'Everest': 'Everest, Nepal', 'Cat Tien': 'Cat Tien, Vietnam',
  'Funchal': 'Funchal, Madeira', 'Madeira': 'Madeira, Portugal',
  'Ilulissat': 'Ilulissat, Greenland',
};

// 一般的すぎる語・動物名等が地名マッチしないようにブロック（大文字小文字は区別しない）
export const LOCATION_BLOCKLIST = new Set([
  'The World', 'Earth', 'World', 'Live', 'Nature', 'City',
  'The City', 'The Island', 'The Beach', 'The Lake',
  'Bald Eagle Nest', 'Eagle Nest', 'Bird Nest',
  // 自動学習で地名として紛れ込んでいた一般語
  'Beach', 'Waterfall', 'Aurora', 'North Pole', 'Lake', 'River', 'Harbor', 'Harbour', 'Port',
  'Airport', 'Island', 'Mountain', 'Forest', 'Ocean', 'Sea', 'Park', 'Bay', 'Palm', 'Unknown',
  'USA', 'null', 'Africa', 'Europe', 'Asia', 'ISS',
].map((k) => k.toLowerCase()));

export function isBlockedLocationKey(key) {
  return LOCATION_BLOCKLIST.has(key.trim().toLowerCase());
}

// 自動学習した語（geocache由来）が当たるための条件。key → いっしょに書かれているべき語の配列。
// 「Manchester, England」から学習した「Manchester」は、文中に England もあるときだけ当てる。
// これがないと、ジャマイカの「Manchester Street」やコロラドと無関係な「Aurora」まで拾う。
// 手書きの語（上の LOCATION_COORDS）には条件を付けない
export const LOCATION_QUALIFIERS = {};

const QUALIFIER_ALIASES = {
  usa: ['USA', 'US', 'U.S.', 'United States'],
  'united states': ['USA', 'US', 'U.S.', 'United States'],
  uk: ['UK', 'U.K.', 'United Kingdom'],
  'united kingdom': ['UK', 'U.K.', 'United Kingdom'],
};

// LOCATIONS は LOCATION_COORDS のキー一覧。クエリ生成で使用。
export const LOCATIONS = Object.keys(LOCATION_COORDS);

// 語の前後が文字・数字でないこと。\b はASCII専用で、「Pingüino」の中の「ino」や
// 日本語に挟まれた語を単語として拾ってしまうので使わない
function wordRegExp(word) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'iu');
}

// ソート済み辞書キャッシュ（geocache統合後にbuildDictCacheで再構築）
let dictCache = null;

export function buildDictCache() {
  dictCache = Object.keys(LOCATION_COORDS)
    .filter(k => !isBlockedLocationKey(k))
    .sort((a, b) => b.length - a.length)
    .map(key => ({
      key,
      re: wordRegExp(key),
      qualifiers: LOCATION_QUALIFIERS[key]
        ? LOCATION_QUALIFIERS[key]
          .flatMap((q) => QUALIFIER_ALIASES[q.toLowerCase()] || [q])
          .map(wordRegExp)
        : null,
    }));
}

// text から地名を探す。context は自動学習語の条件（国・州名）を探す範囲で、
// ふつうは題名＋チャンネル名。省略時は text 自身
export function extractLocationFromDict(text, context = text) {
  if (!dictCache) buildDictCache();
  for (const { key, re, qualifiers } of dictCache) {
    if (!re.test(text)) continue;
    if (qualifiers && !qualifiers.some((q) => q.test(context))) continue;
    return { coords: LOCATION_COORDS[key], name: LOCATION_LABELS[key] || key };
  }
  return null;
}
