import type { MenuItem } from '../types/menu';

export const defaultMenuItems: MenuItem[] = [
  {
    "id": "americano",
    "english": "Americano",
    "arabic": "أمريكانو",
    "price": 10,
    "category": "signature-coffee",
    "options": [
      "Hot",
      "Iced"
    ],
    "description_en": "Classic espresso with water, served hot or iced.",
    "description_ar": "قهوة كلاسيكية بالإسبريسو مع الماء، تُقدم ساخنة أو مثلجة.",
    "image": "/images/menu/americano.webp",
    "popular": false,
    "recommended": true,
    "available": true,
    "order": 0
  },
  {
    "id": "flat-white",
    "english": "Flat White",
    "arabic": "فلات وايت",
    "price": 20,
    "category": "signature-coffee",
    "options": [
      "Hot"
    ],
    "description_en": "Smooth espresso with velvety steamed milk.",
    "description_ar": "إسبريسو ناعم مع حليب مبخر بقوام مخملي.",
    "image": "/images/menu/flat-white.webp",
    "popular": false,
    "recommended": true,
    "available": true,
    "order": 1
  },
  {
    "id": "spanish-latte",
    "english": "Spanish Latte",
    "arabic": "سبانيش لاتيه",
    "price": 20,
    "category": "signature-coffee",
    "options": [
      "Hot",
      "Iced"
    ],
    "description_en": "Creamy latte with a sweet Spanish-style finish.",
    "description_ar": "لاتيه كريمي بلمسة حلوة على الطريقة الإسبانية.",
    "image": "/images/menu/spanish-latte.webp",
    "popular": true,
    "recommended": true,
    "available": true,
    "order": 2
  },
  {
    "id": "cortado",
    "english": "Cortado",
    "arabic": "كورتادو",
    "price": 13,
    "category": "signature-coffee",
    "options": [
      "Hot"
    ],
    "description_en": "Balanced espresso with a small amount of warm milk.",
    "description_ar": "إسبريسو متوازن مع كمية خفيفة من الحليب الدافئ.",
    "image": "/images/menu/cortado.webp",
    "popular": false,
    "recommended": false,
    "available": true,
    "order": 3
  },
  {
    "id": "v60",
    "english": "V60",
    "arabic": "قهوة مقطرة V60",
    "price": 22,
    "category": "signature-coffee",
    "options": [
      "Hot",
      "Iced"
    ],
    "description_en": "Freshly brewed specialty filtered coffee.",
    "description_ar": "قهوة مختصة مقطرة تُحضّر طازجة.",
    "image": "/images/menu/v60.webp",
    "popular": true,
    "recommended": true,
    "available": true,
    "order": 4
  },
  {
    "id": "latte",
    "english": "Latte",
    "arabic": "لاتيه",
    "price": 16,
    "category": "signature-coffee",
    "options": [
      "Hot",
      "Iced"
    ],
    "description_en": "Espresso with steamed milk and a smooth finish.",
    "description_ar": "إسبريسو مع حليب مبخر وقوام ناعم.",
    "image": "/images/menu/latte.webp",
    "popular": false,
    "recommended": false,
    "available": true,
    "order": 5
  },
  {
    "id": "cappuccino",
    "english": "Cappuccino",
    "arabic": "كابتشينو",
    "price": 16,
    "category": "signature-coffee",
    "options": [
      "Hot"
    ],
    "description_en": "Espresso with steamed milk and rich foam.",
    "description_ar": "إسبريسو مع حليب مبخر ورغوة غنية.",
    "image": "/images/menu/cappuccino.webp",
    "popular": false,
    "recommended": false,
    "available": true,
    "order": 6
  },
  {
    "id": "mocha",
    "english": "Mocha",
    "arabic": "موكا",
    "price": 20,
    "category": "signature-coffee",
    "options": [
      "Hot",
      "Iced"
    ],
    "description_en": "Espresso with chocolate and milk.",
    "description_ar": "إسبريسو مع الشوكولاتة والحليب.",
    "popular": false,
    "recommended": false,
    "available": true,
    "order": 7,
    "image": "/images/menu/mocha.webp"
  },
  {
    "id": "matcha",
    "english": "Matcha",
    "arabic": "ماتشا",
    "price": 25,
    "category": "matcha",
    "options": [
      "Hot",
      "Iced"
    ],
    "flavors": [
      "Classic",
      "Vanilla"
    ],
    "description_en": "Premium matcha served classic or vanilla.",
    "description_ar": "ماتشا فاخرة تُقدم كلاسيك أو فانيلا.",
    "image": "/images/menu/matcha.webp",
    "popular": true,
    "recommended": true,
    "available": true,
    "order": 8
  },
  {
    "id": "hot-chocolate",
    "english": "Hot Chocolate",
    "arabic": "شوكولاتة ساخنة",
    "price": 25,
    "category": "cold-drinks",
    "options": [
      "Hot",
      "Iced"
    ],
    "description_en": "Rich chocolate drink served hot or iced.",
    "description_ar": "مشروب شوكولاتة غني يُقدم ساخن أو مثلج.",
    "popular": false,
    "recommended": false,
    "available": true,
    "order": 9,
    "image": "/images/menu/hot-chocolate.webp"
  },
  {
    "id": "iced-karkade",
    "english": "Iced Karkade",
    "arabic": "كركديه بارد",
    "price": 20,
    "category": "cold-drinks",
    "options": [
      "Iced"
    ],
    "description_en": "Refreshing iced hibiscus drink.",
    "description_ar": "مشروب كركديه بارد ومنعش.",
    "image": "/images/menu/ice-karkade.webp",
    "popular": false,
    "recommended": true,
    "available": true,
    "order": 10
  },
  {
    "id": "red-tea",
    "english": "Red Tea",
    "arabic": "شاي أحمر",
    "price": 5,
    "category": "tea",
    "options": [
      "Hot"
    ],
    "description_en": "Classic red tea.",
    "description_ar": "شاي أحمر كلاسيكي.",
    "image": "/images/menu/red-tea.webp",
    "popular": false,
    "recommended": false,
    "available": true,
    "order": 11
  },
  {
    "id": "ice-tea",
    "english": "Ice Tea",
    "arabic": "شاي مثلج",
    "price": 20,
    "category": "tea",
    "options": [
      "Iced"
    ],
    "flavors": [
      "Strawberry",
      "Peach",
      "Passion Fruit"
    ],
    "description_en": "Refreshing iced tea with fruity flavors.",
    "description_ar": "شاي مثلج منعش بنكهات الفراولة والخوخ والباشن فروت.",
    "image": "/images/menu/ice-tea.webp",
    "popular": false,
    "recommended": true,
    "available": true,
    "order": 12
  },
  {
    "id": "mojito",
    "english": "Mojito",
    "arabic": "موهيتو",
    "price": 20,
    "category": "mojito",
    "options": [
      "Iced"
    ],
    "flavors": [
      "Strawberry",
      "Peach",
      "Passion Fruit"
    ],
    "description_en": "Refreshing sparkling mojito with fruity flavors.",
    "description_ar": "موهيتو منعش بنكهات الفراولة والخوخ والباشن فروت.",
    "image": "/images/menu/mojito.webp",
    "popular": true,
    "recommended": true,
    "available": true,
    "order": 13
  },
  {
    "id": "espresso-single",
    "english": "Espresso - Single Shot",
    "arabic": "إسبريسو - شوت واحد",
    "price": 5,
    "category": "espresso",
    "options": [
      "Hot"
    ],
    "description_en": "Single shot of espresso.",
    "description_ar": "شوت واحد من الإسبريسو.",
    "image": "/images/menu/espresso.webp",
    "popular": false,
    "recommended": false,
    "available": true,
    "order": 14
  },
  {
    "id": "espresso-double",
    "english": "Espresso - Double Shot",
    "arabic": "إسبريسو - شوت مزدوج",
    "price": 10,
    "category": "espresso",
    "options": [
      "Hot"
    ],
    "description_en": "Double shot of espresso.",
    "description_ar": "شوت مزدوج من الإسبريسو.",
    "image": "/images/menu/espresso.webp",
    "popular": false,
    "recommended": false,
    "available": true,
    "order": 15
  }
];
