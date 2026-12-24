// «Подарок по поводу» на главной: повод → четыре готовых варианта. [раздел, что открыть, картинка]. Картинки — tools/povod_shots.cjs, у панно свои.
export const GIFTS = {
  newyear: [['shar', 'for=newyear', 'shar-spruce'], ['salut', 'place=snow', 'salut-snow'], ['otkrytka', 'view=winter', 'otk-winter'], ['shkatulka', 'figure=spruce&lining=navy', 'shk-spruce']],
  birthday: [['tort', 'finish=drip&cream=blush', 'tort-drip'], ['salut', 'place=city', 'salut-city'], ['otkrytka', 'view=cake', 'otk-cake'], ['shar', 'for=birthday', 'shar-cake']],
  love: [['shar', 'for=love', 'shar-heart'], ['salut', 'place=lake&colors=rose&shots=hearts', 'salut-hearts'], ['otkrytka', 'view=swans', 'otk-swans'], ['shkatulka', 'body=ivory&figure=heart', 'shk-heart']],
  wedding: [['otkrytka', 'view=wedding', 'otk-wedding'], ['shar', 'for=wedding', 'shar-arch'], ['shkatulka', 'body=ivory&figure=arch&tone=white&lining=blush', 'shk-arch'], ['salut', 'place=lake', 'salut-lake']],
  mother: [['shar', 'for=mother', 'shar-basket'], ['tort', 'finish=vintage&cream=lilac&tone=lilac', 'tort-vintage'], ['otkrytka', 'view=garden', 'otk-garden'], ['shkatulka', 'figure=orchid&tone=white&lining=emerald', 'shk-orchid']],
  march8: [['otkrytka', 'view=eight', 'otk-eight'], ['shar', 'in=tulips', 'shar-tulips'], ['panno', 't=bouquet', ''], ['tort', 'finish=ombre&cream=blush', 'tort-ombre']],
  baby: [['otkrytka', 'view=baby', 'otk-baby'], ['shar', 'for=baby', 'shar-bear'], ['tort', 'finish=ribs&cream=sky&tone=white&tiers=one', 'tort-ribs'], ['panno', 't=wreath', '']],
  nauryz: [['shar', 'for=nauryz', 'shar-yurt'], ['otkrytka', 'view=steppe', 'otk-steppe'], ['salut', 'place=steppe', 'salut-steppe'], ['shkatulka', 'figure=yurt&ornament=horns', 'shk-yurt']],
  thanks: [['shar', 'for=thanks', 'shar-orchid'], ['otkrytka', 'view=orchids', 'otk-orchids'], ['panno', 't=olive', ''], ['tort', 'finish=naked&cream=ivory&decor=berries&tone=red', 'tort-naked']],
};
/** Что предложить первым сегодня. */
export function today(d = new Date()) { const k = (d.getMonth() + 1) * 100 + d.getDate(); return k >= 1210 || k <= 110 ? 'newyear' : k >= 205 && k <= 214 ? 'love' : k >= 225 && k <= 308 ? 'march8' : k >= 312 && k <= 325 ? 'nauryz' : 'birthday'; }
export const picture = ([section, query, pic]) => (pic ? `pics/povod/${pic}.webp?v=1` : `${section}/img/t-${new URLSearchParams(query).get('t')}.webp?v=2`);
