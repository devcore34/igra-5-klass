// Данные викторины для 5 класса.
// Вы можете редактировать темы, вопросы и ответы прямо здесь
// или через встроенный «Редактор» в самой игре.

window.DEFAULT_QUIZ_DATA = {
  title: "Викторина по математике • 5 класс",
  timerSeconds: 60,
  categories: [
    {
      id: "arithmetic",
      name: "Арифметика",
      color: "#3b82f6",
      questions: [
        {
          points: 100,
          question: "Вычислите: 47 + 38 − 15",
          answer: "70"
        },
        {
          points: 200,
          question: "Вычислите: 125 × 8",
          answer: "1000"
        },
        {
          points: 300,
          question: "Вычислите, соблюдая порядок действий: 48 + 12 × 5",
          answer: "108"
        },
        {
          points: 400,
          question: "Вычислите: (96 − 36) : 5 + 18",
          answer: "30"
        },
        {
          points: 500,
          question: "Вычислите: 14 × 7 − 72 : 9 + 15",
          answer: "105"
        }
      ]
    },
    {
      id: "fractions",
      name: "Дроби (+, −, ×)",
      color: "#f59e0b",
      questions: [
        {
          points: 100,
          question: "Сложите дроби: 3/11 + 5/11",
          answer: "8/11 (правильная дробь)"
        },
        {
          points: 200,
          question: "Вычтите дроби: 13/15 − 6/15",
          answer: "7/15 (правильная дробь)"
        },
        {
          points: 300,
          question: "Сложите дроби: 5/7 + 6/7",
          answer: "11/7 или 1 целая 4/7 (неправильная дробь)"
        },
        {
          points: 400,
          question: "Умножьте дроби: 2/3 × 4/5",
          answer: "8/15 (правильная дробь)"
        },
        {
          points: 500,
          question: "Умножьте дроби: 5/4 × 3/2",
          answer: "15/8 или 1 целая 7/8 (неправильная дробь)"
        }
      ]
    },
    {
      id: "triangles",
      name: "Виды треугольников",
      color: "#8b5cf6",
      questions: [
        {
          points: 100,
          question: "Посмотрите на рисунок. У этого треугольника все стороны равны. Как он называется?",
          answer: "Равносторонний",
          visual: { type: "triangle", variant: "equilateral" }
        },
        {
          points: 200,
          question: "Посмотрите на рисунок. У этого треугольника один угол равен 90°. Как он называется?",
          answer: "Прямоугольный",
          visual: { type: "triangle", variant: "right" }
        },
        {
          points: 300,
          question: "Посмотрите на рисунок. У этого треугольника две стороны равны. Как он называется?",
          answer: "Равнобедренный",
          visual: { type: "triangle", variant: "isosceles" }
        },
        {
          points: 400,
          question: "Посмотрите на рисунок. Все углы этого треугольника острые. Как он называется?",
          answer: "Остроугольный",
          visual: { type: "triangle", variant: "acute" }
        },
        {
          points: 500,
          question: "Посмотрите на рисунок. Один угол этого треугольника тупой (120°). Как он называется?",
          answer: "Тупоугольный",
          visual: { type: "triangle", variant: "obtuse" }
        }
      ]
    },
    {
      id: "unit-cube",
      name: "Единичный куб и объём",
      color: "#10b981",
      questions: [
        {
          points: 100,
          question: "Посмотрите на рисунок. Как называется куб, у которого длина каждого ребра равна 1 см?",
          answer: "Единичный куб",
          visual: { type: "cubes", mode: "single-labeled" }
        },
        {
          points: 200,
          question: "Чему равен объём этого единичного куба с ребром 1 см?",
          answer: "1 см³ (1 кубический сантиметр)",
          visual: { type: "cubes", mode: "single-volume" }
        },
        {
          points: 300,
          question: "Фигура сложена в один ряд из единичных кубов с ребром 1 см. Найдите её объём.",
          answer: "7 см³ (7 единичных кубов)",
          visual: { type: "cubes", cols: 7, rows: 1, layers: 1, showDims: false }
        },
        {
          points: 400,
          question: "Из единичных кубов с ребром 1 см выложили один слой (4 × 3). Найдите объём этой фигуры.",
          answer: "12 см³ (12 единичных кубов)",
          visual: { type: "cubes", cols: 4, rows: 3, layers: 1, showDims: true }
        },
        {
          points: 500,
          question: "Фигура состоит из 2 одинаковых слоёв единичных кубов с ребром 1 см. Найдите её объём.",
          answer: "18 см³ (2 слоя по 9 кубов)",
          visual: { type: "cubes", cols: 3, rows: 3, layers: 2, showDims: true }
        }
      ]
    },
    {
      id: "formulas",
      name: "Формулы: S и P",
      color: "#ec4899",
      questions: [
        {
          points: 100,
          question: "Назовите формулу периметра квадрата со стороной a.",
          answer: "P = 4 · a (или a + a + a + a)",
          visual: { type: "formula", variant: "square-p" }
        },
        {
          points: 200,
          question: "Назовите формулу площади квадрата со стороной a.",
          answer: "S = a · a (или S = a²)",
          visual: { type: "formula", variant: "square-s" }
        },
        {
          points: 300,
          question: "Назовите формулу периметра треугольника со сторонами a, b и c.",
          answer: "P = a + b + c",
          visual: { type: "formula", variant: "triangle-p" }
        },
        {
          points: 400,
          question: "Назовите формулу площади прямоугольного треугольника со сторонами a и b у прямого угла.",
          answer: "S = (a · b) : 2",
          visual: { type: "formula", variant: "right-triangle-s" }
        },
        {
          points: 500,
          question: "Назовите формулу площади треугольника, если известны основание a и высота h.",
          answer: "S = (a · h) : 2",
          visual: { type: "formula", variant: "triangle-ah-s" }
        }
      ]
    },
    {
      id: "volume-cube-cuboid",
      name: "Объём куба и кубоида",
      color: "#06b6d4",
      questions: [
        {
          points: 100,
          question: "Назовите формулу объёма куба с длиной ребра a.",
          answer: "V = a · a · a (или V = a³)",
          visual: { type: "solid", variant: "cube", aLabel: "a", bLabel: "a", cLabel: "a", showV: true }
        },
        {
          points: 200,
          question: "Назовите формулу объёма кубоида с длиной a, шириной b и высотой c.",
          answer: "V = a · b · c",
          visual: { type: "solid", variant: "cuboid", aLabel: "a", bLabel: "b", cLabel: "c", showV: true }
        },
        {
          points: 300,
          question: "Найдите объём куба, если длина его ребра равна 3 см.",
          answer: "27 см³ (3 · 3 · 3)",
          visual: { type: "solid", variant: "cube", aLabel: "3 см", bLabel: "3 см", cLabel: "3 см", showV: true }
        },
        {
          points: 400,
          question: "Найдите объём кубоида с длиной 5 см, шириной 3 см и высотой 2 см.",
          answer: "30 см³ (5 · 3 · 2)",
          visual: { type: "solid", variant: "cuboid", aLabel: "5 см", bLabel: "3 см", cLabel: "2 см", showV: true }
        },
        {
          points: 500,
          question: "Найдите объём кубоида с длиной 6 см, шириной 4 см и высотой 5 см.",
          answer: "120 см³ (6 · 4 · 5)",
          visual: { type: "solid", variant: "cuboid", aLabel: "6 см", bLabel: "4 см", cLabel: "5 см", showV: true }
        }
      ]
    }
  ]
};
