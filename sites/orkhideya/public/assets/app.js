// «Орхидея»: язык, конструктор букета, заявка. 3D грузится отдельно, без него страница работает.
const KZ = {
  dBuild: 'Гүлдесте', dGifts: 'Сыйлықтар', dMap: 'Мекенжай', dWrite: 'Жазу',
  e_der: 'Шаңырақ ағашы', e_gaz: 'Адам құрметіне газет', e_gra: 'Гүл жиектегі алғыс', e_bil: 'Кездесуге билет', e_kup: 'Уәделер кітапшасы', e_ist: 'Біздің тарих', e_mel: 'Есім әуені', e_bir: 'Белгі қағаздар мен үстел карточкалары', newTitle: 'Жаңа сыйлықтар', e_pis: 'Бөтелкедегі хат', pisTitle: 'Бөтелкедегі хат', pisText: 'Жағадағы шыны бөтелке, ішінде кептірілген гүлдер мен хатыңыз. Алушы тығынын суырып, хатты ашып оқиды.', pisBtn: 'Хат жазу',
  e_rom: 'Себептер гүлі', romTitle: 'Себептер гүлі', romText: 'Адамды не үшін жақсы көретініңізді немесе қадірлейтініңізді жазыңыз. Ол күлтелерді бір-бірлеп алып, әрқайсысынан сіздің сөзіңізді оқиды, ал ең бастысы соңында.', romBtn: 'Гүл жинау',
  e_wrd: 'Гүлдестеге арналған сөз', wrdPick: 'Сөз таңдау', wrdTitle: 'Гүлдестеге арналған сөз', wrdText: 'Гүл таңдалды, ал не жазарыңызды білмейсіз. Анаға, сүйікті жанға, ұстазға, үйлену тойына және себепсіз дайын мәтіндер бар. Өзгертіп, ашықхат етіп салыңыз.', wrdBtn: 'Сөз таңдау',
  e_pz: 'Сөзі бар пазл', pzTitle: 'Сөзі бар пазл', pzText: 'Есім мен сөзіңіз бөлшектерге бөлінеді. Оқу үшін суретті телефонда саусақпен құрастыру керек. 12, 20 немесе 30 бөлшек таңдауға болады.', pzBtn: 'Пазл жасау',
  atlTitle: 'Гүлдер атласы', atlText: '22 гүлді бұрып, жақыннан қараңыз. Әрқайсысы вазада қанша тұратынын, қанша су керек екенін, қашан гүлдейтінін және мысығы бар үйге жарай ма, соны көресіз.', atlBtn: 'Атласты ашу',
  e_cal: 'Маңызды күндер күнтізбесі', calTitle: 'Маңызды күндер күнтізбесі', calText: 'Отбасыңыздың атын, туған күндер мен мерейтойларды жазыңыз. Басып шығаратын жылдық парақ және әр айға телефон экраны дайын болады. Күндерді телефон алдын ала еске салады.', calBtn: 'Күнтізбе жинау',
  q_yol: 'Шырша', e_yol: 'Есімдері бар шырша', yolTitle: 'Есімдері бар шырша', yolText: 'Әр шарда жақын адамыңыздың есімі, ішінде оған арналған тілек. Бүкіл отбасына бір сілтеме жіберіңіз: шамдар жанады, әркім өз шарын табады.', yolBtn: 'Шырша безендіру',
  tryIt: 'Өз фотоңызда көру',
  e_por: 'Гүлден жасалған портрет', porTitle: 'Гүлден жасалған портрет', porText: 'Фото таңдаңыз, ол мыңдаған раушаннан, пионнан және гортензиядан құралады. Портретті сілтемемен жіберуге, А4 форматында басып шығаруға немесе сториске салуға болады.', porBtn: 'Фото таңдау',
  q_kol: 'Сақина', e_kol: 'Раушандағы сақина', kolTitle: 'Раушандағы сақина', kolText: 'Сілтеме арқылы ұсыныс: қорапша ашылады, қақпағында есім, ішінде сақина немесе сырға және сіздің сұрағыңыз. «Иә» деген жауап WhatsApp арқылы келеді.', kolBtn: 'Қорапша жинау',
  askTitle: 'Үш сұрақта гүлдесте', askText: 'Жауап беріңіз, біз екі лайықты гүлдесте көрсетеміз. Кез келгенін ашып, өзіңізше өзгертуге болады.',
  m8Title: 'Тағы он сыйлық', m8Btn: 'Әрқайсысы туралы айту',
  q_toi: 'Тойға шақыру', e_toi: 'Тойға шақыру', toiTitle: 'Тойға шақыру', toiText: 'Қонақ мөр басылған конвертті ашып, күнін, картасын және бағдарламасын бірден көреді. «Келемін» деген жауап сізге WhatsApp арқылы келеді.', toiBtn: 'Шақыру жасау',
  q_neb: 'Сол күнгі аспан', e_neb: 'Сол күнгі аспан', nebTitle: 'Сол күнгі аспан', nebText: 'Туған күні, үйлену тойында немесе алғаш кездескен күні қалаңыздың үстінде жұлдыздар қалай тұрды. Күні мен сағатын айтсаңыз, басып шығаруға постер және сілтемемен ашылатын тірі аспан дайын болады.', nebBtn: 'Өз аспанымды көру',
  q_ros: 'Өскін', e_ros: 'Өсетін гүл', rosTitle: 'Өсетін гүл', rosText: 'Өскін отырғызып, әр күнге хат жазыңыз. Алушы оны суарады, хатын оқиды, келесі таңды күтеді. Ал сіз таңдаған күні гүл ашылады.', rosBtn: 'Гүл отырғызу',
  q_sur: 'Тосынсый', e_sur: 'Тосынсый салынған қораптар', surTitle: 'Тосынсый салынған қораптар', surText: 'Қораптарға торт, отшашу, қобдиша немесе өзіңіз жинаған сыйлықты салып, бәрін бір сілтемемен жіберіңіз. Қораптар бірден немесе күніне бір-бірден ашылады.', surBtn: 'Қораптарды жинау',
  navGifts: 'Сыйлықтар', allTitle: 'Есімі бар барлық сыйлық', e_box: 'Музыкалық қобдиша', e_tort: 'Шамы бар торт', e_salut: 'Есіммен отшашу', e_otk: 'Көлемді ашықхат', e_shar: 'Шыны астындағы гүлдер', e_imya: 'Есімнен гүлдесте', e_panno: 'Есіммен панно', e_pole: 'Даладағы хат',
  q_box: 'Қобдиша', boxTitle: 'Музыкалық қобдиша', boxText: 'Мүсінін, әуенін және барқыттың түсін таңдаңыз. Алушы кілтін бұрайды, қақпағы ашылады, ішінен өз есімін оқиды. Серіппесі босағанда әуен кәдімгі қобдишадағыдай баяулап, тынады.', boxBtn: 'Қобдиша жинау',
  datTitle: 'Күнді ұмытпау', datText: 'Телефон күнтізбесі екі күн бұрын және сол күні таңертең еске салады. Жыл сайын осылай.', datWho: 'Кімді құттықтау керек', datWhat: 'Мереке', datDay: 'Күні', datMonth: 'Айы', datAdd: 'Күнтізбеге қосу', datGoogle: 'Google Күнтізбеге',
  povTitle: 'Мерекеге сай сыйлық', povText: 'Мерекені таңдап, кез келген нұсқасын ашыңыз. Есімді, түстерді және сөздерді ішінде өзгертесіз.', moiTitle: 'Менің сыйлықтарым', moiText: 'Мұнда сіз жіберген немесе көшірген сілтемелер. Тізім тек осы браузерде сақталады.',
  pTitle: 'Қалаған жеріңізге гүлмен жазыңыз', p_meadow: 'Жазғы дала', p_park: 'Ескі саябақ', p_mountain: 'Тау көлі', p_north: 'Солтүстік шұғыла', p_city: 'Жарық қала', pText: 'Саусағыңызбен сызыңыз, сол жерде гүлдер өседі. Далада, ескі саябақта, тау көлінің жағасында, солтүстік шұғыласының астында немесе қала шамдарының арасында. Әшекейлер орынға қарай өзгереді: плюш аю саябақта қырқылған бұтаға, ал Солтүстікте мұзға айналады. Сілтемеңізді ашқан адам дәл сол жерге түсіп, хатыңызды оқиды.', pBtn: 'Дала өсіру',
  navCard: 'Ашықхат', navSalut: 'Отшашу', navTort: 'Торт', q_tort: 'Торт', cakeTitle: 'Шамы бар торт', cakeText: 'Гүлдері, есімі және жасы бар торт жинаңыз. Алушы шамдарды жағып, тілек тілеп, оларды үрлейді: телефонға үрлейді немесе саусағын жүргізеді. Содан кейін сіздің сөздеріңізді көреді.', cakeBtn: 'Торт жинау', fTitle: 'Есіммен отшашу', fText: 'Отшашу түнгі көлдің, қаланың, қысқы ауылдың немесе даланың үстінде ашылады, соңында аспанда есім жанады. Дыбысы мен жаңғырығы бар. Алушы аспанды түртіп, отшашуды өзі де жібере алады.', fBtn: 'Отшашуды бастау', q_salut: 'Отшашу', qTitle: 'Тірі гүлге салатын карточка', qText: 'Кез келген сыйлықты жинап, «Гүлдестеге карточка» түймесін басыңыз. Есім мен QR-код жазылған А6 карточка шығады: басып шығарып, гүлдің ішіне салыңыз. Алушы телефон камерасын бағыттаса, сыйлық экранда ашылады.', qWhat: 'Ішінде не болсын?', q_otk: 'Ашықхат', q_shar: 'Гүлді шар', q_imya: 'Есімнен гүлдесте', q_panno: 'Панно', q_pole: 'Дала', oTitle: 'Ашылатын көлемді ашықхат', oText: 'Ішінен қағаз таулар, аққулар, қар басқан үйшік немесе раушан арка көтеріледі, ал мұқабасында есім алтынмен жазылады. Алушы шетінен тартады да, ашықхат әуенмен ашылады. «Кеш» дегенді таңдасаңыз, ішінде жарық жанады.', oBtn: 'Ашықхат жинау', navShar: 'Гүлді шар', sTitle: 'Шыны астындағы гүлдер', w_newyear: 'Жаңа жыл', w_birthday: 'Туған күн', w_wedding: 'Үйлену тойы', w_mother: 'Анама', w_love: 'Сүйемін', w_nauryz: 'Наурыз', sText: 'Ішінде не тұратынын таңдаңыз: раушан, орхидея, гүлдестесі бар аю, шам жағылған торт, қызғалдақ ішіндегі киіз үй немесе қар басқан үйшік. Есім жез тақтайшаға жазылады, ал тұғыр әуен ойнайды. Алушы шарды сілкиді, қырау ериді де, сыйлық көрінеді. Дайын шарды сілтемемен жіберуге немесе сторис үшін бейнесін сақтауға болады.', sBtn: 'Шар жинау',
  navPanno: 'Есіммен панно', nTitle: 'Есіммен панно', nText: 'Есімді жазып, жиырма үлгінің бірін таңдаңыз: жүрек, арка, гүлтәж, орхидеялар, күнбағыстар. Немесе гүлдерді өзіңіз қойыңыз: әрқайсысының түрін, түсін, өлшемін және орнын. Дайын панноны сілтемемен жіберуге немесе сториске сурет етіп жүктеуге болады.', nBtn2: 'Панно жинау',
  navName: 'Есімнен гүлдесте', nLead: 'Есімді жазыңыз, әр әріп гүлге айналады', nBtn: 'Гүлдесте өсіру', gTitle: 'Сілтемемен келетін гүлдесте', gText: 'Есім мен бірнеше сөз жазыңыз. Алушы мөрі бар конвертті ашады, сонда гүлдер экранда бірінен соң бірі ашылады, әр әріпке бір гүл. Ашылу уақытын да белгілеуге болады: хат Жаңа жыл түніне дейін жабық тұрады. Ұнаса, дәл сондай тірі гүлдестені дүкенде жинап береді.', gBtn: 'Хат жазу',
  skip: 'Бірден гүлдестеге', navAbout: 'Дүкен туралы', aTitle: '«Орхидея» гүл дүкені', aLead: 'Тараздағы гүл дүкені.', navBuilder: 'Гүлдесте жинау', navIdeas: 'Идеялар', navCare: 'Күтім', navContacts: 'Байланыс',
  lead: 'Тараздағы гүл дүкені. Гүлдестені осы жерде 3D түрінде жинаңыз, содан кейін флористке көрсетіңіз.', cta: 'Гүлдесте жинау',
  drag: 'Гүлдестені кез келген жаққа айналдырыңыз', topView: 'Үстінен қарау', nogl: 'Бұл браузер 3D көрсетпейді. Гүлдерді таңдап, өтінім жіберуге бәрібір болады.',
  bTitle: 'Сіздің гүлдестеңіз', greens: 'Жасыл желек', wrap: 'Орама', gifts: 'Гүлдестеге қоса', noteLabel: 'Ашықхатқа мәтін немесе тілек',
  even: 'Қазір гүл саны жұп. Мерекеге әдетте тақ сан алады.', priceNote: 'Гүлдердің бар-жоғын және бағасын дүкен растайды.',
  iTitle: 'Неден бастау керек', iSub: 'Гүлдестені басыңыз, ол конструкторда ашылады. Әрі қарай қалағаныңызша өзгертіңіз.',
  cTitle: 'Гүлдер ұзақ тұруы үшін', c1: 'Құмырадағы гүлдесте', c11: 'Сабақтарын өткір пышақпен қиғаштап 2–3 см кесіңіз.', c12: 'Суға батып тұратын жапырақтарды алып тастаңыз.', c13: 'Суды күн сайын немесе күнара ауыстырып, құмыраны жуыңыз.', c14: 'Гүлдестені батареяның жанына, күн астына және жемістердің қасына қоймаңыз.',
  c2: 'Құмыра топырағындағы орхидея', c21: 'Тамырлары жасылдан күміс түске өзгергенде суарыңыз, әдетте 7–10 күнде бір рет.', c22: 'Суарғаннан кейін 15–20 минуттан соң сыртқы ыдыстағы суды төгіңіз.', c23: 'Түскі күн тікелей түспейтін жарық терезеге қойыңыз.', c24: 'Жасыл гүл сабағын кеспеңіз: ол қайта гүлдеуі мүмкін.',
  kTitle: 'Гүлге келіңіз', city: 'Тараз', demo: 'Демо-нұсқа: ассортимент пен байланыс деректерін дүкен әлі растаған жоқ. Конструктордағы гүлдестелер — 3D-модельдер. Дүкен суреттері 2ГИС-тен алынған.',
};
const RU = Object.fromEntries([...document.querySelectorAll('[data-t]')].map((e) => [e.dataset.t, e.textContent]));
const UI = {
  ru: { gifts: 'К букету', moreKinds: 'Ещё 15 видов цветов', title: document.title, send: 'Отправить в WhatsApp', copy: 'Скопировать заявку', link: 'Скопировать ссылку на букет', gis: 'Открыть в 2ГИС', call: 'Позвонить', insta: 'Instagram', address: 'Адрес', hours: 'Часы работы', phone: 'Телефон', cityFact: 'Город', delivery: 'Доставка', payment: 'Оплата', soon: 'уточняется', slots: ['Фото: витрина или вход', 'Фото: букет крупно', 'Фото: флорист за работой', 'Фото: букет у покупателя', 'Видео: 10–15 секунд'], photo: 'Фото магазина «Орхидея»',
    copied: 'Заявка скопирована. Вставьте её в сообщение магазину.', linked: 'Ссылка скопирована.', failed: 'Не получилось скопировать. Выделите текст вручную:', empty: 'Добавьте хотя бы один цветок.', pick: 'В WhatsApp выберите чат магазина и нажмите «Отправить».', end: 'Подскажите, пожалуйста, наличие и цену.', hello: 'Здравствуйте! Хочу такой букет:', green: 'Зелень', wrap: 'Упаковка', note: 'Пожелание', see: 'Посмотреть в 3D', less: 'меньше', more: 'больше', max: 'Это максимум для одной заявки: 999 цветов.', shown: 'В 3D показан 101 цветок, в заявке будет всё количество.', qty: 'количество' },
  kz: { gifts: 'Гүлдестеге қоса', moreKinds: 'Тағы 15 гүл түрі', title: 'Орхидея — Тараздағы гүл дүкені', send: 'WhatsApp арқылы жіберу', copy: 'Өтінімді көшіру', link: 'Гүлдесте сілтемесін көшіру', gis: '2ГИС-те ашу', call: 'Қоңырау шалу', insta: 'Instagram', address: 'Мекенжай', hours: 'Жұмыс уақыты', phone: 'Телефон', cityFact: 'Қала', delivery: 'Жеткізу', payment: 'Төлем', soon: 'нақтылануда', slots: ['Фото: витрина немесе кіреберіс', 'Фото: гүлдесте жақыннан', 'Фото: флорист жұмыста', 'Фото: сатып алушының гүлдестесі', 'Видео: 10–15 секунд'], photo: '«Орхидея» дүкенінің фотосы',
    copied: 'Өтінім көшірілді. Оны дүкенге хабарламаға қойыңыз.', linked: 'Сілтеме көшірілді.', failed: 'Көшіру мүмкін болмады. Мәтінді қолмен белгілеңіз:', empty: 'Кемінде бір гүл қосыңыз.', pick: 'WhatsApp-та дүкеннің чатын таңдап, «Жіберу» түймесін басыңыз.', end: 'Бар-жоғын және бағасын айтып жіберіңізші.', hello: 'Сәлеметсіз бе! Осындай гүлдесте алғым келеді:', green: 'Жасыл желек', wrap: 'Орама', note: 'Тілек', see: '3D түрінде көру', less: 'азайту', more: 'көбейту', max: 'Бір өтінімдегі ең көп сан — 999 гүл.', shown: '3D-де 101 гүл көрсетілген, өтінімде толық саны болады.', qty: 'саны' },
};
const N = {
  rose: ['Розы', 'Раушан'], peony: ['Пионы', 'Пион'], tulip: ['Тюльпаны', 'Қызғалдақ'], chrys: ['Хризантемы', 'Хризантема'], gerbera: ['Герберы', 'Гербера'], lily: ['Лилии', 'Лалагүл'], orchid: ['Орхидеи', 'Орхидея'],
  sprayrose: ['Кустовые розы', 'Бұта раушан'], eustoma: ['Эустома', 'Эустома'], ranunculus: ['Ранункулюсы', 'Ранункулюс'], hydrangea: ['Гортензия', 'Гортензия'], carnation: ['Гвоздики', 'Қалампыргүл'], alstroemeria: ['Альстромерия', 'Альстромерия'], anemone: ['Анемоны', 'Анемон'], calla: ['Каллы', 'Калла'], sunflower: ['Подсолнухи', 'Күнбағыс'], iris: ['Ирисы', 'Құртқашаш'], camomile: ['Ромашки', 'Түймедақ'], dahlia: ['Георгины', 'Георгин'], protea: ['Протея', 'Протея'], delphinium: ['Дельфиниум', 'Дельфиниум'], cotton: ['Хлопок', 'Мақта'],
  burgundy: ['бордовые', 'қою қызыл'], mauve: ['лавандовые', 'лаванда түсті'], coral: ['коралловые', 'маржан түсті'], blush: ['нежно-розовые', 'ашық қызғылт'], green: ['зелёные', 'жасыл'], bronze: ['бронзовые', 'қола түсті'], cream: ['кремовые', 'кілегей түсті'], violet: ['фиолетовые', 'күлгін'], edge: ['белые с фиолетовым краем', 'жиегі күлгін ақ'], blue: ['синие', 'көк'], moon: ['сиреневые', 'ақшыл күлгін'], plum: ['сливовые', 'қара өрік түсті'],
  red: ['красные', 'қызыл'], pink: ['розовые', 'қызғылт'], white: ['белые', 'ақ'], peach: ['персиковые', 'шабдалы түсті'], crimson: ['малиновые', 'таңқурай түсті'], yellow: ['жёлтые', 'сары'], purple: ['фиолетовые', 'күлгін'], lilac: ['сиреневые', 'ақшыл күлгін'], orange: ['оранжевые', 'қызғылт сары'], magenta: ['пурпурные', 'қызылкүрең'], lemon: ['лимонные', 'лимон түсті'],
  eucalyptus: ['Эвкалипт', 'Эвкалипт'], gypsophila: ['Гипсофила', 'Гипсофила'], fern: ['Папоротник', 'Папоротник'], ruscus: ['Рускус', 'Рускус'], hypericum: ['Ягоды гиперикума', 'Гиперикум жидегі'], lavender: ['Лаванда', 'Лаванда'], bear: ['Мягкая игрушка', 'Жұмсақ ойыншық'], balloons: ['Гелевые шары', 'Гелий шарлары'], olive: ['Олива', 'Зәйтүн'], pampas: ['Пампасная трава', 'Пампас шөбі'],
  'w-kraft': ['Крафт', 'Крафт'], 'w-white': ['Белая', 'Ақ'], 'w-lilac': ['Сиреневая', 'Ақшыл күлгін'], 'w-green': ['Зелёная', 'Жасыл'], 'w-black': ['Чёрная', 'Қара'], 'w-blush': ['Пудровая', 'Опа түсті'], 'w-wine': ['Винная', 'Шарап түсті'], 'w-box': ['Шляпная коробка', 'Дөңгелек қорап'], 'w-basket': ['Корзина', 'Себет'], 'w-sky': ['Голубая', 'Көкшіл'], 'w-vase': ['Стеклянная ваза', 'Шыны ваза'], 'w-none': ['Без упаковки', 'Орамасыз'],
};
const COLORS = { // те же ключи, что в blooms.js
  rose: { red: '#a80d24', pink: '#ec92b0', white: '#f3ead6', peach: '#f0a67c', burgundy: '#5d0a22', yellow: '#f4c433', mauve: '#b795cb', coral: '#ee6a55' },
  peony: { pink: '#ea84a8', white: '#f6e9de', crimson: '#9f1448', blush: '#f6cfc8', coral: '#f5826f' },
  tulip: { yellow: '#f3bf27', red: '#c31a20', purple: '#6d2d8a', white: '#f3f0e4', pink: '#f088a9', orange: '#f07a1e' },
  chrys: { white: '#f2f1e2', yellow: '#efb41d', lilac: '#c685cb', green: '#b4cf52', bronze: '#b9571c' },
  gerbera: { orange: '#ee6418', pink: '#e94987', yellow: '#f8bf17', red: '#c4141f', white: '#f7f1e4', peach: '#f4ab84' },
  lily: { pink: '#ea86ac', white: '#f8f6ea', orange: '#f07f1f' },
  orchid: { white: '#fbf6f4', magenta: '#c2338f', lemon: '#eee68e', blush: '#f8d3dd', peach: '#f8cfa6' },
  sprayrose: { pink: '#ec92b0', cream: '#f3dcb0', red: '#a80d24', peach: '#f0a67c' },
  eustoma: { white: '#f5f1e8', violet: '#6a449f', pink: '#efa6c0', edge: '#d9cbe6' },
  ranunculus: { peach: '#f4ab7c', white: '#f7f1e4', pink: '#ee8cae', yellow: '#f6bf24', burgundy: '#6b0c28' },
  hydrangea: { blue: '#7f9fdb', pink: '#e795b6', white: '#f1f2e6', lilac: '#a98bcd', green: '#bcd07a' },
  carnation: { red: '#b81226', pink: '#ee8fb0', white: '#f6f2e8', moon: '#8c66b0' },
  alstroemeria: { pink: '#ea7f9f', white: '#f6f1e8', orange: '#f0832c', violet: '#9a62b8' },
  anemone: { white: '#f8f5f2', blue: '#4b4fb4', red: '#c4101f', burgundy: '#701338' },
  calla: { white: '#f7f4ea', pink: '#eb93b3', yellow: '#f5c936', plum: '#4a1030' },
  sunflower: { yellow: '#f4b412', lemon: '#f6dc58' },
  iris: { blue: '#3f45ae', violet: '#69379c', white: '#f6f4ee', yellow: '#f3c02a' },
  camomile: { white: '#fbfaf4' },
  dahlia: { burgundy: '#6e0f28', peach: '#f2a878', pink: '#e884a8', white: '#f6f0e2', yellow: '#f3bd2a' },
  protea: { pink: '#dd8a9c', red: '#b22c40', white: '#efe9d4' },
  delphinium: { blue: '#4a64cc', violet: '#7c55bd', pink: '#eda6c2', white: '#f5f4ee' },
  cotton: { white: '#f6f1e8' },
};
const GREENS = ['eucalyptus', 'gypsophila', 'fern', 'ruscus', 'hypericum', 'lavender', 'olive', 'pampas'];
const WRAPS = { kraft: '#b98f63', white: '#f4f0ee', lilac: '#c9a6d8', green: '#3f6b54', black: '#2b2430', blush: '#ecc4c4', wine: '#5d1230', box: '#f0dfe2', basket: '#a9763f', sky: '#a9c3de', vase: '#cfe3e4', none: '' };
const GIFTS = ['bear', 'balloons']; // то, что есть в описании магазина: мягкие игрушки и гелевые шары
const IDEAS = [ // в дополнение к общим идеям из data/shop.json
  { id: 'cloud', ground: '#cfdcf2', name: { ru: 'Гортензии в шляпной коробке', kz: 'Қораптағы гортензия' }, spec: { flowers: [{ type: 'hydrangea', color: 'blue', count: 3 }, { type: 'eustoma', color: 'white', count: 5 }, { type: 'rose', color: 'mauve', count: 5 }], greens: ['eucalyptus'], wrap: 'box' } },
  { id: 'field', ground: '#efe0b4', name: { ru: 'Корзина с подсолнухами', kz: 'Күнбағыс салынған себет' }, spec: { flowers: [{ type: 'sunflower', color: 'yellow', count: 3 }, { type: 'camomile', color: 'white', count: 6 }, { type: 'iris', color: 'blue', count: 4 }], greens: ['hypericum', 'fern'], wrap: 'basket' } },
  { id: 'blush', ground: '#f6dcd6', name: { ru: 'Пудровый, на свидание', kz: 'Кездесуге, опа түсті' }, spec: { flowers: [{ type: 'peony', color: 'blush', count: 5 }, { type: 'ranunculus', color: 'peach', count: 7 }, { type: 'sprayrose', color: 'cream', count: 3 }], greens: ['eucalyptus', 'gypsophila'], wrap: 'blush' } },
  { id: 'anemone', ground: '#d8cfdd', name: { ru: 'Анемоны и каллы', kz: 'Анемон мен калла' }, spec: { flowers: [{ type: 'anemone', color: 'white', count: 7 }, { type: 'calla', color: 'plum', count: 5 }, { type: 'ranunculus', color: 'white', count: 5 }], greens: ['ruscus'], wrap: 'black' } },
  { id: 'coral', ground: '#f7cfc0', name: { ru: 'Коралловый, коллеге', kz: 'Әріптеске, маржан түсті' }, spec: { flowers: [{ type: 'rose', color: 'coral', count: 5 }, { type: 'alstroemeria', color: 'orange', count: 4 }, { type: 'gerbera', color: 'peach', count: 4 }], greens: ['ruscus'], wrap: 'white' } },
  { id: 'wine', ground: '#dcbcc4', name: { ru: 'Винный, на годовщину', kz: 'Мерейтойға, шарап түсті' }, spec: { flowers: [{ type: 'rose', color: 'burgundy', count: 9 }, { type: 'carnation', color: 'pink', count: 5 }, { type: 'orchid', color: 'blush', count: 3 }], greens: ['eucalyptus', 'hypericum'], wrap: 'wine' } },
  { id: 'autumn', ground: '#ecd3bd', name: { ru: 'Георгины и протея в вазе', kz: 'Вазадағы георгин мен протея' }, spec: { flowers: [{ type: 'rose', color: 'peach', count: 4 }, { type: 'dahlia', color: 'burgundy', count: 5 }, { type: 'protea', color: 'pink', count: 3 }, { type: 'cotton', color: 'white', count: 2 }], greens: ['olive', 'pampas'], wrap: 'vase' } },
  { id: 'sky', ground: '#cddcec', name: { ru: 'Дельфиниум и белые розы', kz: 'Дельфиниум мен ақ раушан' }, spec: { flowers: [{ type: 'rose', color: 'white', count: 7 }, { type: 'delphinium', color: 'blue', count: 6 }, { type: 'dahlia', color: 'white', count: 3 }], greens: ['eucalyptus'], wrap: 'sky' } },
  { id: 'gift', ground: '#f3d3da', name: { ru: 'Розы, мишка и шары', kz: 'Раушан, аю және шарлар' }, spec: { flowers: [{ type: 'rose', color: 'pink', count: 9 }, { type: 'sprayrose', color: 'cream', count: 4 }], greens: ['eucalyptus', 'gypsophila'], wrap: 'blush', gifts: ['bear', 'balloons'] } },
];
const MAX = 999;   // предел заявки
const SHOWN = 101; // столько цветов рисуем в 3D, больше — пропорционально

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
let lang = new URLSearchParams(location.search).get('lang') || store.get('lang') || 'ru';
if (!Object.hasOwn(UI, lang)) lang = 'ru';
const name = (k) => N[k][lang === 'kz' ? 1 : 0];
const t = (k) => UI[lang][k];

const shop = await fetch('data/shop.json').then((r) => r.json()).catch(() => ({ demo: true, contacts: { gis: 'https://2gis.kz/taraz/firm/70000001051984600' }, ideas: [] }));
const contacts = shop.contacts;

/* ---------- состояние букета ---------- */
const state = { count: {}, color: {}, greens: new Set(), gifts: new Set(), wrap: 'kraft' };
for (const k in COLORS) { state.count[k] = 0; state.color[k] = Object.keys(COLORS[k])[0]; }
const total = () => Object.values(state.count).reduce((a, b) => a + b, 0);
const spec = () => ({ flowers: Object.keys(COLORS).filter((k) => state.count[k]).map((k) => ({ type: k, color: state.color[k], count: state.count[k] })), greens: GREENS.filter((g) => state.greens.has(g)), gifts: GIFTS.filter((g) => state.gifts.has(g)), wrap: state.wrap });

/** Принимает только известные виды, цвета и разумные количества — спецификация может прийти из ссылки.
 *  Если одного вида два цвета (идея с тюльпанами), лишний цвет хранится в extra. */
let extra = [];
function load(s) {
  extra = [];
  for (const k in COLORS) state.count[k] = 0;
  const seen = new Set(); let left = MAX;
  for (const f of s.flowers || []) {
    if (!Object.hasOwn(COLORS, f.type) || !Object.hasOwn(COLORS[f.type], f.color)) continue;
    const n = Math.min(left, Math.max(0, Math.floor(+f.count) || 0)); if (!n) continue; left -= n;
    if (seen.has(f.type)) { extra.push({ type: f.type, color: f.color, count: n }); continue; }
    seen.add(f.type); state.count[f.type] = n; state.color[f.type] = f.color;
  }
  state.greens = new Set((s.greens || []).filter((g) => GREENS.includes(g))); state.gifts = new Set((s.gifts || []).filter((g) => GIFTS.includes(g)));
  state.wrap = Object.hasOwn(WRAPS, s.wrap) ? s.wrap : 'kraft';
}
const fullSpec = () => { const s = spec(); s.flowers.push(...extra.filter((f) => f.count)); return s; };
const fullTotal = () => total() + extra.reduce((a, f) => a + f.count, 0);
const encode = () => { const s = fullSpec(); return [s.flowers.map((f) => `${f.type}.${f.color}.${f.count}`).join('~'), s.greens.join('~'), s.wrap, ...(s.gifts.length ? [s.gifts.join('~')] : [])].join('!'); };
const decode = (h) => { const [f = '', g = '', w, e = ''] = h.split('!'); return { flowers: f.split('~').map((x) => { const [type, color, count] = x.split('.'); return { type, color, count }; }), greens: g.split('~'), wrap: w, gifts: e.split('~') }; };
const shareUrl = () => `${location.origin}${location.pathname}${lang === 'kz' ? '?lang=kz' : ''}#b=${encode()}`;

/* ---------- панель ---------- */
let all = false; // показаны все виды или первые семь
let syncers = []; // обновляют строки на месте, не пересоздавая поле, в котором печатают
function rows() {
  extra = extra.filter((f) => f.count);
  syncers = [];
  const kinds = Object.keys(COLORS).filter((k, i) => all || i < 7 || state.count[k] || extra.some((f) => f.type === k)), more = $('#more'); more.hidden = kinds.length === Object.keys(COLORS).length; more.textContent = t('moreKinds'); more.onclick = () => { all = true; const first = Object.keys(COLORS).find((k) => !kinds.includes(k)); rows(); document.querySelector(`#flowers [data-f="${first}1"]`)?.focus({ preventScroll: true }); };
  const list = kinds.flatMap((k) => [{ type: k, main: true }, ...extra.filter((f) => f.type === k).map((f) => ({ type: k, ex: f }))]);
  $('#flowers').replaceChildren(...list.map(({ type, ex }) => {
    const color = ex ? ex.color : state.color[type], get = () => (ex ? ex.count : state.count[type]);
    const setN = (d) => { if (ex) ex.count += d; else state.count[type] += d; };
    const id = `${type}${ex ? '-' + extra.indexOf(ex) : ''}`;
    const sw = el('div', { className: 'sw', role: 'group' });
    sw.setAttribute('aria-label', name(type));
    for (const [c, hex] of Object.entries(COLORS[type])) {
      const dot = el('i'); dot.style.setProperty('--c', hex);
      const b = el('button', { type: 'button', title: name(c), onclick: () => { if (ex) ex.color = c; else state.color[type] = c; if (!get() && fullTotal() < MAX) setN(1); changed(`${id}-${c}`); } }, dot);
      b.dataset.f = `${id}-${c}`; b.setAttribute('aria-label', `${name(type)}: ${name(c)}`); b.setAttribute('aria-pressed', String(c === color)); sw.append(b);
    }
    const btn = (txt, d, label) => { const b = el('button', { type: 'button', textContent: txt, onclick: () => { setN(d); changed(`${id}${d}`); } }); b.dataset.f = `${id}${d}`; b.setAttribute('aria-label', `${name(type)}: ${label}`); return b; };
    const less = btn('−', -1, t('less')), more = btn('+', 1, t('more'));
    const field = el('input', { type: 'text', inputMode: 'numeric', autocomplete: 'off', maxLength: 3, value: get() });
    field.setAttribute('aria-label', `${name(type)}: ${t('qty')}`);
    const typed = () => { const want = parseInt(field.value.replace(/\D/g, ''), 10) || 0; setN(Math.min(want, MAX - fullTotal() + get()) - get()); refresh(); };
    field.addEventListener('focus', () => field.select());
    field.addEventListener('input', typed);
    field.addEventListener('blur', () => { field.value = get(); });
    field.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') field.blur();
      const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (!d) return;
      e.preventDefault(); if (d > 0 ? fullTotal() < MAX : get() > 0) { setN(d); field.value = get(); refresh(); }
    });
    const sync = () => { less.disabled = get() < 1; more.disabled = fullTotal() >= MAX; if (document.activeElement !== field) field.value = get(); };
    syncers.push(sync); sync();
    return el('div', { className: 'fl' }, el('img', { src: `pics/${type}.webp?v=4`, alt: '', width: 56, height: 56, loading: 'lazy' }), el('b', { textContent: name(type) }), sw, el('div', { className: 'step' }, less, field, more));
  }));
}
function chips() {
  $('#gifts').replaceChildren(...GIFTS.map((g) => { const b = el('button', { type: 'button', textContent: name(g), onclick: () => { state.gifts.has(g) ? state.gifts.delete(g) : state.gifts.add(g); changed(g); } }); b.dataset.f = g; b.setAttribute('aria-pressed', String(state.gifts.has(g))); return b; }));
  $('#greens').replaceChildren(...GREENS.map((g) => { const b = el('button', { type: 'button', textContent: name(g), onclick: () => { state.greens.has(g) ? state.greens.delete(g) : state.greens.add(g); changed(g); } }); b.dataset.f = g; b.setAttribute('aria-pressed', String(state.greens.has(g))); return b; }));
  $('#wraps').replaceChildren(...Object.entries(WRAPS).map(([w, hex]) => { const b = el('button', { type: 'button', onclick: () => { state.wrap = w; changed('w-' + w); } }); if (hex) { const i = el('i'); i.style.setProperty('--c', hex); b.append(i); } b.append(name('w-' + w)); b.dataset.f = 'w-' + w; b.setAttribute('aria-pressed', String(state.wrap === w)); return b; }));
}
const plural = (n) => { if (lang === 'kz') return `${n} гүл`; const a = n % 10, b = n % 100; return `${n} ${a === 1 && b !== 11 ? 'цветок' : a > 1 && a < 5 && (b < 12 || b > 14) ? 'цветка' : 'цветков'}`; };
const lines = () => fullSpec().flowers.map((f) => `${name(f.type)} (${name(f.color)}): ${f.count}`);
function message() {
  const s = fullSpec(), out = [t('hello'), ...lines().map((l) => '• ' + l)];
  if (s.greens.length) out.push(`${t('green')}: ${s.greens.map(name).join(', ')}`);
  out.push(`${t('wrap')}: ${name('w-' + s.wrap)}`);
  if (s.gifts.length) out.push(`${t('gifts')}: ${s.gifts.map(name).join(', ')}`);
  const note = $('#note').value.trim(); if (note) out.push(`${t('note')}: ${note}`);
  out.push(`${t('see')}: ${shareUrl()}`, '', t('end'));
  return out.join('\n');
}
async function copy(text, ok) {
  const st = $('#status');
  try { await navigator.clipboard.writeText(text); st.textContent = ok; }
  catch { st.textContent = t('failed'); const ta = el('textarea', { value: text, rows: 6, readOnly: true }); ta.style.cssText = 'display:block;width:100%;margin-top:8px;font-weight:400'; st.append(ta); ta.select(); }
}
const digits = (s) => String(s || '').replace(/\D/g, '');
function summary() {
  const n = fullTotal(), wa = digits(contacts.whatsapp).replace(/^8(?=\d{10}$)/, '7');
  $('#sum').textContent = n ? `${plural(n)}: ${lines().map((l) => l.toLowerCase()).join('; ')}` : t('empty');
  $('#even').hidden = !(n && n % 2 === 0);
  $('#status').textContent = n >= MAX ? t('max') : n > SHOWN ? t('shown') : '';
  const send = el('button', { className: 'btn', type: 'button', textContent: t('send'), onclick: () => { const a = el('a', { href: `https://wa.me/${wa}?text=${encodeURIComponent(message())}`, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); $('#status').textContent = wa ? '' : t('pick'); } });
  const plain = el('button', { className: 'btn ghost', type: 'button', textContent: t('copy'), disabled: !n, onclick: () => copy(message(), t('copied')) });
  send.disabled = !n;
  const share = el('button', { className: 'btn ghost', type: 'button', textContent: t('link'), disabled: !n, onclick: () => copy(shareUrl(), t('linked')) });
  $('#acts').replaceChildren(send, plain, share); $('#try').disabled = !n;
}
function changed(focus) {
  rows(); chips(); summary();
  if (focus) { const b = document.querySelector(`[data-f="${focus}"]`); (b && !b.disabled ? b : b?.parentElement.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true }); }
  if (focus !== undefined) history.replaceState(null, '', '#b=' + encode());
  draw();
}
/** После ввода с клавиатуры: всё, кроме пересоздания строк. */
function refresh() { syncers.forEach((f) => f()); summary(); history.replaceState(null, '', '#b=' + encode()); draw(); }
function draw() {
  const s = fullSpec(), n = fullTotal();
  if (n > SHOWN) s.flowers = s.flowers.map((f) => ({ ...f, count: Math.max(1, Math.round((f.count * SHOWN) / n)) }));
  view?.update(s);
}

/* ---------- остальное ---------- */
let allIdeas = false; const FEW = 6;
function ideas() {
  const list = [...shop.ideas, ...IDEAS], more = $('#more-ideas'); more.hidden = allIdeas || list.length <= FEW; more.textContent = lang === 'kz' ? `Барлық ${list.length} гүлдесте` : `Показать все ${list.length} букетов`;
  more.onclick = () => { allIdeas = true; ideas(); $('#grid').children[FEW].focus({ preventScroll: true }); };
  $('#grid').replaceChildren(...list.slice(0, allIdeas ? list.length : FEW).map((x) => {
    const pic = el('span', { className: 'pic' }, el('img', { src: `pics/idea-${x.id}.webp?v=5`, alt: '', width: 720, height: 720, loading: 'lazy' })); pic.style.setProperty('--g', x.ground);
    return el('button', { type: 'button', className: 'idea', onclick: () => { load(x.spec); changed(null); $('#builder').scrollIntoView(); } }, pic, el('b', { textContent: x.name[lang] }));
  }));
}
/** Блок о компании: факты и фото. В демо-режиме пустые места подписаны, иначе просто не показываются. */
function about() {
  const c = contacts, facts = [['address', c.address?.[lang]], ['hours', c.hours?.[lang]], ['phone', c.phone], ['delivery', c.delivery?.[lang]], ['payment', c.payment?.[lang]]].filter((f) => f[1] || shop.demo);
  $('#about-facts').replaceChildren(...facts.map(([k, v]) => el('div', { className: v ? '' : 'soon' }, el('dt', { textContent: t(k) }), el('dd', { textContent: v || t('soon') }))));
  if (shop.about?.[lang]) $('#about-text').textContent = shop.about[lang];
  const media = (shop.photos || []).map((p) => el('figure', {}, el('img', { src: p.src, alt: p.alt?.[lang] || t('photo'), loading: 'lazy' })));
  if (shop.video?.src) media.push(el('figure', {}, el('video', { src: shop.video.src, poster: shop.video.poster || '', controls: true, muted: true, playsInline: true, preload: 'none' })));
  if (shop.demo) t('slots').forEach((text, i) => { if (i === 4 ? !shop.video?.src : i >= (shop.photos || []).length) media.push(el('figure', { className: 'slot' }, el('figcaption', { textContent: text }))); });
  $('#photos').replaceChildren(...media); $('#photos').hidden = !media.length;
}
function contactBlock() {
  const facts = [[t('cityFact'), lang === 'kz' ? KZ.city : RU.city], [t('address'), contacts.address?.[lang]], [t('hours'), contacts.hours?.[lang]], [t('phone'), contacts.phone]].filter((f) => f[1]);
  $('#facts').replaceChildren(...facts.map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v }))));
  const a = (href, text, ghost) => el('a', { className: 'btn' + (ghost ? ' ghost' : ''), href, textContent: text, target: '_blank', rel: 'noopener' });
  const out = [a(contacts.gis, t('gis'))];
  if (contacts.phone) out.push(a('tel:+' + digits(contacts.phone), t('call'), true));
  if (contacts.instagram) out.push(a('https://instagram.com/' + encodeURIComponent(contacts.instagram.replace(/^@/, '')), t('insta'), true));
  $('#links').replaceChildren(...out);
}
function setLang(l) {
  lang = l; store.set('lang', l); document.documentElement.lang = l === 'kz' ? 'kk' : 'ru'; document.title = t('title');
  document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = (l === 'kz' ? KZ : RU)[e.dataset.t]; });
  $('#n').placeholder = l === 'kz' ? 'Есім' : 'Имя';
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  rows(); chips(); summary(); ideas(); contactBlock(); about();
  document.dispatchEvent(new CustomEvent('lang'));
}
document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => { const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.set('lang', b.dataset.lang); history.replaceState(null, '', u); } setLang(b.dataset.lang); }));
$('#demo').hidden = !shop.demo;

/** Нижняя панель на телефоне: появляется после первого экрана, прячется, пока человек печатает. */
{
  const dock = $('#dock'), link = $('#dock-wa'), num = digits(contacts.whatsapp).replace(/^8(?=\d{10}$)/, '7'), hi = () => { link.href = `https://wa.me/${num}?text=${encodeURIComponent(lang === 'kz' ? 'Сәлеметсіз бе! Гүлге тапсырыс бергім келеді.' : 'Здравствуйте! Хочу заказать цветы.')}`; };
  if (num) { hi(); document.addEventListener('lang', hi); } else link.remove();
  new IntersectionObserver((list) => { const e = list.at(-1); dock.classList.toggle('up', !e.isIntersecting && e.boundingClientRect.bottom < 80); }, { rootMargin: '-80px 0px 0px' }).observe($('.hero'));
  const typing = () => { const a = document.activeElement; dock.classList.toggle('typing', !!a?.matches('textarea,input:not([type=range],[type=checkbox])')); }; addEventListener('focusin', typing); addEventListener('focusout', () => setTimeout(typing));
}

let view = null;
const start = { flowers: [{ type: 'rose', color: 'pink', count: 5 }, { type: 'peony', color: 'white', count: 3 }, { type: 'orchid', color: 'magenta', count: 1 }], greens: ['eucalyptus'], wrap: 'kraft' };
const fromHash = () => { if (!location.hash.startsWith('#b=')) return null; try { return decode(decodeURIComponent(location.hash.slice(3))); } catch { return null; /* мессенджер обрезал ссылку */ } };
load(fromHash() || start); if (!fullTotal()) load(start);
setLang(lang);
if (fromHash()) $('#builder').scrollIntoView();
addEventListener('hashchange', () => { const s = fromHash(); if (s) { const was = fullSpec(); load(s); if (!fullTotal()) load(was); changed(); } });

try {
  const [{ startHero }, { startBouquet }] = await Promise.all([import('./scenes.js?v=11'), import('./bouquet.js?v=5')]);
  startHero($('#hero'), () => $('.hero').classList.add('live')).catch((e) => { console.warn('3D-логотип недоступен:', e); $('.hero').classList.add('flat'); });
  view = startBouquet($('#bouquet'));
  draw(); $('#try').hidden = false; $('#try').onclick = async () => { const { open } = await import('./primerka.js?v=1'); open({ cut: view.cutout, lang }); };
} catch (e) {
  console.warn('3D недоступно:', e); view = null;
  $('.hero').classList.add('flat'); $('.nogl').hidden = false; $('.hint').hidden = true;
}

/* одна сцена в пяти местах: полоса под курсором раскрывается, остальные сжимаются */
{ const list = [...document.querySelectorAll('#strips a')], cut = (on) => { let x = 0; list.forEach((a, i) => { const w = on < 0 ? 20 : i === on ? 60 : 10, l = i ? x + 0.25 : -9, r = i === list.length - 1 ? 109 : x + w - 0.25, s = 3.5; a.style.clipPath = `polygon(${l + s}% 0, ${r + s}% 0, ${r - s}% 100%, ${l - s}% 100%)`; a.style.setProperty('--at', `${x + w / 2}%`); a.classList.toggle('on', i === on); x += w; }); };
  cut(-1); list.forEach((a, i) => { a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') cut(i); }); a.addEventListener('focus', () => { if (a.matches(':focus-visible')) cut(i); }); a.addEventListener('blur', () => cut(-1)); }); document.querySelector('#strips')?.addEventListener('pointerleave', () => cut(-1)); }
// текст, выбранный на странице «Слова к букету»
try { const w = localStorage.getItem('orkh-note'); if (w) { $('#note').value = w.slice(0, 300); localStorage.removeItem('orkh-note'); } } catch { /* приватный режим */ }
