// Общий каталог игры: его используют и клиент (index.html), и сервер (api/game.js).
// Сервер считает цены, шансы и награды ТОЛЬКО по этому файлу, поэтому
// любые изменения кейсов/наград делаются здесь, а не в index.html.
(function (root, factory) {
  const catalog = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = catalog;
  } else {
    root.GAME_CATALOG = catalog;
  }
})(typeof self !== 'undefined' ? self : this, function () {

  const casesData = {
    bomj: {
      name: 'Бомж',
      price: 0,
      pool: [
        { name: 'Шапка шута', rarity: 'legendary', price: 500, chance: 0.0245, icon: './images/case_bomj/item6.png' },
        { name: 'Лол-поп', rarity: 'epic', price: 325, chance: 0.4753, icon: './images/case_bomj/item5.png' },
        { name: 'Кольцо', rarity: 'rare', price: 100, chance: 0.658, icon: './images/case_bomj/item3.png' },
        { name: 'Алмаз', rarity: 'rare', price: 100, chance: 1.7546, icon: './images/case_bomj/item2.png' },
        { name: 'Роза', rarity: 'common', price: 25, chance: 13.57, icon: './images/case_bomj/item4.png' },
        { name: 'Сердце', rarity: 'common', price: 15, chance: 83.5176, icon: './images/case_bomj/item1.png' }
      ]
    },
    sweet: {
      name: 'Сладкоежка',
      price: 100,
      isNew: true,
      noDaily: true,
      pool: [
        { name: 'Клубника в Шоколаде', rarity: 'legendary', price: 4500, chance: 0.1084, icon: './images/case_sweet/item1.png' },
        { name: 'Торт-Мусс', rarity: 'epic', price: 1450, chance: 0.4383, icon: './images/case_sweet/item2.png' },
        { name: 'Праздничный Капкейк', rarity: 'epic', price: 675, chance: 1.1259, icon: './images/case_sweet/item3.png' },
        { name: 'Маффин-Зайчик', rarity: 'rare', price: 340, chance: 2.6241, icon: './images/case_sweet/item4.png' },
        { name: 'Гипно-Леденец', rarity: 'rare', price: 210, chance: 4.7554, icon: './images/case_sweet/item5.png' },
        { name: 'Пряничное Сердце', rarity: 'uncommon', price: 135, chance: 8.2028, icon: './images/case_sweet/item6.png' },
        { name: 'Свеча на Торт', rarity: 'uncommon', price: 85, chance: 14.517, icon: './images/case_sweet/item7.png' },
        { name: 'Мороженое', rarity: 'common', price: 55, chance: 24.8403, icon: './images/case_sweet/item8.png' },
        { name: 'Лапша Быстрого Приготовления', rarity: 'common', price: 35, chance: 43.3878, icon: './images/case_sweet/item9.png' }
      ]
    },
    standart: {
      name: 'Бедняк',
      price: 200,
      pool: [
        { name: 'Снуп Дог', rarity: 'legendary', price: 2075, chance: 0.0399, icon: './images/case_standart/item3.png' },
        { name: 'Плюшевый Пепе', rarity: 'epic', price: 925, chance: 0.3693, icon: './images/case_standart/item1.png' },
        { name: 'Медведь Террорист', rarity: 'epic', price: 725, chance: 1.189, icon: './images/case_standart/item4.png' },
        { name: 'Надувной Фламинго', rarity: 'rare', price: 450, chance: 3.902, icon: './images/case_standart/item9.png' },
        { name: 'Золотые Polex', rarity: 'rare', price: 450, chance: 4.6823, icon: './images/case_standart/item7.png' },
        { name: 'Шляпа Шута', rarity: 'rare', price: 350, chance: 7.5979, icon: './images/case_standart/item5.png' },
        { name: 'Шляпа', rarity: 'common', price: 325, chance: 8.7527, icon: './images/case_standart/item6.png' },
        { name: 'Лепесток Сакуры', rarity: 'common', price: 100, chance: 34.4085, icon: './images/case_standart/item8.png' },
        { name: 'Злой Глаз', rarity: 'common', price: 100, chance: 39.0584, icon: './images/case_standart/item2.png' }
      ]
    },
    winter: {
      name: 'Зимний',
      price: 300,
      isNew: true,
      noDaily: true,
      pool: [
        { name: 'Снежный Шар', rarity: 'legendary', price: 13500, chance: 0.1316, icon: './images/case_winter/item1.png' },
        { name: 'Рождественский Венок', rarity: 'epic', price: 3900, chance: 0.6292, icon: './images/case_winter/item2.png' },
        { name: 'Бубенчик', rarity: 'epic', price: 1600, chance: 1.9331, icon: './images/case_winter/item3.png' },
        { name: 'Рождественский Носок', rarity: 'rare', price: 725, chance: 5.2406, icon: './images/case_winter/item4.png' },
        { name: 'Снежные Варежки', rarity: 'rare', price: 390, chance: 11.4455, icon: './images/case_winter/item5.png' },
        { name: 'Какао с Зефиром', rarity: 'uncommon', price: 215, chance: 24.2365, icon: './images/case_winter/item6.png' },
        { name: 'Бенгальский Огонь', rarity: 'common', price: 110, chance: 56.3835, icon: './images/case_winter/item7.png' }
      ]
    },
    romance: {
      name: 'Романтика',
      price: 420,
      pool: [
        { name: 'Духи №5', rarity: 'legendary', price: 17350, chance: 0.0303, icon: './images/case_romance/item1.png' },
        { name: 'Сигара Снупа', rarity: 'legendary', price: 8625, chance: 0.2219, icon: './images/case_romance/item2.png' },
        { name: 'Вечная Роза', rarity: 'epic', price: 3325, chance: 1.4546, icon: './images/case_romance/item7.png' },
        { name: 'Подвесная Звезда', rarity: 'epic', price: 1225, chance: 2.5755, icon: './images/case_romance/item6.png' },
        { name: 'Золотое Кольцо', rarity: 'epic', price: 1075, chance: 4.0093, icon: './images/case_romance/item8.png' },
        { name: 'Ведьмин Котёл', rarity: 'rare', price: 700, chance: 5.2837, icon: './images/case_romance/item9.png' },
        { name: 'Кейс', rarity: 'rare', price: 450, chance: 6.8461, icon: './images/case_romance/item11.png' },
        { name: 'Питомец Змейка', rarity: 'rare', price: 450, chance: 6.8461, icon: './images/case_romance/item10.png' },
        { name: 'Шляпа Ведьмы', rarity: 'rare', price: 350, chance: 11.0291, icon: './images/case_romance/item3.png' },
        { name: 'Новогодняя Змея 2025', rarity: 'common', price: 325, chance: 14.0797, icon: './images/case_romance/item5.png' },
        { name: 'Шапка Санта Клауса', rarity: 'common', price: 100, chance: 47.6237, icon: './images/case_romance/item4.png' }
      ]
    },
    magic: {
      name: 'Колдовство',
      price: 650,
      isNew: true,
      noDaily: true,
      pool: [
        { name: 'Лампа-Мираж', rarity: 'legendary', price: 32500, chance: 0.1183, icon: './images/case_magic/item1.png' },
        { name: 'Волшебное Зелье', rarity: 'legendary', price: 11500, chance: 0.3833, icon: './images/case_magic/item2.png' },
        { name: 'Кукла Вуду', rarity: 'epic', price: 4800, chance: 1.0304, icon: './images/case_magic/item3.png' },
        { name: 'Цветок-Череп', rarity: 'epic', price: 2400, chance: 2.2576, icon: './images/case_magic/item4.png' },
        { name: 'Летающая Метла', rarity: 'rare', price: 1400, chance: 4.1548, icon: './images/case_magic/item5.png' },
        { name: 'Сердце в Ловушке', rarity: 'rare', price: 900, chance: 6.8501, icon: './images/case_magic/item6.png' },
        { name: 'Мухомор', rarity: 'uncommon', price: 590, chance: 11.0467, icon: './images/case_magic/item7.png' },
        { name: 'Острый Язычок', rarity: 'uncommon', price: 410, chance: 16.6767, icon: './images/case_magic/item8.png' },
        { name: 'Беспокойная Банка', rarity: 'common', price: 300, chance: 23.7483, icon: './images/case_magic/item9.png' },
        { name: 'Свеча Любви', rarity: 'common', price: 220, chance: 33.7338, icon: './images/case_magic/item10.png' }
      ]
    },
    manager: {
      name: 'Менеджер',
      price: 830,
      pool: [
        { name: 'Подвесная Звезда (This Is Fine)', rarity: 'legendary', price: 19250, chance: 0.0976, icon: './images/case_manager/item10.png' },
        { name: 'Кольцо (Пиксель)', rarity: 'legendary', price: 14825, chance: 0.2478, icon: './images/case_manager/item9.png' },
        { name: 'Джингл Беллс (Золотые игральные кости)', rarity: 'epic', price: 8150, chance: 0.6441, icon: './images/case_manager/item6.png' },
        { name: 'Домашний Торт (Шаловливый)', rarity: 'epic', price: 3025, chance: 1.4777, icon: './images/case_manager/item8.png' },
        { name: 'Имбирьное Печенье (Санта)', rarity: 'epic', price: 2350, chance: 2.5649, icon: './images/case_manager/item3.png' },
        { name: 'Пасхальное Яйцо (Крипер)', rarity: 'rare', price: 1425, chance: 5.2743, icon: './images/case_manager/item4.png' },
        { name: 'Кристальный Шар (Череп)', rarity: 'rare', price: 1150, chance: 7.2667, icon: './images/case_manager/item5.png' },
        { name: 'Конфета (Вишневый шарм)', rarity: 'common', price: 675, chance: 19.1751, icon: './images/case_manager/item2.png' },
        { name: 'Джек в Коробке (Инопланетяне)', rarity: 'common', price: 475, chance: 26.8447, icon: './images/case_manager/item1.png' },
        { name: 'Лоли-Поп', rarity: 'common', price: 325, chance: 36.4071, icon: './images/case_manager/item7.png' }
      ]
    },
    rich: {
      name: 'На богатом',
      price: 1365,
      pool: [
        { name: 'Героический шлем', rarity: 'legendary', price: 48625, chance: 0.047, icon: './images/case_/item1.png' },
        { name: 'Перстень с самоцветом', rarity: 'legendary', price: 14775, chance: 0.3798, icon: './images/case_/item2.png' },
        { name: 'Шлем неко', rarity: 'epic', price: 5750, chance: 2.3675, icon: './images/case_/item3.png' },
        { name: 'Ионный сушильник', rarity: 'epic', price: 3850, chance: 3.3349, icon: './images/case_/item4.png' },
        { name: 'Безумная тыква', rarity: 'epic', price: 3500, chance: 6.1756, icon: './images/case_/item5.png' },
        { name: 'Милый букет', rarity: 'rare', price: 925, chance: 21.4182, icon: './images/case_/item6.png' },
        { name: 'Мармеладный зайчик', rarity: 'rare', price: 800, chance: 26.6246, icon: './images/case_/item7.png' },
        { name: 'Роскошный букет', rarity: 'common', price: 650, chance: 39.6524, icon: './images/case_/item8.png' }
      ]
    },
    night: {
      name: 'Ночь',
      price: 5000,
      pool: [
        { name: 'Плюшевый Медведь (Темный Рыцарь)', rarity: 'legendary', price: 112050, chance: 0.2436, icon: './images/case_night/item4.png' },
        { name: 'Шлем Неко (Чернота)', rarity: 'legendary', price: 74075, chance: 0.3873, icon: './images/case_night/item11.png' },
        { name: 'Школьный рюкзак (Девушка-гот)', rarity: 'epic', price: 34225, chance: 0.7194, icon: './images/case_night/item3.png' },
        { name: 'Сумка с Добычей (Черный Кошелек)', rarity: 'epic', price: 22625, chance: 1.3342, icon: './images/case_night/item2.png' },
        { name: 'Polex (Bruce Wayne)', rarity: 'epic', price: 11775, chance: 2.9246, icon: './images/case_night/item9.png' },
        { name: 'Перстень-Кольцо (Кольцо Настроения)', rarity: 'epic', price: 7975, chance: 5.2955, icon: './images/case_night/item8.png' },
        { name: 'Проигрыватель (Черный Нуар)', rarity: 'rare', price: 5825, chance: 7.3789, icon: './images/case_night/item10.png' },
        { name: 'Безумная Тыква (Темный Ритуал)', rarity: 'rare', price: 4600, chance: 8.581, icon: './images/case_night/item7.png' },
        { name: 'Шляпа Ведьмы (Черная Дыра)', rarity: 'rare', price: 3925, chance: 11.699, icon: './images/case_night/item5.png' },
        { name: 'Подвесная Звезда (Черная Дыра)', rarity: 'common', price: 3125, chance: 20.1321, icon: './images/case_night/item6.png' },
        { name: 'Испуганный Кот (Салем)', rarity: 'common', price: 1725, chance: 41.3044, icon: './images/case_night/item1.png' }
      ]
    },
    summer: {
      name: 'Лето',
      price: 13999,
      pool: [
        { name: 'Драгоценный Персик (Шмель)', rarity: 'legendary', price: 211725, chance: 0.2157, icon: './images/case_summer/item6.png' },
        { name: "Астральный осколок (Яблоко Евы)", rarity: 'legendary', price: 117250, chance: 0.4584, icon: './images/case_summer/item1.png' },
        { name: 'Духи (Розе Торн)', rarity: 'epic', price: 83225, chance: 1.8998, icon: './images/case_summer/item10.png' },
        { name: 'Кольцо (Утка)', rarity: 'epic', price: 31825, chance: 4.5452, icon: './images/case_summer/item3.png' },
        { name: 'Доска Для Серфинга', rarity: 'rare', price: 21750, chance: 9.0907, icon: './images/case_summer/item9.png' },
        { name: 'Лягушка (Дерево)', rarity: 'rare', price: 18975, chance: 10.1415, icon: './images/case_summer/item4.png' },
        { name: 'Лепесток Сакуры (Подсолнух)', rarity: 'rare', price: 12275, chance: 12.5361, icon: './images/case_summer/item2.png' },
        { name: 'Любовное Зелье (Банан)', rarity: 'common', price: 8225, chance: 16.0795, icon: './images/case_summer/item7.png' },
        { name: 'Амулет Купидона (Сердце Друида)', rarity: 'common', price: 5275, chance: 18.9375, icon: './images/case_summer/item5.png' },
        { name: 'Кристальный Шар (Круг Друидов)', rarity: 'common', price: 3125, chance: 26.0956, icon: './images/case_summer/item8.png' }
      ]
    },
    bourgeois: {
      name: 'Буржуй',
      price: 37999,
      pool: [
        { name: 'Плюшевый Пепе (Хью Джестер)', rarity: 'legendary', price: 1337250, chance: 0.3244, icon: './images/case_bourgeois/item2.png' },
        { name: 'Кепка Дурова (Пчелиный Мед)', rarity: 'legendary', price: 305750, chance: 0.6304, icon: './images/case_bourgeois/item1.png' },
        { name: 'Мощная Рука (Кристальный Кулак)', rarity: 'epic', price: 132175, chance: 2.0672, icon: './images/case_bourgeois/item8.png' },
        { name: 'Сумка с Добычей (Кондуктор)', rarity: 'epic', price: 84225, chance: 4.0982, icon: './images/case_bourgeois/item3.png' },
        { name: 'Ионный Камень (Призматик)', rarity: 'rare', price: 56250, chance: 5.0826, icon: './images/case_bourgeois/item4.png' },
        { name: 'Лампа Джина (Лава Лампа)', rarity: 'rare', price: 42875, chance: 10.1116, icon: './images/case_bourgeois/item7.png' },
        { name: 'Астральный Осколок (Богартит)', rarity: 'common', price: 15000, chance: 14.8601, icon: './images/case_bourgeois/item9.png' },
        { name: 'Алмазное Кольцо (Черная Дыра)', rarity: 'common', price: 23250, chance: 24.9792, icon: './images/case_bourgeois/item5.png' },
        { name: 'Перстень-Кольцо', rarity: 'common', price: 17225, chance: 37.8463, icon: './images/case_bourgeois/item6.png' }
      ]
    },
    lux: {
      name: 'Люкс',
      price: 120000,
      pool: [
        { name: 'Плюшевый Пепе (Санта Пепе)', rarity: 'legendary', price: 6985225, chance: 0.1505, icon: './images/case_lux/item10.png' },
        { name: 'Медальон Сердца (Цирк)', rarity: 'legendary', price: 1135075, chance: 0.2547, icon: './images/case_lux/item1.png' },
        { name: 'Кепка Дурова (Сокол)', rarity: 'epic', price: 545725, chance: 1.1906, icon: './images/case_lux/item2.png' },
        { name: 'Драгоценный Персик (Ангел)', rarity: 'epic', price: 245050, chance: 3.3182, icon: './images/case_lux/item3.png' },
        { name: 'Браслет Из Гвоздя (Интерстеллар)', rarity: 'rare', price: 197425, chance: 5.4216, icon: './images/case_lux/item4.png' },
        { name: 'Героический Шлем (Киберпанк)', rarity: 'rare', price: 147250, chance: 7.3883, icon: './images/case_lux/item5.png' },
        { name: 'Кирпич (Бойцовский Клуб)', rarity: 'common', price: 112400, chance: 8.9573, icon: './images/case_lux/item6.png' },
        { name: 'Мини Оскар (Огненно-Жаркий)', rarity: 'common', price: 87550, chance: 18.1114, icon: './images/case_lux/item7.png' },
        { name: 'Электрический Череп (Терминатор)', rarity: 'common', price: 70225, chance: 24.6499, icon: './images/case_lux/item8.png' },
        { name: 'Перстень-Кольцо (Звезда Смерти)', rarity: 'common', price: 49575, chance: 30.5575, icon: './images/case_lux/item9.png' }
      ]
    },
    shiny: {
      name: 'Побрякушки',
      price: 2500,
      isNew: true,
      noDaily: true,
      pool: [
        { name: 'Горшок Золота', rarity: 'legendary', price: 125000, chance: 0.1176, icon: './images/case_shiny/item1.png' },
        { name: 'Лунный Кулон', rarity: 'legendary', price: 41000, chance: 0.4324, icon: './images/case_shiny/item2.png' },
        { name: 'Медаль Победы', rarity: 'epic', price: 17500, chance: 1.169, icon: './images/case_shiny/item3.png' },
        { name: 'Туфли Феи', rarity: 'epic', price: 8200, chance: 2.8339, icon: './images/case_shiny/item4.png' },
        { name: 'Медальон Удачи', rarity: 'rare', price: 4600, chance: 5.5676, icon: './images/case_shiny/item5.png' },
        { name: 'Золотая Соска', rarity: 'rare', price: 2900, chance: 9.5438, icon: './images/case_shiny/item6.png' },
        { name: 'Клевер Удачи', rarity: 'uncommon', price: 1850, chance: 16.1354, icon: './images/case_shiny/item7.png' },
        { name: 'Перьевая Ручка', rarity: 'common', price: 1250, chance: 25.5079, icon: './images/case_shiny/item8.png' },
        { name: 'Галстук-Бабочка', rarity: 'common', price: 875, chance: 38.6924, icon: './images/case_shiny/item9.png' }
      ]
    },
    frosty: {
      name: 'Морозный',
      price: 4500,
      pool: [
        { name: 'Драгоценный Персик (Метель)', rarity: 'legendary', price: 202750, chance: 0.3802, icon: './images/case_frosty/item2.png' },
        { name: 'Астральный Осколок (Арктика)', rarity: 'legendary', price: 28950, chance: 1.2469, icon: './images/case_frosty/item4.png' },
        { name: 'Лягушка (Ледяная Жаба)', rarity: 'epic', price: 10500, chance: 3.4723, icon: './images/case_frosty/item7.png' },
        { name: 'Безумная Тыква (Обморожение)', rarity: 'rare', price: 6025, chance: 9.2089, icon: './images/case_frosty/item3.png' },
        { name: 'Амулет Купидона (Ледяное Стекло)', rarity: 'rare', price: 3375, chance: 22.5266, icon: './images/case_frosty/item1.png' },
        { name: 'Любовное Зелье (Снежная Королева)', rarity: 'rare', price: 2550, chance: 15.1357, icon: './images/case_frosty/item5.png' },
        { name: 'Вечная Свеча (Айсберг)', rarity: 'common', price: 1775, chance: 48.0294, icon: './images/case_frosty/item6.png' }
      ]
    },
    pink: {
      name: 'Розовый Взрыв',
      price: 12000,
      pool: [
        { name: "Кепка Дурова (Розовая Кепка)", rarity: 'legendary', price: 374025, chance: 0.1767, icon: './images/case_pink/item1.png' },
        { name: 'Плюшевый Медведь (Фазбер)', rarity: 'legendary', price: 261750, chance: 0.2553, icon: './images/case_pink/item4.png' },
        { name: 'Лягушка (Прудовая Фея)', rarity: 'legendary', price: 105275, chance: 0.7903, icon: './images/case_pink/item8.png' },
        { name: 'Кирпич (Свитч)', rarity: 'epic', price: 74750, chance: 1.2218, icon: './images/case_pink/item9.png' },
        { name: 'Астральный Осколок (Нектарин)', rarity: 'epic', price: 37050, chance: 2.5998, icon: './images/case_pink/item5.png' },
        { name: 'Перстень-Кольцо (Радуга)', rarity: 'rare', price: 21075, chance: 4.5541, icon: './images/case_pink/item6.png' },
        { name: 'Факел Свободы (Хватит-огонь)', rarity: 'rare', price: 13750, chance: 7.5663, icon: './images/case_pink/item10.png' },
        { name: 'Злой Глаз (Розовый Глаз)', rarity: 'rare', price: 8350, chance: 16.8016, icon: './images/case_pink/item2.png' },
        { name: 'Лоу Райдер (Фламинго)', rarity: 'common', price: 6025, chance: 26.3454, icon: './images/case_pink/item3.png' },
        { name: 'Носки (Страсть)', rarity: 'common', price: 4465, chance: 39.6887, icon: './images/case_pink/item7.png' }
      ]
    },
    chernuar: {
      name: 'Чернуар',
      price: 135000,
      pool: [
        { name: 'Медальон Сердца (Черепахи)', rarity: 'legendary', price: 12330325, chance: 0.0909, icon: './images/case_chernuar/item8.png' },
        { name: 'Плюшевый Пепе (Эмо Бой)', rarity: 'legendary', price: 5036225, chance: 0.2774, icon: './images/case_chernuar/item5.png' },
        { name: 'Медальон Сердца (Ночной Клуб)', rarity: 'legendary', price: 607050, chance: 1.9254, icon: './images/case_chernuar/item4.png' },
        { name: 'Кепка Дурова (Тень)', rarity: 'epic', price: 225000, chance: 4.9049, icon: './images/case_chernuar/item3.png' },
        { name: 'Сумка с Добычей (Черная Кошка)', rarity: 'epic', price: 112050, chance: 19.8809, icon: './images/case_chernuar/item1.png' },
        { name: 'Драгоценный Персик (Черный Персик)', rarity: 'epic', price: 110725, chance: 19.8854, icon: './images/case_chernuar/item2.png' },
        { name: 'Героический Шлем (Преторианец)', rarity: 'rare', price: 74025, chance: 22.6428, icon: './images/case_chernuar/item7.png' },
        { name: 'Кирпич (Бетон)', rarity: 'common', price: 41250, chance: 30.3923, icon: './images/case_chernuar/item6.png' }
      ]
    },
    mechta: {
      name: 'Мечта',
      price: 250000,
      pool: [
        { name: 'Плюшевый Пепе (Аква)', rarity: 'legendary', price: 3625000, chance: 1.9787, icon: './images/case_mechta/item3.png' },
        { name: 'Кепка Дурова (RGB)', rarity: 'legendary', price: 1075025, chance: 3.6089, icon: './images/case_mechta/item2.png' },
        { name: 'Кирпич (USBrick)', rarity: 'epic', price: 360500, chance: 7.751, icon: './images/case_mechta/item4.png' },
        { name: 'Кепка Дурова (Восход)', rarity: 'epic', price: 237050, chance: 11.2627, icon: './images/case_mechta/item1.png' },
        { name: 'Мощная Рука (Гладиатор)', rarity: 'rare', price: 133200, chance: 35.9362, icon: './images/case_mechta/item6.png' },
        { name: 'Драгоценный Персик (Импичмент)', rarity: 'common', price: 30325, chance: 39.4625, icon: './images/case_mechta/item5.png' }
      ]
    },
    snoop: {
      name: 'Снуп Дог',
      price: 1000000,
      pool: [
        { name: 'Снуп Дог (Король Snoop)', rarity: 'legendary', price: 120000000, chance: 0.2175, icon: './images/case_snoop/item8.png' },
        { name: 'Снуп Дог (Голдиззл)', rarity: 'legendary', price: 30000000, chance: 0.5341, icon: './images/case_snoop/item7.png' },
        { name: 'Снуп Дог (ДогФазер)', rarity: 'legendary', price: 12000000, chance: 1.0559, icon: './images/case_snoop/item6.png' },
        { name: 'Lowrider (Золотая лихорадка)', rarity: 'legendary', price: 4500000, chance: 2.0855, icon: './images/case_snoop/item10.png' },
        { name: 'Lowrider (Дорожная Обезьяна)', rarity: 'epic', price: 1500000, chance: 4.1129, icon: './images/case_snoop/item13.png' },
        { name: 'Lowrider (Сухость Глаз)', rarity: 'epic', price: 900000, chance: 6.1293, icon: './images/case_snoop/item12.png' },
        { name: 'Lowrider (Бомбей)', rarity: 'epic', price: 550000, chance: 8.1212, icon: './images/case_snoop/item11.png' },
        { name: 'Снуп Дог (ИИ Дог)', rarity: 'rare', price: 300000, chance: 12.088, icon: './images/case_snoop/item9.png' },
        { name: 'Сигара Снупа (Snoop Graffiti)', rarity: 'rare', price: 175000, chance: 15.0064, icon: './images/case_snoop/item4.png' },
        { name: 'Сигара Снупа (Позолоченная медь)', rarity: 'rare', price: 100000, chance: 17.8797, icon: './images/case_snoop/item3.png' },
        { name: 'Сигара Снупа (Шоссе)', rarity: 'common', price: 65000, chance: 12.8422, icon: './images/case_snoop/item2.png' },
        { name: 'Сигара Снупа (Фанк Данк)', rarity: 'common', price: 45000, chance: 9.8324, icon: './images/case_snoop/item14.png' },
        { name: 'Lowrider', rarity: 'common', price: 35000, chance: 10.0949, icon: './images/case_snoop/item1.png' }
      ]
    },
    pepe: {
      name: 'Пепе',
      price: 5000000,
      pool: [
        { name: 'Анимированный Пепе', rarity: 'legendary', price: 846461046, chance: 0.0794, icon: './images/case_pepe/item11.gif' },
        { name: 'Плюшевый Пепе (Гуччи Лип)', rarity: 'legendary', price: 237725750, chance: 0.167, icon: './images/case_pepe/item6.png' },
        { name: 'Плюшевый Пепе (ХотХед)', rarity: 'legendary', price: 58350025, chance: 0.6177, icon: './images/case_pepe/item9.png' },
        { name: 'Плюшевый Пепе (Мидас)', rarity: 'legendary', price: 10086725, chance: 3.7819, icon: './images/case_pepe/item5.png' },
        { name: 'Плюшевый Пепе (Космос)', rarity: 'epic', price: 7425750, chance: 5.7416, icon: './images/case_pepe/item7.png' },
        { name: 'Плюшевый Пепе (Мармелад)', rarity: 'epic', price: 6985225, chance: 7.6739, icon: './images/case_pepe/item4.png' },
        { name: 'Плюшевый Пепе (Эмо Бой)', rarity: 'epic', price: 5036225, chance: 9.7167, icon: './images/case_pepe/item2.png' },
        { name: 'Плюшевый Пепе (Аква)', rarity: 'rare', price: 3625000, chance: 11.8118, icon: './images/case_pepe/item1.png' },
        { name: 'Плюшевый Пепе (Пятьдесят Оттенков)', rarity: 'rare', price: 1625025, chance: 12.1907, icon: './images/case_pepe/item8.png' },
        { name: 'Плюшевый Пепе (Хью Джестер)', rarity: 'common', price: 1337250, chance: 22.5216, icon: './images/case_pepe/item3.png' },
        { name: 'Плюшевый Пепе (Стальная Лягушка)', rarity: 'common', price: 1205075, chance: 25.6977, icon: './images/case_pepe/item10.png' }
      ]
    },
    // NFT-подарки Telegram из коллекций, которых нет в других кейсах
    legends: {
      name: 'Легенды Telegram',
      price: 2500000,
      isNew: true,
      noDaily: true,
      pool: [
        { name: 'Маска Мифа (Красный Феникс)', rarity: 'legendary', price: 444444444, chance: 0.0352, icon: './images/case_legends/item1.png' },
        { name: 'Конь (Цилинь)', rarity: 'legendary', price: 122222222, chance: 0.132, icon: './images/case_legends/item2.png' },
        { name: 'Маска Мифа (Мистическая Кицунэ)', rarity: 'legendary', price: 44444444, chance: 0.3719, icon: './images/case_legends/item3.png' },
        { name: 'Конь (Астральный Странник)', rarity: 'epic', price: 17777777, chance: 0.9501, icon: './images/case_legends/item4.png' },
        { name: 'Звёздная Ракета (На Луну)', rarity: 'epic', price: 9250000, chance: 1.8545, icon: './images/case_legends/item5.png' },
        { name: 'Лунный Кулон (Звёздная Ночь)', rarity: 'epic', price: 5600000, chance: 3.0999, icon: './images/case_legends/item6.png' },
        { name: 'Медаль Победы (Мастер Удачи)', rarity: 'rare', price: 3750000, chance: 4.6733, icon: './images/case_legends/item7.png' },
        { name: 'Кукла Вуду (Магма)', rarity: 'rare', price: 2650000, chance: 6.6676, icon: './images/case_legends/item8.png' },
        { name: 'Лампа-Мираж (Призма Снов)', rarity: 'rare', price: 1950000, chance: 9.1271, icon: './images/case_legends/item9.png' },
        { name: 'Сердце в Ловушке (Огонь и Лёд)', rarity: 'uncommon', price: 1475000, chance: 12.1464, icon: './images/case_legends/item10.png' },
        { name: 'Цветок-Череп (Хром)', rarity: 'uncommon', price: 1150000, chance: 15.671, icon: './images/case_legends/item11.png' },
        { name: 'Световой Меч (Драконий Огонь)', rarity: 'common', price: 900000, chance: 20.1406, icon: './images/case_legends/item12.png' },
        { name: 'Беспокойная Банка (Неоновые Кристаллы)', rarity: 'common', price: 725000, chance: 25.1304, icon: './images/case_legends/item13.png' }
      ]
    },
    // все модели Resistance Dog из Telegram и шесть своих (tools/gifts/costumes)
    dogs: {
      name: 'Псы',
      price: 29999999,
      isNew: true, // наклейка «НОВЫЙ» на карточке; убрать, когда выйдет следующий кейс
      noDaily: true, // не попадают в ежедневный подарок: псов много и они дорогие
      pool: [
        { name: 'Пёс Сопротивления (Демон)', rarity: 'legendary', price: 4999999999, chance: 0.01, icon: './images/case_dogs/item1.png' },
        { name: 'Пёс Сопротивления (Акацуки)', rarity: 'legendary', price: 2499999999, chance: 0.02, icon: './images/case_dogs/item2.png' },
        { name: 'Пёс Сопротивления (Человек-Паук)', rarity: 'legendary', price: 1499999999, chance: 0.03, icon: './images/case_dogs/item3.png' },
        { name: 'Пёс Сопротивления (Пикачу)', rarity: 'legendary', price: 999999999, chance: 0.04, icon: './images/case_dogs/item4.png' },
        { name: 'Пёс Сопротивления (Дед Мороз)', rarity: 'legendary', price: 699999999, chance: 0.05, icon: './images/case_dogs/item5.png' },
        { name: 'Пёс Сопротивления (Марио)', rarity: 'legendary', price: 499999999, chance: 0.06, icon: './images/case_dogs/item6.png' },
        { name: 'Пёс Сопротивления (Самозванец)', rarity: 'legendary', price: 290000000, chance: 0.0798, icon: './images/case_dogs/item7.png' },
        { name: 'Пёс Сопротивления (Избранный)', rarity: 'legendary', price: 215000000, chance: 0.105, icon: './images/case_dogs/item8.png' },
        { name: 'Пёс Сопротивления (Пила)', rarity: 'legendary', price: 190000000, chance: 0.1176, icon: './images/case_dogs/item9.png' },
        { name: 'Пёс Сопротивления (Китайский Дракон)', rarity: 'legendary', price: 172000000, chance: 0.1289, icon: './images/case_dogs/item12.png' },
        { name: 'Пёс Сопротивления (Зашифрованный)', rarity: 'legendary', price: 159000000, chance: 0.1385, icon: './images/case_dogs/item13.png' },
        { name: 'Пёс Сопротивления (Локи)', rarity: 'legendary', price: 148000000, chance: 0.1479, icon: './images/case_dogs/item10.png' },
        { name: 'Пёс Сопротивления (Коза Ностра)', rarity: 'epic', price: 139000000, chance: 0.1567, icon: './images/case_dogs/item11.png' },
        { name: 'Пёс Сопротивления (Сальвадор)', rarity: 'epic', price: 131000000, chance: 0.1654, icon: './images/case_dogs/item14.png' },
        { name: 'Пёс Сопротивления (Кен)', rarity: 'epic', price: 124000000, chance: 0.174, icon: './images/case_dogs/item17.png' },
        { name: 'Пёс Сопротивления (Камина)', rarity: 'epic', price: 118000000, chance: 0.1821, icon: './images/case_dogs/item15.png' },
        { name: 'Пёс Сопротивления (Адамант)', rarity: 'epic', price: 112000000, chance: 0.191, icon: './images/case_dogs/item16.png' },
        { name: 'Пёс Сопротивления (Рэмбо)', rarity: 'epic', price: 107000000, chance: 0.1992, icon: './images/case_dogs/item18.png' },
        { name: 'Пёс Сопротивления (Маг Воздуха)', rarity: 'epic', price: 103000000, chance: 0.2063, icon: './images/case_dogs/item22.png' },
        { name: 'Пёс Сопротивления (Доминант)', rarity: 'epic', price: 98300000, chance: 0.2153, icon: './images/case_dogs/item19.png' },
        { name: 'Пёс Сопротивления (ACAB)', rarity: 'epic', price: 94400000, chance: 0.2235, icon: './images/case_dogs/item20.png' },
        { name: 'Пёс Сопротивления (Сильверхенд)', rarity: 'epic', price: 90700000, chance: 0.2319, icon: './images/case_dogs/item21.png' },
        { name: 'Пёс Сопротивления (Че Гевара)', rarity: 'epic', price: 87400000, chance: 0.2399, icon: './images/case_dogs/item24.png' },
        { name: 'Пёс Сопротивления (Боец)', rarity: 'epic', price: 84200000, chance: 0.2482, icon: './images/case_dogs/item29.png' },
        { name: 'Пёс Сопротивления (Взлёт)', rarity: 'epic', price: 81200000, chance: 0.2566, icon: './images/case_dogs/item36.png' },
        { name: 'Пёс Сопротивления (Авиатор)', rarity: 'epic', price: 78400000, chance: 0.265, icon: './images/case_dogs/item37.png' },
        { name: 'Пёс Сопротивления (VPN)', rarity: 'epic', price: 75800000, chance: 0.2734, icon: './images/case_dogs/item23.png' },
        { name: 'Пёс Сопротивления (Спаситель Будущего)', rarity: 'epic', price: 73300000, chance: 0.2819, icon: './images/case_dogs/item38.png' },
        { name: 'Пёс Сопротивления (8 Миля)', rarity: 'epic', price: 71000000, chance: 0.2903, icon: './images/case_dogs/item39.png' },
        { name: 'Пёс Сопротивления (Миротворец)', rarity: 'epic', price: 68800000, chance: 0.2988, icon: './images/case_dogs/item40.png' },
        { name: 'Пёс Сопротивления (Убийца Титанов)', rarity: 'epic', price: 66700000, chance: 0.3074, icon: './images/case_dogs/item43.png' },
        { name: 'Пёс Сопротивления (Роршах)', rarity: 'epic', price: 64700000, chance: 0.3161, icon: './images/case_dogs/item46.png' },
        { name: 'Пёс Сопротивления (Спартак)', rarity: 'epic', price: 62800000, chance: 0.3249, icon: './images/case_dogs/item54.png' },
        { name: 'Пёс Сопротивления (Франкенштейн)', rarity: 'epic', price: 61000000, chance: 0.3337, icon: './images/case_dogs/item56.png' },
        { name: 'Пёс Сопротивления (Карп Кои)', rarity: 'epic', price: 59300000, chance: 0.3425, icon: './images/case_dogs/item60.png' },
        { name: 'Пёс Сопротивления (Кратос)', rarity: 'epic', price: 57700000, chance: 0.3512, icon: './images/case_dogs/item25.png' },
        { name: 'Пёс Сопротивления (Зорро)', rarity: 'epic', price: 56100000, chance: 0.3604, icon: './images/case_dogs/item26.png' },
        { name: 'Пёс Сопротивления (Астерикс)', rarity: 'epic', price: 54600000, chance: 0.3694, icon: './images/case_dogs/item28.png' },
        { name: 'Пёс Сопротивления (Наблюдатель)', rarity: 'epic', price: 53100000, chance: 0.379, icon: './images/case_dogs/item33.png' },
        { name: 'Пёс Сопротивления (Гений)', rarity: 'epic', price: 51800000, chance: 0.3877, icon: './images/case_dogs/item34.png' },
        { name: 'Пёс Сопротивления (Чёрный Дрозд)', rarity: 'rare', price: 50400000, chance: 0.3976, icon: './images/case_dogs/item35.png' },
        { name: 'Пёс Сопротивления (Чумной Доктор)', rarity: 'rare', price: 49200000, chance: 0.4065, icon: './images/case_dogs/item41.png' },
        { name: 'Пёс Сопротивления (Вальхалла)', rarity: 'rare', price: 47900000, chance: 0.4166, icon: './images/case_dogs/item42.png' },
        { name: 'Пёс Сопротивления (Трафарет)', rarity: 'rare', price: 46800000, chance: 0.4256, icon: './images/case_dogs/item47.png' },
        { name: 'Пёс Сопротивления (Арракис)', rarity: 'rare', price: 45600000, chance: 0.4358, icon: './images/case_dogs/item51.png' },
        { name: 'Пёс Сопротивления (Дорожный Дьявол)', rarity: 'rare', price: 44500000, chance: 0.4457, icon: './images/case_dogs/item55.png' },
        { name: 'Пёс Сопротивления (Ренегат)', rarity: 'rare', price: 43500000, chance: 0.4551, icon: './images/case_dogs/item57.png' },
        { name: 'Пёс Сопротивления (Сияющие Доспехи)', rarity: 'rare', price: 42500000, chance: 0.4649, icon: './images/case_dogs/item59.png' },
        { name: 'Пёс Сопротивления (Тигр)', rarity: 'rare', price: 41500000, chance: 0.4752, icon: './images/case_dogs/item62.png' },
        { name: 'Пёс Сопротивления (Прометей)', rarity: 'rare', price: 40600000, chance: 0.4849, icon: './images/case_dogs/item65.png' },
        { name: 'Пёс Сопротивления (Перекованный)', rarity: 'rare', price: 39600000, chance: 0.4961, icon: './images/case_dogs/item68.png' },
        { name: 'Пёс Сопротивления (Киберпилот)', rarity: 'rare', price: 38800000, chance: 0.5055, icon: './images/case_dogs/item69.png' },
        { name: 'Пёс Сопротивления (Французский Бунтарь)', rarity: 'rare', price: 37900000, chance: 0.5165, icon: './images/case_dogs/item96.png' },
        { name: 'Пёс Сопротивления (Игра в Кальмара)', rarity: 'rare', price: 37100000, chance: 0.5267, icon: './images/case_dogs/item31.png' },
        { name: 'Пёс Сопротивления (Ассасин)', rarity: 'rare', price: 36300000, chance: 0.5374, icon: './images/case_dogs/item44.png' },
        { name: 'Пёс Сопротивления (Светлая Лапа)', rarity: 'rare', price: 35500000, chance: 0.5485, icon: './images/case_dogs/item48.png' },
        { name: 'Пёс Сопротивления (Легионер)', rarity: 'rare', price: 34800000, chance: 0.5586, icon: './images/case_dogs/item72.png' },
        { name: 'Пёс Сопротивления (Бешеный Пёс)', rarity: 'rare', price: 34000000, chance: 0.5706, icon: './images/case_dogs/item74.png' },
        { name: 'Пёс Сопротивления (Крепкий Дуб)', rarity: 'rare', price: 33300000, chance: 0.5816, icon: './images/case_dogs/item76.png' },
        { name: 'Пёс Сопротивления (Оруженосец)', rarity: 'rare', price: 32700000, chance: 0.5914, icon: './images/case_dogs/item82.png' },
        { name: 'Пёс Сопротивления (Анонимус)', rarity: 'rare', price: 32000000, chance: 0.6033, icon: './images/case_dogs/item27.png' },
        { name: 'Пёс Сопротивления (Тёмный Ворон)', rarity: 'rare', price: 31300000, chance: 0.6157, icon: './images/case_dogs/item49.png' },
        { name: 'Пёс Сопротивления (Черепашка-Ниндзя)', rarity: 'rare', price: 30700000, chance: 0.6267, icon: './images/case_dogs/item58.png' },
        { name: 'Пёс Сопротивления (Киберпанк)', rarity: 'rare', price: 30100000, chance: 0.6382, icon: './images/case_dogs/item70.png' },
        { name: 'Пёс Сопротивления (Брюс Ли)', rarity: 'rare', price: 29500000, chance: 0.6501, icon: './images/case_dogs/item91.png' },
        { name: 'Пёс Сопротивления (Пустынный Камуфляж)', rarity: 'rare', price: 29000000, chance: 0.6603, icon: './images/case_dogs/item95.png' },
        { name: 'Пёс Сопротивления (Партизан)', rarity: 'rare', price: 28400000, chance: 0.6731, icon: './images/case_dogs/item32.png' },
        { name: 'Пёс Сопротивления (Голограмма)', rarity: 'rare', price: 27900000, chance: 0.6842, icon: './images/case_dogs/item45.png' },
        { name: 'Пёс Сопротивления (Крипер)', rarity: 'rare', price: 27300000, chance: 0.698, icon: './images/case_dogs/item52.png' },
        { name: 'Пёс Сопротивления (Кокон)', rarity: 'rare', price: 26800000, chance: 0.7099, icon: './images/case_dogs/item53.png' },
        { name: 'Пёс Сопротивления (Цифровой Дождь)', rarity: 'rare', price: 26300000, chance: 0.7223, icon: './images/case_dogs/item83.png' },
        { name: 'Пёс Сопротивления (Неуправляемый)', rarity: 'rare', price: 25800000, chance: 0.7351, icon: './images/case_dogs/item87.png' },
        { name: 'Пёс Сопротивления (Взломщик)', rarity: 'rare', price: 25400000, chance: 0.7458, icon: './images/case_dogs/item88.png' },
        { name: 'Пёс Сопротивления (Вандал)', rarity: 'rare', price: 24900000, chance: 0.7595, icon: './images/case_dogs/item89.png' },
        { name: 'Пёс Сопротивления (Капер)', rarity: 'rare', price: 24400000, chance: 0.7738, icon: './images/case_dogs/item94.png' },
        { name: 'Пёс Сопротивления (Дождевик)', rarity: 'rare', price: 24000000, chance: 0.7856, icon: './images/case_dogs/item97.png' },
        { name: 'Пёс Сопротивления (Лидер)', rarity: 'rare', price: 23600000, chance: 0.7978, icon: './images/case_dogs/item100.png' },
        { name: 'Пёс Сопротивления (Плюшевый Пепе)', rarity: 'rare', price: 23200000, chance: 0.8104, icon: './images/case_dogs/item30.png' },
        { name: 'Пёс Сопротивления (Крёстный Пёс)', rarity: 'rare', price: 22700000, chance: 0.8268, icon: './images/case_dogs/item50.png' },
        { name: 'Пёс Сопротивления (Фараон)', rarity: 'rare', price: 22400000, chance: 0.837, icon: './images/case_dogs/item61.png' },
        { name: 'Пёс Сопротивления (Сыромятный)', rarity: 'uncommon', price: 22000000, chance: 0.8509, icon: './images/case_dogs/item71.png' },
        { name: 'Пёс Сопротивления (Прогульщик)', rarity: 'uncommon', price: 21600000, chance: 0.8654, icon: './images/case_dogs/item78.png' },
        { name: 'Пёс Сопротивления (Стример)', rarity: 'uncommon', price: 21200000, chance: 0.8804, icon: './images/case_dogs/item81.png' },
        { name: 'Пёс Сопротивления (Пророк)', rarity: 'uncommon', price: 20900000, chance: 0.8919, icon: './images/case_dogs/item84.png' },
        { name: 'Пёс Сопротивления (Волк-Шаман)', rarity: 'uncommon', price: 20500000, chance: 0.9079, icon: './images/case_dogs/item99.png' },
        { name: 'Пёс Сопротивления (Прокси-Сервер)', rarity: 'uncommon', price: 20200000, chance: 0.9203, icon: './images/case_dogs/item63.png' },
        { name: 'Пёс Сопротивления (Самурай Онна)', rarity: 'uncommon', price: 19800000, chance: 0.9373, icon: './images/case_dogs/item67.png' },
        { name: 'Пёс Сопротивления (Хакер)', rarity: 'uncommon', price: 19500000, chance: 0.9506, icon: './images/case_dogs/item73.png' },
        { name: 'Пёс Сопротивления (Агент Д)', rarity: 'uncommon', price: 19200000, chance: 0.9642, icon: './images/case_dogs/item77.png' },
        { name: 'Пёс Сопротивления (Гопник)', rarity: 'uncommon', price: 18900000, chance: 0.9782, icon: './images/case_dogs/item85.png' },
        { name: 'Пёс Сопротивления (Призрачный Гонщик)', rarity: 'uncommon', price: 18600000, chance: 0.9927, icon: './images/case_dogs/item92.png' },
        { name: 'Пёс Сопротивления (Друид)', rarity: 'uncommon', price: 18300000, chance: 1.0076, icon: './images/case_dogs/item102.png' },
        { name: 'Пёс Сопротивления (Шейх)', rarity: 'uncommon', price: 18000000, chance: 1.023, icon: './images/case_dogs/item64.png' },
        { name: 'Пёс Сопротивления (Сверхновая)', rarity: 'uncommon', price: 17700000, chance: 1.0389, icon: './images/case_dogs/item66.png' },
        { name: 'Пёс Сопротивления (Дух Крипты)', rarity: 'uncommon', price: 17400000, chance: 1.0554, icon: './images/case_dogs/item80.png' },
        { name: 'Пёс Сопротивления (Нетраннер)', rarity: 'uncommon', price: 17100000, chance: 1.0723, icon: './images/case_dogs/item86.png' },
        { name: 'Пёс Сопротивления (Цезарь)', rarity: 'uncommon', price: 16800000, chance: 1.0899, icon: './images/case_dogs/item90.png' },
        { name: 'Пёс Сопротивления (Синоби)', rarity: 'uncommon', price: 16600000, chance: 1.102, icon: './images/case_dogs/item93.png' },
        { name: 'Пёс Сопротивления (До Луны)', rarity: 'uncommon', price: 16300000, chance: 1.1206, icon: './images/case_dogs/item79.png' },
        { name: 'Пёс Сопротивления (Дракула)', rarity: 'uncommon', price: 16100000, chance: 1.1333, icon: './images/case_dogs/item75.png' },
        { name: 'Пёс Сопротивления (Гейша)', rarity: 'uncommon', price: 15800000, chance: 1.1531, icon: './images/case_dogs/item98.png' },
        { name: 'Пёс Сопротивления (Ультрас)', rarity: 'uncommon', price: 15600000, chance: 1.1666, icon: './images/case_dogs/item101.png' },
        { name: 'Пёс Сопротивления (Инь-Ян)', rarity: 'uncommon', price: 15300000, chance: 1.1876, icon: './images/case_dogs/item103.png' },
        { name: 'Пёс Сопротивления (Дизайнерский)', rarity: 'uncommon', price: 15100000, chance: 1.202, icon: './images/case_dogs/item104.png' },
        { name: 'Пёс Сопротивления (Сатоши)', rarity: 'uncommon', price: 14900000, chance: 1.2168, icon: './images/case_dogs/item105.png' },
        { name: 'Пёс Сопротивления (Сторожевой)', rarity: 'uncommon', price: 14700000, chance: 1.232, icon: './images/case_dogs/item106.png' },
        { name: 'Пёс Сопротивления (Аура)', rarity: 'uncommon', price: 14400000, chance: 1.2556, icon: './images/case_dogs/item107.png' },
        { name: 'Пёс Сопротивления (Ледяной Странник)', rarity: 'common', price: 14200000, chance: 1.2718, icon: './images/case_dogs/item108.png' },
        { name: 'Пёс Сопротивления (Электрический Фиолетовый)', rarity: 'common', price: 14000000, chance: 1.2885, icon: './images/case_dogs/item109.png' },
        { name: 'Пёс Сопротивления (Хром)', rarity: 'common', price: 13800000, chance: 1.3056, icon: './images/case_dogs/item110.png' },
        { name: 'Пёс Сопротивления (Мрачный Жнец)', rarity: 'common', price: 13600000, chance: 1.3232, icon: './images/case_dogs/item111.png' },
        { name: 'Пёс Сопротивления (Короткое Замыкание)', rarity: 'common', price: 13400000, chance: 1.3413, icon: './images/case_dogs/item112.png' },
        { name: 'Пёс Сопротивления (Граффити)', rarity: 'common', price: 13200000, chance: 1.36, icon: './images/case_dogs/item113.png' },
        { name: 'Пёс Сопротивления (Анубис)', rarity: 'common', price: 13000000, chance: 1.3792, icon: './images/case_dogs/item114.png' },
        { name: 'Пёс Сопротивления (Чёрный Алмаз)', rarity: 'common', price: 12800000, chance: 1.3989, icon: './images/case_dogs/item115.png' },
        { name: 'Пёс Сопротивления (Велюр)', rarity: 'common', price: 12700000, chance: 1.409, icon: './images/case_dogs/item116.png' },
        { name: 'Пёс Сопротивления (Правосудие)', rarity: 'common', price: 12500000, chance: 1.4297, icon: './images/case_dogs/item117.png' },
        { name: 'Пёс Сопротивления (Инферно)', rarity: 'common', price: 12300000, chance: 1.451, icon: './images/case_dogs/item118.png' },
        { name: 'Пёс Сопротивления (Аметист)', rarity: 'common', price: 12100000, chance: 1.473, icon: './images/case_dogs/item119.png' },
        { name: 'Пёс Сопротивления (Ангел)', rarity: 'common', price: 12000000, chance: 1.4843, icon: './images/case_dogs/item120.png' },
        { name: 'Пёс Сопротивления (Монумент)', rarity: 'common', price: 11800000, chance: 1.5074, icon: './images/case_dogs/item121.png' },
        { name: 'Пёс Сопротивления (Король)', rarity: 'common', price: 11600000, chance: 1.5312, icon: './images/case_dogs/item122.png' },
        { name: 'Пёс Сопротивления (Вулкан)', rarity: 'common', price: 11500000, chance: 1.5434, icon: './images/case_dogs/item123.png' },
        { name: 'Пёс Сопротивления (Бунтарь)', rarity: 'common', price: 11300000, chance: 1.5685, icon: './images/case_dogs/item124.png' },
        { name: 'Пёс Сопротивления (Рубин)', rarity: 'common', price: 11100000, chance: 1.5944, icon: './images/case_dogs/item125.png' },
        { name: 'Пёс Сопротивления (Шаг Тени)', rarity: 'common', price: 11000000, chance: 1.6077, icon: './images/case_dogs/item126.png' },
        { name: 'Пёс Сопротивления (Розовое Облако)', rarity: 'common', price: 10800000, chance: 1.635, icon: './images/case_dogs/item127.png' },
        { name: 'Пёс Сопротивления (Контур)', rarity: 'common', price: 10700000, chance: 1.649, icon: './images/case_dogs/item128.png' },
        { name: 'Пёс Сопротивления (Яростный Розовый)', rarity: 'common', price: 10600000, chance: 1.6633, icon: './images/case_dogs/item129.png' },
        { name: 'Пёс Сопротивления (Изумруд)', rarity: 'common', price: 10400000, chance: 1.6927, icon: './images/case_dogs/item130.png' },
        { name: 'Пёс Сопротивления (Титан)', rarity: 'common', price: 10300000, chance: 1.7077, icon: './images/case_dogs/item131.png' },
        { name: 'Пёс Сопротивления (Кристалл)', rarity: 'common', price: 10100000, chance: 1.7387, icon: './images/case_dogs/item132.png' },
        { name: 'Пёс Сопротивления (Сопротивление)', rarity: 'common', price: 10000000, chance: 1.7551, icon: './images/case_dogs/item133.png' }
      ]
    },
    minicraft: {
      name: 'Minicraft',
      price: 199999999,
      pool: [
        { name: 'Редкая Птица (Чикен Джоки)', rarity: 'legendary', price: 1255555555555, chance: 0.0001, icon: './images/case_minicraft/item2.gif' },
        { name: 'Клавиша (Крипер)', rarity: 'legendary', price: 56187225060, chance: 0.018, icon: './images/case_minicraft/item4.gif' },
        { name: 'Испуганная Кошка (Эндеркот)', rarity: 'epic', price: 3564181055, chance: 1.4339, icon: './images/case_minicraft/item1.gif' },
        { name: 'Кирпич (Пчела)', rarity: 'rare', price: 218745615, chance: 15.6904, icon: './images/case_minicraft/item5.gif' },
        { name: 'Испуганная Кошка (Крипер)', rarity: 'common', price: 136505405, chance: 33.857, icon: './images/case_minicraft/item3.gif' },
        { name: 'Кирпич (Блок Травы)', rarity: 'common', price: 74566005, chance: 49.0006, icon: './images/case_minicraft/item6.gif' }
      ]
    },
    gta6: {
      name: 'GTA VI',
      price: 999999999,
      pool: [
        { name: 'Фигурка Дурова (Джейсон)', rarity: 'legendary', price: 150000000000, chance: 0.0424, icon: './images/case_gta6/item1.png' },
        { name: 'Фигурка Дурова (Люсия)', rarity: 'legendary', price: 35000000000, chance: 0.4401, icon: './images/case_gta6/item2.png' },
        { name: 'Кофта Дурова (Вайс-Сити)', rarity: 'epic', price: 6000000000, chance: 4.145, icon: './images/case_gta6/item3.png' },
        { name: 'Кепка Дурова (GTA VI)', rarity: 'rare', price: 1800000000, chance: 19.0033, icon: './images/case_gta6/item4.png' },
        { name: 'Очки Дурова (GTA VI)', rarity: 'common', price: 120000000, chance: 76.3692, icon: './images/case_gta6/item5.png' }
      ]
    },
    dornado: {
      name: 'Dornado Energy',
      price: 1666666666,
      pool: [
        { name: 'Dornado (Bubble)', rarity: 'legendary', price: 276555666555, chance: 0.0234, icon: './images/case_dornado/item2.png' },
        { name: 'Dornado (Mango)', rarity: 'legendary', price: 32050355675, chance: 0.2755, icon: './images/case_dornado/item3.png' },
        { name: 'Dornado (Green Apple)', rarity: 'epic', price: 2784350890, chance: 13.7025, icon: './images/case_dornado/item5.png' },
        { name: 'Dornado (Skill)', rarity: 'rare', price: 2450899300, chance: 15.3368, icon: './images/case_dornado/item4.png' },
        { name: 'Dornado (Storm)', rarity: 'common', price: 834561095, chance: 70.6618, icon: './images/case_dornado/item1.png' }
      ]
    },
    ton: {
      name: 'PON',
      price: 2,
      currency: 'ton',
      pool: [
        { name: 'Plush Pepe (X-Ray)', rarity: 'legendary', price: 1000206225, chance: 1.0578, icon: './images/case_ton/item2.gif' },
        { name: 'Heart', rarity: 'common', price: 15, chance: 0.2754, icon: './images/case_ton/item1.png' },
        { name: 'Plush Pepe (Hue Jester)', rarity: 'rare', price: 1337250, chance: 98.6668, icon: './images/case_ton/item3.png' }
      ]
    },
    ton_whale: {
      name: 'PON Кит',
      price: 10,
      currency: 'ton',
      pool: [
        { name: 'Плюшевый Пепе (Щенок Мопса)', rarity: 'legendary', price: 10412223234, chance: 0.1132, icon: './images/case_ton_whale/item3.gif' },
        { name: 'Фигурка Дурова (PON)', rarity: 'legendary', price: 3746634265, chance: 0.4182, icon: './images/case_ton_whale/item4.gif' },
        { name: 'Надувной Круг (Несси)', rarity: 'epic', price: 793356832, chance: 3.169, icon: './images/case_ton_whale/item5.gif' },
        { name: 'Какашка (Туалетный Робот)', rarity: 'rare', price: 52228677, chance: 9.4406, icon: './images/case_ton_whale/item1.gif' },
        { name: 'Школьный Рюкзак (Сейф)', rarity: 'common', price: 3124789, chance: 40.332, icon: './images/case_ton_whale/item2.gif' },
        { name: 'Плюшевый Медведь (Чертеж)', rarity: 'common', price: 1536235, chance: 46.527, icon: './images/case_ton_whale/item6.gif' }
      ]
    },
    superhero: {
      name: 'Супергерой',
      price: 500,
      currency: 'ton',
      pool: [
        { name: 'Фигурка Дурова (Омни-Мэн)', rarity: 'legendary', price: 250555555555, chance: 0.0303, icon: './images/case_superhero/item1.gif' },
        { name: 'Фигурка Дурова (Патриот)', rarity: 'legendary', price: 57888888888, chance: 0.3096, icon: './images/case_superhero/item5.png' },
        { name: 'Фигурка Дурова (Супер-Мэн)', rarity: 'epic', price: 12333333333, chance: 3.4249, icon: './images/case_superhero/item2.gif' },
        { name: 'Фигурка Дурова (Железный Человек)', rarity: 'rare', price: 4666666666, chance: 20.3037, icon: './images/case_superhero/item3.png' },
        { name: 'Фигурка Дурова (Человек-Паук)', rarity: 'common', price: 1777777777, chance: 75.9315, icon: './images/case_superhero/item4.png' }
      ]
    }
  };

  const WALLPAPERS = [
    {
      id: 'night',
      name: 'Ночь',
      price: 500000,
      image: './images/wallpapers/wallpaper_night.png',
      desc: 'Атмосферный ночной фон со звёздами на витрину'
    },
    {
      id: 'burger',
      name: 'Бургер',
      price: 1000000,
      image: './images/wallpapers/wallpaper_burger.png',
      desc: 'Фон на витрину с бургерами'
    },
    {
      id: 'pepe',
      name: 'Pepe',
      price: 10000000,
      image: './images/wallpapers/wallpaper_pepe.png',
      desc: 'Кастомный фон на витрину с Пепе'
    },
    {
      id: 'snoop',
      name: 'Снуп Дог',
      price: 10000000,
      image: './images/wallpapers/wallpaper_snoop.png',
      desc: 'Легендарный фон Snoop Dogg на витрину'
    },
    {
      id: 'durovsfigure',
      name: 'Дуровс фигур',
      price: 100000000,
      image: './images/wallpapers/wallpaper_durovsfigure.png',
      desc: 'Премиальный фон на витрину с фигурками Дурова'
    },
    {
      id: 'telegram',
      name: 'Телеграм',
      price: 0,
      image: './images/wallpapers/wallpaper_telegram.png',
      desc: 'Эксклюзивный фон за 5-й день ежедневных наград',
      isExclusive: true
    }
  ];

  // Музыкальные наборы для профиля (как music kit в CS2). Треки свои:
  // синтезируются в браузере (shared/music.js), файлов и чужих песен нет.
  // <music-kits> собирается tools/music-build.mjs из папки music_kits/ — руками не править
  const MUSIC_KITS = [
    {"id":"5opka-balensiagi","name":"Баленсиаги","artist":"5opka","genre":"Рэп","price":100000,"dur":130.1,"clip":[89,119],"cover":true,"color":"#e5b5e6","vinyl":"black"},
    {"id":"5opka-vampir","name":"Вампир","artist":"5opka","genre":"Рэп","price":100000,"dur":129.4,"clip":[98,128],"cover":true,"color":"#e5b5e6","vinyl":"black"},
    {"id":"5opka-mellsher-gorodskie","name":"Городские","artist":"5opka, MellSher","genre":"Рэп","price":100000,"dur":153.1,"clip":[122,152],"cover":true,"color":"#e6c38f","vinyl":"black"},
    {"id":"5opka-mellsher-klubim","name":"Клубим","artist":"5opka, MellSher","genre":"Рэп","price":100000,"dur":130.4,"clip":[17,47],"cover":true,"color":"#e6c38f","vinyl":"black"},
    {"id":"5opka-mellsher-ozempic-ass","name":"Ozempic ASS","artist":"5opka, MellSher","genre":"Рэп","price":100000,"dur":134.5,"clip":[39,69],"cover":true,"color":"#440004","vinyl":"black"},
    {"id":"baby-cute-og-buda-shock","name":"shock","artist":"Baby Cute, OG Buda","genre":"Рэп","price":100000,"dur":144.6,"clip":[26,56],"cover":true,"color":"#9a6756","vinyl":"black"},
    {"id":"big-russian-boss-sqwoz-bab-kayfariat","name":"Кайфариат","artist":"Big Russian Boss, SQWOZ BAB","genre":"Рэп","price":100000,"dur":186.2,"clip":[84,114],"cover":true,"color":"#e0e6d9","vinyl":"black"},
    {"id":"body-head-bangerz-roy-jones-jr-mr-magic","name":"Can't Be Touched","artist":"Body Head Bangerz, Roy Jones Jr., Mr. Magic, Trouble","genre":"Рэп","price":100000,"dur":214.5,"clip":[122,152],"cover":true,"color":"#8f8b96","vinyl":"black"},
    {"id":"dabbackwood-glaz-imperatora","name":"Глаз императора","artist":"dabbackwood","genre":"Рэп","price":100000,"dur":82.3,"clip":[7,37],"cover":true,"color":"#d76ce6","vinyl":"black"},
    {"id":"gensyxa-chzb","name":"ЧЗБ","artist":"GENSYXA","genre":"Поп","price":100000,"dur":99.6,"clip":[19,49],"cover":true,"color":"#e6d1b5","vinyl":"black"},
    {"id":"gorilla-glu-lil-naku-barmaley","name":"БАРМАЛЕЙ","artist":"GORILLA GLU, LIL NAKU","genre":"Рэп","price":100000,"dur":168.3,"clip":[91,121],"cover":true,"color":"#e6b7a8","vinyl":"black"},
    {"id":"instasamka-i-chtoe","name":"И ЧТОЭ","artist":"INSTASAMKA","genre":"Рэп","price":100000,"dur":114.5,"clip":[46,76],"cover":true,"color":"#e62b29","vinyl":"black"},
    {"id":"kai-angel-andy-warhol","name":"andy warhol","artist":"Kai Angel","genre":"Рэп","price":100000,"dur":176.7,"clip":[142,172],"cover":true,"color":"#3292e6","vinyl":"black"},
    {"id":"mellsher-5opka-gumanitarie","name":"Гуманитарие","artist":"MellSher, 5opka","genre":"Рэп","price":100000,"dur":116.3,"clip":[18,48],"cover":true,"color":"#e6d9dc","vinyl":"black"},
    {"id":"migos-open-it-up","name":"Open It Up","artist":"Migos","genre":"Рэп","price":100000,"dur":245.9,"clip":[138,168],"cover":true,"color":"#e66d74","vinyl":"black"},
    {"id":"nextime-svetlana","name":"СВЕТЛАНА!","artist":"NEXTIME","genre":"Рэп","price":100000,"dur":96.1,"clip":[64,94],"cover":true,"color":"#ae9379","vinyl":"black"},
    {"id":"oxxxymiron-1-kla","name":"1.Kla$","artist":"Oxxxymiron","genre":"Рэп","price":100000,"dur":121.6,"clip":[26,56],"cover":true,"color":"#b2655f","vinyl":"black"},
    {"id":"sabaton-the-attack-of-the-dead-men","name":"The Attack Of The Dead Men","artist":"Sabaton","genre":"Метал","price":100000,"dur":235.8,"clip":[200,230],"cover":true,"color":"#e6c399","vinyl":"black"},
    {"id":"sqwoz-bab-tokyo","name":"TOKYO","artist":"SQWOZ BAB","genre":"Рэп","price":100000,"dur":160.9,"clip":[119,149],"cover":true,"color":"#e67f8e","vinyl":"black"},
    {"id":"voskresenskii-franse","name":"Франсе","artist":"Voskresenskii","genre":"Рэп","price":100000,"dur":113.8,"clip":[56,86],"cover":true,"color":"#5de668","vinyl":"black"},
    {"id":"6ix9ine-margo-buratino","name":"Buratino","artist":"6ix9ine, MARGO","genre":"Рэп","price":100000,"dur":138.4,"clip":[13,43],"cover":true,"color":"#71a7e6","vinyl":"black"},
    {"id":"akim-apachev-leto-i-arbalety","name":"Лето и арбалеты","artist":"Аким Апачев","genre":"Рэп","price":100000,"dur":152.8,"clip":[43,73],"cover":true,"color":"#e69218","vinyl":"black"},
    {"id":"glent-gimn-robloks","name":"ГИМН РОБЛОКС","artist":"ГЛЕНТ","genre":"Рэп","price":100000,"dur":84.1,"clip":[53,83],"cover":true,"color":"#a58688","vinyl":"black"},
    {"id":"dzhigan-nadopodkachatsya","name":"#Надоподкачаться","artist":"Джиган","genre":"Рэп","price":100000,"dur":203.4,"clip":[89,119],"cover":true,"color":"#e6d4d1","vinyl":"black"},
    {"id":"kobyakov-pushka","name":"Пушка","artist":"Кобяков","genre":"Поп","price":100000,"dur":226.3,"clip":[36,66],"cover":true,"color":"#e697ab","vinyl":"black"},
    {"id":"markovich-gimn-anonimusov","name":"ГИМН АНОНИМУСОВ","artist":"МАРКОВИЧ","genre":"Рэп","price":100000,"dur":120.5,"clip":[40,70],"cover":true,"color":"#e6ccac","vinyl":"black"},
    {"id":"serega-pirat-prosti-ya-ne-znayu","name":"прости я не знаю","artist":"Серега Пират","genre":"alternative","price":100000,"dur":135.8,"clip":[38,68],"cover":true,"color":"#80b8e6","vinyl":"black"},
    {"id":"bav-pchelobav-urod","name":"Пчелобав урод","artist":"Bav","genre":"electronics","price":100000,"dur":163.2,"clip":[121,151],"cover":true,"color":"#e6c57f","vinyl":"black"},
    {"id":"coolio-l-v-gangsta-s-paradise","name":"Gangsta's Paradise","artist":"Coolio, L.V.","genre":"Рэп","price":100000,"dur":241,"clip":[43,73],"cover":true,"color":"#c4a5a1","vinyl":"black"},
    {"id":"dvachevskiy-brawl-stars-phonk","name":"BRAWL STARS PHONK","artist":"Dvachevskiy","genre":"electronics","price":100000,"dur":91.5,"clip":[32,62],"cover":true,"color":"#e666d0","vinyl":"black"},
    {"id":"eminem-rap-god","name":"Rap God","artist":"Eminem","genre":"foreignrap","price":100000,"dur":363.5,"clip":[227,257],"cover":true,"color":"#cf849a","vinyl":"black"},
    {"id":"neizvestnyy-ispolnitel-en2cm","name":"en2cm","artist":"Неизвестный исполнитель","genre":"Трек","price":100000,"dur":200.7,"clip":[150,180],"cover":false,"color":"#2440f0","vinyl":"black"},
    {"id":"exstazz-tri-bogatyra","name":"TRI BOGATYRA","artist":"EXSTAZZ","genre":"electronics","price":100000,"dur":90.4,"clip":[38,68],"cover":true,"color":"#91b0c8","vinyl":"black"},
    {"id":"fadedloonamiles-dance-best-part","name":"dance best part","artist":"fadedloonamiles","genre":"electronics","price":100000,"dur":250,"clip":[142,172],"cover":true,"color":"#8f827b","vinyl":"black"},
    {"id":"fragment-montagem-alquimia","name":"MONTAGEM ALQUIMIA","artist":"fragment","genre":"electronics","price":100000,"dur":105.7,"clip":[69,99],"cover":true,"color":"#868088","vinyl":"black"},
    {"id":"gazan-hochu-byt-kak-gazan","name":"Хочу быть как Газан","artist":"Gazan","genre":"Дэнс","price":100000,"dur":98,"clip":[27,57],"cover":true,"color":"#e64146","vinyl":"black"},
    {"id":"hanumankind-kalmi-big-dawgs","name":"Big Dawgs","artist":"Hanumankind, Kalmi","genre":"Рэп","price":100000,"dur":190.7,"clip":[134,164],"cover":true,"color":"#e6e1da","vinyl":"black"},
    {"id":"karaca-sarvanss-industry-baby","name":"Industry Baby","artist":"Karaca, Sarvanss","genre":"Поп","price":100000,"dur":236.2,"clip":[141,171],"cover":true,"color":"#e6cec1","vinyl":"black"},
    {"id":"kevin-macleod-sneaky-snitch","name":"Sneaky Snitch","artist":"Kevin MacLeod","genre":"modern","price":100000,"dur":136.6,"clip":[37,67],"cover":true,"color":"#d9d0e6","vinyl":"black"},
    {"id":"kevu-ken-jp-fe-n","name":"FE!N","artist":"Kevu, Ken Jp","genre":"Техно","price":100000,"dur":121.6,"clip":[40,70],"cover":true,"color":"#8b8b8d","vinyl":"black"},
    {"id":"krs-one-sound-of-da-police","name":"Sound Of Da Police","artist":"KRS-One","genre":"Дэнс","price":100000,"dur":252.1,"clip":[111,141],"cover":true,"color":"#e69f46","vinyl":"black"},
    {"id":"leonz-discord","name":"Discord","artist":"Leonz","genre":"Рэп","price":100000,"dur":93.4,"clip":[23,53],"cover":true,"color":"#aa78e6","vinyl":"black"},
    {"id":"lyamev-los-pinguinos-me-la-van-a-mascar","name":"LOS PINGÜINOS ME LA VAN A MASCAR","artist":"Lyamev","genre":"Рэп","price":100000,"dur":110.8,"clip":[4,34],"cover":true,"color":"#6e569a","vinyl":"black"},
    {"id":"macan-asphalt-8","name":"ASPHALT 8","artist":"MACAN","genre":"Рэп","price":100000,"dur":135.6,"clip":[93,123],"cover":true,"color":"#37353e","vinyl":"black"},
    {"id":"masked-wolf-astronaut-in-the-ocean","name":"Astronaut In The Ocean","artist":"Masked Wolf","genre":"Рэп","price":100000,"dur":132.8,"clip":[68,98],"cover":true,"color":"#ca6361","vinyl":"black"},
    {"id":"mc-hovanskiy-skuf","name":"Скуф","artist":"MC Хованский","genre":"Рэп","price":100000,"dur":148.3,"clip":[73,103],"cover":true,"color":"#e69b8e","vinyl":"black"},
    {"id":"mdk-press-start","name":"Press Start","artist":"MDK","genre":"edmgenre","price":100000,"dur":209.8,"clip":[63,93],"cover":true,"color":"#8ee6c7","vinyl":"black"},
    {"id":"mike-klubnika-general-release","name":"General Release","artist":"Mike Klubnika","genre":"electronics","price":100000,"dur":130.4,"clip":[53,83],"cover":true,"color":"#dcac8b","vinyl":"black"},
    {"id":"moreart-ihi-ya-budu-ebat","name":"Я буду ебать","artist":"Moreart, IHI","genre":"Рэп","price":100000,"dur":141.2,"clip":[74,104],"cover":true,"color":"#a90f1a","vinyl":"black"},
    {"id":"morgenshtern-lil-pump-watafuk","name":"WATAFUK?!","artist":"MORGENSHTERN, Lil Pump","genre":"Рэп","price":100000,"dur":149,"clip":[11,41],"cover":true,"color":"#b9aecd","vinyl":"black"},
    {"id":"nextime-wipo-davalka","name":"ДАВАЛКА","artist":"NEXTIME, Wipo","genre":"Рэп","price":100000,"dur":134.9,"clip":[101,131],"cover":true,"color":"#ae9379","vinyl":"black"},
    {"id":"oliver-tree-life-goes-on","name":"Life Goes On","artist":"Oliver Tree","genre":"indie","price":100000,"dur":161.8,"clip":[88,118],"cover":true,"color":"#e67c4d","vinyl":"black"},
    {"id":"omfg-hello","name":"Hello","artist":"OMFG","genre":"electronics","price":100000,"dur":226.4,"clip":[190,220],"cover":true,"color":"#e6addd","vinyl":"black"},
    {"id":"ridersxtv-clash-royale-theme","name":"Clash Royale Theme","artist":"Ridersxtv","genre":"Рэп","price":100000,"dur":150.9,"clip":[12,42],"cover":true,"color":"#6a5c61","vinyl":"black"},
    {"id":"riversmelt-brawl-stars-lose-screen-phonk","name":"BRAWL STARS LOSE SCREEN PHONK","artist":"Riversmelt","genre":"electronics","price":100000,"dur":107.6,"clip":[74,104],"cover":true,"color":"#e64c50","vinyl":"black"},
    {"id":"sexy-back-sexyback-justin-timberlake-tim","name":"SexyBack (Justin Timberlake & Timbaland Tribute)","artist":"Sexy Back","genre":"Поп","price":100000,"dur":258.8,"clip":[175,205],"cover":true,"color":"#e637c1","vinyl":"black"},
    {"id":"shaman-ya-russkiy","name":"Я РУССКИЙ","artist":"SHAMAN","genre":"Поп","price":100000,"dur":210,"clip":[143,173],"cover":true,"color":"#e6e4e6","vinyl":"black"},
    {"id":"stinkysergeant-fortnite-balls","name":"Fortnite Balls","artist":"StinkySergeant","genre":"Рэп","price":100000,"dur":91.7,"clip":[21,51],"cover":true,"color":"#8ab9e6","vinyl":"black"},
    {"id":"the-verkkars-ez4ence-kannatuslaulu","name":"EZ4ENCE (kannatuslaulu)","artist":"The Verkkars","genre":"Поп","price":100000,"dur":154,"clip":[70,100],"cover":true,"color":"#9ac4e6","vinyl":"black"},
    {"id":"tobu-candyland","name":"Candyland","artist":"Tobu","genre":"Трек","price":100000,"dur":200.7,"clip":[150,180],"cover":false,"color":"#8a4dff","vinyl":"black"},
    {"id":"travis-scott-kendrick-lamar-goosebumps","name":"Goosebumps","artist":"Travis Scott, Kendrick Lamar","genre":"Рэп","price":100000,"dur":243.8,"clip":[58,88],"cover":true,"color":"#706172","vinyl":"black"},
    {"id":"tv-themes-better-call-saul","name":"Better Call Saul","artist":"TV Themes","genre":"alternative","price":100000,"dur":200.9,"clip":[144,174],"cover":true,"color":"#e6af81","vinyl":"black"},
    {"id":"waterflame-geometrical-dominator","name":"Geometrical Dominator","artist":"Waterflame","genre":"electronics","price":100000,"dur":192.3,"clip":[8,38],"cover":true,"color":"#443361","vinyl":"black"},
    {"id":"zapravka-bablgam","name":"Баблгам","artist":"ZAPRAVKA","genre":"Дэнс","price":100000,"dur":104.8,"clip":[15,45],"cover":true,"color":"#e6c7c2","vinyl":"black"}
  ];
  // </music-kits>
  // </music-kits>

  const dailyRewards = [
    { day: 1, type: 'stars', amount: 50000, label: '50,000 ⭐' },
    { day: 2, type: 'stars', amount: 100000, label: '100,000 ⭐' },
    { day: 3, type: 'stars', amount: 75000, label: '75,000 ⭐' },
    { day: 4, type: 'stars', amount: 200000, label: '200,000 ⭐' },
    { day: 5, type: 'wallpaper', wallpaperId: 'telegram', label: 'Фон Telegram 🖼️' },
    { day: 6, type: 'ton', amount: 2, label: '2 PON' },
    { day: 7, type: 'stars', amount: 500000, label: '500,000 ⭐' }
  ];

  const TON_PACKAGES = [
    { amount: 1, priceStars: 10000000, save: null, label: null },
    { amount: 10, priceStars: 95000000, save: '5%', label: null },
    { amount: 50, priceStars: 450000000, save: '10%', label: null },
    { amount: 100, priceStars: 800000000, save: '20%', label: null },
    { amount: 500, priceStars: 3500000000, save: '30%', label: 'ВЫГОДНО' },
  ];

  const RAINBOW_COLORS = [
    { id: 'red', name: 'Красный', hex: '#ef4444', glow: 'rgba(239, 68, 68, 0.6)' },
    { id: 'orange', name: 'Оранжевый', hex: '#f97316', glow: 'rgba(249, 115, 22, 0.6)' },
    { id: 'yellow', name: 'Жёлтый', hex: '#eab308', glow: 'rgba(234, 179, 8, 0.6)' },
    { id: 'green', name: 'Зелёный', hex: '#22c55e', glow: 'rgba(34, 197, 94, 0.6)' },
    { id: 'cyan', name: 'Голубой', hex: '#06b6d4', glow: 'rgba(6, 182, 212, 0.6)' },
    { id: 'blue', name: 'Синий', hex: '#3b82f6', glow: 'rgba(59, 130, 246, 0.6)' },
    { id: 'violet', name: 'Фиолетовый', hex: '#a855f7', glow: 'rgba(168, 85, 247, 0.6)' }
  ];

  const TON_BANK_TOTAL = 100000;

  // Промежутки и лимиты, которые проверяет сервер
  const LIMITS = {
    CASE_OPEN_COOLDOWN_MS: 1500,      // платные кейсы: не чаще раза в 1.5 c (они и так в минус, ферма не выйдет)
    FREE_CASE_COOLDOWN_MS: 4500,      // бесплатный «Бомж» — не чаще раза в 4.5 c
    MUSIC_CLIP_MAX: 30,               // отрезок трека в профиле — не длиннее 30 c
    MUSIC_CLIP_MIN: 3,
    ACHIEVEMENTS_OFF: true,           // достижения, титулы и рамки выключены; открытые раньше остаются в базе
    REACTIONS_OFF: true,              // реакции на витрину выключены; поставленные раньше остаются в базе
    MUSIC_SOON: true,                 // музыка временно выключена: в магазине «Появится скоро»                // и не короче 3 c
    MAX_CASES_PER_OPEN: 5,
    FREE_CASE_MAX_QTY: 1,                   // бесплатный кейс — только по одному, иначе это ферма
    UNLOCK_SEC: 600,                        // новичок: подарок дня, промокоды, награды за задания и бонус друга — после 10 минут игры
    REFERRAL_WELCOME_STARS: 10000,          // новичку, пришедшему по ссылке друга
    REFERRAL_LEVEL: 2,                      // пригласившему платим, когда друг дошёл до этого уровня и отыграл UNLOCK_SEC
    REFERRAL_BASE_REWARD: 50000,            // пригласившему за первого друга (в звёздах)
    REFERRAL_STEP_REWARD: 25000,            // +за каждого следующего
    REFERRAL_MAX_REWARD: 500000,            // но не больше этого за одного друга (иначе твинки — бесконечная ферма)
    NAME_MAX_LENGTH: 32,
    MAX_TRADE_ITEMS: 20,
    MAX_INVENTORY: 2000,                    // больше предметов держать нельзя — продавайте
    UPGRADE_MIN_CHANCE: 1,
    UPGRADE_MAX_CHANCE: 70,
    NFT_STAR_DIVISOR: 10000000,
    FUSE_MIN_PRICE: 5000000,                // NFT стоит round(цена / 10 млн) PON: дешевле 5 млн в NFT не сплавить
    // Битвы на картах: комната на двоих, колода 1..10, по очереди тянут 1..5 карт, больше сумма — забирает банк
    BATTLE_DECK: 10,
    BATTLE_MAX_CARDS: 5,
    BATTLE_MIN_BET: 100,
    BATTLE_MAX_BET: 1000000000000,
    BATTLE_TURN_SEC: 20,                    // на ход; не успел — сервер тянет карту за игрока
    BATTLE_FIRST_TURN_SEC: 30,              // первый ход создателю — дольше: он мог отойти
    BATTLE_FEE_PCT: 5,                      // комиссия с банка победителя (ничья — без комиссии)
    // Кейс-баттл: 2–4 игрока открывают одни и те же кейсы, всё забирает тот, у кого дороже
    BOT_THINK_MS: 900,                      // бот «думает» над картой не меньше этого
    CB_MIN_PLAYERS: 2,
    CB_MAX_PLAYERS: 4,
    CB_MAX_CASES: 6,                        // кейсов в одном баттле (можно одинаковые)
    // Кейс дня: скидка в процентах. Кейсы возвращают 90% цены, со скидкой 5% выходит около 95% — в минус игра не уйдёт
    DAILY_CASE_OFF: 5,
    DAILY_CASE_MAX: 5000000,                // дороже этого кейсом дня не бывает — чтобы хватило всем
    // Рынок: игроки продают предметы друг другу за звёзды
    MARKET_FEE_PCT: 5,                      // комиссия с продавца — сгорает
    MARKET_MAX_OPEN: 10,                    // лотов одновременно
    MARKET_MAX_MULT: 10,                    // не дороже 10 обычных цен: защита от опечаток и обмана
    MARKET_PAGE: 30,
    MARKET_PON_STARS: 7000000               // во сколько звёзд рынок оценивает 1 PON (самый выгодный курс банка)
  };

  // ---------- Уровень игрока ----------
  // Опыт дают только действия, на которые тратятся звёзды (кейсы, апгрейды, битвы),
  // ежедневная награда и задания — бесплатный кейс опыта не даёт, иначе это ферма.
  const XP = {
    DAILY: 25,
    QUEST: 40,
    QUEST_BONUS: 60,
    BATTLE_PLAY: 10,         // + xpFor(ставка) за каждую сыгранную битву на картах
    MAX_LEVEL: 100,
    LEVEL_REWARD: 5000,      // звёзд за уровень: на N-й уровень — N × 5000
    DAILY_CAP: 600           // опыта в день из всех источников: апгрейд в среднем «бесплатный»,
                             // без потолка через него можно было скриптом выкачать все награды за уровни
  };
  // за потраченные звёзды: 200 → 9, 10 тыс → 16, 1 млн → 24, 1 млрд → 36 (1 PON = 10 млн звёзд)
  function xpFor(stars) {
    stars = Number(stars) || 0;
    return stars > 0 ? Math.max(1, Math.round(Math.log10(stars) * 4)) : 0;
  }
  // сколько опыта нужно, чтобы с уровня L перейти на L+1
  function xpToNext(level) { return 100 + 50 * (level - 1); }
  // сколько всего опыта нужно, чтобы стоять на уровне level
  function xpStart(level) {
    let s = 0;
    for (let l = 1; l < Math.min(level, XP.MAX_LEVEL); l++) s += xpToNext(l);
    return s;
  }
  function levelInfo(xp) {
    xp = Math.max(0, Math.floor(Number(xp) || 0));
    let level = 1, left = xp;
    while (level < XP.MAX_LEVEL && left >= xpToNext(level)) { left -= xpToNext(level); level++; }
    return { level, into: left, need: level < XP.MAX_LEVEL ? xpToNext(level) : 0 };
  }

  // ---------- Задания дня ----------
  // Каждый день игроку достаются 3 задания из списка (у всех свои).
  // count — счётчик, который сервер увеличивает; battle/cbattle сервер считает по таблицам битв.
  const QUESTS = [
    { id: 'open5', count: 'open', target: 5, title: 'Открой 5 платных кейсов' },
    { id: 'open15', count: 'open', target: 15, title: 'Открой 15 платных кейсов' },
    { id: 'openbig', count: 'open_big', target: 1, title: 'Открой кейс дороже 10 000 звёзд' },
    { id: 'upgrade', count: 'upgrade', target: 1, title: 'Сделай апгрейд' },
    { id: 'sell', count: 'sell', target: 3, title: 'Продай 3 предмета' },
    { id: 'battle', count: 'battle', target: 1, title: 'Сыграй битву на картах' },
    { id: 'cbattle', count: 'cbattle', target: 1, title: 'Сыграй кейс-баттл' },
    { id: 'react', count: 'react', target: 1, title: 'Оцени чужую витрину' },
    { id: 'showcase', count: 'showcase', target: 1, title: 'Поставь предмет на витрину' },
    { id: 'gift', count: 'gift', target: 1, title: 'Подари предмет другому игроку' }
  ];
  const QUEST_REWARD = 25000;        // звёзд за задание
  const QUEST_BONUS_REWARD = 75000;  // за все три задания дня
  // день — по Москве
  function questDay(ms) { return new Date(ms + 3 * 3600000).toISOString().slice(0, 10); }
  // 3 разных задания на день — у каждого игрока свои, но одни и те же весь день
  function questsFor(userId, day) {
    let h = 2166136261;
    for (const ch of String(userId) + '|' + day) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    const pool = QUESTS.slice();
    const out = [];
    while (out.length < 3) {
      h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
      const q = pool.splice(h % pool.length, 1)[0];
      if (!(LIMITS.REACTIONS_OFF && q.id === 'react')) out.push(q);
    }
    return out;
  }

  // ---------- Кейс дня ----------
  // Один и тот же у всех, меняется в полночь по Москве. Выбор считается по дате,
  // поэтому сервер и игра всегда показывают одинаковый.
  const DAILY_CASES = Object.keys(casesData)
    .filter(k => casesData[k].price > 0 && casesData[k].price <= LIMITS.DAILY_CASE_MAX && (casesData[k].currency || 'stars') === 'stars')
    .sort((a, b) => casesData[a].price - casesData[b].price || (a < b ? -1 : 1));
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  // шаг по списку: за круг проходит все кейсы по разу, а соседние дни сильно отличаются ценой
  const DAILY_STEP = [7, 11, 13, 5, 3, 1].find(x => gcd(x, DAILY_CASES.length) === 1);
  function dailyCase(day) {
    const n = Math.floor(Date.parse(day + 'T00:00:00Z') / 86400000);
    return DAILY_CASES[(n * DAILY_STEP) % DAILY_CASES.length];
  }
  // сколько кейс стоит в этот день
  function casePrice(key, day) {
    const p = casesData[key].price;
    return dailyCase(day) === key ? Math.ceil(p * (100 - LIMITS.DAILY_CASE_OFF) / 100) : p;
  }

  // ---------- Рынок ----------
  // обычная цена предмета в звёздах (NFT стоят в PON)
  function marketBase(item) {
    return item.currency === 'ton' ? item.price * LIMITS.MARKET_PON_STARS : item.price;
  }
  const marketFee = price => Math.max(1, Math.floor(price * LIMITS.MARKET_FEE_PCT / 100));

  // ---------- Кланы ----------
  // Очки клана — опыт, который участники заработали за неделю, уже будучи в клане.
  // У опыта есть дневной потолок, поэтому накрутить очки нельзя.
  const CLAN = {
    COST: 100000,       // создать клан
    MAX_MEMBERS: 20,
    NAME_MIN: 2,
    NAME_MAX: 18,
    MIN_OWN: 600,       // столько очков надо принести самому, чтобы забирать награды
    TIERS: [            // награда каждому участнику, всего до 5 млн за неделю
      { points: 1500, reward: 500000 },
      { points: 5000, reward: 1500000 },
      { points: 12000, reward: 3000000 }
    ],
    EMOJI: ['🐺', '🦊', '🐻', '🦁', '🐸', '🐲', '🦈', '🦅', '👑', '🔥', '⚡', '💎', '🚀', '💀', '🍀', '⚔️'],
    COLORS: ['#FF4F9A', '#2440F0', '#22B35E', '#FF8A2A', '#8B45E0', '#E4232B', '#0E9AA7', '#3A3F5C']
  };
  // неделя — с понедельника, по Москве; возвращает дату понедельника
  function clanWeek(ms) {
    const d = new Date(ms + 3 * 3600000);
    d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
    return d.toISOString().slice(0, 10);
  }
  const clanWeekEnd = week => Date.parse(week + 'T00:00:00+03:00') + 7 * 86400000;

  // ---------- Реакции на витрину ----------
  const REACTIONS = [
    { id: 'fire', emoji: '🔥' },
    { id: 'love', emoji: '😍' },
    { id: 'lol', emoji: '😂' },
    { id: 'gem', emoji: '💎' }
  ];

  // ---------- Достижения ----------
  // Награда — титул под именем или рамка: звёзд не даём, чтобы не раздувать экономику.
  // stat — какой счётчик игрока смотреть (их собирает сервер).
  const ACHIEVEMENTS = [
    { id: 'open10', emoji: '📦', name: 'Разминка', text: 'Откройте 10 кейсов', stat: 'open', target: 10, title: 'Распаковщик' },
    { id: 'open100', emoji: '🎁', name: 'Сотня', text: 'Откройте 100 кейсов', stat: 'open', target: 100, frame: 'bronze' },
    { id: 'open1000', emoji: '🏭', name: 'Тысяча', text: 'Откройте 1000 кейсов', stat: 'open', target: 1000, frame: 'gold' },
    { id: 'leg1', emoji: '🌟', name: 'Первая легендарка', text: 'Выбейте легендарный предмет из кейса', stat: 'leg', target: 1, title: 'Везунчик' },
    { id: 'leg10', emoji: '☄️', name: 'Звездопад', text: 'Выбейте 10 легендарных предметов', stat: 'leg', target: 10, frame: 'fire' },
    { id: 'best1m', emoji: '💰', name: 'Миллион за раз', text: 'Выбейте предмет от 1 млн звёзд', stat: 'best', target: 1e6, title: 'Миллионер' },
    { id: 'best1b', emoji: '🤑', name: 'Миллиард за раз', text: 'Выбейте предмет от 1 млрд звёзд', stat: 'best', target: 1e9, title: 'Магнат' },
    { id: 'case1', emoji: '🧩', name: 'Собрал весь кейс', text: 'Соберите все предметы одного кейса', stat: 'cases', target: 1, title: 'Коллекционер' },
    { id: 'case5', emoji: '🏛️', name: 'Музей', text: 'Соберите целиком 5 кейсов', stat: 'cases', target: 5, frame: 'rainbow' },
    { id: 'win1', emoji: '⚔️', name: 'Первая победа', text: 'Победите в любой битве', stat: 'wins', target: 1, title: 'Боец' },
    { id: 'win25', emoji: '🏆', name: 'Гроза арены', text: 'Победите в 25 битвах', stat: 'wins', target: 25, frame: 'neon' },
    { id: 'win100', emoji: '👑', name: 'Непобедимый', text: 'Победите в 100 битвах', stat: 'wins', target: 100, title: 'Чемпион' },
    { id: 'up10', emoji: '🔨', name: 'Золотые руки', text: 'Сделайте 10 удачных апгрейдов', stat: 'up', target: 10, title: 'Кузнец' },
    { id: 'risk', emoji: '🎲', name: 'Один на десять', text: 'Удачный апгрейд с шансом 10% или меньше', stat: 'risk', target: 1, title: 'Рисковый' },
    { id: 'nft1', emoji: '💎', name: 'Свой NFT', text: 'Сплавьте пять предметов в NFT', stat: 'nft', target: 1, frame: 'diamond' },
    { id: 'level20', emoji: '🚀', name: 'Двадцатый', text: 'Дойдите до 20 уровня', stat: 'level', target: 20, title: 'Ветеран' }
  ];
  // Переименованные предметы: старое название → новое. Старые названия остались в рюкзаках, лотах и промокодах,
  // поэтому строки отсюда не удалять. («Злой Глаз» с большой буквы — другой предмет; в старом «Медальон Cердца» первая буква C латинская.)
  const RENAMED = {
    'Драгоценный значок': 'Перстень с самоцветом',
    'Злой глаз': 'Милый букет',
    'Конфета (Вишневый шарп)': 'Конфета (Вишневый шарм)',
    'Джек в Коробке (Иннопланеятни)': 'Джек в Коробке (Инопланетяне)',
    'Медальон Cердца (Цирк)': 'Медальон Сердца (Цирк)',
    'Лягушка (Ледянная Жаба)': 'Лягушка (Ледяная Жаба)',
    'Амулет Купидона (Ледянное Стекло)': 'Амулет Купидона (Ледяное Стекло)',
    'Снуп Дог (Кароль Snoop)': 'Снуп Дог (Король Snoop)',
    'Плюшевый Пепе (Пятьдесят Оттенковм)': 'Плюшевый Пепе (Пятьдесят Оттенков)',
    'Фигурка Дурова (Сумер-Мэн)': 'Фигурка Дурова (Супер-Мэн)'
  };
  const itemName = name => (Object.prototype.hasOwnProperty.call(RENAMED, name) ? RENAMED[name] : name);
  // Короткий код предмета по названию: коллекция игрока и имя картинки-карточки (images/cards)
  function itemCode(name) {
    let h = 2166136261;
    for (const b of new TextEncoder().encode(name)) { h ^= b; h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(36).padStart(7, '0').slice(-5);
  }

  return {
    ACHIEVEMENTS, itemCode, RENAMED, itemName,
    casesData, WALLPAPERS, MUSIC_KITS, dailyRewards, TON_PACKAGES, RAINBOW_COLORS, TON_BANK_TOTAL, LIMITS,
    XP, xpFor, xpToNext, xpStart, levelInfo, QUESTS, QUEST_REWARD, QUEST_BONUS_REWARD, questDay, questsFor, REACTIONS,
    DAILY_CASES, dailyCase, casePrice, marketBase, marketFee, CLAN, clanWeek, clanWeekEnd
  };
});
