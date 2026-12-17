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
        { name: 'Шапка шута', rarity: 'legendary', price: 500, chance: 0.5, icon: './images/case_bomj/item6.png' },
        { name: 'Лол-поп', rarity: 'epic', price: 325, chance: 6.5, icon: './images/case_bomj/item5.png' },
        { name: 'Кольцо', rarity: 'rare', price: 100, chance: 3.0, icon: './images/case_bomj/item3.png' },
        { name: 'Алмаз', rarity: 'rare', price: 100, chance: 8.0, icon: './images/case_bomj/item2.png' },
        { name: 'Роза', rarity: 'common', price: 25, chance: 17.0, icon: './images/case_bomj/item4.png' },
        { name: 'Сердце', rarity: 'common', price: 15, chance: 65.0, icon: './images/case_bomj/item1.png' }
      ]
    },
    standart: {
      name: 'Бедняк',
      price: 200,
      pool: [
        { name: 'Снуп Дог', rarity: 'legendary', price: 2075, chance: 0.5, icon: './images/case_standart/item3.png' },
        { name: 'Плюшевый Пепе', rarity: 'epic', price: 925, chance: 2.0, icon: './images/case_standart/item1.png' },
        { name: 'Медведь Террорист', rarity: 'epic', price: 725, chance: 5.0, icon: './images/case_standart/item4.png' },
        { name: 'Надувной Фламинго', rarity: 'rare', price: 450, chance: 10.0, icon: './images/case_standart/item9.png' },
        { name: 'Золотые Polex', rarity: 'rare', price: 450, chance: 12.0, icon: './images/case_standart/item7.png' },
        { name: 'Шляпа Шута', rarity: 'rare', price: 350, chance: 15.0, icon: './images/case_standart/item5.png' },
        { name: 'Шляпа', rarity: 'common', price: 325, chance: 16.0, icon: './images/case_standart/item6.png' },
        { name: 'Лепесток Сакуры', rarity: 'common', price: 100, chance: 18.5, icon: './images/case_standart/item8.png' },
        { name: 'Злой Глаз', rarity: 'common', price: 100, chance: 21.0, icon: './images/case_standart/item2.png' }
      ]
    },
    romance: {
      name: 'Романтика',
      price: 420,
      pool: [
        { name: 'Духи №5', rarity: 'legendary', price: 17350, chance: 0.1, icon: './images/case_romance/item1.png' },
        { name: 'Сигара Снупа', rarity: 'legendary', price: 8625, chance: 0.6, icon: './images/case_romance/item2.png' },
        { name: 'Вечная Роза', rarity: 'epic', price: 3325, chance: 3.0, icon: './images/case_romance/item7.png' },
        { name: 'Подвесная Звезда', rarity: 'epic', price: 1225, chance: 4.0, icon: './images/case_romance/item6.png' },
        { name: 'Золотое Кольцо', rarity: 'epic', price: 1075, chance: 6.0, icon: './images/case_romance/item8.png' },
        { name: 'Ведьмин Котёл', rarity: 'rare', price: 700, chance: 7.0, icon: './images/case_romance/item9.png' },
        { name: 'Кейс', rarity: 'rare', price: 450, chance: 8.0, icon: './images/case_romance/item11.png' },
        { name: 'Питомец Змейка', rarity: 'rare', price: 450, chance: 8.0, icon: './images/case_romance/item10.png' },
        { name: 'Шляпа Ведьмы', rarity: 'rare', price: 350, chance: 12.0, icon: './images/case_romance/item3.png' },
        { name: 'Новогодняя Змея 2025', rarity: 'common', price: 325, chance: 15.0, icon: './images/case_romance/item5.png' },
        { name: 'Шапка Санта Клауса', rarity: 'common', price: 100, chance: 36.3, icon: './images/case_romance/item4.png' }
      ]
    },
    manager: {
      name: 'Менеджер',
      price: 830,
      pool: [
        { name: 'Подвесная Звезда (This Is Fine)', rarity: 'legendary', price: 19250, chance: 0.3, icon: './images/case_manager/item10.png' },
        { name: 'Кольцо (Пиксель)', rarity: 'legendary', price: 14825, chance: 0.7, icon: './images/case_manager/item9.png' },
        { name: 'Джингл Беллс (Золотые игральные кости)', rarity: 'epic', price: 8150, chance: 1.5, icon: './images/case_manager/item6.png' },
        { name: 'Домашний Торт (Шаловливый)', rarity: 'epic', price: 3025, chance: 2.5, icon: './images/case_manager/item8.png' },
        { name: 'Имбирьное Печенье (Санта)', rarity: 'epic', price: 2350, chance: 4.0, icon: './images/case_manager/item3.png' },
        { name: 'Пасхальное Яйцо (Крипер)', rarity: 'rare', price: 1425, chance: 7.0, icon: './images/case_manager/item4.png' },
        { name: 'Кристальный Шар (Череп)', rarity: 'rare', price: 1150, chance: 9.0, icon: './images/case_manager/item5.png' },
        { name: 'Конфета (Вишневый шарп)', rarity: 'common', price: 675, chance: 20.0, icon: './images/case_manager/item2.png' },
        { name: 'Джек в Коробке (Иннопланеятни)', rarity: 'common', price: 475, chance: 25.0, icon: './images/case_manager/item1.png' },
        { name: 'Лоли-Поп', rarity: 'common', price: 325, chance: 30.0, icon: './images/case_manager/item7.png' }
      ]
    },
    rich: {
      name: 'На богатом',
      price: 1365,
      pool: [
        { name: 'Героический шлем', rarity: 'legendary', price: 48625, chance: 0.15, icon: './images/case_/item1.png' },
        { name: 'Драгоценный значок', rarity: 'legendary', price: 14775, chance: 0.85, icon: './images/case_/item2.png' },
        { name: 'Шлем неко', rarity: 'epic', price: 5750, chance: 4.0, icon: './images/case_/item3.png' },
        { name: 'Ионный сушильник', rarity: 'epic', price: 3850, chance: 5.0, icon: './images/case_/item4.png' },
        { name: 'Безумная тыква', rarity: 'epic', price: 3500, chance: 9.0, icon: './images/case_/item5.png' },
        { name: 'Злой глаз', rarity: 'rare', price: 925, chance: 21.0, icon: './images/case_/item6.png' },
        { name: 'Мармеладный зайчик', rarity: 'rare', price: 800, chance: 25.0, icon: './images/case_/item7.png' },
        { name: 'Роскошный букет', rarity: 'common', price: 650, chance: 35.0, icon: './images/case_/item8.png' }
      ]
    },
    night: {
      name: 'Ночь',
      price: 5000,
      pool: [
        { name: 'Плюшевый Медведь (Темный Рыцарь)', rarity: 'legendary', price: 112050, chance: 0.4, icon: './images/case_night/item4.png' },
        { name: 'Шлем Неко (Чернота)', rarity: 'legendary', price: 74075, chance: 0.6, icon: './images/case_night/item11.png' },
        { name: 'Школьный рюкзак (Девушка-гот)', rarity: 'epic', price: 34225, chance: 1.0, icon: './images/case_night/item3.png' },
        { name: 'Сумка с Добычей (Черный Кошелек)', rarity: 'epic', price: 22625, chance: 1.75, icon: './images/case_night/item2.png' },
        { name: 'Polex (Bruce Wayne)', rarity: 'epic', price: 11775, chance: 3.5, icon: './images/case_night/item9.png' },
        { name: 'Перстень-Кольцо (Кольцо Настроения)', rarity: 'epic', price: 7975, chance: 6.0, icon: './images/case_night/item8.png' },
        { name: 'Проигрыватель (Черный Нуар)', rarity: 'rare', price: 5825, chance: 8.0, icon: './images/case_night/item10.png' },
        { name: 'Безумная Тыква (Темный Ритуал)', rarity: 'rare', price: 4600, chance: 9.0, icon: './images/case_night/item7.png' },
        { name: 'Шляпа Ведьмы (Черная Дыра)', rarity: 'rare', price: 3925, chance: 12.0, icon: './images/case_night/item5.png' },
        { name: 'Подвесная Звезда (Черная Дыра)', rarity: 'common', price: 3125, chance: 20.0, icon: './images/case_night/item6.png' },
        { name: 'Испуганный Кот (Салем)', rarity: 'common', price: 1725, chance: 37.75, icon: './images/case_night/item1.png' }
      ]
    },
    summer: {
      name: 'Лето',
      price: 13999,
      pool: [
        { name: 'Драгоценный Персик (Шмель)', rarity: 'legendary', price: 211725, chance: 0.3, icon: './images/case_summer/item6.png' },
        { name: "Астральный осколок (Яблоко Евы)", rarity: 'legendary', price: 117250, chance: 0.6, icon: './images/case_summer/item1.png' },
        { name: 'Духи (Розе Торн)', rarity: 'epic', price: 83225, chance: 2.4, icon: './images/case_summer/item10.png' },
        { name: 'Кольцо (Утка)', rarity: 'epic', price: 31825, chance: 5.2, icon: './images/case_summer/item3.png' },
        { name: 'Доска Для Серфинга', rarity: 'rare', price: 21750, chance: 10.0, icon: './images/case_summer/item9.png' },
        { name: 'Лягушка (Дерево)', rarity: 'rare', price: 18975, chance: 11.0, icon: './images/case_summer/item4.png' },
        { name: 'Лепесток Сакуры (Подсолнух)', rarity: 'rare', price: 12275, chance: 13.0, icon: './images/case_summer/item2.png' },
        { name: 'Любовное Зелье (Банан)', rarity: 'common', price: 8225, chance: 16.0, icon: './images/case_summer/item7.png' },
        { name: 'Амулет Купидона (Сердце Друида)', rarity: 'common', price: 5275, chance: 18.0, icon: './images/case_summer/item5.png' },
        { name: 'Кристальный Шар (Круг Друидов)', rarity: 'common', price: 3125, chance: 23.5, icon: './images/case_summer/item8.png' }
      ]
    },
    bourgeois: {
      name: 'Буржуй',
      price: 37999,
      pool: [
        { name: 'Плюшевый Пепе (Хью Джестер)', rarity: 'legendary', price: 1337250, chance: 0.3, icon: './images/case_bourgeois/item2.png' },
        { name: 'Кепка Дурова (Пчелиный Мед)', rarity: 'legendary', price: 305750, chance: 0.6, icon: './images/case_bourgeois/item1.png' },
        { name: 'Мощная Рука (Кристальный Кулак)', rarity: 'epic', price: 132175, chance: 2.0, icon: './images/case_bourgeois/item8.png' },
        { name: 'Сумка с Добычей (Кондуктор)', rarity: 'epic', price: 84225, chance: 4.0, icon: './images/case_bourgeois/item3.png' },
        { name: 'Ионный Камень (Призматик)', rarity: 'rare', price: 56250, chance: 5.0, icon: './images/case_bourgeois/item4.png' },
        { name: 'Лампа Джина (Лава Лампа)', rarity: 'rare', price: 42875, chance: 10.0, icon: './images/case_bourgeois/item7.png' },
        { name: 'Астральный Осколок (Богартит)', rarity: 'common', price: 15000, chance: 15.0, icon: './images/case_bourgeois/item9.png' },
        { name: 'Алмазное Кольцо (Черная Дыра)', rarity: 'common', price: 23250, chance: 25.0, icon: './images/case_bourgeois/item5.png' },
        { name: 'Перстень-Кольцо', rarity: 'common', price: 17225, chance: 38.1, icon: './images/case_bourgeois/item6.png' }
      ]
    },
    lux: {
      name: 'Люкс',
      price: 120000,
      pool: [
        { name: 'Плюшевый Пепе (Санта Пепе)', rarity: 'legendary', price: 6985225, chance: 0.1, icon: './images/case_lux/item10.png' },
        { name: 'Медальон Cердца (Цирк)', rarity: 'legendary', price: 1135075, chance: 0.2, icon: './images/case_lux/item1.png' },
        { name: 'Кепка Дурова (Сокол)', rarity: 'epic', price: 545725, chance: 1.0, icon: './images/case_lux/item2.png' },
        { name: 'Драгоценный Персик (Ангел)', rarity: 'epic', price: 245050, chance: 3.0, icon: './images/case_lux/item3.png' },
        { name: 'Браслет Из Гвоздя (Интерстеллар)', rarity: 'rare', price: 197425, chance: 5.0, icon: './images/case_lux/item4.png' },
        { name: 'Героический Шлем (Киберпанк)', rarity: 'rare', price: 147250, chance: 7.0, icon: './images/case_lux/item5.png' },
        { name: 'Кирпич (Бойцовский Клуб)', rarity: 'common', price: 112400, chance: 8.7, icon: './images/case_lux/item6.png' },
        { name: 'Мини Оскар (Огненно-Жаркий)', rarity: 'common', price: 87550, chance: 18.0, icon: './images/case_lux/item7.png' },
        { name: 'Электрический Череп (Терминатор)', rarity: 'common', price: 70225, chance: 25.0, icon: './images/case_lux/item8.png' },
        { name: 'Перстень-Кольцо (Звезда Смерти)', rarity: 'common', price: 49575, chance: 32.0, icon: './images/case_lux/item9.png' }
      ]
    },
    frosty: {
      name: 'Морозный',
      price: 4500,
      pool: [
        { name: 'Драгоценный Персик (Метель)', rarity: 'legendary', price: 202750, chance: 0.6, icon: './images/case_frosty/item2.png' },
        { name: 'Астральный Осколок (Арктика)', rarity: 'legendary', price: 28950, chance: 1.6, icon: './images/case_frosty/item4.png' },
        { name: 'Лягушка (Ледянная Жаба)', rarity: 'epic', price: 10500, chance: 4.0, icon: './images/case_frosty/item7.png' },
        { name: 'Безумная Тыква (Обморожение)', rarity: 'rare', price: 6025, chance: 10.0, icon: './images/case_frosty/item3.png' },
        { name: 'Амулет Купидона (Ледянное Стекло)', rarity: 'rare', price: 3375, chance: 23.0, icon: './images/case_frosty/item1.png' },
        { name: 'Любовное Зелье (Снежная Королева)', rarity: 'rare', price: 2550, chance: 15.0, icon: './images/case_frosty/item5.png' },
        { name: 'Вечная Свеча (Айсберг)', rarity: 'common', price: 1775, chance: 45.8, icon: './images/case_frosty/item6.png' }
      ]
    },
    pink: {
      name: 'Розовый Взрыв',
      price: 12000,
      pool: [
        { name: "Кепка Дурова (Розовая Кепка)", rarity: 'legendary', price: 374025, chance: 0.25, icon: './images/case_pink/item1.png' },
        { name: 'Плюшевый Медведь (Фазбер)', rarity: 'legendary', price: 261750, chance: 0.35, icon: './images/case_pink/item4.png' },
        { name: 'Лягушка (Прудовая Фея)', rarity: 'legendary', price: 105275, chance: 1.0, icon: './images/case_pink/item8.png' },
        { name: 'Кирпич (Свитч)', rarity: 'epic', price: 74750, chance: 1.5, icon: './images/case_pink/item9.png' },
        { name: 'Астральный Осколок (Нектарин)', rarity: 'epic', price: 37050, chance: 3.0, icon: './images/case_pink/item5.png' },
        { name: 'Перстень-Кольцо (Радуга)', rarity: 'rare', price: 21075, chance: 5.0, icon: './images/case_pink/item6.png' },
        { name: 'Факел Свободы (Хватит-огонь)', rarity: 'rare', price: 13750, chance: 8.0, icon: './images/case_pink/item10.png' },
        { name: 'Злой Глаз (Розовый Глаз)', rarity: 'rare', price: 8350, chance: 17.0, icon: './images/case_pink/item2.png' },
        { name: 'Лоу Райдер (Фламинго)', rarity: 'common', price: 6025, chance: 25.9, icon: './images/case_pink/item3.png' },
        { name: 'Носки (Страсть)', rarity: 'common', price: 4465, chance: 38.0, icon: './images/case_pink/item7.png' }
      ]
    },
    chernuar: {
      name: 'Чернуар',
      price: 135000,
      pool: [
        { name: 'Медальон Сердца (Черепахи)', rarity: 'legendary', price: 12330325, chance: 0.1, icon: './images/case_chernuar/item8.png' },
        { name: 'Плюшевый Пепе (Эмо Бой)', rarity: 'legendary', price: 5036225, chance: 0.3, icon: './images/case_chernuar/item5.png' },
        { name: 'Медальон Сердца (Ночной Клуб)', rarity: 'legendary', price: 607050, chance: 2.0, icon: './images/case_chernuar/item4.png' },
        { name: 'Кепка Дурова (Тень)', rarity: 'epic', price: 225000, chance: 5.0, icon: './images/case_chernuar/item3.png' },
        { name: 'Сумка с Добычей (Черная Кошка)', rarity: 'epic', price: 112050, chance: 20.0, icon: './images/case_chernuar/item1.png' },
        { name: 'Драгоценный Персик (Черный Персик)', rarity: 'epic', price: 110725, chance: 20.0, icon: './images/case_chernuar/item2.png' },
        { name: 'Героический Шлем (Преторианец)', rarity: 'rare', price: 74025, chance: 22.6, icon: './images/case_chernuar/item7.png' },
        { name: 'Кирпич (Бетон)', rarity: 'common', price: 41250, chance: 30.0, icon: './images/case_chernuar/item6.png' }
      ]
    },
    mechta: {
      name: 'Мечта',
      price: 250000,
      pool: [
        { name: 'Плюшевый Пепе (Аква)', rarity: 'legendary', price: 3625000, chance: 1.5, icon: './images/case_mechta/item3.png' },
        { name: 'Кепка Дурова (RGB)', rarity: 'legendary', price: 1075025, chance: 3.0, icon: './images/case_mechta/item2.png' },
        { name: 'Кирпич (USBrick)', rarity: 'epic', price: 360500, chance: 7.0, icon: './images/case_mechta/item4.png' },
        { name: 'Кепка Дурова (Восход)', rarity: 'epic', price: 237050, chance: 10.5, icon: './images/case_mechta/item1.png' },
        { name: 'Мощная Рука (Гладиатор)', rarity: 'rare', price: 133200, chance: 35.0, icon: './images/case_mechta/item6.png' },
        { name: 'Драгоценный Персик (Импичмент)', rarity: 'common', price: 30325, chance: 43.0, icon: './images/case_mechta/item5.png' }
      ]
    },
    snoop: {
      name: 'Снуп Дог',
      price: 1000000,
      pool: [
        { name: 'Снуп Дог (Кароль Snoop)', rarity: 'legendary', price: 120000000, chance: 0.2, icon: './images/case_snoop/item8.png' },
        { name: 'Снуп Дог (Голдиззл)', rarity: 'legendary', price: 30000000, chance: 0.5, icon: './images/case_snoop/item7.png' },
        { name: 'Снуп Дог (ДогФазер)', rarity: 'legendary', price: 12000000, chance: 1.0, icon: './images/case_snoop/item6.png' },
        { name: 'Lowrider (Золотая лихорадка)', rarity: 'legendary', price: 4500000, chance: 2.0, icon: './images/case_snoop/item10.png' },
        { name: 'Lowrider (Дорожная Обезьяна)', rarity: 'epic', price: 1500000, chance: 4.0, icon: './images/case_snoop/item13.png' },
        { name: 'Lowrider (Сухость Глаз)', rarity: 'epic', price: 900000, chance: 6.0, icon: './images/case_snoop/item12.png' },
        { name: 'Lowrider (Бомбей)', rarity: 'epic', price: 550000, chance: 8.0, icon: './images/case_snoop/item11.png' },
        { name: 'Снуп Дог (ИИ Дог)', rarity: 'rare', price: 300000, chance: 12.0, icon: './images/case_snoop/item9.png' },
        { name: 'Сигара Снупа (Snoop Graffiti)', rarity: 'rare', price: 175000, chance: 15.0, icon: './images/case_snoop/item13.png' },
        { name: 'Сигара Снупа (Позолоченная медь)', rarity: 'rare', price: 100000, chance: 18.0, icon: './images/case_snoop/item3.png' },
        { name: 'Сигара Снупа (Шоссе)', rarity: 'common', price: 65000, chance: 13.0, icon: './images/case_snoop/item2.png' },
        { name: 'Сигара Снупа (Фанк Данк)', rarity: 'common', price: 45000, chance: 10.0, icon: './images/case_snoop/item4.png' },
        { name: 'Lowrider', rarity: 'common', price: 35000, chance: 10.3, icon: './images/case_snoop/item1.png' }
      ]
    },
    pepe: {
      name: 'Пепе',
      price: 5000000,
      pool: [
        { name: 'Анимированный Пепе', rarity: 'legendary', price: 846461046, chance: 0.1, icon: './images/case_pepe/item11.gif' },
        { name: 'Плюшевый Пепе (Гуччи Лип)', rarity: 'legendary', price: 237725750, chance: 0.2, icon: './images/case_pepe/item6.png' },
        { name: 'Плюшевый Пепе (ХотХед)', rarity: 'legendary', price: 58350025, chance: 0.7, icon: './images/case_pepe/item9.png' },
        { name: 'Плюшевый Пепе (Мидас)', rarity: 'legendary', price: 10086725, chance: 4.0, icon: './images/case_pepe/item5.png' },
        { name: 'Плюшевый Пепе (Космос)', rarity: 'epic', price: 7425750, chance: 6.0, icon: './images/case_pepe/item7.png' },
        { name: 'Плюшевый Пепе (Мармелад)', rarity: 'epic', price: 6985225, chance: 8.0, icon: './images/case_pepe/item4.png' },
        { name: 'Плюшевый Пепе (Эмо Бой)', rarity: 'epic', price: 5036225, chance: 10.0, icon: './images/case_pepe/item2.png' },
        { name: 'Плюшевый Пепе (Аква)', rarity: 'rare', price: 3625000, chance: 12.0, icon: './images/case_pepe/item1.png' },
        { name: 'Плюшевый Пепе (Пятьдесят Оттенковм)', rarity: 'rare', price: 1625025, chance: 12.0, icon: './images/case_pepe/item8.png' },
        { name: 'Плюшевый Пепе (Хью Джестер)', rarity: 'common', price: 1337250, chance: 22.0, icon: './images/case_pepe/item3.png' },
        { name: 'Плюшевый Пепе (Стальная Лягушка)', rarity: 'common', price: 1205075, chance: 25.0, icon: './images/case_pepe/item10.png' }
      ]
    },
    minicraft: {
      name: 'Minicraft',
      price: 199999999,
      pool: [
        { name: 'Редкая Птица (Чикен Джоки)', rarity: 'legendary', price: 1255555555555, chance: 0.005, icon: './images/case_minicraft/item2.gif' },
        { name: 'Клавиша (Крипер)', rarity: 'legendary', price: 56187225060, chance: 0.195, icon: './images/case_minicraft/item4.gif' },
        { name: 'Испуганная Кошка (Эндеркот)', rarity: 'epic', price: 3564181055, chance: 5.3, icon: './images/case_minicraft/item1.gif' },
        { name: 'Кирпич (Пчела)', rarity: 'rare', price: 218745615, chance: 19.5, icon: './images/case_minicraft/item5.gif' },
        { name: 'Испуганная Кошка (Крипер)', rarity: 'common', price: 136505405, chance: 35.0, icon: './images/case_minicraft/item3.gif' },
        { name: 'Кирпич (Блок Травы)', rarity: 'common', price: 74566005, chance: 40.0, icon: './images/case_minicraft/item6.gif' }
      ]
    },
    gta6: {
      name: 'GTA VI',
      price: 999999999,
      pool: [
        { name: 'Фигурка Дурова (Джейсон)', rarity: 'legendary', price: 150000000000, chance: 0.05, icon: './images/case_gta6/item1.png' },
        { name: 'Фигурка Дурова (Люсия)', rarity: 'legendary', price: 35000000000, chance: 0.5, icon: './images/case_gta6/item2.png' },
        { name: 'Кофта Дурова (Вайс-Сити)', rarity: 'epic', price: 6000000000, chance: 4.5, icon: './images/case_gta6/item3.png' },
        { name: 'Кепка Дурова (GTA VI)', rarity: 'rare', price: 1800000000, chance: 20.0, icon: './images/case_gta6/item4.png' },
        { name: 'Очки Дурова (GTA VI)', rarity: 'common', price: 120000000, chance: 74.95, icon: './images/case_gta6/item5.png' }
      ]
    },
    dornado: {
      name: 'Dorndado Energy',
      price: 1666666666,
      pool: [
        { name: 'Dornado (Bubble)', rarity: 'legendary', price: 276555666555, chance: 0.2, icon: './images/case_dornado/item2.png' },
        { name: 'Dornado (Mango)', rarity: 'legendary', price: 32050355675, chance: 1.0, icon: './images/case_dornado/item3.png' },
        { name: 'Dornado (Green Apple)', rarity: 'epic', price: 2784350890, chance: 18.8, icon: './images/case_dornado/item5.png' },
        { name: 'Dornado (Skill)', rarity: 'rare', price: 2450899300, chance: 20.0, icon: './images/case_dornado/item4.png' },
        { name: 'Dornado (Storm)', rarity: 'common', price: 834561095, chance: 60.0, icon: './images/case_dornado/item1.png' }
      ]
    },
    autumn: {
      name: 'Осенний',
      price: 100,
      currency: 'leaves',
      pool: [
        { name: 'Плюшевый Пепе (Осень)', rarity: 'legendary', price: 8469741220, chance: 1.0, icon: './images/case_autumn/item1.png' },
        { name: 'Кристальный Шар (Осень)', rarity: 'epic', price: 2998476125, chance: 2.5, icon: './images/case_autumn/item2.png' },
        { name: 'Лепесток Сакуры (Осень)', rarity: 'rare', price: 491673055, chance: 10.0, icon: './images/case_autumn/item3.png' },
        { name: 'Подвесная Звезда (Осень)', rarity: 'rare', price: 185934105, chance: 20.0, icon: './images/case_autumn/item4.png' },
        { name: 'Настольный Календарь (Октябрь)', rarity: 'common', price: 27591195, chance: 66.5, icon: './images/case_autumn/item5.png' }
      ]
    },
    pumpkin: {
      name: 'Тыквеный Спас',
      price: 250,
      currency: 'leaves',
      pool: [
        { name: 'Собака В Капюшоне (Осень)', rarity: 'legendary', price: 22641344565, chance: 0.5, icon: './images/case_pumpkin/item5.png' },
        { name: 'Снуп Дог (Dr. Autumn)', rarity: 'legendary', price: 7945823135, chance: 1.75, icon: './images/case_pumpkin/item2.png' },
        { name: 'Героический Шлем (Осень)', rarity: 'epic', price: 2045197400, chance: 7.0, icon: './images/case_pumpkin/item4.png' },
        { name: 'Котел с Зельем (Осень)', rarity: 'rare', price: 791467250, chance: 20.0, icon: './images/case_pumpkin/item1.png' },
        { name: 'Леденец (Осень)', rarity: 'common', price: 120564325, chance: 70.75, icon: './images/case_pumpkin/item3.png' }
      ]
    },
    ton: {
      name: 'PON',
      price: 2,
      currency: 'ton',
      pool: [
        { name: 'Plush Pepe (X-Ray)', rarity: 'legendary', price: 1000206225, chance: 0.05, icon: './images/case_ton/item2.gif' },
        { name: 'Heart', rarity: 'common', price: 15, chance: 25.0, icon: './images/case_ton/item1.png' },
        { name: 'Plush Pepe (Hue Jester)', rarity: 'rare', price: 1337250, chance: 74.95, icon: './images/case_ton/item3.png' }
      ]
    },
    ton_whale: {
      name: 'PON Кит',
      price: 10,
      currency: 'ton',
      pool: [
        { name: 'Плюшевый Пепе (Щенок Мопса)', rarity: 'legendary', price: 10412223234, chance: 0.01, icon: './images/case_ton_whale/item3.gif' },
        { name: 'Фигурка Дурова (PON)', rarity: 'legendary', price: 3746634265, chance: 0.05, icon: './images/case_ton_whale/item4.gif' },
        { name: 'Надувной Круг (Несси)', rarity: 'epic', price: 793356832, chance: 0.6, icon: './images/case_ton_whale/item5.gif' },
        { name: 'Какашка (Туалетный Робот)', rarity: 'rare', price: 52228677, chance: 4.0, icon: './images/case_ton_whale/item1.gif' },
        { name: 'Школьный Рюкзак (Сейф)', rarity: 'common', price: 3124789, chance: 39.34, icon: './images/case_ton_whale/item2.gif' },
        { name: 'Плюшевый Медведь (Чертеж)', rarity: 'common', price: 1536235, chance: 56.0, icon: './images/case_ton_whale/item6.gif' }
      ]
    },
    superhero: {
      name: 'Супергерой',
      price: 500,
      currency: 'ton',
      pool: [
        { name: 'Фигурка Дурова (Омни-Мэн)', rarity: 'legendary', price: 250555555555, chance: 0.1, icon: './images/case_superhero/item1.gif' },
        { name: 'Фигурка Дурова (Патриот)', rarity: 'legendary', price: 57888888888, chance: 0.7, icon: './images/case_superhero/item5.png' },
        { name: 'Фигурка Дурова (Сумер-Мэн)', rarity: 'epic', price: 12333333333, chance: 5.2, icon: './images/case_superhero/item2.gif' },
        { name: 'Фигурка Дурова (Железный Человек)', rarity: 'rare', price: 4666666666, chance: 24.0, icon: './images/case_superhero/item3.png' },
        { name: 'Фигурка Дурова (Человек-Паук)', rarity: 'common', price: 1777777777, chance: 70.0, icon: './images/case_superhero/item4.png' }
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

  const dailyRewards = [
    { day: 1, type: 'stars', amount: 50000, label: '50,000 ⭐' },
    { day: 2, type: 'stars', amount: 100000, label: '100,000 ⭐' },
    { day: 3, type: 'stars', amount: 75000, label: '75,000 ⭐' },
    { day: 4, type: 'stars', amount: 200000, label: '200,000 ⭐' },
    { day: 5, type: 'wallpaper', wallpaperId: 'telegram', label: 'Фон Telegram 🖼️' },
    { day: 6, type: 'ton', amount: 500, label: '500 PON' },
    { day: 7, type: 'stars', amount: 500000, label: '500,000 ⭐' }
  ];

  const TON_PACKAGES = [
    { amount: 1, priceStars: 10000000, save: null, label: null },
    { amount: 10, priceStars: 95000000, save: '5%', label: null },
    { amount: 50, priceStars: 450000000, save: '10%', label: null },
    { amount: 100, priceStars: 800000000, save: '20%', label: null },
    { amount: 500, priceStars: 3500000000, save: '30%', label: 'ВЫГОДНО' },
  ];

  const AUTUMN_REWARDS_POOL = [
    { id: 'stars_1m', name: '1,000,000 ⭐', type: 'stars', amount: 1000000, icon: '⭐', label: 'Звёзды' },
    { id: 'stars_100m', name: '100,000,000 ⭐', type: 'stars', amount: 100000000, icon: '🌟', label: 'СУПЕР ДЖЕКПОТ' },
    { id: 'stars_10m', name: '10,000,000 ⭐', type: 'stars', amount: 10000000, icon: '⭐', label: 'Звёзды' },
    { id: 'legendary', name: 'Легендарка', type: 'item', amount: 1, icon: '👑', label: 'Легендарный предмет' },
    { id: 'stars_50m', name: '50,000,000 ⭐', type: 'stars', amount: 50000000, icon: '🔥', label: 'Супер приз' },
    { id: 'ton_10', name: '10 PON', type: 'ton', amount: 10, icon: '💎', label: 'PON кошелек' },
    { id: 'ton_30', name: '30 PON', type: 'ton', amount: 30, icon: '💎', label: 'МЕГА PON' },
    { id: 'stars_100k', name: '100,000 ⭐', type: 'stars', amount: 100000, icon: '⭐', label: 'Звёзды' },
    { id: 'leaf_25', name: '25 🍂', type: 'leaf', amount: 25, icon: '🍂', label: 'Листики' },
    { id: 'leaf_50', name: '50 🍂', type: 'leaf', amount: 50, icon: '🍂', label: 'Листики' },
    { id: 'leaf_100', name: '100 🍂', type: 'leaf', amount: 100, icon: '🍁', label: 'Много листиков' },
    { id: 'leaf_250', name: '250 🍂', type: 'leaf', amount: 250, icon: '🍁', label: 'МЕГА Листики' },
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
    CASE_OPEN_COOLDOWN_MS: 4500,      // не чаще одного открытия (до 5 кейсов) в ~4.5 c — длительность анимации
    MAX_CASES_PER_OPEN: 5,
    AUTUMN_COOLDOWN_MS: 2 * 60 * 60 * 1000, // осенние карты: раз в 2 часа
    PLAYTIME_CLAIM_MS: 120 * 1000,          // +10 листиков за 2 минуты игры
    PLAYTIME_REWARD_LEAVES: 10,
    REFERRAL_WELCOME_LEAVES: 50,
    REFERRAL_BASE_REWARD: 100,
    REFERRAL_STEP_REWARD: 50,
    NAME_MAX_LENGTH: 32,
    MAX_TRADE_ITEMS: 20,
    MAX_INVENTORY: 2000,                    // больше предметов держать нельзя — продавайте
    UPGRADE_MIN_CHANCE: 1,
    UPGRADE_MAX_CHANCE: 70,
    NFT_STAR_DIVISOR: 10000000
  };

  return { casesData, WALLPAPERS, dailyRewards, TON_PACKAGES, AUTUMN_REWARDS_POOL, RAINBOW_COLORS, TON_BANK_TOTAL, LIMITS };
});
