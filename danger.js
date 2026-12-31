/* Repères de sécurité. Relus sur les sites australiens cités en SOURCES (décembre 2026). Ne remplacent pas une formation aux premiers secours. */
const BANDE = ['Appelle le 000 tout de suite.', 'Allonge la personne et empêche-la de marcher : le membre ne doit plus bouger.', 'Pose une bande élastique large et bien serrée sur la morsure, puis sur tout le membre, des doigts ou des orteils vers le haut.', 'Bloque le membre avec une attelle (branche, bâton) et attends les secours sans retirer la bande.'];
const SERPENT = [...BANDE, 'Ne lave pas, n’incise pas, n’aspire pas, ne pose pas de garrot. N’essaie pas d’attraper le serpent.'];
const CHAUD = ['Plonge la zone dans de l’eau chaude supportable, sans te brûler. Teste-la d’abord avec une main saine.', 'Pas de bande serrée.', 'Consulte un médecin. Appelle le 000 si la plaie est profonde, si elle touche le torse ou si l’état s’aggrave.'];
const GLACE = ['Pose de la glace enveloppée dans un linge.', 'Pas de bande serrée.', 'Appelle le 13 11 26 si la douleur dure ou si d’autres signes apparaissent. En cas de gonflement du visage ou de gêne pour respirer, appelle le 000.'];
const CHAUVE = ['Même pour une petite griffure, lave doucement à l’eau et au savon pendant 15 minutes.', 'Désinfecte, puis vois un médecin sans attendre, même si tu te sens bien.'];

/* niveau 2 : danger ; niveau 1 : prudence */
const V = (r, f = SERPENT) => ({ n: 2, r, t: 'En cas de morsure', f });
const P = r => ({ n: 1, r, t: 'En cas de morsure', f: ['Toute morsure de serpent se traite comme dangereuse, car on peut se tromper d’espèce.', ...SERPENT] });
const py = P('Python, sans venin, mais il peut mordre. Laisse-lui le passage.');
const raie = { n: 1, r: 'Un aiguillon venimeux sur la queue. Dans le sable, avance en traînant les pieds pour la faire fuir, et ne passe pas au-dessus d’elle.', t: 'En cas de piqûre', f: CHAUD };
const scorp = { n: 1, r: 'Piqûre douloureuse. Ne le prends pas en main et secoue tes chaussures au camp.', t: 'En cas de piqûre', f: GLACE };
const requin = { n: 1, r: 'Baigne-toi sur une plage surveillée, entre les drapeaux. Évite l’eau trouble, l’aube, le crépuscule et la nuit.', t: 'En cas de morsure', f: ['Sors la personne de l’eau et appuie fort sur la plaie pour arrêter le sang.', 'Appelle le 000.'] };
const rouss = { n: 1, r: 'Ne touche jamais une chauve-souris, même blessée ou morte : elle peut transmettre un virus mortel proche de la rage.', t: 'En cas de morsure ou de griffure', f: CHAUVE };

export const DANGER = {
  1: { n: 1, r: 'Le mâle a un éperon venimeux aux pattes arrière. La piqûre est très douloureuse : ne le prends jamais en main.', t: 'En cas de piqûre', f: ['Consulte un médecin rapidement, ou appelle le 13 11 26.'] },
  44: rouss, 45: rouss, 46: rouss,
  47: { n: 1, r: 'Ne le nourris jamais, range la nourriture et garde les enfants à portée de bras.', t: 'S’il s’approche', f: ['Ne cours pas. Tiens-toi droit et fais-lui face.', 'Recule calmement, sans lui tourner le dos, et appelle à l’aide.'] },
  69: { n: 2, r: 'Ses griffes peuvent blesser gravement. Ne l’approche pas et ne le nourris jamais.', t: 'S’il s’approche', f: ['Fais-lui face et recule lentement, sans courir.', 'Mets un sac ou un arbre entre vous.'] },
  243: { n: 1, r: 'D’août à octobre, certains mâles plongent sur les passants pour défendre le nid.', t: 'S’il attaque', f: ['Marche vite sans courir, protège ta tête et tes yeux.', 'À vélo, descends et marche.', 'Change de chemin pendant quelques semaines.'] },
  276: { n: 2, r: 'Il attaque l’homme. Dans le Nord, il peut se trouver dans toute rivière, tout estuaire et sur les plages, même sans panneau.', t: 'Pour rester en sécurité', f: ['Reste à 5 mètres au moins du bord de l’eau et ne t’y baigne jamais.', 'Campe à 50 mètres au moins de l’eau.', 'Garde au moins 10 mètres avec un crocodile, même à terre. En bateau, garde bras et jambes à l’intérieur.'] },
  277: { n: 1, r: 'Moins agressif que le crocodile marin, mais il mord si on l’approche. Les deux peuvent partager les mêmes rivières.', t: 'Pour rester en sécurité', f: ['Garde tes distances et ne le nourris pas.', 'Ne te baigne que là où les autorités locales l’autorisent.'] },
  306: py, 307: py, 308: py, 309: py, 310: py, 311: py, 312: py,
  313: V('Venin parmi les plus puissants au monde. Ne t’approche pas.'), 314: V('Venin très puissant, morsure mortelle sans soins. Ne t’approche pas.'), 315: V('Très venimeux et rapide, courant près des habitations. Recule et laisse-le partir.'), 316: V('Très venimeux. Recule et laisse-le partir.'), 317: V('Venimeux. Il fuit en général : laisse-lui le passage.'), 318: V('Très venimeux. Recule et laisse-le partir.'), 319: V('Très venimeuse et immobile dans les feuilles mortes. Regarde où tu poses les pieds.'),
  320: P('Peu dangereux pour l’homme, mais facile à confondre avec d’autres serpents.'),
  321: V('Très venimeux, parfois curieux avec les plongeurs. Ne le touche pas et ne le repousse pas.'),
  337: { n: 1, r: 'Sa peau est toxique. Ne le touche pas et garde ton chien à distance.', t: 'En cas de contact', f: ['Rince à l’eau courante. Dans les yeux, continue pendant 15 minutes, paupières ouvertes.', 'Appelle le 13 11 26. En cas de vomissements, de vertiges ou de douleur dans la poitrine, appelle le 000.'] },
  339: requin, 340: requin, 349: raie, 350: raie, 351: raie,
  363: { n: 1, r: 'Des épines venimeuses sur le dos. Garde tes distances en plongée.', t: 'En cas de piqûre', f: CHAUD },
  364: { n: 2, r: 'Il ressemble à un caillou et ses épines sont très venimeuses. Porte des chaussures dans l’eau et ne pose pas la main sur le fond.', t: 'En cas de piqûre', f: ['Appelle le 000 : la douleur est très forte et il existe un antivenin.', CHAUD[0], CHAUD[1]] },
  372: { n: 2, r: 'Minuscule, mais son venin paralyse la respiration. La morsure peut passer inaperçue. Ne la touche jamais, même dans un coquillage.', t: 'En cas de morsure', f: [...BANDE, 'Si la personne ne respire plus, commence la réanimation et continue jusqu’aux secours.'] },
  376: { n: 1, r: 'Couverte d’épines venimeuses. Ne la touche pas et ne marche pas sur le récif.', t: 'En cas de piqûre', f: CHAUD },
  377: { n: 2, r: 'Elle peut tuer en quelques minutes. Dans le Nord tropical, traite toute méduse inconnue comme celle-ci et ne te baigne que là où c’est autorisé.', t: 'En cas de contact', f: ['Sors la personne de l’eau et appelle le 000.', 'Arrose de vinaigre pendant au moins 30 secondes. Pas d’eau douce, ne frotte pas.', 'Si la personne ne respire plus, commence la réanimation et continue jusqu’aux secours.'] },
  378: { n: 1, r: 'Ses filaments brûlent, même quand elle est échouée. Ne la touche pas.', t: 'En cas de contact', f: ['Rince à l’eau de mer et retire les filaments.', 'Mets la zone dans l’eau chaude supportable pendant 20 minutes, sans te brûler. Pas de vinaigre.', 'Dans le Nord tropical, ou si tu doutes de l’espèce, suis la fiche de la guêpe de mer (377).', 'Appelle le 000 en cas de malaise ou de gêne pour respirer.'] },
  388: { n: 1, r: 'Piqûre très douloureuse, qui peut provoquer une allergie grave. Ne t’arrête pas près d’un nid.', t: 'En cas de piqûre', f: GLACE },
  394: { n: 2, r: 'Une des araignées les plus dangereuses au monde. Autour de Sydney, traite toute morsure de grosse araignée noire comme la sienne.', t: 'En cas de morsure', f: BANDE },
  395: { n: 2, r: 'Son venin peut être dangereux. On la confond avec l’atrax de Sydney.', t: 'En cas de morsure', f: BANDE },
  396: { n: 1, r: 'De grands crochets et une morsure douloureuse. Ne mets pas la main dans un terrier.', t: 'En cas de morsure', f: GLACE },
  408: { n: 2, r: 'Morsure très douloureuse, un antivenin existe. Regarde sous les sièges, les pots et les rebords avant d’y mettre la main.', t: 'En cas de morsure', f: ['Pose de la glace enveloppée dans un linge. Pas de bande serrée.', 'Appelle le 13 11 26. Va à l’hôpital si la douleur s’étend ou si tu transpires ou as des nausées.', 'En cas de gêne pour respirer ou de malaise, appelle le 000.'] },
  415: scorp, 416: scorp, 417: scorp, 418: scorp
};
export const SOURCES = [['NSW Poisons Information Centre', 'https://www.poisonsinfo.nsw.gov.au/'], ['Queensland Health', 'https://www.health.qld.gov.au/'], ['Better Health Channel (Victoria)', 'https://www.betterhealth.vic.gov.au/'], ['Queensland Government, faune et crocodiles', 'https://www.qld.gov.au/environment/plants-animals'], ['Queensland Parks, dingos', 'https://parks.qld.gov.au/'], ['Northern Territory Government, crocodiles', 'https://nt.gov.au/'], ['NSW National Parks', 'https://www.nationalparks.nsw.gov.au/']];
