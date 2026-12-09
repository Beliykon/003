export type EnvironmentMood =
  | 'tundra'
  | 'valley'
  | 'mediterranean'
  | 'forest'
  | 'city'
  | 'mars'
  | 'orbit';

export type WeatherMode = 'snow' | 'rain' | 'embers' | 'dust' | 'stars';

export interface ShelterAnnotation {
  id: string;
  label: string;
  detail: string;
  localPos: [number, number, number];
}

export interface ShelterChapter {
  id: string;
  roman: string;
  eraShort: string;
  yearLabel: string;
  locationLabel: string;
  title: string;
  subtitle: string;
  narrative: string;
  engineeringNote: string;
  stats: { label: string; value: string }[];
  accentHex: string;
  skyTopHex: number;
  fogHex: number;
  terrainHex: number;
  keyLightHex: number;
  keyLightIntensity: number;
  envMood: EnvironmentMood;
  weatherMode: WeatherMode;
  waterVisible: boolean;
  /** Height scale of the 1.75m scale figures beside the model (0 hides them in orbit) */
  humanScaleHeight: number;
  annotations: ShelterAnnotation[];
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
}

export const SHELTER_CHAPTERS: ShelterChapter[] = [
  {
    id: 'hearth',
    roman: 'I',
    eraShort: 'Очаг',
    yearLabel: '45 000 лет до н.э.',
    locationLabel: 'Верхний палеолит · Тундростепь Евразии',
    title: 'Костёр, гранит и свод из кости',
    subtitle: 'Первая тепловая граница посреди ледниковой пустоши',
    narrative:
      'В открытой холодной степи не было природных пещер. Первые зодчие выкладывали кольцо из речных валунов для очага, устанавливали изогнутые дуги из бивней мамонта, связывали их поперечными жердями и натягивали поверх шкуры — рождая живое ядро тепла среди мерзлоты.',
    engineeringNote:
      'Круговой план минимизирует потери тепла на ветру, а камни очага накапливают жар до рассвета.',
    stats: [
      { label: 'Сборка', value: '6 часов' },
      { label: 'Диаметр', value: '4,2 м' },
      { label: 'Внутри', value: '+18 °C' },
    ],
    accentHex: '#F59E0B',
    skyTopHex: 0x0d1218,
    fogHex: 0x121821,
    terrainHex: 0x1d232b,
    keyLightHex: 0xffb873,
    keyLightIntensity: 2.15,
    envMood: 'tundra',
    weatherMode: 'snow',
    waterVisible: false,
    humanScaleHeight: 0.78,
    annotations: [
      {
        id: 'hearth-core',
        label: 'Тепловое ядро очага',
        detail: 'Кольцо речного гранита аккумулирует жар углей и отдаёт тепло до рассвета',
        localPos: [0, 0.25, 0.45],
      },
      {
        id: 'mammoth-ribs',
        label: 'Несущие дуги из бивня',
        detail: 'Перекрёстный свод со связующими кольцами держит вес снега без гвоздей',
        localPos: [1.05, 1.15, 0.2],
      },
    ],
    cameraPos: [3.4, 3.05, 7.0],
    cameraTarget: [-1.15, 0.78, 0.0],
  },
  {
    id: 'neolithic',
    roman: 'II',
    eraShort: 'Мазанка',
    yearLabel: '6 000 лет до н.э.',
    locationLabel: 'Неолит · Плодородный полумесяц',
    title: 'Сырцовая глина, дуб и черепица',
    subtitle: 'Дом пускает корни в землю первых земледельцев',
    narrative:
      'Переход от кочевья к пашне потребовал долговечных стен. Столбы из мореного дуба связывались без единого гвоздя, простенки набирались из кирпича-сырца, а скаты крыши из обожжённой терракоты с выносными стропилами впервые на десятилетия защитили очаг от ливней.',
    engineeringNote:
      'Толстые глинобитные стены гасят дневной зной и отдают накопленное тепло прохладными ночами.',
    stats: [
      { label: 'Толщина стен', value: '450 мм' },
      { label: 'Срок службы', value: '40+ лет' },
      { label: 'Кровля', value: 'Терракота' },
    ],
    accentHex: '#D97706',
    skyTopHex: 0x171410,
    fogHex: 0x1f1913,
    terrainHex: 0x2d251c,
    keyLightHex: 0xffcf94,
    keyLightIntensity: 2.35,
    envMood: 'valley',
    weatherMode: 'rain',
    waterVisible: true,
    humanScaleHeight: 0.65,
    annotations: [
      {
        id: 'neo-roof',
        label: 'Терракотовые скаты',
        detail: 'Обожжённая глина отводит ливневые воды и защищает каркас от гниения',
        localPos: [0.75, 2.05, 0.6],
      },
      {
        id: 'neo-walls',
        label: 'Саманный монолит 450 мм',
        detail: 'Высокая теплоёмкость сглаживает суточные перепады пустынного климата',
        localPos: [-1.15, 0.95, 0.5],
      },
    ],
    cameraPos: [3.65, 3.35, 7.3],
    cameraTarget: [-1.2, 0.92, 0.0],
  },
  {
    id: 'antiquity',
    roman: 'III',
    eraShort: 'Портик',
    yearLabel: '450 г. до н.э.',
    locationLabel: 'Классическая Эллада · Пентелийский мрамор',
    title: 'Ордер, каннелюры и мраморный фронтон',
    subtitle: 'Рождение архитектурной пропорции и каменного ритма',
    narrative:
      'Грубый ствол дерева сменяется точёными барабанами белого мрамора. Трёхступенчатый стилобат выравнивает горный склон, вертикальные желобки колонн дробят яркий средиземноморский свет, а треугольный фронтон с рельефами переносит тяжесть кровли на стройную колоннаду.',
    engineeringNote:
      'Классическая система «стойка — балка» с лёгким утончением колонн кверху (энтазисом).',
    stats: [
      { label: 'Колонны', value: '6 в портике' },
      { label: 'Точность', value: '< 0,5 мм' },
      { label: 'Высота', value: '5,4 м' },
    ],
    accentHex: '#E5C384',
    skyTopHex: 0x121922,
    fogHex: 0x18212c,
    terrainHex: 0x262d28,
    keyLightHex: 0xfff0d1,
    keyLightIntensity: 2.55,
    envMood: 'mediterranean',
    weatherMode: 'dust',
    waterVisible: true,
    humanScaleHeight: 0.48,
    annotations: [
      {
        id: 'doric-col',
        label: 'Дорический энтазис',
        detail: 'Лёгкая припухлость ствола компенсирует оптическую иллюзию прогиба мрамора',
        localPos: [1.08, 1.35, 0.85],
      },
      {
        id: 'pediment',
        label: 'Треугольный фронтон',
        detail: 'Переносит нагрузку двускатной крыши равномерно на антаблемент и метопы',
        localPos: [0, 2.85, 0.85],
      },
    ],
    cameraPos: [3.9, 3.55, 7.8],
    cameraTarget: [-1.25, 1.05, 0.0],
  },
  {
    id: 'pagoda',
    roman: 'IV',
    eraShort: 'Пагода',
    yearLabel: '750 год',
    locationLabel: 'Восточная Азия · Кипарис и кронштейны доугун',
    title: 'Ярусный сруб, доугун и изогнутые карнизы',
    subtitle: 'Гибкая деревянная башня, гасящая силу землетрясений',
    narrative:
      'Восточные зодчие создали многоярусную конструкцию без металлического крепежа: ступенчатые деревянные кронштейны доугун распределяют вес широких загнутых кровель, а центральный висячий столб-маятник в глубине башни гасит подземные толчки.',
    engineeringNote:
      'Система «доугун» работает как деревянный амортизатор, принимающий вес выносных карнизов.',
    stats: [
      { label: 'Ярусы', value: '3 кровли' },
      { label: 'Сейсмостойкость', value: 'до 8 баллов' },
      { label: 'Сборка', value: 'Шип-паз' },
    ],
    accentHex: '#EF4444',
    skyTopHex: 0x12141c,
    fogHex: 0x181c26,
    terrainHex: 0x1b231e,
    keyLightHex: 0xffe0c2,
    keyLightIntensity: 2.25,
    envMood: 'forest',
    weatherMode: 'dust',
    waterVisible: true,
    humanScaleHeight: 0.36,
    annotations: [
      {
        id: 'dougong-eaves',
        label: 'Кронштейны доугун',
        detail: 'Многоступенчатые деревянные консоли держат широкие загнутые скаты без гвоздей',
        localPos: [1.22, 1.72, 0.82],
      },
      {
        id: 'shinbashira',
        label: 'Сейсмостержень и шпиль',
        detail: 'Центральный столб-противовес гасит колебания ярусов при ветре и толчках',
        localPos: [0, 3.35, 0],
      },
    ],
    cameraPos: [4.1, 3.85, 8.3],
    cameraTarget: [-1.28, 1.38, 0.0],
  },
  {
    id: 'nordic',
    roman: 'V',
    eraShort: 'Север',
    yearLabel: '1050 год',
    locationLabel: 'Скандинавия · Смолистая сосна и дёрн',
    title: 'Длинный дом викингов и килевая кровля',
    subtitle: 'Корабельная плотницкая школа на северных фьордах',
    narrative:
      'В суровых лесах Скандинавии дом строили так же, как океанский драккар. Мощные выгнутые шпангоуты из цельной сосны держат крутую ладьевидную кровлю, с которой легко сходит многометровый снег, а резные коньки увенчивают длинный зал вокруг центрального очага.',
    engineeringNote:
      'Арочные деревянные шпангоуты создают широкий зал без внутренних перегородок и держат ураганный ветер.',
    stats: [
      { label: 'Материал', value: 'Смолистая сосна' },
      { label: 'Уклон крыши', value: '52°' },
      { label: 'Пролёт', value: '7,5 м' },
    ],
    accentHex: '#B45309',
    skyTopHex: 0x0c1315,
    fogHex: 0x111a1d,
    terrainHex: 0x17221e,
    keyLightHex: 0xfad2a2,
    keyLightIntensity: 2.25,
    envMood: 'forest',
    weatherMode: 'embers',
    waterVisible: true,
    humanScaleHeight: 0.56,
    annotations: [
      {
        id: 'keel-ribs',
        label: 'Корабельные шпангоуты',
        detail: 'Гнутые сосновые арки передают вес кровли прямо на каменный цоколь',
        localPos: [0.9, 1.25, 0.72],
      },
      {
        id: 'keel-ridge',
        label: 'Уклон кровли 52°',
        detail: 'Крутой профиль не даёт северным сугробам проломить перекрытия',
        localPos: [0.15, 2.35, 1.4],
      },
    ],
    cameraPos: [3.8, 3.4, 7.6],
    cameraTarget: [-1.22, 0.98, 0.0],
  },
  {
    id: 'gothic',
    roman: 'VI',
    eraShort: 'Готика',
    yearLabel: 'XIII век',
    locationLabel: 'Средневековая Европа · Аркбутаны и витраж',
    title: 'Каменный скелет, арки и витражная роза',
    subtitle: 'Стены освобождаются от веса, впуская небесный свет',
    narrative:
      'Чтобы поднять своды ввысь, средневековые зодчие вынесли силовой каркас наружу. Изящные каменные дуги — аркбутаны — перехватывают боковое давление сводов и передают его внешним контрфорсам, превращая фасад в светящуюся кружевную решётку цветного стекла.',
    engineeringNote:
      'Силы сжатия свода уходят по касательной через аркбутаны в массивные внешние столбы.',
    stats: [
      { label: 'Шпиль', value: 'до 150 м' },
      { label: 'Опоры', value: '4 аркбутана' },
      { label: 'Остекление', value: 'Витраж-роза' },
    ],
    accentHex: '#60A5FA',
    skyTopHex: 0x0d1018,
    fogHex: 0x121723,
    terrainHex: 0x181c24,
    keyLightHex: 0xd0deff,
    keyLightIntensity: 2.3,
    envMood: 'forest',
    weatherMode: 'embers',
    waterVisible: false,
    humanScaleHeight: 0.28,
    annotations: [
      {
        id: 'buttress',
        label: 'Внешний аркбутан',
        detail: 'Выносит распор высокого свода наружу, позволяя прорезать стены стеклом',
        localPos: [1.18, 1.9, 0.86],
      },
      {
        id: 'rose-window',
        label: 'Витражная роза',
        detail: 'Ажурный каменный переплёт выдерживает ураганное давление ветра',
        localPos: [0, 1.95, 1.25],
      },
    ],
    cameraPos: [4.2, 4.15, 8.5],
    cameraTarget: [-1.32, 1.55, 0.0],
  },
  {
    id: 'industrial',
    roman: 'VII',
    eraShort: 'Железо',
    yearLabel: '1889 год',
    locationLabel: 'Индустриальная революция · Чугун и листовое стекло',
    title: 'Ажурные фермы и стеклянные своды',
    subtitle: 'Промышленное литьё открывает эру большепролётных пространств',
    narrative:
      'Заводы научились отливать стандартные чугунные арки и катать крупноформатное стекло. В считанные недели из разрозненных металлических ферм на стройплощадке собирались светлые вокзалы, пассажи и оранжереи с ажурными фонарями на коньке и неведомой прежде воздушностью.',
    engineeringNote:
      'Сборная болтовая конструкция из параболических стальных ферм многократно легче каменной кладки.',
    stats: [
      { label: 'Каркас', value: 'Кованое железо' },
      { label: 'Светопроём', value: '78% площади' },
      { label: 'Монтаж', value: 'Болтовая сборка' },
    ],
    accentHex: '#FBBF24',
    skyTopHex: 0x141416,
    fogHex: 0x1b191b,
    terrainHex: 0x1f1e22,
    keyLightHex: 0xffe4bd,
    keyLightIntensity: 2.35,
    envMood: 'city',
    weatherMode: 'rain',
    waterVisible: true,
    humanScaleHeight: 0.42,
    annotations: [
      {
        id: 'iron-truss',
        label: 'Параболическая ферма',
        detail: 'Серийное кованое железо перекрывает огромные пролёты без внутренних колонн',
        localPos: [1.05, 1.85, 0.65],
      },
      {
        id: 'glass-canopy',
        label: 'Стеклянный свод (78%)',
        detail: 'Тонкое прокатное стекло превращает павильон в солнечную оранжерею',
        localPos: [0, 2.68, 0.2],
      },
    ],
    cameraPos: [4.0, 3.65, 8.1],
    cameraTarget: [-1.25, 1.25, 0.0],
  },
  {
    id: 'modernism',
    roman: 'VIII',
    eraShort: 'Модерн',
    yearLabel: '1932 год',
    locationLabel: 'Эпоха Баухауса · Монолитный железобетон',
    title: 'Консольная вилла, пилоти и ленточное стекло',
    subtitle: 'Железобетон отрывает жилой объём от земли',
    narrative:
      'Свободный план XX века перевернул саму идею дома. Тонкие цилиндрические опоры-пилоти приподнимают жилой куб над садом и водой, дальнобойные бетонные плиты выходят смелыми консолями, а сплошное ленточное остекление растворяет границу между интерьером и террасой.',
    engineeringNote:
      'Предварительно напряжённая бетонная плита держит 4-метровый консольный вылет без угловых стен.',
    stats: [
      { label: 'Опоры', value: 'Свободные пилоти' },
      { label: 'Остекление', value: 'Ленточный фасад' },
      { label: 'Кровля', value: 'Сад-солярий' },
    ],
    accentHex: '#34D399',
    skyTopHex: 0x10171d,
    fogHex: 0x162028,
    terrainHex: 0x1d2524,
    keyLightHex: 0xfff3de,
    keyLightIntensity: 2.4,
    envMood: 'mediterranean',
    weatherMode: 'dust',
    waterVisible: true,
    humanScaleHeight: 0.54,
    annotations: [
      {
        id: 'cantilever-slab',
        label: 'Железобетонная консоль',
        detail: 'Плита перекрытия свободно нависает над отражающим бассейном и опорами',
        localPos: [1.15, 1.48, 0.85],
      },
      {
        id: 'roof-pergola',
        label: 'Терраса и пергола',
        detail: 'Плоская эксплуатируемая крыша возвращает природе площадь застройки',
        localPos: [-0.35, 2.28, 0.15],
      },
    ],
    cameraPos: [3.95, 3.35, 7.9],
    cameraTarget: [-1.24, 1.05, 0.0],
  },
  {
    id: 'skyscraper',
    roman: 'IX',
    eraShort: 'Небоскрёб',
    yearLabel: '2026 год',
    locationLabel: 'Мегаполис · Стальной диагрид и энергофасад',
    title: 'Вертикальный город из стали и стекла',
    subtitle: 'Монолитное ядро, консоли и ветровая энергетика крыши',
    narrative:
      'Современный небоскрёб работает как живой инженерный организм: глубокое бетонное ядро держит лифты, стальной экзоскелет принимает ветровые нагрузки, фасадные ламели гасят перегрев, а тихие ветротурбины и зелёный небесный сад на вершине питают здание энергией.',
    engineeringNote:
      'Внешний стальной диагрид освобождает этажи от лишних колонн и гасит раскачивание на высоте.',
    stats: [
      { label: 'Уровни', value: '7 ярусов макета' },
      { label: 'Фасад', value: 'Ламели + диагрид' },
      { label: 'Кровля', value: 'Ветрогенератор' },
    ],
    accentHex: '#38BDF8',
    skyTopHex: 0x0a121d,
    fogHex: 0x0e1827,
    terrainHex: 0x131923,
    keyLightHex: 0xe3f1ff,
    keyLightIntensity: 2.35,
    envMood: 'city',
    weatherMode: 'rain',
    waterVisible: false,
    humanScaleHeight: 0.22,
    annotations: [
      {
        id: 'tower-core',
        label: 'Железобетонное ядро',
        detail: 'Принимает вертикальную нагрузку и вмещает скоростные лифтовые шахты',
        localPos: [0, 2.4, 0.45],
      },
      {
        id: 'wind-turbine',
        label: 'Кровельный ветрогенератор',
        detail: 'Использует высотные потоки воздуха для питания систем освещения',
        localPos: [0.35, 4.75, -0.25],
      },
    ],
    cameraPos: [4.5, 4.75, 9.3],
    cameraTarget: [-1.45, 2.05, 0.0],
  },
  {
    id: 'mars',
    roman: 'X',
    eraShort: 'Марс',
    yearLabel: '2060 год',
    locationLabel: 'Кратер Езеро · Автономный биокупол',
    title: 'Синтерированный реголит и титановый купол',
    subtitle: 'Замкнутая биосфера под давлением на красной планете',
    narrative:
      'За пределами Земли жилище снова становится щитом от стихии. Автономные принтеры спекают марсианский грунт в защитный кольцевой вал от радиации, титановые рёбра удерживают герметичный купол, внутри цветёт гидропоника, а рядом дежурит шлюз с марсоходом.',
    engineeringNote:
      'Замкнутый цикл воды и кислорода 101,3 кПа при наружном давлении менее 1% земного.',
    stats: [
      { label: 'Давление', value: '101,3 кПа' },
      { label: 'Защита', value: 'Реголит + Титан' },
      { label: 'Снаружи', value: '−63 °C · CO₂' },
    ],
    accentHex: '#FB7185',
    skyTopHex: 0x1f100d,
    fogHex: 0x2b1511,
    terrainHex: 0x452017,
    keyLightHex: 0xffb396,
    keyLightIntensity: 2.25,
    envMood: 'mars',
    weatherMode: 'dust',
    waterVisible: false,
    humanScaleHeight: 0.52,
    annotations: [
      {
        id: 'regolith-berm',
        label: 'Вал спечённого реголита',
        detail: '3D-печатный грунт защищает нижний ярус от космической радиации и пылевых бурь',
        localPos: [-1.5, 0.48, 0.6],
      },
      {
        id: 'hydroponics',
        label: 'Гидропонное ядро',
        detail: 'Замкнутая оранжерея вырабатывает кислород и фильтрует воду внутри купола',
        localPos: [0, 0.95, 0],
      },
    ],
    cameraPos: [3.85, 3.6, 8.0],
    cameraTarget: [-1.25, 1.05, 0.0],
  },
  {
    id: 'orbital',
    roman: 'XI',
    eraShort: 'Орбита',
    yearLabel: '2150 год',
    locationLabel: 'Высокая околоземная орбита · Кольцо гравитации',
    title: 'Вращающийся орбитальный тор и солнечные паруса',
    subtitle: 'Дом, освобождённый от поверхности планет',
    narrative:
      'Финал архитектурной эволюции — жилище, парящее в открытом космосе. Стыковочный стержень соединяет два встречно вращающихся жилых тора с грузовыми модулями, центробежная сила создаёт внутри земное притяжение, а солнечные паруса питают станцию чистой энергией.',
    engineeringNote:
      'Встречное вращение двух торов на скорости 2 об/мин даёт 1g гравитации и обнуляет гироскопический момент.',
    stats: [
      { label: 'Гравитация', value: '1,0 g (вращение)' },
      { label: 'Радиус', value: 'Орбитальный тор' },
      { label: 'Энергия', value: 'Солнечные паруса' },
    ],
    accentHex: '#A78BFA',
    skyTopHex: 0x05070c,
    fogHex: 0x070a12,
    terrainHex: 0x0b0e17,
    keyLightHex: 0xe6edf7,
    keyLightIntensity: 1.72,
    envMood: 'orbit',
    weatherMode: 'stars',
    waterVisible: false,
    humanScaleHeight: 0,
    annotations: [
      {
        id: 'counter-torus',
        label: 'Встречные торы 1,0 g',
        detail: 'Центробежное вращение создаёт земную тяжесть, компенсируя гироскопический момент',
        localPos: [1.45, 1.35, 0],
      },
      {
        id: 'solar-sails',
        label: 'Зеркальные солнечные паруса',
        detail: 'Отражают жёсткий свет и питают замкнутую экосистему орбитального города',
        localPos: [-1.25, 2.75, -0.45],
      },
    ],
    cameraPos: [4.2, 3.9, 8.7],
    cameraTarget: [-1.35, 1.35, 0.0],
  },
];
