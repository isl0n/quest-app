  // TODO: добавить зависимость api:build от prisma-generate

  import bcrypt from 'bcrypt';

  import { PrismaPg } from '@prisma/adapter-pg';

  import {
    PrismaClient,
    Role,
  } from '../../libs/api/data-access-prisma/src/lib/prisma-client';

  type SeedAnswer = {
    text: string;
    isCorrect: boolean;
  };

  type SeedQuestion = {
    text: string;
    answers: SeedAnswer[];
  };

  type SeedQuest = {
    title: string;
    description: string;
    isDraft: boolean;
    questions: SeedQuestion[];
  };

  function getRequiredEnv(name: string): string {
    const value = process.env[name];

    if (!value) {
      throw new Error(`Environment variable ${name} is required.`);
    }

    return value;
  }

  const demoQuests: SeedQuest[] = [
    {
  title: "Русский алфавит",
  description: "Простой квест на внимательность.",
  isDraft: false,
  questions: [
    {
      text: "Сколько букв в русском алфавите?",
      answers: [
          { text: "33", isCorrect: true },
          { text: "32", isCorrect: false },
          { text: "34", isCorrect: false }
      ],
    },
    {
      text: "Какие буквы относятся к гласным? (несколько вариантов)",
      answers: [
          { text: "А", isCorrect: true },
          { text: "О", isCorrect: true },
          { text: "Б", isCorrect: false },
          { text: "Я", isCorrect: true }
      ],
    }
  ],
},
{
  title: "Основы TypeScript",
  description: "Пара вопросов по TS.",
  isDraft: false,
  questions: [
    {
      text: "Что возвращает Array.map()?",
      answers: [
          { text: "Новый массив", isCorrect: true },
          { text: "Объект", isCorrect: false },
          { text: "Строку", isCorrect: false }
      ],
    },
    {
      text: "Чем unknown отличается от any?",
      answers: [
          { text: "Требует проверок/сужения типов перед использованием", isCorrect: true },
          { text: "Ничем, это синоним", isCorrect: false }
      ],
    }
  ],
},
{
  title: "PostgreSQL basics",
  description: "База про SQL.",
  isDraft: false,
  questions: [
    {
      text: "Какая команда выбирает данные?",
      answers: [
          { text: "SELECT", isCorrect: true },
          { text: "INSERT", isCorrect: false },
          { text: "UPDATE", isCorrect: false }
      ],
    }
  ],
},
{
  title: "Черновик: Публикация квеста",
  description: "Демо-черновик. Доступен к прохождению только ADMIN и не сохраняет результат.",
  isDraft: true,
  questions: [
    {
      text: "Кто может проходить черновики?",
      answers: [
          { text: "Только ADMIN", isCorrect: true },
          { text: "Любой пользователь", isCorrect: false }
      ],
    }
  ],
}
  ];

  const schoolQuests: SeedQuest[] = [
    {
  title: "Математика",
  description: "Школьная программа по математике: 20 вопросов с одиночным и множественным выбором.",
  isDraft: false,
  questions: [
    {
      text: "Сколько будет 7 × 8?",
      answers: [
          { text: "56", isCorrect: true },
          { text: "54", isCorrect: false },
          { text: "64", isCorrect: false },
          { text: "48", isCorrect: false }
      ],
    },
    {
      text: "Решите уравнение: 2x + 6 = 14.",
      answers: [
          { text: "x = 4", isCorrect: true },
          { text: "x = 3", isCorrect: false },
          { text: "x = 5", isCorrect: false },
          { text: "x = 6", isCorrect: false }
      ],
    },
    {
      text: "Какие дроби равны 1/2?",
      answers: [
          { text: "2/4", isCorrect: true },
          { text: "3/6", isCorrect: true },
          { text: "4/6", isCorrect: false },
          { text: "5/10", isCorrect: true }
      ],
    },
    {
      text: "Чему равна площадь квадрата со стороной 5 см?",
      answers: [
          { text: "25 см²", isCorrect: true },
          { text: "20 см²", isCorrect: false },
          { text: "10 см²", isCorrect: false },
          { text: "15 см²", isCorrect: false }
      ],
    },
    {
      text: "Какие числа являются простыми?",
      answers: [
          { text: "11", isCorrect: true },
          { text: "15", isCorrect: false },
          { text: "17", isCorrect: true },
          { text: "21", isCorrect: false }
      ],
    },
    {
      text: "Чему равно выражение 3² + 4²?",
      answers: [
          { text: "25", isCorrect: true },
          { text: "12", isCorrect: false },
          { text: "49", isCorrect: false },
          { text: "7", isCorrect: false }
      ],
    },
    {
      text: "Чему равен периметр прямоугольника со сторонами 3 см и 6 см?",
      answers: [
          { text: "18 см", isCorrect: true },
          { text: "9 см", isCorrect: false },
          { text: "12 см", isCorrect: false },
          { text: "24 см", isCorrect: false }
      ],
    },
    {
      text: "Какие числа являются чётными?",
      answers: [
          { text: "12", isCorrect: true },
          { text: "19", isCorrect: false },
          { text: "24", isCorrect: true },
          { text: "31", isCorrect: false }
      ],
    },
    {
      text: "Сколько процентов составляет число 0,75?",
      answers: [
          { text: "75%", isCorrect: true },
          { text: "7,5%", isCorrect: false },
          { text: "175%", isCorrect: false },
          { text: "0,75%", isCorrect: false }
      ],
    },
    {
      text: "Чему равна сумма углов треугольника?",
      answers: [
          { text: "180°", isCorrect: true },
          { text: "90°", isCorrect: false },
          { text: "270°", isCorrect: false },
          { text: "360°", isCorrect: false }
      ],
    },
    {
      text: "Какие числа являются решениями уравнения x² = 9?",
      answers: [
          { text: "3", isCorrect: true },
          { text: "-3", isCorrect: true },
          { text: "9", isCorrect: false },
          { text: "0", isCorrect: false }
      ],
    },
    {
      text: "Какие выражения равны 24?",
      answers: [
          { text: "6 × 4", isCorrect: true },
          { text: "30 − 6", isCorrect: true },
          { text: "48 ÷ 2", isCorrect: true },
          { text: "12 + 11", isCorrect: false }
      ],
    },
    {
      text: "Найдите медиану чисел 2, 5, 7.",
      answers: [
          { text: "5", isCorrect: true },
          { text: "2", isCorrect: false },
          { text: "7", isCorrect: false },
          { text: "14", isCorrect: false }
      ],
    },
    {
      text: "Сократите дробь 18/24.",
      answers: [
          { text: "3/4", isCorrect: true },
          { text: "2/3", isCorrect: false },
          { text: "9/12", isCorrect: false },
          { text: "6/8", isCorrect: false }
      ],
    },
    {
      text: "Какие числа кратны 9?",
      answers: [
          { text: "18", isCorrect: true },
          { text: "27", isCorrect: true },
          { text: "35", isCorrect: false },
          { text: "45", isCorrect: true }
      ],
    },
    {
      text: "Автомобиль ехал 2 часа со скоростью 60 км/ч. Какой путь он прошёл?",
      answers: [
          { text: "120 км", isCorrect: true },
          { text: "30 км", isCorrect: false },
          { text: "62 км", isCorrect: false },
          { text: "180 км", isCorrect: false }
      ],
    },
    {
      text: "Найдите значение функции y = 2x + 1 при x = 3.",
      answers: [
          { text: "7", isCorrect: true },
          { text: "5", isCorrect: false },
          { text: "6", isCorrect: false },
          { text: "8", isCorrect: false }
      ],
    },
    {
      text: "Какие фигуры являются многоугольниками?",
      answers: [
          { text: "Треугольник", isCorrect: true },
          { text: "Квадрат", isCorrect: true },
          { text: "Круг", isCorrect: false },
          { text: "Пятиугольник", isCorrect: true }
      ],
    },
    {
      text: "Решите уравнение: 5(x − 1) = 20.",
      answers: [
          { text: "x = 5", isCorrect: true },
          { text: "x = 4", isCorrect: false },
          { text: "x = 6", isCorrect: false },
          { text: "x = 25", isCorrect: false }
      ],
    },
    {
      text: "Какие утверждения о прямоугольнике верны?",
      answers: [
          { text: "Противоположные стороны равны", isCorrect: true },
          { text: "Все углы прямые", isCorrect: true },
          { text: "Диагонали равны", isCorrect: true },
          { text: "Все стороны обязательно равны", isCorrect: false }
      ],
    }
  ],
},
{
  title: "Физика",
  description: "Школьная программа по физике: 20 вопросов с одиночным и множественным выбором.",
  isDraft: false,
  questions: [
    {
      text: "В каких единицах измеряется сила?",
      answers: [
          { text: "Ньютон", isCorrect: true },
          { text: "Паскаль", isCorrect: false },
          { text: "Джоуль", isCorrect: false },
          { text: "Ватт", isCorrect: false }
      ],
    },
    {
      text: "По какой формуле вычисляют скорость?",
      answers: [
          { text: "v = s / t", isCorrect: true },
          { text: "v = m / t", isCorrect: false },
          { text: "v = F / S", isCorrect: false },
          { text: "v = p · t", isCorrect: false }
      ],
    },
    {
      text: "Какие источники энергии относятся к возобновляемым?",
      answers: [
          { text: "Солнечная энергия", isCorrect: true },
          { text: "Энергия ветра", isCorrect: true },
          { text: "Уголь", isCorrect: false },
          { text: "Энергия воды", isCorrect: true }
      ],
    },
    {
      text: "Когда тело находится в покое?",
      answers: [
          { text: "Когда его скорость равна нулю", isCorrect: true },
          { text: "Когда на него действует сила тяжести", isCorrect: false },
          { text: "Когда его масса равна нулю", isCorrect: false },
          { text: "Когда оно нагрето", isCorrect: false }
      ],
    },
    {
      text: "Какие материалы хорошо проводят электрический ток?",
      answers: [
          { text: "Медь", isCorrect: true },
          { text: "Алюминий", isCorrect: true },
          { text: "Пластик", isCorrect: false },
          { text: "Железо", isCorrect: true }
      ],
    },
    {
      text: "При какой температуре кипит вода при нормальном атмосферном давлении?",
      answers: [
          { text: "100 °C", isCorrect: true },
          { text: "0 °C", isCorrect: false },
          { text: "50 °C", isCorrect: false },
          { text: "212 °C", isCorrect: false }
      ],
    },
    {
      text: "Что относится к механической энергии?",
      answers: [
          { text: "Энергия движущегося велосипеда", isCorrect: true },
          { text: "Энергия сжатой пружины", isCorrect: true },
          { text: "Энергия поднятого камня", isCorrect: true },
          { text: "Теплота горячего чая", isCorrect: false }
      ],
    },
    {
      text: "Какую линзу используют в увеличительном стекле?",
      answers: [
          { text: "Собирающую", isCorrect: true },
          { text: "Рассеивающую", isCorrect: false },
          { text: "Плоское зеркало", isCorrect: false },
          { text: "Призму", isCorrect: false }
      ],
    },
    {
      text: "Какова приблизительная скорость света в вакууме?",
      answers: [
          { text: "300 000 км/с", isCorrect: true },
          { text: "3 000 км/с", isCorrect: false },
          { text: "30 000 км/с", isCorrect: false },
          { text: "150 000 км/с", isCorrect: false }
      ],
    },
    {
      text: "В каких единицах измеряется сила тока?",
      answers: [
          { text: "Ампер", isCorrect: true },
          { text: "Вольт", isCorrect: false },
          { text: "Ом", isCorrect: false },
          { text: "Кулон", isCorrect: false }
      ],
    },
    {
      text: "Какие агрегатные состояния вещества существуют?",
      answers: [
          { text: "Твёрдое", isCorrect: true },
          { text: "Жидкое", isCorrect: true },
          { text: "Газообразное", isCorrect: true },
          { text: "Скоростное", isCorrect: false }
      ],
    },
    {
      text: "Что происходит с движением частиц при нагревании тела?",
      answers: [
          { text: "Частицы движутся быстрее", isCorrect: true },
          { text: "Частицы останавливаются", isCorrect: false },
          { text: "Частицы исчезают", isCorrect: false },
          { text: "Масса частиц уменьшается", isCorrect: false }
      ],
    },
    {
      text: "Какие волны относятся к электромагнитным?",
      answers: [
          { text: "Свет", isCorrect: true },
          { text: "Радиоволны", isCorrect: true },
          { text: "Ультрафиолетовое излучение", isCorrect: true },
          { text: "Звук", isCorrect: false }
      ],
    },
    {
      text: "По какой формуле вычисляют плотность вещества?",
      answers: [
          { text: "ρ = m / V", isCorrect: true },
          { text: "ρ = F / S", isCorrect: false },
          { text: "ρ = A / t", isCorrect: false },
          { text: "ρ = U / I", isCorrect: false }
      ],
    },
    {
      text: "Какая сила действует на тело при свободном падении без учёта сопротивления воздуха?",
      answers: [
          { text: "Сила тяжести", isCorrect: true },
          { text: "Сила трения", isCorrect: false },
          { text: "Сила упругости", isCorrect: false },
          { text: "Архимедова сила", isCorrect: false }
      ],
    },
    {
      text: "Какие материалы притягиваются магнитом?",
      answers: [
          { text: "Железо", isCorrect: true },
          { text: "Никель", isCorrect: true },
          { text: "Пластик", isCorrect: false },
          { text: "Сталь", isCorrect: true }
      ],
    },
    {
      text: "Как называется переход вещества из газа в жидкость?",
      answers: [
          { text: "Конденсация", isCorrect: true },
          { text: "Испарение", isCorrect: false },
          { text: "Плавление", isCorrect: false },
          { text: "Сублимация", isCorrect: false }
      ],
    },
    {
      text: "Какие действия могут увеличить давление газа в закрытом сосуде?",
      answers: [
          { text: "Нагревание газа", isCorrect: true },
          { text: "Уменьшение объёма сосуда", isCorrect: true },
          { text: "Охлаждение газа", isCorrect: false },
          { text: "Увеличение объёма сосуда", isCorrect: false }
      ],
    },
    {
      text: "Какие единицы используют для измерения энергии или работы?",
      answers: [
          { text: "Джоуль", isCorrect: true },
          { text: "Килоджоуль", isCorrect: true },
          { text: "Метр", isCorrect: false },
          { text: "Секунда", isCorrect: false }
      ],
    },
    {
      text: "Какие устройства могут быть источниками электрического тока?",
      answers: [
          { text: "Батарейка", isCorrect: true },
          { text: "Генератор", isCorrect: true },
          { text: "Солнечная панель", isCorrect: true },
          { text: "Деревянная линейка", isCorrect: false }
      ],
    }
  ],
},
{
  title: "Информатика",
  description: "Школьная программа по информатике: 20 вопросов с одиночным и множественным выбором.",
  isDraft: false,
  questions: [
    {
      text: "Как называется наименьшая единица измерения информации?",
      answers: [
          { text: "Бит", isCorrect: true },
          { text: "Байт", isCorrect: false },
          { text: "Килобайт", isCorrect: false },
          { text: "Символ", isCorrect: false }
      ],
    },
    {
      text: "Какие устройства относятся к устройствам ввода?",
      answers: [
          { text: "Клавиатура", isCorrect: true },
          { text: "Мышь", isCorrect: true },
          { text: "Монитор", isCorrect: false },
          { text: "Сканер", isCorrect: true }
      ],
    },
    {
      text: "Как записывается число 5 в двоичной системе счисления?",
      answers: [
          { text: "101", isCorrect: true },
          { text: "110", isCorrect: false },
          { text: "111", isCorrect: false },
          { text: "100", isCorrect: false }
      ],
    },
    {
      text: "Какое расширение обычно имеет простой текстовый файл?",
      answers: [
          { text: ".txt", isCorrect: true },
          { text: ".jpg", isCorrect: false },
          { text: ".mp3", isCorrect: false },
          { text: ".exe", isCorrect: false }
      ],
    },
    {
      text: "Какие из перечисленного являются языками программирования?",
      answers: [
          { text: "Python", isCorrect: true },
          { text: "JavaScript", isCorrect: true },
          { text: "HTML", isCorrect: false },
          { text: "CSS", isCorrect: false }
      ],
    },
    {
      text: "Что обычно используют для хранения таблиц и поиска записей?",
      answers: [
          { text: "Базу данных", isCorrect: true },
          { text: "Графический редактор", isCorrect: false },
          { text: "Клавиатуру", isCorrect: false },
          { text: "Монитор", isCorrect: false }
      ],
    },
    {
      text: "Какие действия повышают безопасность пароля?",
      answers: [
          { text: "Использовать длинный пароль", isCorrect: true },
          { text: "Включить двухфакторную аутентификацию", isCorrect: true },
          { text: "Использовать один и тот же пароль везде", isCorrect: false },
          { text: "Комбинировать буквы, цифры и символы", isCorrect: true }
      ],
    },
    {
      text: "Какое устройство выполняет вычисления и управляет работой компьютера?",
      answers: [
          { text: "Процессор", isCorrect: true },
          { text: "Монитор", isCorrect: false },
          { text: "Колонки", isCorrect: false },
          { text: "Принтер", isCorrect: false }
      ],
    },
    {
      text: "Какие из перечисленного являются операционными системами?",
      answers: [
          { text: "Windows", isCorrect: true },
          { text: "Linux", isCorrect: true },
          { text: "Word", isCorrect: false },
          { text: "Android", isCorrect: true }
      ],
    },
    {
      text: "Сколько байт примерно содержит 1 килобайт в школьных задачах по информатике?",
      answers: [
          { text: "1024", isCorrect: true },
          { text: "100", isCorrect: false },
          { text: "256", isCorrect: false },
          { text: "2048", isCorrect: false }
      ],
    },
    {
      text: "Какие устройства относятся к долговременному хранению данных?",
      answers: [
          { text: "SSD", isCorrect: true },
          { text: "HDD", isCorrect: true },
          { text: "USB-флешка", isCorrect: true },
          { text: "Монитор", isCorrect: false }
      ],
    },
    {
      text: "Как называется глобальная компьютерная сеть?",
      answers: [
          { text: "Интернет", isCorrect: true },
          { text: "Локальная сеть", isCorrect: false },
          { text: "Проектор", isCorrect: false },
          { text: "Сканер", isCorrect: false }
      ],
    },
    {
      text: "Что можно считать алгоритмом?",
      answers: [
          { text: "Рецепт блюда", isCorrect: true },
          { text: "Инструкция по сборке", isCorrect: true },
          { text: "Пошаговый план решения задачи", isCorrect: true },
          { text: "Случайный набор слов", isCorrect: false }
      ],
    },
    {
      text: "Что такое URL?",
      answers: [
          { text: "Адрес веб-ресурса", isCorrect: true },
          { text: "Тип монитора", isCorrect: false },
          { text: "Язык программирования", isCorrect: false },
          { text: "Модель клавиатуры", isCorrect: false }
      ],
    },
    {
      text: "Какие программы относятся к браузерам?",
      answers: [
          { text: "Chrome", isCorrect: true },
          { text: "Firefox", isCorrect: true },
          { text: "Excel", isCorrect: false },
          { text: "Edge", isCorrect: true }
      ],
    },
    {
      text: "Какие действия безопасны при работе с электронной почтой?",
      answers: [
          { text: "Проверять адрес отправителя", isCorrect: true },
          { text: "Открывать вложения только от доверенных источников", isCorrect: true },
          { text: "Передавать пароль в письме", isCorrect: false },
          { text: "Использовать антивирус", isCorrect: true }
      ],
    },
    {
      text: "С какого символа обычно начинается формула в электронной таблице?",
      answers: [
          { text: "=", isCorrect: true },
          { text: "+", isCorrect: false },
          { text: "#", isCorrect: false },
          { text: "&", isCorrect: false }
      ],
    },
    {
      text: "Какие системы счисления часто используют в информатике?",
      answers: [
          { text: "Двоичная", isCorrect: true },
          { text: "Десятичная", isCorrect: true },
          { text: "Шестнадцатеричная", isCorrect: true },
          { text: "Музыкальная", isCorrect: false }
      ],
    },
    {
      text: "Что делает сочетание клавиш Ctrl+C в большинстве программ?",
      answers: [
          { text: "Копирует выделенный объект", isCorrect: true },
          { text: "Вставляет объект", isCorrect: false },
          { text: "Удаляет объект", isCorrect: false },
          { text: "Сохраняет файл", isCorrect: false }
      ],
    },
    {
      text: "Какие утверждения об облачном хранилище верны?",
      answers: [
          { text: "К файлам можно получить доступ через интернет", isCorrect: true },
          { text: "Можно делиться доступом к файлам", isCorrect: true },
          { text: "Оно всегда работает только без сети", isCorrect: false },
          { text: "Может использоваться для резервных копий", isCorrect: true }
      ],
    }
  ],
},
{
  title: "Русский язык",
  description: "Школьная программа по русскому языку: 20 вопросов с одиночным и множественным выбором.",
  isDraft: false,
  questions: [
    {
      text: "Какие слова являются существительными?",
      answers: [
          { text: "Книга", isCorrect: true },
          { text: "Бег", isCorrect: true },
          { text: "Красивый", isCorrect: false },
          { text: "Окно", isCorrect: true }
      ],
    },
    {
      text: "На какой слог падает ударение в слове «молоко»?",
      answers: [
          { text: "На последний слог", isCorrect: true },
          { text: "На первый слог", isCorrect: false },
          { text: "На второй слог", isCorrect: false }
      ],
    },
    {
      text: "Какие буквы являются гласными?",
      answers: [
          { text: "А", isCorrect: true },
          { text: "Е", isCorrect: true },
          { text: "М", isCorrect: false },
          { text: "О", isCorrect: true }
      ],
    },
    {
      text: "Сколько букв в слове «семья»?",
      answers: [
          { text: "5", isCorrect: true },
          { text: "4", isCorrect: false },
          { text: "6", isCorrect: false },
          { text: "7", isCorrect: false }
      ],
    },
    {
      text: "Какой знак ставится в конце вопросительного предложения?",
      answers: [
          { text: "?", isCorrect: true },
          { text: ".", isCorrect: false },
          { text: "!", isCorrect: false },
          { text: ":", isCorrect: false }
      ],
    },
    {
      text: "Какие слова являются глаголами?",
      answers: [
          { text: "Читать", isCorrect: true },
          { text: "Бежать", isCorrect: true },
          { text: "Зелёный", isCorrect: false },
          { text: "Думать", isCorrect: true }
      ],
    },
    {
      text: "Какой синоним подходит к слову «храбрый»?",
      answers: [
          { text: "Смелый", isCorrect: true },
          { text: "Тихий", isCorrect: false },
          { text: "Ленивый", isCorrect: false },
          { text: "Слабый", isCorrect: false }
      ],
    },
    {
      text: "Какие слова нужно писать с заглавной буквы?",
      answers: [
          { text: "Россия", isCorrect: true },
          { text: "понедельник", isCorrect: false },
          { text: "Волга", isCorrect: true },
          { text: "Мария", isCorrect: true }
      ],
    },
    {
      text: "Какая буква пишется в слове «подъезд» между приставкой и корнем?",
      answers: [
          { text: "Ъ", isCorrect: true },
          { text: "Ь", isCorrect: false },
          { text: "Ы", isCorrect: false },
          { text: "Й", isCorrect: false }
      ],
    },
    {
      text: "Какие пары слов являются антонимами?",
      answers: [
          { text: "Высокий — низкий", isCorrect: true },
          { text: "День — ночь", isCorrect: true },
          { text: "Тёплый — горячий", isCorrect: false },
          { text: "Смелый — храбрый", isCorrect: false }
      ],
    },
    {
      text: "Что составляет грамматическую основу предложения?",
      answers: [
          { text: "Подлежащее и сказуемое", isCorrect: true },
          { text: "Только второстепенные члены", isCorrect: false },
          { text: "Только обращения", isCorrect: false },
          { text: "Только однородные члены", isCorrect: false }
      ],
    },
    {
      text: "Сколько слогов в слове «карандаш»?",
      answers: [
          { text: "3", isCorrect: true },
          { text: "2", isCorrect: false },
          { text: "4", isCorrect: false },
          { text: "5", isCorrect: false }
      ],
    },
    {
      text: "В каких словах есть приставка?",
      answers: [
          { text: "Подписать", isCorrect: true },
          { text: "Лесной", isCorrect: false },
          { text: "Перелететь", isCorrect: true },
          { text: "Стол", isCorrect: false }
      ],
    },
    {
      text: "Какие слова являются личными местоимениями?",
      answers: [
          { text: "Я", isCorrect: true },
          { text: "Ты", isCorrect: true },
          { text: "Дом", isCorrect: false },
          { text: "Они", isCorrect: true }
      ],
    },
    {
      text: "Какие слова являются союзами?",
      answers: [
          { text: "И", isCorrect: true },
          { text: "А", isCorrect: true },
          { text: "Но", isCorrect: true },
          { text: "Быстро", isCorrect: false }
      ],
    },
    {
      text: "В каких словах есть мягкий знак?",
      answers: [
          { text: "Ночь", isCorrect: true },
          { text: "Конь", isCorrect: true },
          { text: "Семья", isCorrect: true },
          { text: "Мел", isCorrect: false }
      ],
    },
    {
      text: "Какая часть речи отвечает на вопрос «какой?»",
      answers: [
          { text: "Имя прилагательное", isCorrect: true },
          { text: "Глагол", isCorrect: false },
          { text: "Наречие", isCorrect: false },
          { text: "Имя существительное", isCorrect: false }
      ],
    },
    {
      text: "Какие слова пишутся с сочетаниями «жи» и «ши» через букву И?",
      answers: [
          { text: "Жираф", isCorrect: true },
          { text: "Шина", isCorrect: true },
          { text: "Жизнь", isCorrect: true },
          { text: "Шырокий", isCorrect: false }
      ],
    },
    {
      text: "Какие слова являются наречиями?",
      answers: [
          { text: "Быстро", isCorrect: true },
          { text: "Громко", isCorrect: true },
          { text: "Красивый", isCorrect: false },
          { text: "Вчера", isCorrect: true }
      ],
    },
    {
      text: "Какие утверждения о предложении верны?",
      answers: [
          { text: "Предложение начинается с заглавной буквы", isCorrect: true },
          { text: "В конце предложения ставится знак препинания", isCorrect: true },
          { text: "Предложение может состоять из одного слова", isCorrect: true },
          { text: "В предложении всегда ровно три слова", isCorrect: false }
      ],
    }
  ],
}
  ];

  function validateSchoolQuest(quest: SeedQuest): void {
    if (quest.questions.length !== 20) {
      throw new Error(`Школьный тест "${quest.title}" должен содержать ровно 20 вопросов.`);
    }

    const hasMultiCorrectQuestion = quest.questions.some(
      (question) => question.answers.filter((answer) => answer.isCorrect).length > 1,
    );

    if (!hasMultiCorrectQuestion) {
      throw new Error(
        `Школьный тест "${quest.title}" должен содержать хотя бы один вопрос с несколькими правильными ответами.`,
      );
    }

    for (const question of quest.questions) {
      if (question.answers.length < 3 || question.answers.length > 5) {
        throw new Error(
          `Вопрос "${question.text}" в тесте "${quest.title}" должен содержать от 3 до 5 ответов.`,
        );
      }

      const correctAnswersCount = question.answers.filter((answer) => answer.isCorrect).length;

      if (correctAnswersCount === 0) {
        throw new Error(
          `Вопрос "${question.text}" в тесте "${quest.title}" должен содержать хотя бы один правильный ответ.`,
        );
      }
    }
  }

  async function createQuest(
    prisma: PrismaClient,
    authorId: string,
    quest: SeedQuest,
  ) {
    return prisma.quest.create({
      data: {
        title: quest.title,
        description: quest.description,
        authorId,
        isDraft: quest.isDraft,
        questions: {
          create: quest.questions.map((question, index) => ({
            order: index + 1,
            text: question.text,
            answers: {
              create: question.answers,
            },
          })),
        },
      },
    });
  }

  async function main() {
    const adapter = new PrismaPg({
      connectionString: getRequiredEnv('DATABASE_URL'),
    });
    const prisma = new PrismaClient({ adapter });

    const adminPassword = 'admin123';
    const userPassword = 'user123';

    try {
      await prisma.$connect();

      for (const quest of schoolQuests) {
        validateSchoolQuest(quest);
      }

      const [adminHash, userHash] = await Promise.all([
        bcrypt.hash(adminPassword, 10),
        bcrypt.hash(userPassword, 10),
      ]);

      const admin = await prisma.user.create({
        data: {
          email: 'admin@quest.app',
          userName: 'admin',
          role: Role.ADMIN,
        },
      });

      await prisma.userCredentials.create({
        data: {
          userId: admin.id,
          passwordHash: adminHash,
        },
      });

      const user = await prisma.user.create({
        data: {
          email: 'user@quest.app',
          userName: 'user',
          role: Role.USER,
        },
      });

      await prisma.userCredentials.create({
        data: {
          userId: user.id,
          passwordHash: userHash,
        },
      });

      const createdQuests = new Map<string, { id: string }>();

      for (const quest of [...demoQuests, ...schoolQuests]) {
        const createdQuest = await createQuest(prisma, admin.id, quest);
        createdQuests.set(quest.title, { id: createdQuest.id });
      }

      await prisma.questResult.createMany({
        data: [
          {
            userId: user.id,
            questId: createdQuests.get('Русский алфавит')!.id,
            score: 2,
            completedAt: new Date(),
          },
          {
            userId: user.id,
            questId: createdQuests.get('Основы TypeScript')!.id,
            score: 2,
            completedAt: new Date(),
          },
          {
            userId: admin.id,
            questId: createdQuests.get('PostgreSQL basics')!.id,
            score: 1,
            completedAt: new Date(),
          },
          {
            userId: user.id,
            questId: createdQuests.get('Математика')!.id,
            score: 16,
            completedAt: new Date(),
          },
          {
            userId: user.id,
            questId: createdQuests.get('Информатика')!.id,
            score: 15,
            completedAt: new Date(),
          },
          {
            userId: admin.id,
            questId: createdQuests.get('Физика')!.id,
            score: 17,
            completedAt: new Date(),
          },
        ],
      });

      const schoolQuestionsCount = schoolQuests.reduce(
        (sum, quest) => sum + quest.questions.length,
        0,
      );

      console.log('✅ Seed completed on clean DB');
      console.log(`Создано тестов школьной программы: ${schoolQuests.length}`);
      console.log(`Создано вопросов школьной программы: ${schoolQuestionsCount}`);
      console.log(`ADMIN → admin@quest.app / ${adminPassword}`);
      console.log(`USER  → user@quest.app / ${userPassword}`);
    } catch (error) {
      console.error('❌ Seed failed:', error);
      process.exitCode = 1;
    } finally {
      await prisma.$disconnect();
    }
  }

  main();
