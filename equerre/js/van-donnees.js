// Mode van : véhicules, cotes de chargement et sources. Chargé avant van.js.
// Version : [nom, longueur au sol, largeur, hauteur, largeur entre passages de roue, porte latérale l, h, porte arrière l, h, empattement]
// null = pas trouvé : la valeur est estimée par Van.neuf et marquée « à mesurer ».
const VanD = (() => {
  const P = 'https://www.parkers.co.uk/vans-pickups/', V = 'https://www.vansdirect.co.uk/load-sizing-guide/', CE = 'https://www.carexpert.com.au/car-news/dual-cab-ute-tub-dimensions-compared', n = null;
  const CAT = {
    ludo: { n: 'Ludospace, mini-van', d: 'Kangoo, Berlingo, Caddy. Se gare partout, se vit surtout dehors.', cab: 2550, ptac: 2050, pv: 1450, pl: 2, m: ['vmalle', 'vpeigne', 'vsoute', 'vtele'], c: 'Kits amovibles : une malle à tiroirs et un lit qui se déplie. Rien n’est modifié, la voiture reste une voiture.', p: ['kit', 'week'] },
    comp: { n: 'Fourgon compact', d: 'Transporter, Trafic, Vito, Expert. Passe sous 2 m, roule tous les jours.', cab: 2380, ptac: 2900, pv: 1900, pl: 2, m: ['vbanq', 'vpeigne', 'vlagun', 'vcuis', 'vpav', 'vcoffre'], c: 'Une banquette qui devient lit, un meuble latéral fin et un toit relevable pour tenir debout.', p: ['week', 'fam', 'velo'] },
    gran: { n: 'Grand fourgon', d: 'Ducato, Sprinter, Crafter, Master. On y tient debout, on y vit.', cab: 2290, ptac: 3500, pv: 2050, pl: 2, m: ['vlitfix', 'vsoute', 'vpav', 'vhaut', 'vcuis', 'vlagun', 'vtele', 'vrelev', 'vcoffre'], c: 'Un lit en travers au-dessus d’une soute, une vraie cuisine, des placards hauts.', p: ['annee', 'velo', 'fam', 'week'] },
    pick: { n: '4x4, pick-up, expédition', d: 'Sprinter 4x4, Daily, Defender, Hilux. Les pistes secouent tout.', cab: 3750, ptac: 3200, pv: 2100, pl: 2, m: ['vsoute', 'vmalle', 'vpeigne', 'vcoffre'], c: 'Peu de mécanismes, très solides : loquets à compression, rails inox, charnières renforcées.', p: ['kit', 'week'] }
  };
  // clé : [catégorie, nom, source, versions, { cab, w4 : transmission intégrale, lat : 0 pas de porte latérale coulissante, ben : benne }]
  const M = {
    kangoo: ['ludo', 'Renault Kangoo', P + 'renault/kangoo/2023-dimensions', [['L1', 1806, 1570, 1215, 1248, n, n, 1256, 1115, n], ['L2', 2230, 1570, 1248, 1248, n, n, 1256, 1115, n]]],
    berlingo: ['ludo', 'Citroën Berlingo, Peugeot Rifter ou Partner', P + 'peugeot/partner/2019-dimensions', [['M', 1817, 1550, 1236, 1230, n, n, n, n, n], ['XL', 2167, 1550, 1243, 1230, n, n, n, n, n]]],
    caddy: ['ludo', 'Volkswagen Caddy, Ford Tourneo Connect', '', [['Court', 1800, 1560, 1230, 1230, n, n, n, n, n], ['Maxi', 2150, 1560, 1230, 1230, n, n, n, n, n]], { es: 1 }],
    jogger: ['ludo', 'Dacia Jogger', '', [['5 places, banquette rabattue', 1800, 1350, 850, 1000, n, n, n, n, n]], { es: 1 }],
    trafic: ['comp', 'Renault Trafic, Nissan Primastar', P + 'renault/trafic/2014-dimensions', [['L1H1', 2537, 1662, 1387, 1268, 1030, 1284, 1255, 1320, n], ['L2H1', 2937, 1662, 1387, 1268, 1030, 1284, 1255, 1320, n], ['L2H2', 2937, 1662, 1898, 1268, 1030, 1284, 1255, 1320, n]]],
    transp: ['comp', 'Volkswagen Transporter T7', V + 'volkswagen-transporter-dimensions/', [['Court', 2602, 1777, 1267, 1392, 1030, n, 1335, 1316, n], ['Long', 3002, 1777, 1267, 1392, 1030, n, 1335, 1316, n]], { no: 'T5 et T6 : cotes un peu différentes, à mesurer.' }],
    custom: ['comp', 'Ford Transit Custom', P + 'ford/transit-custom/2012-dimensions', [['L1H1', 2554, 1775, 1406, 1351, 1030, 1324, 1404, 1347, n], ['L2H1', 2921, 1775, 1406, 1351, 1030, 1324, 1404, 1347, n], ['L2H2', 2921, 1775, 1778, 1351, 1030, 1324, 1404, 1706, n]]],
    vito: ['comp', 'Mercedes Vito, Classe V', P + 'mercedes-benz/vito/2015-dimensions', [['L2', 2813, 1709, 1252, 1270, n, n, n, n, 3200], ['L3', 3016, 1709, 1252, 1270, n, n, n, n, 3430]]],
    expert: ['comp', 'Peugeot Expert, Citroën Jumpy, Opel Vivaro, Toyota ProAce', P + 'citroen/dispatch/2016-dimensions', [['XS', 2160, 1628, 1397, 1258, n, n, n, n, n], ['M', 2510, 1628, 1397, 1258, n, n, n, n, n], ['XL', 2860, 1628, 1397, 1258, n, n, n, n, n]]],
    ducato: ['gran', 'Fiat Ducato, Peugeot Boxer, Citroën Jumper, Opel Movano', V + 'fiat-ducato-dimensions/', [['L2H1', 3120, 1870, 1662, 1422, 1250, 1480, 1562, 1520, 3450], ['L2H2', 3120, 1870, 1932, 1422, 1250, 1755, 1562, 1790, 3450], ['L3H2', 3705, 1870, 1932, 1422, 1250, 1755, 1562, 1790, 4035], ['L3H3', 3705, 1870, 2172, 1422, 1250, 1755, 1562, 2030, 4035], ['L4H2', 4070, 1870, 1932, 1422, 1250, 1755, 1562, 1790, 4035], ['L4H3', 4070, 1870, 2172, 1422, 1250, 1755, 1562, 2030, 4035]]],
    sprinter: ['gran', 'Mercedes Sprinter', P + 'mercedes-benz/sprinter/2018-dimensions', [['L2H2, propulsion', 3272, 1787, 2009, 1350, 1260, 1818, 1555, 1846, n], ['L3H2, propulsion', 4410, 1787, 2009, 1350, 1260, 1818, 1555, 1846, n], ['L4H2, propulsion', 4810, 1787, 2009, 1350, 1260, 1818, 1555, 1846, n], ['L2H2, traction', 3397, 1787, 2079, 1412, 1260, 1818, 1555, 1846, n]]],
    crafter: ['gran', 'Volkswagen Crafter, MAN TGE', P + 'volkswagen/crafter/2017-dimensions', [['L3H3', 3450, 1832, 1861, 1380, 1311, 1722, 1522, n, 3640], ['L4H3', 4300, 1832, 1961, 1380, 1311, 1822, 1522, n, 4490], ['L5H3', 4855, 1832, 1961, 1380, 1311, 1822, 1522, n, 4490]]],
    transit: ['gran', 'Ford Transit', V + 'ford-transit-dimensions/', [['L2H2', 3083, 1784, 1886, 1392, 1300, n, 1565, 1748, 3300], ['L3H2', 3533, 1784, 1886, 1392, 1300, n, 1565, 1748, 3750], ['L3H3', 3533, 1784, 2125, 1392, 1300, n, 1565, 1987, 3750], ['L4H3', 4256, 1784, 2025, 1392, 1300, n, 1565, 1987, 3750]]],
    master: ['gran', 'Renault Master, Opel Movano, Nissan NV400', P + 'renault/master/2010-dimensions', [['L1H1', 2583, 1765, 1700, 1380, 1050, n, 1580, n, n], ['L2H2', 3083, 1765, 1894, 1380, 1270, 1780, 1580, 1820, n], ['L3H2', 3733, 1765, 1894, 1380, 1270, 1780, 1580, 1820, n], ['L3H3', 3733, 1765, 2144, 1380, 1270, 1780, 1580, 1820, n]]],
    sprint4: ['pick', 'Mercedes Sprinter 4x4', P + 'mercedes-benz/sprinter/2018-dimensions', [['L2H2', 3272, 1787, 2009, 1350, 1260, 1818, 1555, 1846, n], ['L3H2', 4410, 1787, 2009, 1350, 1260, 1818, 1555, 1846, n]], { w4: 1, cab: 2290, ptac: 3500, pv: 2350 }],
    daily: ['pick', 'Iveco Daily 4x4', P + 'iveco/daily/2014-dimensions', [['Empattement 3520', 3130, 1740, 1900, 1317, 1200, 1800, 1530, 1800, 3520], ['Empattement 3520, long', 3540, 1740, 1900, 1317, 1200, 1800, 1530, 1800, 3520], ['Empattement 4100', 4680, 1740, 1900, 1317, 1200, 1800, 1530, 1800, 4100]], { w4: 1, cab: 2400, ptac: 3500, pv: 2500, no: 'Cotes du Daily deux roues motrices : à mesurer sur le 4x4.' }],
    defender: ['pick', 'Land Rover Defender', '', [['110, banquette rabattue', 1900, 1300, 1100, 950, n, n, n, n, 2794]], { es: 1, w4: 1, lat: 0, cab: 2700 }],
    hilux: ['pick', 'Toyota Hilux, double cabine', CE, [['Benne', 1570, 1645, 481, 1109, n, n, n, n, n]], { w4: 1, lat: 0, ben: 1 }],
    ranger: ['pick', 'Ford Ranger, double cabine', CE, [['Benne', 1549, 1560, 511, 1139, n, n, n, n, n]], { w4: 1, lat: 0, ben: 1 }],
    l200: ['pick', 'Mitsubishi L200, double cabine', CE, [['Benne', 1520, 1470, 475, 1085, n, n, n, n, n]], { w4: 1, lat: 0, ben: 1 }],
    dmax: ['pick', 'Isuzu D-Max, double cabine', CE, [['Benne', 1570, 1530, 490, 1122, n, n, n, n, n]], { w4: 1, lat: 0, ben: 1 }],
    amarok: ['pick', 'Volkswagen Amarok, double cabine', CE, [['Benne', 1555, 1620, 508, 1222, n, n, n, n, n]], { w4: 1, lat: 0, ben: 1 }],
    autre: ['gran', 'Autre véhicule, à mesurer', '', [['Mes mesures', 3000, 1750, 1850, 1350, 1200, 1700, 1500, 1750, n]], { es: 1 }]
  };
  // isolation : [mur isolant, mur habillage, toit isolant, toit habillage, sol isolant, sol habillage]
  const ISO = { nu: ['Tôle nue, kit amovible', [0, 0, 0, 0, 0, 0]], fine: ['Légère', [20, 5, 20, 5, 10, 12]], bon: ['Courante', [30, 9, 40, 5, 20, 12]], froid: ['Grand froid', [50, 9, 60, 5, 30, 15]] };
  return { CAT, M, ISO };
})();
