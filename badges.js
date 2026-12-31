/* sp : ensemble des espèces vues ; obs : toutes les observations ; etats : territoires visités */
const R = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const seen = L => x => L.reduce((n, i) => n + x.sp.has(i), 0);
const g = i => x => x.parGroupe[i];
export const BADGES = [
  ['Première encre', 'Tamponner une première espèce', 1, x => x.sp.size],
  ['Carnet entamé', '10 espèces', 10, x => x.sp.size],
  ['Œil affûté', '25 espèces', 25, x => x.sp.size],
  ['Naturaliste', '50 espèces', 50, x => x.sp.size],
  ['Grand pisteur', '100 espèces', 100, x => x.sp.size],
  ['Mémoire du bush', '200 espèces', 200, x => x.sp.size],
  ['Carnet complet', 'Les 420 espèces', 420, x => x.sp.size - x.autres],
  ['Touche-à-tout', 'Une espèce dans chacune des six sections', 6, x => x.parGroupe.filter(Boolean).length],
  ['Bondissants', '5 kangourous, wallabies ou cousins', 5, seen([...R(6, 26)])],
  ['Ils pondent !', 'L’ornithorynque et l’échidné', 2, seen([1, 2])],
  ['Oiseleur', '10 oiseaux', 10, g(1)],
  ['Ornithologue', '50 oiseaux', 50, g(1)],
  ['Perchoir bruyant', '8 cacatoès, perruches ou loris', 8, seen(R(185, 207))],
  ['Gros becs', '3 martins-chasseurs ou martins-pêcheurs', 3, seen(R(174, 179))],
  ['Sang froid', '5 reptiles', 5, g(2)],
  ['À bonne distance', 'Un premier serpent', 1, seen(R(306, 321))],
  ['Chœur des mares', '3 amphibiens', 3, g(3)],
  ['Masque et tuba', '5 espèces des eaux et récifs', 5, g(4)],
  ['Géants du large', '2 baleines, dauphins ou orques', 2, seen(R(53, 62))],
  ['Huit pattes', '3 araignées ou scorpions', 3, seen([...R(394, 418)])],
  ['Grand voyageur', '4 États ou territoires (position enregistrée)', 4, x => x.etats.size],
  ['Tour d’Australie', 'Les 8 États et territoires', 8, x => x.etats.size],
  ['Vieille connaissance', 'La même espèce observée 5 fois', 5, x => x.maxFois],
  ['Défi relevé', 'Réussir un défi du mois', 1, x => x.defis],
  ['Au fil des saisons', 'Réussir 6 défis du mois', 6, x => x.defis],
  ['Album photo', '10 photos ajoutées', 10, x => x.photos],
].map(([n, d, but, f]) => ({ n, d, but, f }));
