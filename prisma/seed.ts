import {
  PrismaClient,
  Locale,
  ProductImageKind,
  CustomCakeOptionGroup,
  CouponDiscountType,
} from "@prisma/client";
import {
  STUDIO_BORDERS,
  STUDIO_CANDLES,
  STUDIO_CREAM_COLORS,
  STUDIO_CREAMS,
  STUDIO_DIAMETERS,
  STUDIO_FILLINGS,
  STUDIO_FLOWERS,
  STUDIO_FRUITS,
  STUDIO_SHAPES,
  STUDIO_SPONGES,
  STUDIO_STYLES,
  STUDIO_TIERS,
  STUDIO_TOPPINGS,
} from "../src/lib/cake-studio-rules";
import { addDaysToYmd, getVietnamClock } from "../src/lib/timezone";

const prisma = new PrismaClient();

interface SeedCake {
  sku: string;
  slug: string;
  categorySlug: string;
  basePriceVnd: number;
  preparationHours: number;
  isFeatured: boolean;
  isSeasonal: boolean;
  isMultiTier: boolean;
  occasions: string[];
  flavors: string[];
  imageMain: string;
  imageAlt: string;
  vi: {
    name: string;
    shortDescription: string;
    description: string;
    spongeType: string;
    creamType: string;
    ingredients: string;
    allergens: string;
    storageInstructions: string;
    altMain: string;
    altSecond: string;
  };
  en: {
    name: string;
    shortDescription: string;
    description: string;
    spongeType: string;
    creamType: string;
    ingredients: string;
    allergens: string;
    storageInstructions: string;
    altMain: string;
    altSecond: string;
  };
  variants: Array<{
    sizeCm: number;
    servingsVi: string;
    servingsEn: string;
    flavorCode: string;
    flavorVi: string;
    flavorEn: string;
    priceVnd: number;
  }>;
}

const CATEGORIES = [
  {
    slug: "birthday-cakes",
    sortOrder: 1,
    imageUrl: "/images/cakes/strawberry-symphony.jpg",
    vi: {
      name: "Bánh sinh nhật",
      description:
        "Các mẫu bánh kem tươi ngon, trang trí tinh tế cho tiệc sinh nhật và kỷ niệm đáng nhớ.",
    },
    en: {
      name: "Birthday Cakes",
      description:
        "Freshly whipped cream cakes thoughtfully crafted for birthdays and joyful celebrations.",
    },
  },
  {
    slug: "fruit-cakes",
    sortOrder: 2,
    imageUrl: "/images/cakes/mango-sunshine.jpg",
    vi: {
      name: "Bánh trái cây",
      description:
        "Hương vị thanh mát từ dâu tây, xoài cát, việt quất, chanh vàng và đào chín mọng.",
    },
    en: {
      name: "Fruit Cakes",
      description:
        "Bright, refreshing cakes layered with ripe seasonal berries, mango, peach, and citrus.",
    },
  },
  {
    slug: "chocolate-cakes",
    sortOrder: 3,
    imageUrl: "/images/cakes/midnight-chocolate.jpg",
    vi: {
      name: "Bánh chocolate",
      description:
        "Đậm đà hương vị socola đen, cà phê espresso và anh đào đen cho người yêu vị ngọt trầm.",
    },
    en: {
      name: "Chocolate Cakes",
      description:
        "Rich dark chocolate, espresso-soaked tiramisu, and cherry Black Forest favorites.",
    },
  },
  {
    slug: "mini-cakes",
    sortOrder: 4,
    imageUrl: "/images/cakes/vanilla-pearl.jpg",
    vi: {
      name: "Bánh mini",
      description:
        "Kích thước gọn gàng, xinh xắn cho 2–4 người, tiệc trà chiều hoặc món quà ngọt bất ngờ.",
    },
    en: {
      name: "Mini Cakes",
      description:
        "Charming petite cakes ideal for 2–4 guests, afternoon tea, or sweet everyday gifting.",
    },
  },
  {
    slug: "premium-cakes",
    sortOrder: 5,
    imageUrl: "/images/cakes/celebration-royale.jpg",
    vi: {
      name: "Bánh cao cấp",
      description:
        "Bánh hạt dẻ cười Sicily, bánh hoa hồng vải và bánh tiệc nhiều tầng sang trọng.",
    },
    en: {
      name: "Premium Cakes",
      description:
        "Signature pistachio, rose lychee, and tiered celebration centerpieces for special events.",
    },
  },
];

const CAKES: SeedCake[] = [
  {
    sku: "MDC-001",
    slug: "strawberry-symphony",
    categorySlug: "birthday-cakes",
    basePriceVnd: 420000,
    preparationHours: 4,
    isFeatured: true,
    isSeasonal: true,
    isMultiTier: false,
    occasions: ["birthday", "anniversary", "gifting"],
    flavors: ["strawberry", "vanilla"],
    imageMain: "/images/cakes/strawberry-symphony.jpg",
    imageAlt: "/images/cakes/strawberry-symphony-alt.jpg",
    vi: {
      name: "Bánh kem dâu tây",
      shortDescription:
        "Bánh kem tươi dâu tây Đà Lạt chín mọng trên nền genoise vani Madagascar mềm ẩm và kem Chantilly đánh tay.",
      description:
        "Lấy cảm hứng từ dòng fraisier Pháp kết hợp độ nhẹ của bánh shortcake Nhật, Strawberry Symphony xếp xen kẽ ba tầng cốt genoise vani Madagascar, mứt dâu tây Đà Lạt nấu chậm ít đường và lớp kem Chantilly từ kem tươi Normandy. Hoàn thiện với dâu tây tươi cắt trong buổi sáng và bụi hạt dẻ cười rang.",
      spongeType: "Genoise Vani Madagascar",
      creamType: "Kem tươi Chantilly Pháp (ít ngọt)",
      ingredients:
        "Kem tươi Normandy 35%, dâu tây Đà Lạt tươi, bột mì số 8 Nhật, trứng gà sạch, đường mía tinh luyện, vỏ vani Madagascar, hạt dẻ cười Sicily, lá bạc hà.",
      allergens: "Chứa sữa (dairy), trứng, lúa mì (gluten), có vết hạt dẻ cười.",
      storageInstructions:
        "Bảo quản ngăn mát 2°C – 5°C. Ngon nhất trong vòng 24 giờ sau khi nhận và nên dùng hết trong 48 giờ. Lấy bánh ra ngoài 10 phút trước khi cắt.",
      altMain: "Bánh Strawberry Symphony phủ kem Chantilly và dâu tây Đà Lạt tươi",
      altSecond: "Cận cảnh kết cấu dâu tây tươi và kem Chantilly của Strawberry Symphony",
    },
    en: {
      name: "Strawberry Symphony",
      shortDescription:
        "Ruby Da Lat strawberries layered over featherlight Madagascar vanilla genoise and hand-whipped Normandy Chantilly.",
      description:
        "A contemporary dialogue between classic French fraisier and airy Japanese shortcake. Three delicate tiers of Madagascar vanilla bean genoise cradle slow-simmered Da Lat strawberry compote and barely sweetened Normandy Chantilly, crowned with freshly harvested berries and crushed roasted pistachios.",
      spongeType: "Madagascar Vanilla Bean Genoise",
      creamType: "Light Whipped Normandy Chantilly",
      ingredients:
        "Normandy whipping cream 35%, fresh Da Lat strawberries, Japanese cake flour, free-range eggs, unrefined cane sugar, Madagascar vanilla bean, Sicilian pistachios, micro mint.",
      allergens: "Contains dairy, eggs, wheat (gluten), and tree nuts (pistachio).",
      storageInstructions:
        "Keep refrigerated at 2°C – 5°C. Best enjoyed within 24 hours of delivery and up to 48 hours. Rest at room temperature for 10 minutes before slicing.",
      altMain: "Strawberry Symphony cake topped with fresh ruby strawberries and Chantilly cream",
      altSecond: "Close-up detail of Strawberry Symphony berry crown and cream texture",
    },
    variants: [
      { sizeCm: 14, servingsVi: "4–6 người", servingsEn: "4–6 guests", flavorCode: "strawberry", flavorVi: "Dâu Tây & Vani Nguyên Bản", flavorEn: "Classic Strawberry Vanilla", priceVnd: 420000 },
      { sizeCm: 18, servingsVi: "8–10 người", servingsEn: "8–10 guests", flavorCode: "strawberry", flavorVi: "Dâu Tây & Vani Nguyên Bản", flavorEn: "Classic Strawberry Vanilla", priceVnd: 560000 },
      { sizeCm: 22, servingsVi: "12–16 người", servingsEn: "12–16 guests", flavorCode: "strawberry", flavorVi: "Dâu Tây & Vani Nguyên Bản", flavorEn: "Classic Strawberry Vanilla", priceVnd: 740000 },
    ],
  },
  {
    sku: "MDC-002",
    slug: "midnight-chocolate",
    categorySlug: "chocolate-cakes",
    basePriceVnd: 450000,
    preparationHours: 4,
    isFeatured: true,
    isSeasonal: false,
    isMultiTier: false,
    occasions: ["birthday", "anniversary", "celebration"],
    flavors: ["chocolate"],
    imageMain: "/images/cakes/midnight-chocolate.jpg",
    imageAlt: "/images/cakes/midnight-chocolate-alt.jpg",
    vi: {
      name: "Bánh kem chocolate",
      shortDescription:
        "Entremet socola đen Valrhona Guanaja 70% với lớp giòn hạt phỉ feuilletine và ganache mượt như nhung.",
      description:
        "Tôn vinh chiều sâu hương cacao nguyên bản, Midnight Chocolate kết hợp cốt socola không bột ẩm mịn, lớp đế giòn hạt phỉ Praline Feuilletine, kem mousse socola đen 70% Valrhona và lớp phủ gương cacao mờ tinh tế điểm xuyết lá vàng 24K ăn được.",
      spongeType: "Cốt Socola Valrhona Đen Ẩm",
      creamType: "Mousse Socola Đen 70% & Ganache",
      ingredients:
        "Socola đen Valrhona Guanaja 70%, bơ lên men Pháp, kem tươi, bột cacao nguyên chất, hạt phỉ rang, bánh giòn feuilletine, trứng gà, đường nâu, vàng lá 24K ăn được.",
      allergens: "Chứa sữa, trứng, gluten, đậu nành (lecithin), hạt phỉ.",
      storageInstructions:
        "Bảo quản lạnh 2°C – 5°C trong hộp kín. Lấy bánh ra 15 phút trước khi thưởng thức để lớp ganache mềm mượt hoàn hảo.",
      altMain: "Bánh Midnight Chocolate phủ cacao nhung mịn và vàng lá 24K",
      altSecond: "Cận cảnh xoắn socola đen và bề mặt cacao nhung của Midnight Chocolate",
    },
    en: {
      name: "Midnight Chocolate",
      shortDescription:
        "70% Valrhona Guanaja dark chocolate entremet with hazelnut feuilletine crunch and velvet cocoa glaze.",
      description:
        "Crafted for purists of single-origin cacao, Midnight Chocolate layers moist dark cocoa biscuit, crispy hazelnut praline feuilletine, and silky 70% Valrhona mousse beneath a matte cocoa mirror glaze finished with hand-shaved curls and a whisper of edible 24K gold leaf.",
      spongeType: "Moist Dark Valrhona Biscuit",
      creamType: "70% Dark Chocolate Mousse & Ganache",
      ingredients:
        "Valrhona Guanaja 70% dark chocolate, cultured French butter, heavy cream, Dutch-process cocoa, roasted hazelnuts, feuilletine wafer, eggs, cane sugar, edible 24K gold leaf.",
      allergens: "Contains dairy, eggs, wheat (gluten), soy lecithin, and hazelnuts.",
      storageInstructions:
        "Refrigerate at 2°C – 5°C. Temper for 15 minutes at room temperature before slicing for a silky ganache finish.",
      altMain: "Midnight Chocolate dark Valrhona entremet cake with matte cocoa glaze",
      altSecond: "Close-up of sculpted dark chocolate curls and gold leaf on Midnight Chocolate",
    },
    variants: [
      { sizeCm: 14, servingsVi: "4–6 người", servingsEn: "4–6 guests", flavorCode: "chocolate", flavorVi: "Socola Đen 70% Nguyên Bản", flavorEn: "70% Dark Chocolate", priceVnd: 450000 },
      { sizeCm: 18, servingsVi: "8–10 người", servingsEn: "8–10 guests", flavorCode: "chocolate", flavorVi: "Socola Đen 70% Nguyên Bản", flavorEn: "70% Dark Chocolate", priceVnd: 590000 },
      { sizeCm: 22, servingsVi: "12–16 người", servingsEn: "12–16 guests", flavorCode: "chocolate", flavorVi: "Socola Đen 70% & Rượu Rum", flavorEn: "70% Dark Chocolate & Aged Rum", priceVnd: 780000 },
    ],
  },
  {
    sku: "MDC-003",
    slug: "matcha-garden",
    categorySlug: "mini-cakes",
    basePriceVnd: 480000,
    preparationHours: 5,
    isFeatured: true,
    isSeasonal: false,
    isMultiTier: false,
    occasions: ["birthday", "afternoon-tea", "gifting"],
    flavors: ["matcha"],
    imageMain: "/images/cakes/matcha-garden.jpg",
    imageAlt: "/images/cakes/matcha-garden-alt.jpg",
    vi: {
      name: "Bánh kem matcha",
      shortDescription:
        "Trà xanh Uji nghi thức hòa quyện cùng mascarpone thanh béo và lớp nhân đậu đỏ Azuki nấu tay.",
      description:
        "Lấy cảm hứng từ khu vườn tĩnh lặng xứ Kyoto, Matcha Garden sử dụng bột matcha Uji thu hoạch vụ đầu có vị umami sâu, hậu chát nhẹ dịu. Kết hợp cùng kem mascarpone Ý mịn mượt, cốt chiffon matcha mềm tan và điểm nhấn phúc bồn tử tươi thanh chua.",
      spongeType: "Chiffon Trà Xanh Uji Nhật Bản",
      creamType: "Mousse Matcha Uji & Mascarpone",
      ingredients:
        "Bột trà xanh Uji nghi thức (Kyoto), phô mai mascarpone Ý, kem tươi, socola trắng Valrhona Ivoire, trứng gà, bột mì Nhật, đường tinh luyện, phúc bồn tử tươi.",
      allergens: "Chứa sữa, trứng, lúa mì (gluten), đậu nành.",
      storageInstructions:
        "Giữ lạnh ở 2°C – 5°C, tránh ánh sáng trực tiếp để giữ màu xanh tự nhiên của bột matcha. Dùng ngon nhất trong 36 giờ.",
      altMain: "Bánh Matcha Garden phủ bột trà xanh Uji mịn và mảnh socola trắng",
      altSecond: "Cận cảnh sắc xanh trà Uji và chi tiết trang trí của Matcha Garden",
    },
    en: {
      name: "Matcha Garden",
      shortDescription:
        "First-harvest ceremonial Uji matcha mousse paired with Italian mascarpone and delicate white chocolate shards.",
      description:
        "Inspired by quiet Kyoto tea gardens, Matcha Garden showcases stone-milled first-harvest Uji matcha with balanced umami depth and gentle astringency. Layered over cloud-soft matcha chiffon and velvety mascarpone cream, punctuated by crisp Ivoire white chocolate and a single ruby raspberry.",
      spongeType: "Uji Matcha Chiffon",
      creamType: "Ceremonial Matcha Mousse & Mascarpone",
      ingredients:
        "First-harvest Uji ceremonial matcha, Italian mascarpone, whipping cream, Valrhona Ivoire white chocolate, eggs, Japanese flour, cane sugar, fresh raspberry.",
      allergens: "Contains dairy, eggs, wheat (gluten), and soy.",
      storageInstructions:
        "Store refrigerated at 2°C – 5°C away from direct light to preserve vibrant matcha color. Enjoy within 36 hours.",
      altMain: "Matcha Garden ceremonial Uji matcha mousse cake with white chocolate shards",
      altSecond: "Macro view of Uji matcha dusting and white chocolate accents",
    },
    variants: [
      { sizeCm: 14, servingsVi: "4–6 người", servingsEn: "4–6 guests", flavorCode: "matcha", flavorVi: "Matcha Uji & Mascarpone", flavorEn: "Uji Matcha & Mascarpone", priceVnd: 480000 },
      { sizeCm: 18, servingsVi: "8–10 người", servingsEn: "8–10 guests", flavorCode: "matcha", flavorVi: "Matcha Uji & Mascarpone", flavorEn: "Uji Matcha & Mascarpone", priceVnd: 630000 },
      { sizeCm: 22, servingsVi: "12–16 người", servingsEn: "12–16 guests", flavorCode: "matcha", flavorVi: "Matcha Uji & Đậu Đỏ Azuki", flavorEn: "Uji Matcha & Azuki Bean", priceVnd: 820000 },
    ],
  },
  {
    sku: "MDC-004",
    slug: "velvet-romance",
    categorySlug: "birthday-cakes",
    basePriceVnd: 490000,
    preparationHours: 5,
    isFeatured: true,
    isSeasonal: false,
    isMultiTier: false,
    occasions: ["anniversary", "birthday", "wedding"],
    flavors: ["red-velvet"],
    imageMain: "/images/cakes/velvet-romance.jpg",
    imageAlt: "/images/cakes/velvet-romance-alt.jpg",
    vi: {
      name: "Bánh Red Velvet",
      shortDescription:
        "Cốt bánh Red Velvet cacao đỏ mịn như nhung kết hợp kem phô mai đánh bông chua nhẹ và phúc bồn tử.",
      description:
        "Phiên bản tinh giản và sang trọng của Red Velvet cổ điển: sử dụng bột cacao đỏ tự nhiên kết hợp buttermilk ủ lên men giúp cốt bánh ẩm mịn đặc trưng. Phủ ngoài lớp kem phô mai Cream Cheese đánh cùng vani tự nhiên, cân bằng hoàn hảo giữa béo ngậy và thanh chua.",
      spongeType: "Cốt Red Velvet Buttermilk & Cacao Đỏ",
      creamType: "Kem Phô Mai Cream Cheese Vani",
      ingredients:
        "Phô mai kem Philadelphia, bơ lên men, buttermilk tự nhiên, bột cacao đỏ Valrhona, phúc bồn tử tươi, đường bột, bột mì, trứng gà, cánh hoa hồng hữu cơ.",
      allergens: "Chứa sữa, trứng, lúa mì (gluten).",
      storageInstructions:
        "Bảo quản lạnh 2°C – 5°C. Lấy ra nhiệt độ phòng 15 phút trước khi cắt để cốt bánh mềm ẩm đúng chuẩn.",
      altMain: "Bánh Velvet Romance Red Velvet phủ kem phô mai thanh lịch",
      altSecond: "Lát cắt mặt trong của bánh Velvet Romance đỏ thẫm và kem phô mai",
    },
    en: {
      name: "Velvet Romance",
      shortDescription:
        "Silky buttermilk cocoa red velvet layers paired with tangy whipped vanilla cream cheese frosting.",
      description:
        "An elevated French patisserie interpretation of classic Red Velvet. Natural red-hued cocoa and cultured buttermilk yield an extraordinarily tender crumb, wrapped in lightly whipped Madagascar vanilla cream cheese frosting that balances richness with bright acidity.",
      spongeType: "Buttermilk Cocoa Red Velvet",
      creamType: "Whipped Vanilla Cream Cheese Frosting",
      ingredients:
        "Cream cheese, cultured butter, buttermilk, natural cocoa powder, fresh raspberries, powdered sugar, wheat flour, free-range eggs, organic rose petals.",
      allergens: "Contains dairy, eggs, and wheat (gluten).",
      storageInstructions:
        "Keep chilled at 2°C – 5°C. Bring to room temperature for 15 minutes before serving for optimal tenderness.",
      altMain: "Velvet Romance red velvet cake with whipped cream cheese frosting",
      altSecond: "Cross-section detail of Velvet Romance cocoa crumb and cream cheese layers",
    },
    variants: [
      { sizeCm: 14, servingsVi: "4–6 người", servingsEn: "4–6 guests", flavorCode: "red-velvet", flavorVi: "Red Velvet & Cream Cheese", flavorEn: "Red Velvet & Cream Cheese", priceVnd: 490000 },
      { sizeCm: 18, servingsVi: "8–10 người", servingsEn: "8–10 guests", flavorCode: "red-velvet", flavorVi: "Red Velvet & Cream Cheese", flavorEn: "Red Velvet & Cream Cheese", priceVnd: 640000 },
      { sizeCm: 22, servingsVi: "12–16 người", servingsEn: "12–16 guests", flavorCode: "red-velvet", flavorVi: "Red Velvet & Mứt Phúc Bồn Tử", flavorEn: "Red Velvet & Raspberry Compote", priceVnd: 830000 },
    ],
  },
  {
    sku: "MDC-005",
    slug: "blueberry-cloud",
    categorySlug: "fruit-cakes",
    basePriceVnd: 390000,
    preparationHours: 4,
    isFeatured: true,
    isSeasonal: true,
    isMultiTier: false,
    occasions: ["birthday", "afternoon-tea", "gifting"],
    flavors: ["blueberry"],
    imageMain: "/images/cakes/blueberry-cloud.jpg",
    imageAlt: "/images/cakes/blueberry-cloud-alt.jpg",
    vi: {
      name: "Bánh kem việt quất",
      shortDescription:
        "Chiffon nhẹ bồng như mây kết hợp mứt việt quất hữu cơ nấu tay và kem sữa chua mascarpone thanh mát.",
      description:
        "Blueberry Cloud mang sắc tím pastel tự nhiên hoàn toàn từ nước ép việt quất chín mọng. Lớp nhân compote việt quất điểm chút vỏ chanh vàng tạo độ tươi sáng, bọc trong kem mascarpone sữa chua nhẹ thanh không gây ngấy.",
      spongeType: "Chiffon Vani & Vỏ Chanh Vàng",
      creamType: "Kem Sữa Chua Mascarpone Việt Quất",
      ingredients:
        "Việt quất hữu cơ tươi, sữa chua Hy Lạp, mascarpone Ý, kem tươi, bột mì Nhật, trứng gà, đường mía, vỏ chanh vàng, cỏ xạ hương tươi.",
      allergens: "Chứa sữa, trứng, lúa mì (gluten).",
      storageInstructions:
        "Giữ lạnh ở 2°C – 5°C. Thưởng thức ngon nhất trong 24 – 36 giờ khi trái việt quất còn căng mọng.",
      altMain: "Bánh Blueberry Cloud trang trí việt quất tươi và kem sữa chua thanh nhẹ",
      altSecond: "Cận cảnh mặt bánh việt quất tươi của Blueberry Cloud",
    },
    en: {
      name: "Blueberry Cloud",
      shortDescription:
        "Featherlight lemon-zest chiffon enveloped in organic blueberry compote and Greek yogurt mascarpone cream.",
      description:
        "Naturally tinted with cold-pressed blueberries, Blueberry Cloud pairs a gossamer chiffon sponge with bright lemon-infused blueberry compote and refreshing Greek yogurt mascarpone cream, crowned with plump organic berries.",
      spongeType: "Lemon-Zest Vanilla Chiffon",
      creamType: "Blueberry Yogurt Mascarpone",
      ingredients:
        "Organic fresh blueberries, Greek yogurt, Italian mascarpone, whipping cream, cake flour, eggs, cane sugar, lemon zest, fresh thyme.",
      allergens: "Contains dairy, eggs, and wheat (gluten).",
      storageInstructions:
        "Refrigerate at 2°C – 5°C. Best enjoyed within 24–36 hours while berries remain crisp.",
      altMain: "Blueberry Cloud chiffon cake adorned with organic fresh blueberries",
      altSecond: "Close-up detail of Blueberry Cloud fruit topping and delicate cream",
    },
    variants: [
      { sizeCm: 14, servingsVi: "4–6 người", servingsEn: "4–6 guests", flavorCode: "blueberry", flavorVi: "Việt Quất & Sữa Chua", flavorEn: "Blueberry & Yogurt", priceVnd: 390000 },
      { sizeCm: 18, servingsVi: "8–10 người", servingsEn: "8–10 guests", flavorCode: "blueberry", flavorVi: "Việt Quất & Sữa Chua", flavorEn: "Blueberry & Yogurt", priceVnd: 520000 },
    ],
  },
  {
    sku: "MDC-006",
    slug: "mango-sunshine",
    categorySlug: "fruit-cakes",
    basePriceVnd: 410000,
    preparationHours: 4,
    isFeatured: true,
    isSeasonal: true,
    isMultiTier: false,
    occasions: ["birthday", "gifting", "afternoon-tea"],
    flavors: ["mango"],
    imageMain: "/images/cakes/mango-sunshine.jpg",
    imageAlt: "/images/cakes/mango-sunshine-alt.jpg",
    vi: {
      name: "Bánh kem xoài",
      shortDescription:
        "Mousse xoài cát Hòa Lộc và chanh dây vàng óng, tạo hình hoa hồng xoài tươi cùng bánh dừa giòn tuile.",
      description:
        "Mang trọn ánh nắng nhiệt đới vào nghệ thuật bánh Pháp: cốt dừa non nướng thơm kết hợp lớp thạch chanh dây chua dịu, mousse xoài cát Hòa Lộc chín cây và lớp phủ gương vàng mơ bóng nhẹ. Mỗi bông hoa xoài trên mặt bánh đều được thái lát và xếp tay ngay trước khi giao.",
      spongeType: "Biscuit Dừa Non & Vani",
      creamType: "Mousse Xoài Cát Hòa Lộc & Chanh Dây",
      ingredients:
        "Xoài cát Hòa Lộc chín cây, chanh dây tươi, nước cốt dừa nguyên chất, kem tươi Pháp, gelatin lá, bột dừa nướng, trứng gà, đường mía, lá húng quế non.",
      allergens: "Chứa sữa, trứng, lúa mì (gluten), gelatin.",
      storageInstructions:
        "Giữ lạnh liên tục 2°C – 5°C để lớp mousse và xoài tươi giữ được độ mọng. Khuyên dùng trong 24 giờ.",
      altMain: "Bánh Mango Sunshine phủ gương vàng mơ và hoa hồng xoài tươi",
      altSecond: "Cận cảnh cánh hoa xoài cát Hòa Lộc và bánh dừa tuile của Mango Sunshine",
    },
    en: {
      name: "Mango Sunshine",
      shortDescription:
        "Ripe Hoa Loc mango and passionfruit mousse glazed in satin apricot gold with hand-sculpted mango rose.",
      description:
        "Tropical brightness meets French entremet technique: toasted young coconut biscuit supports a lively passionfruit gelée and velvety Hoa Loc mango mousse, finished with a satin glaze, hand-layered fresh mango petals, and crisp coconut tuile.",
      spongeType: "Toasted Young Coconut Biscuit",
      creamType: "Hoa Loc Mango & Passionfruit Mousse",
      ingredients:
        "Ripe Hoa Loc mangoes, fresh passionfruit, coconut cream, French whipping cream, leaf gelatin, desiccated coconut, eggs, cane sugar, micro basil.",
      allergens: "Contains dairy, eggs, wheat (gluten), and gelatin.",
      storageInstructions:
        "Keep chilled at 2°C – 5°C to preserve the delicate mousse and fresh mango rose. Best within 24 hours.",
      altMain: "Mango Sunshine mirror-glazed mousse cake crowned with a sculpted mango rose",
      altSecond: "Detail view of hand-carved mango petals and crisp coconut tuile",
    },
    variants: [
      { sizeCm: 14, servingsVi: "4–6 người", servingsEn: "4–6 guests", flavorCode: "mango", flavorVi: "Xoài Hòa Lộc & Chanh Dây", flavorEn: "Hoa Loc Mango & Passionfruit", priceVnd: 410000 },
      { sizeCm: 18, servingsVi: "8–10 người", servingsEn: "8–10 guests", flavorCode: "mango", flavorVi: "Xoài Hòa Lộc & Chanh Dây", flavorEn: "Hoa Loc Mango & Passionfruit", priceVnd: 540000 },
    ],
  },
  {
    sku: "MDC-007",
    slug: "tiramisu-classique",
    categorySlug: "chocolate-cakes",
    basePriceVnd: 420000,
    preparationHours: 4,
    isFeatured: true,
    isSeasonal: false,
    isMultiTier: false,
    occasions: ["birthday", "afternoon-tea", "anniversary"],
    flavors: ["coffee", "chocolate"],
    imageMain: "/images/cakes/tiramisu-classique.jpg",
    imageAlt: "/images/cakes/tiramisu-classique-alt.jpg",
    vi: {
      name: "Bánh Tiramisu",
      shortDescription:
        "Bánh Tiramisu nguyên bản Ý với bánh sâm-banh thủ công thấm espresso Arabica Cầu Đất và kem mascarpone.",
      description:
        "Từng chiếc bánh Savoiardi được nướng thủ công tại bếp, nhúng vừa đủ espresso chiết xuất từ hạt Arabica Cầu Đất pha chút rượu Marsala tinh tế (có tùy chọn không cồn). Phủ ngập kem phô mai Mascarpone đánh theo kỹ thuật pâte à bombe an toàn thanh trùng và rây bột cacao Valrhona.",
      spongeType: "Bánh Savoiardi Thủ Công Thấm Espresso",
      creamType: "Kem Mascarpone Ý Thanh Trùng",
      ingredients:
        "Phô mai Mascarpone Ý, cà phê Arabica Cầu Đất rang vừa, rượu Marsala (tùy chọn không cồn), lòng đỏ trứng thanh trùng, kem tươi, bột cacao Valrhona, bột mì, đường tinh luyện.",
      allergens: "Chứa sữa, trứng, lúa mì (gluten), caffeine (có thể chọn bản không cồn).",
      storageInstructions:
        "Giữ lạnh ở 2°C – 5°C. Hương vị cà phê và mascarpone hòa quyện sâu nhất sau 6 giờ ủ lạnh, dùng trong 48 giờ.",
      altMain: "Bánh Tiramisu Classique rây bột cacao mịn và lớp kem mascarpone",
      altSecond: "Lát cắt lớp bánh thấm espresso và kem mascarpone của Tiramisu Classique",
    },
    en: {
      name: "Tiramisu Classique",
      shortDescription:
        "House-baked savoiardi steeped in Cau Dat Arabica espresso under pasteurized Italian mascarpone cream.",
      description:
        "Authentic Venetian craftsmanship with a patisserie silhouette. House-baked savoiardi fingers soak in freshly pulled Cau Dat Arabica espresso and optional Marsala wine, layered with pasteurized pâte à bombe mascarpone cream and finished with Valrhona dark cocoa.",
      spongeType: "House-Baked Espresso Savoiardi",
      creamType: "Pasteurized Italian Mascarpone Zabaglione",
      ingredients:
        "Italian mascarpone, medium-roast Cau Dat Arabica espresso, Marsala wine (alcohol-free option available), pasteurized egg yolks, cream, Valrhona cocoa, flour, sugar.",
      allergens: "Contains dairy, eggs, wheat (gluten), and caffeine.",
      storageInstructions:
        "Keep refrigerated at 2°C – 5°C. Enjoy within 48 hours for peak espresso-mascarpone harmony.",
      altMain: "Tiramisu Classique dusted with dark cocoa over silky mascarpone layers",
      altSecond: "Slice detail of Tiramisu Classique espresso-soaked layers",
    },
    variants: [
      { sizeCm: 14, servingsVi: "4–6 người", servingsEn: "4–6 guests", flavorCode: "coffee", flavorVi: "Tiramisu Cổ Điển (Có rượu nhẹ)", flavorEn: "Classic Tiramisu (Light Marsala)", priceVnd: 420000 },
      { sizeCm: 14, servingsVi: "4–6 người", servingsEn: "4–6 guests", flavorCode: "coffee-zero", flavorVi: "Tiramisu Không Cồn (Trẻ em dùng được)", flavorEn: "Alcohol-Free Tiramisu", priceVnd: 420000 },
      { sizeCm: 18, servingsVi: "8–10 người", servingsEn: "8–10 guests", flavorCode: "coffee", flavorVi: "Tiramisu Cổ Điển 18cm", flavorEn: "Classic Tiramisu 18cm", priceVnd: 560000 },
    ],
  },
  {
    sku: "MDC-008",
    slug: "pistachio-royale",
    categorySlug: "premium-cakes",
    basePriceVnd: 550000,
    preparationHours: 6,
    isFeatured: true,
    isSeasonal: false,
    isMultiTier: false,
    occasions: ["anniversary", "celebration", "gifting"],
    flavors: ["pistachio"],
    imageMain: "/images/cakes/pistachio-royale.jpg",
    imageAlt: "/images/cakes/pistachio-royale-alt.jpg",
    vi: {
      name: "Bánh hạt dẻ cười",
      shortDescription:
        "Hạt dẻ cười Bronte Sicily rang chậm xay mịn tạo nên mousse bùi thơm sang trọng cùng nhân praline giòn.",
      description:
        "Một trong những sáng tạo đáng tự hào nhất tại Maison de Cake. Hạt dẻ cười Bronte nhập khẩu được rang nhiệt thấp và nghiền thủ công thành bơ praline nguyên chất, hòa quyện trong kem mousse mượt mà, lớp nhân quả mọng nhẹ chua và viền hạt dẻ cười nguyên hạt giòn bùi.",
      spongeType: "Cốt Hạnh Nhân & Hạt Dẻ Cười Sicily",
      creamType: "Mousse Hạt Dẻ Cười Bronte & Praline",
      ingredients:
        "Hạt dẻ cười Bronte Sicily nguyên chất, bột hạnh nhân, socola trắng Valrhona, kem tươi Normandy, vụn giòn feuilletine, trứng gà, bơ Pháp, đường mía.",
      allergens: "Chứa các loại hạt (hạt dẻ cười, hạnh nhân), sữa, trứng, lúa mì (gluten).",
      storageInstructions:
        "Bảo quản lạnh 2°C – 5°C. Để ngoài 10 phút trước khi cắt để dậy hương bơ hạt dẻ cười rang.",
      altMain: "Bánh Pistachio Royale phủ sắc xanh hạt dẻ cười tự nhiên và hạt rang nguyên chất",
      altSecond: "Cận cảnh lớp hạt dẻ cười Sicily rang vỡ trên bánh Pistachio Royale",
    },
    en: {
      name: "Pistachio Royale",
      shortDescription:
        "Slow-roasted Sicilian Bronte pistachio mousse layered with crunchy praline feuilletine and almond sponge.",
      description:
        "Our flagship nut entremet celebrates slow-roasted Bronte pistachios stone-ground in-house into a fragrant green praline paste. Layered with nutty almond dacquoise, crisp feuilletine crunch, and velvety pistachio mousse.",
      spongeType: "Sicilian Pistachio & Almond Dacquoise",
      creamType: "Bronte Pistachio Mousse & Praline",
      ingredients:
        "Sicilian Bronte pistachios, almond meal, Valrhona white chocolate, Normandy cream, feuilletine crunch, eggs, cultured butter, cane sugar.",
      allergens: "Contains tree nuts (pistachio, almond), dairy, eggs, and wheat (gluten).",
      storageInstructions:
        "Refrigerate at 2°C – 5°C. Rest 10 minutes before slicing to awaken the roasted pistachio aroma.",
      altMain: "Pistachio Royale entremet cake finished with roasted Sicilian pistachios",
      altSecond: "Close-up of Pistachio Royale green mousse and crunchy nut crumble",
    },
    variants: [
      { sizeCm: 14, servingsVi: "4–6 người", servingsEn: "4–6 guests", flavorCode: "pistachio", flavorVi: "Pistachio Sicily Nguyên Bản", flavorEn: "Pure Sicilian Pistachio", priceVnd: 550000 },
      { sizeCm: 18, servingsVi: "8–10 người", servingsEn: "8–10 guests", flavorCode: "pistachio", flavorVi: "Pistachio Sicily & Phúc Bồn Tử", flavorEn: "Sicilian Pistachio & Raspberry", priceVnd: 720000 },
    ],
  },
  {
    sku: "MDC-009",
    slug: "peach-blossom",
    categorySlug: "birthday-cakes",
    basePriceVnd: 430000,
    preparationHours: 4,
    isFeatured: false,
    isSeasonal: true,
    isMultiTier: false,
    occasions: ["birthday", "afternoon-tea", "gifting"],
    flavors: ["peach-oolong"],
    imageMain: "/images/cakes/peach-blossom.jpg",
    imageAlt: "/images/cakes/peach-blossom-alt.jpg",
    vi: {
      name: "Bánh kem đào",
      shortDescription:
        "Trà Ô Long Bảo Lộc ủ lạnh kết hợp đào trắng chần mật ong và kem tươi thoang thoảng hương hoa.",
      description:
        "Nhẹ nhàng và thanh tao như sớm mai mùa xuân, Peach Blossom ủ lá trà Ô Long cao nguyên trong kem tươi suốt 18 giờ để chiết trọn hương trà dịu ngọt. Xen giữa là những lát đào chín mọng chần mật ong hoa rừng và cốt chiffon êm mềm.",
      spongeType: "Chiffon Trà Ô Long Cao Nguyên",
      creamType: "Kem Tươi Ủ Trà Ô Long & Đào Trắng",
      ingredients:
        "Đào tươi chần mật ong, trà Ô Long Bảo Lộc hảo hạng, kem tươi Pháp, mật ong hoa cà phê, bột mì Nhật, trứng gà, hoa cúc ăn được.",
      allergens: "Chứa sữa, trứng, lúa mì (gluten).",
      storageInstructions:
        "Bảo quản lạnh 2°C – 5°C. Nên dùng trong vòng 24 – 36 giờ để cảm nhận trọn vị trà và đào tươi.",
      altMain: "Bánh Peach Blossom với những lát đào chín và kem trà Ô Long thanh nhẹ",
      altSecond: "Cận cảnh lát đào mọng nước trên mặt bánh Peach Blossom",
    },
    en: {
      name: "Peach Blossom",
      shortDescription:
        "18-hour cold-infused highland Oolong tea Chantilly layered with honey-poached peaches.",
      description:
        "Delicate and aromatic, Peach Blossom steeps whole-leaf highland Oolong in heavy cream for 18 hours before whipping it into gossamer Chantilly. Layered with honey-poached peach slices over fragrant tea chiffon.",
      spongeType: "Highland Oolong Tea Chiffon",
      creamType: "Cold-Steeped Oolong Chantilly",
      ingredients:
        "Fresh honey-poached peaches, highland Oolong tea leaves, French whipping cream, wildflower honey, Japanese cake flour, eggs, edible blossoms.",
      allergens: "Contains dairy, eggs, and wheat (gluten).",
      storageInstructions:
        "Keep chilled at 2°C – 5°C and enjoy within 24–36 hours while fruit is freshest.",
      altMain: "Peach Blossom cake garnished with thinly sliced honey-poached peaches",
      altSecond: "Detail of Peach Blossom cream texture and poached peach crown",
    },
    variants: [
      { sizeCm: 14, servingsVi: "4–6 người", servingsEn: "4–6 guests", flavorCode: "peach-oolong", flavorVi: "Đào Tươi & Trà Ô Long", flavorEn: "Fresh Peach & Oolong", priceVnd: 430000 },
      { sizeCm: 18, servingsVi: "8–10 người", servingsEn: "8–10 guests", flavorCode: "peach-oolong", flavorVi: "Đào Tươi & Trà Ô Long", flavorEn: "Fresh Peach & Oolong", priceVnd: 570000 },
    ],
  },
  {
    sku: "MDC-010",
    slug: "lotus-biscoff-dream",
    categorySlug: "mini-cakes",
    basePriceVnd: 460000,
    preparationHours: 4,
    isFeatured: false,
    isSeasonal: false,
    isMultiTier: false,
    occasions: ["birthday", "celebration", "gifting"],
    flavors: ["biscoff"],
    imageMain: "/images/cakes/lotus-biscoff-dream.jpg",
    imageAlt: "/images/cakes/lotus-biscoff-dream-alt.jpg",
    vi: {
      name: "Bánh Lotus Biscoff",
      shortDescription:
        "Bánh kem bánh quy caramel Bỉ kết hợp sốt caramel muối biển và kem mascarpone ấm áp hương quế nhẹ.",
      description:
        "Dành cho những buổi sum vầy ấm cúng, Lotus Biscoff Dream kết hợp cốt bông lan đường nâu nướng thơm, lớp bơ bánh quy Speculoos nguyên bản Bỉ, sốt caramel muối biển tự nấu và kem mascarpone cân bằng độ ngọt tinh tế.",
      spongeType: "Cốt Đường Nâu & Gia Vị Quế Nhẹ",
      creamType: "Kem Mascarpone Bơ Bánh Quy Biscoff",
      ingredients:
        "Bánh quy & bơ Lotus Biscoff Bỉ, phô mai mascarpone, kem tươi, caramel muối biển Phú Quốc, bơ lên men, đường nâu, bột mì, trứng gà.",
      allergens: "Chứa lúa mì (gluten), sữa, trứng, đậu nành.",
      storageInstructions:
        "Bảo quản lạnh 2°C – 5°C. Có thể giữ tươi đến 48 giờ trong hộp kín.",
      altMain: "Bánh Lotus Biscoff Dream với sốt caramel hổ phách và viền bánh quy giòn",
      altSecond: "Cận cảnh dòng caramel Speculoos và bánh quy Biscoff trên đỉnh bánh",
    },
    en: {
      name: "Lotus Biscoff Dream",
      shortDescription:
        "Belgian speculoos cookie butter mascarpone cake finished with amber sea-salt caramel drip and crisp crumbs.",
      description:
        "Warmly spiced and comforting, Lotus Biscoff Dream pairs moist brown-sugar sponge with smooth Belgian speculoos butter, house-made Phu Quoc sea-salt caramel, and lightly whipped mascarpone cream.",
      spongeType: "Spiced Brown-Sugar Sponge",
      creamType: "Speculoos Mascarpone & Sea-Salt Caramel",
      ingredients:
        "Belgian Lotus Biscoff biscuits and spread, mascarpone, heavy cream, sea-salt caramel, cultured butter, brown sugar, wheat flour, eggs.",
      allergens: "Contains wheat (gluten), dairy, eggs, and soy.",
      storageInstructions:
        "Keep chilled at 2°C – 5°C in an airtight box. Best enjoyed within 48 hours.",
      altMain: "Lotus Biscoff Dream drip cake with amber speculoos glaze and biscuit crumb",
      altSecond: "Macro detail of speculoos caramel drip and buttercream swirls",
    },
    variants: [
      { sizeCm: 14, servingsVi: "4–6 người", servingsEn: "4–6 guests", flavorCode: "biscoff", flavorVi: "Biscoff & Caramel Muối Biển", flavorEn: "Biscoff & Sea-Salt Caramel", priceVnd: 460000 },
      { sizeCm: 18, servingsVi: "8–10 người", servingsEn: "8–10 guests", flavorCode: "biscoff", flavorVi: "Biscoff & Caramel Muối Biển", flavorEn: "Biscoff & Sea-Salt Caramel", priceVnd: 610000 },
    ],
  },
  {
    sku: "MDC-011",
    slug: "vanilla-pearl",
    categorySlug: "mini-cakes",
    basePriceVnd: 350000,
    preparationHours: 4,
    isFeatured: false,
    isSeasonal: false,
    isMultiTier: false,
    occasions: ["birthday", "wedding", "gifting", "afternoon-tea"],
    flavors: ["vanilla"],
    imageMain: "/images/cakes/vanilla-pearl.jpg",
    imageAlt: "/images/cakes/vanilla-pearl-alt.jpg",
    vi: {
      name: "Bánh kem vani",
      shortDescription:
        "Vẻ đẹp tối giản vượt thời gian với hạt vani tươi Madagascar, kem bơ Thụy Sĩ mịn như lụa và viền sò ngọc trai.",
      description:
        "Khi sự tinh khiết trở thành đỉnh cao thẩm mỹ: Vanilla Pearl sử dụng nguyên trái vani Bourbon Madagascar tách hạt thủ công để thấy rõ từng đốm vani thơm dịu trong lớp kem bơ Thụy Sĩ ít ngọt. Trang trí viền bắt sò cổ điển Lambeth và ngọc trai đường ánh xà cừ.",
      spongeType: "Genoise Vani Bourbon Madagascar",
      creamType: "Kem Bơ Thụy Sĩ Vani Tươi",
      ingredients:
        "Trái vani Bourbon Madagascar, bơ lên men Normandy, lòng trắng trứng thanh trùng, sữa tươi thanh trùng, bột mì Pháp, đường mía, ngọc trai đường ăn được.",
      allergens: "Chứa sữa, trứng, lúa mì (gluten).",
      storageInstructions:
        "Bảo quản mát 2°C – 5°C. Để nhiệt độ phòng 15 – 20 phút trước khi cắt để lớp kem bơ Thụy Sĩ tan mượt.",
      altMain: "Bánh Vanilla Pearl kem ngà lấm tấm hạt vani Madagascar và viền sò Lambeth",
      altSecond: "Cận cảnh đường bắt sò Lambeth và ngọc trai đường của Vanilla Pearl",
    },
    en: {
      name: "Vanilla Pearl",
      shortDescription:
        "Timeless minimalist Madagascar Bourbon vanilla bean cake piped with delicate Lambeth scallops and sugar pearls.",
      description:
        "Purity elevated to couture. Whole Madagascar Bourbon vanilla pods are scraped by hand into silky Swiss meringue buttercream, leaving delicate dark flecks across an ivory canvas piped with vintage Lambeth scallops and pearlescent sugar pearls.",
      spongeType: "Madagascar Bourbon Vanilla Genoise",
      creamType: "Vanilla Bean Swiss Meringue Buttercream",
      ingredients:
        "Madagascar Bourbon vanilla pods, cultured Normandy butter, pasteurized egg whites, fresh milk, French flour, cane sugar, edible sugar pearls.",
      allergens: "Contains dairy, eggs, and wheat (gluten).",
      storageInstructions:
        "Keep refrigerated at 2°C – 5°C. Temper 15–20 minutes before slicing so the Swiss buttercream softens to velvet.",
      altMain: "Vanilla Pearl ivory buttercream cake with vanilla bean specks and scalloped piping",
      altSecond: "Close-up of Lambeth scallop border and tiny sugar pearls on Vanilla Pearl",
    },
    variants: [
      { sizeCm: 14, servingsVi: "4–6 người", servingsEn: "4–6 guests", flavorCode: "vanilla", flavorVi: "Vani Bourbon Nguyên Bản", flavorEn: "Pure Bourbon Vanilla", priceVnd: 350000 },
      { sizeCm: 18, servingsVi: "8–10 người", servingsEn: "8–10 guests", flavorCode: "vanilla", flavorVi: "Vani Bourbon & Mứt Đào", flavorEn: "Bourbon Vanilla & Peach Compote", priceVnd: 480000 },
      { sizeCm: 22, servingsVi: "12–16 người", servingsEn: "12–16 guests", flavorCode: "vanilla", flavorVi: "Vani Bourbon 22cm", flavorEn: "Pure Bourbon Vanilla 22cm", priceVnd: 650000 },
    ],
  },
  {
    sku: "MDC-012",
    slug: "black-forest",
    categorySlug: "chocolate-cakes",
    basePriceVnd: 470000,
    preparationHours: 5,
    isFeatured: false,
    isSeasonal: false,
    isMultiTier: false,
    occasions: ["birthday", "anniversary", "celebration"],
    flavors: ["cherry", "chocolate"],
    imageMain: "/images/cakes/black-forest.jpg",
    imageAlt: "/images/cakes/black-forest-alt.jpg",
    vi: {
      name: "Bánh Black Forest",
      shortDescription:
        "Forêt Noire phong cách Paris với anh đào Amarena ngâm rượu Kirsch nhẹ, kem Chantilly và vỏ socola đen.",
      description:
        "Diễn giải đương đại của dòng bánh Rừng Đen trứ danh: ba lớp cốt cacao đắng nhẹ ẩm mềm, nhân mứt anh đào đen Amarena Ý ủ hương Kirsch thanh tao (có tùy chọn không rượu), kem tươi Chantilly bồng bềnh và mảng socola đen tạo hình thủ công.",
      spongeType: "Cốt Socola Cacao Đen Thủ Công",
      creamType: "Kem Tươi Chantilly & Ganache Đen",
      ingredients:
        "Anh đào đen Amarena Ý, socola đen 64%, kem tươi Normandy, rượu anh đào Kirsch (tùy chọn không cồn), bột cacao, trứng gà, bột mì, đường tinh luyện.",
      allergens: "Chứa sữa, trứng, lúa mì (gluten), đậu nành.",
      storageInstructions:
        "Bảo quản lạnh 2°C – 5°C. Ngon nhất trong vòng 36 giờ.",
      altMain: "Bánh Black Forest với socola đen chảy, kem Chantilly và anh đào Amarena",
      altSecond: "Cận cảnh quả anh đào Amarena bóng mượt và xoắn socola đen",
    },
    en: {
      name: "Black Forest",
      shortDescription:
        "Contemporary Parisian Forêt Noire with dark Amarena cherries, airy Chantilly swirls, and sculpted dark chocolate bark.",
      description:
        "Our modern take on Forêt Noire unites tender dark cocoa layers with tangy Italian Amarena cherry compote lightly infused with Kirsch (alcohol-free on request), cloud-light Chantilly cream, and hand-tempered dark chocolate shards.",
      spongeType: "Dark Cocoa Genoise",
      creamType: "Whipped Chantilly & Dark Ganache",
      ingredients:
        "Italian dark Amarena cherries, 64% dark chocolate, Normandy cream, Kirsch eau-de-vie (optional), cocoa powder, eggs, flour, cane sugar.",
      allergens: "Contains dairy, eggs, wheat (gluten), and soy.",
      storageInstructions:
        "Refrigerate at 2°C – 5°C. Enjoy within 36 hours for peak freshness.",
      altMain: "Black Forest cake with dark chocolate ganache, Chantilly swirls, and Amarena cherries",
      altSecond: "Close-up of dark Amarena cherries and chocolate bark on Black Forest",
    },
    variants: [
      { sizeCm: 14, servingsVi: "4–6 người", servingsEn: "4–6 guests", flavorCode: "cherry", flavorVi: "Forêt Noire Truyền Thống", flavorEn: "Traditional Forêt Noire", priceVnd: 470000 },
      { sizeCm: 18, servingsVi: "8–10 người", servingsEn: "8–10 guests", flavorCode: "cherry", flavorVi: "Forêt Noire 18cm", flavorEn: "Traditional Forêt Noire 18cm", priceVnd: 620000 },
    ],
  },
  {
    sku: "MDC-013",
    slug: "lemon-meringue",
    categorySlug: "fruit-cakes",
    basePriceVnd: 390000,
    preparationHours: 4,
    isFeatured: false,
    isSeasonal: true,
    isMultiTier: false,
    occasions: ["afternoon-tea", "birthday", "gifting"],
    flavors: ["lemon"],
    imageMain: "/images/cakes/lemon-meringue.jpg",
    imageAlt: "/images/cakes/lemon-meringue-alt.jpg",
    vi: {
      name: "Bánh kem chanh",
      shortDescription:
        "Sốt chanh vàng Meyer chua thanh nấu cùng bơ Pháp dưới chóp kem Meringue Ý khò lửa vàng thơm.",
      description:
        "Một bản hòa âm sảng khoái giữa vị chua sắc nét của nước cốt chanh vàng Meyer, cốt bánh bơ nhẹ thoảng hương vỏ chanh bào mịn và lớp meringue Ý mềm mịn được khò lửa thủ công ngay trước khi đóng hộp để tỏa hương caramel nhẹ.",
      spongeType: "Cốt Bánh Bơ Vỏ Chanh Vàng",
      creamType: "Sốt Chanh Vàng Curd & Meringue Ý Khò Lửa",
      ingredients:
        "Chanh vàng Meyer tươi, bơ lên men Pháp, lòng trắng trứng thanh trùng, đường mía, bột mì, muối biển, lát chanh vàng tẩm đường thủ công.",
      allergens: "Chứa trứng, sữa, lúa mì (gluten).",
      storageInstructions:
        "Bảo quản lạnh 2°C – 5°C. Nên dùng trong vòng 24 giờ để lớp meringue giữ độ xốp và bề mặt khò thơm nhất.",
      altMain: "Bánh Lemon Meringue với chóp meringue Ý khò lửa vàng óng",
      altSecond: "Cận cảnh chóp kem meringue khò lửa và sốt chanh vàng của Lemon Meringue",
    },
    en: {
      name: "Lemon Meringue",
      shortDescription:
        "Bright Meyer lemon curd over tender citrus butter sponge crowned with toasted Italian meringue peaks.",
      description:
        "Zesty and luminous, Lemon Meringue balances house-cooked Meyer lemon curd and fragrant citrus sponge beneath sculpted peaks of pasteurized Italian meringue delicately torched to golden caramel right before boxing.",
      spongeType: "Citrus Zest Butter Sponge",
      creamType: "Meyer Lemon Curd & Toasted Italian Meringue",
      ingredients:
        "Fresh Meyer lemons, cultured French butter, pasteurized egg whites, cane sugar, flour, sea salt, candied lemon wheel.",
      allergens: "Contains eggs, dairy, and wheat (gluten).",
      storageInstructions:
        "Store at 2°C – 5°C. Enjoy within 24 hours while the toasted meringue remains light and structured.",
      altMain: "Lemon Meringue cake with golden torched Italian meringue peaks",
      altSecond: "Detail view of caramelized meringue peaks and lemon curd",
    },
    variants: [
      { sizeCm: 14, servingsVi: "4–6 người", servingsEn: "4–6 guests", flavorCode: "lemon", flavorVi: "Chanh Vàng Meyer Nguyên Bản", flavorEn: "Meyer Lemon Curd", priceVnd: 390000 },
      { sizeCm: 18, servingsVi: "8–10 người", servingsEn: "8–10 guests", flavorCode: "lemon", flavorVi: "Chanh Vàng Meyer 18cm", flavorEn: "Meyer Lemon Curd 18cm", priceVnd: 520000 },
    ],
  },
  {
    sku: "MDC-014",
    slug: "rose-garden",
    categorySlug: "premium-cakes",
    basePriceVnd: 520000,
    preparationHours: 6,
    isFeatured: false,
    isSeasonal: true,
    isMultiTier: false,
    occasions: ["anniversary", "wedding", "birthday", "gifting"],
    flavors: ["rose-lychee"],
    imageMain: "/images/cakes/rose-garden.jpg",
    imageAlt: "/images/cakes/rose-garden-alt.jpg",
    vi: {
      name: "Bánh kem hoa hồng",
      shortDescription:
        "Cảm hứng Ispahan kinh điển từ hương hoa hồng Damascus, vải thiều mọng nước và phúc bồn tử tươi.",
      description:
        "Bản tình ca nước Pháp mang sắc hồng tro đặc trưng của Maison de Cake. Kết hợp hương nước hoa hồng Damascus chưng cất tinh khiết, nhân vải thiều tươi giòn ngọt, mứt phúc bồn tử chua dịu và lớp kem bơ Thụy Sĩ màu Dusty Rose mịn màng điểm hoa hồng hữu cơ.",
      spongeType: "Cốt Hạnh Nhân & Hương Hoa Hồng",
      creamType: "Kem Bơ Thụy Sĩ & Mousse Vải Hoa Hồng",
      ingredients:
        "Vải thiều tươi, phúc bồn tử tươi, nước hoa hồng Damascus thực phẩm, bột hạnh nhân, bơ Pháp, kem tươi, đường mía, hoa hồng hữu cơ ăn được.",
      allergens: "Chứa hạnh nhân (hạt), sữa, trứng, lúa mì (gluten).",
      storageInstructions:
        "Bảo quản lạnh 2°C – 5°C. Để ngoài 15 phút trước khi dùng để hương hoa hồng và vải lan tỏa dịu nhẹ.",
      altMain: "Bánh Rose Garden tông hồng tro trang trí hoa hồng hữu cơ tinh tế",
      altSecond: "Cận cảnh sắc hồng phấn và cánh hoa hồng trên bánh Rose Garden",
    },
    en: {
      name: "Rose Garden",
      shortDescription:
        "Ispahan-inspired harmony of Damascus rosewater, juicy lychee, and bright raspberries in dusty-rose buttercream.",
      description:
        "A romantic homage to classic Parisian patisserie in Maison de Cake's signature Dusty Rose palette. Tender almond sponge layers with crisp lychee, tart raspberry compote, and Damascus rosewater Swiss buttercream adorned with organic rosebuds.",
      spongeType: "Almond & Damascus Rose Biscuit",
      creamType: "Dusty-Rose Swiss Buttercream & Lychee Mousse",
      ingredients:
        "Fresh lychee, raspberries, culinary Damascus rosewater, almond flour, French butter, heavy cream, cane sugar, organic edible rosebuds.",
      allergens: "Contains tree nuts (almond), dairy, eggs, and wheat (gluten).",
      storageInstructions:
        "Keep chilled at 2°C – 5°C. Temper 15 minutes before slicing to allow the delicate floral aroma to bloom.",
      altMain: "Rose Garden cake in dusty-rose buttercream with organic floral garnish",
      altSecond: "Close-up detail of Rose Garden buttercream florals and delicate tones",
    },
    variants: [
      { sizeCm: 14, servingsVi: "4–6 người", servingsEn: "4–6 guests", flavorCode: "rose-lychee", flavorVi: "Hoa Hồng, Vải & Phúc Bồn Tử", flavorEn: "Rose, Lychee & Raspberry", priceVnd: 520000 },
      { sizeCm: 18, servingsVi: "8–10 người", servingsEn: "8–10 guests", flavorCode: "rose-lychee", flavorVi: "Hoa Hồng, Vải & Phúc Bồn Tử 18cm", flavorEn: "Rose, Lychee & Raspberry 18cm", priceVnd: 680000 },
    ],
  },
  {
    sku: "MDC-015",
    slug: "celebration-royale",
    categorySlug: "premium-cakes",
    basePriceVnd: 850000,
    preparationHours: 24,
    isFeatured: false,
    isSeasonal: false,
    isMultiTier: true,
    occasions: ["wedding", "celebration", "anniversary", "birthday"],
    flavors: ["vanilla", "strawberry", "chocolate"],
    imageMain: "/images/cakes/celebration-royale.jpg",
    imageAlt: "/images/cakes/celebration-royale-alt.jpg",
    vi: {
      name: "Bánh kem nhiều tầng",
      shortDescription:
        "Bánh tiệc 2 tầng kiến trúc phủ kem bơ Thụy Sĩ vân bay hữu cơ, điểm hoa hồng vườn và lá vàng 24K.",
      description:
        "Tâm điểm cho những dấu mốc quan trọng — sinh nhật đặc biệt, lễ kỷ niệm hay tiệc đính hôn thân mật. Celebration Royale gồm 2 tầng bánh gia cố trụ thực phẩm chuyên dụng, hoàn thiện bằng đường bay palette-knife mềm mại trên nền kem bơ Thụy Sĩ, hoa tươi tuyển chọn theo ngày và vận chuyển lạnh chuyên biệt.",
      spongeType: "Tùy chọn Vani Madagascar / Socola Valrhona / Dâu Tây",
      creamType: "Kem Bơ Thụy Sĩ Cao Cấp Chịu Kết Cấu",
      ingredients:
        "Bơ lên men Normandy, vỏ vani Madagascar, mứt dâu Đà Lạt hoặc ganache Valrhona 70%, bột mì Pháp, trứng gà sạch, hoa hồng vườn hữu cơ, vàng lá 24K ăn được.",
      allergens: "Chứa sữa, trứng, lúa mì (gluten), có thể chứa hạt theo nhân bánh chọn.",
      storageInstructions:
        "Đặt trong ngăn mát rộng 2°C – 5°C. Bánh 2 tầng có trụ đỡ thực phẩm bên trong — vui lòng tháo trụ trước khi cắt từng tầng.",
      altMain: "Bánh 2 tầng Celebration Royale tông kem ngà điểm hoa hồng thanh lịch",
      altSecond: "Góc nhìn kiến trúc hai tầng và hoa trang trí của Celebration Royale",
    },
    en: {
      name: "Celebration Royale",
      shortDescription:
        "Architectural two-tier celebration cake finished in palette-knife Swiss buttercream, organic garden roses, and 24K gold.",
      description:
        "Designed as the centerpiece for milestone birthdays, engagements, and intimate weddings. Celebration Royale features two internally dowelled tiers finished with organic palette-knife strokes in ivory Swiss meringue buttercream, daily-curated florals, and specialized chilled delivery.",
      spongeType: "Choice of Madagascar Vanilla, Valrhona Chocolate, or Strawberry",
      creamType: "Structured Swiss Meringue Buttercream",
      ingredients:
        "Cultured Normandy butter, Madagascar vanilla beans, Da Lat strawberry compote or 70% Valrhona ganache, French flour, free-range eggs, organic roses, edible 24K gold leaf.",
      allergens: "Contains dairy, eggs, wheat (gluten), and optional tree nuts depending on filling.",
      storageInstructions:
        "Refrigerate at 2°C – 5°C. Contains internal food-safe support dowels — remove before slicing each tier.",
      altMain: "Celebration Royale two-tier ivory cake adorned with organic garden roses",
      altSecond: "Editorial detail of Celebration Royale textured buttercream and floral cascade",
    },
    variants: [
      { sizeCm: 18, servingsVi: "14–18 người (2 tầng: 18cm + 12cm)", servingsEn: "14–18 guests (2 tiers: 18cm + 12cm)", flavorCode: "vanilla", flavorVi: "Vani Madagascar & Dâu Đà Lạt", flavorEn: "Madagascar Vanilla & Strawberry", priceVnd: 850000 },
      { sizeCm: 20, servingsVi: "20–26 người (2 tầng: 20cm + 14cm)", servingsEn: "20–26 guests (2 tiers: 20cm + 14cm)", flavorCode: "chocolate", flavorVi: "Socola Valrhona 70% & Hạt Phỉ", flavorEn: "70% Valrhona Chocolate & Hazelnut", priceVnd: 1150000 },
      { sizeCm: 24, servingsVi: "30–40 người (2 tầng: 24cm + 16cm)", servingsEn: "30–40 guests (2 tiers: 24cm + 16cm)", flavorCode: "rose-lychee", flavorVi: "Hoa Hồng Vải & Phúc Bồn Tử", flavorEn: "Rose, Lychee & Raspberry", priceVnd: 1490000 },
    ],
  },
];

const DELIVERY_ZONES = [
  {
    code: "INNER_CORE",
    nameVi: "Nội thành Trung tâm (Q.1, Q.3, Thảo Điền, Bình Thạnh, Phú Nhuận)",
    nameEn: "Central Districts (D1, D3, Thao Dien, Binh Thanh, Phu Nhuan)",
    districts: ["Quận 1", "Quận 3", "Thảo Điền", "Bình Thạnh", "Phú Nhuận", "Quận 2"],
    baseFeeVnd: 35000,
    freeShippingThresholdVnd: 800000,
    multiTierSurchargeVnd: 45000,
    isSupported: true,
    estimatedMinutes: 35,
    sortOrder: 1,
  },
  {
    code: "INNER_EXTENDED",
    nameVi: "Nội thành Mở rộng (Q.4, Q.5, Q.7, Q.10, Tân Bình, Gò Vấp, TP. Thủ Đức)",
    nameEn: "Extended Urban (D4, D5, D7, D10, Tan Binh, Go Vap, Thu Duc)",
    districts: ["Quận 4", "Quận 5", "Quận 7", "Quận 10", "Tân Bình", "Gò Vấp", "TP. Thủ Đức"],
    baseFeeVnd: 55000,
    freeShippingThresholdVnd: 1200000,
    multiTierSurchargeVnd: 65000,
    isSupported: true,
    estimatedMinutes: 55,
    sortOrder: 2,
  },
  {
    code: "OUTER_SUBURB",
    nameVi: "Khu vực Ngoại thành (Q.12, Bình Tân, Nhà Bè, Tân Phú)",
    nameEn: "Outer Districts (D12, Binh Tan, Nha Be, Tan Phu)",
    districts: ["Quận 12", "Bình Tân", "Nhà Bè", "Tân Phú"],
    baseFeeVnd: 85000,
    freeShippingThresholdVnd: null,
    multiTierSurchargeVnd: 95000,
    isSupported: true,
    estimatedMinutes: 75,
    sortOrder: 3,
  },
  {
    code: "UNSUPPORTED_PROVINCE",
    nameVi: "Tỉnh thành khác / Huyện xa (Cần Giờ, Củ Chi — chưa hỗ trợ giao bánh kem lạnh)",
    nameEn: "Outside HCMC / Remote Suburbs (Not yet supported for chilled cake courier)",
    districts: ["Cần Giờ", "Củ Chi", "Bình Chánh xa", "Tỉnh khác"],
    baseFeeVnd: 0,
    freeShippingThresholdVnd: null,
    multiTierSurchargeVnd: 0,
    isSupported: false,
    estimatedMinutes: 0,
    sortOrder: 4,
  },
];

const DELIVERY_SLOTS = [
  {
    code: "MORNING_09_11",
    labelVi: "09:00 – 11:00 (Buổi sáng)",
    labelEn: "09:00 – 11:00 (Morning)",
    startTime: "09:00",
    endTime: "11:00",
    defaultCapacity: 6,
    cutoffMinutesBefore: 180,
    sortOrder: 1,
  },
  {
    code: "NOON_11_14",
    labelVi: "11:00 – 14:00 (Giữa trưa)",
    labelEn: "11:00 – 14:00 (Midday)",
    startTime: "11:00",
    endTime: "14:00",
    defaultCapacity: 6,
    cutoffMinutesBefore: 180,
    sortOrder: 2,
  },
  {
    code: "AFTERNOON_14_17",
    labelVi: "14:00 – 17:00 (Buổi chiều)",
    labelEn: "14:00 – 17:00 (Afternoon)",
    startTime: "14:00",
    endTime: "17:00",
    defaultCapacity: 7,
    cutoffMinutesBefore: 180,
    sortOrder: 3,
  },
  {
    code: "EVENING_17_20",
    labelVi: "17:00 – 20:00 (Buổi tối)",
    labelEn: "17:00 – 20:00 (Evening)",
    startTime: "17:00",
    endTime: "20:00",
    defaultCapacity: 5,
    cutoffMinutesBefore: 180,
    sortOrder: 4,
  },
];

async function main() {
  console.log("[seed] Seeding MAISON DE CAKE database...");

  // 1. Store settings
  await prisma.storeSettings.upsert({
    where: { id: "default" },
    update: {
      heroTitleVi: "Ngọt ngào cho mọi khoảnh khắc",
      heroTitleEn: "Sweet moments made fresh daily",
      heroSubtitleVi:
        "Bánh kem tươi nướng mỗi sáng từ nguyên liệu chọn lọc, giao nhanh trong ngày và nhận thiết kế theo yêu cầu.",
      heroSubtitleEn:
        "Freshly baked handcrafted cakes with natural fruit & silky cream — delivered chilled across the city or tailored in Cake Studio.",
    },
    create: { id: "default" },
  });

  // 2. Categories
  const categoryIdBySlug = new Map<string, string>();
  for (const cat of CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { sortOrder: cat.sortOrder, imageUrl: cat.imageUrl, isActive: true },
      create: {
        slug: cat.slug,
        sortOrder: cat.sortOrder,
        imageUrl: cat.imageUrl,
        isActive: true,
      },
    });
    categoryIdBySlug.set(cat.slug, record.id);

    for (const locale of [Locale.vi, Locale.en]) {
      const t = cat[locale];
      await prisma.categoryTranslation.upsert({
        where: { categoryId_locale: { categoryId: record.id, locale } },
        update: { name: t.name, description: t.description },
        create: {
          categoryId: record.id,
          locale,
          name: t.name,
          description: t.description,
        },
      });
    }
  }

  // 3. 15 Unique Cakes
  for (let i = 0; i < CAKES.length; i++) {
    const cake = CAKES[i];
    const categoryId = categoryIdBySlug.get(cake.categorySlug);
    if (!categoryId) throw new Error(`Missing category ${cake.categorySlug}`);

    const product = await prisma.product.upsert({
      where: { slug: cake.slug },
      update: {
        sku: cake.sku,
        categoryId,
        basePriceVnd: cake.basePriceVnd,
        preparationHours: cake.preparationHours,
        isFeatured: cake.isFeatured,
        isSeasonal: cake.isSeasonal,
        isMultiTier: cake.isMultiTier,
        occasions: cake.occasions,
        flavors: cake.flavors,
        sortOrder: i + 1,
      },
      create: {
        sku: cake.sku,
        slug: cake.slug,
        categoryId,
        basePriceVnd: cake.basePriceVnd,
        preparationHours: cake.preparationHours,
        isAvailable: true,
        isFeatured: cake.isFeatured,
        isSeasonal: cake.isSeasonal,
        isMultiTier: cake.isMultiTier,
        allowInscription: true,
        maxInscriptionChars: 40,
        occasions: cake.occasions,
        flavors: cake.flavors,
        sortOrder: i + 1,
      },
    });

    for (const locale of [Locale.vi, Locale.en]) {
      const t = cake[locale];
      await prisma.productTranslation.upsert({
        where: { productId_locale: { productId: product.id, locale } },
        update: {
          name: t.name,
          shortDescription: t.shortDescription,
          description: t.description,
          spongeType: t.spongeType,
          creamType: t.creamType,
          ingredients: t.ingredients,
          allergens: t.allergens,
          storageInstructions: t.storageInstructions,
        },
        create: {
          productId: product.id,
          locale,
          name: t.name,
          shortDescription: t.shortDescription,
          description: t.description,
          spongeType: t.spongeType,
          creamType: t.creamType,
          ingredients: t.ingredients,
          allergens: t.allergens,
          storageInstructions: t.storageInstructions,
        },
      });
    }

    // Images (replace cleanly for idempotent seeding)
    await prisma.productImage.deleteMany({ where: { productId: product.id } });
    await prisma.productImage.createMany({
      data: [
        {
          productId: product.id,
          url: cake.imageMain,
          altVi: cake.vi.altMain,
          altEn: cake.en.altMain,
          kind: ProductImageKind.MAIN,
          isPrimary: true,
          sortOrder: 1,
        },
        {
          productId: product.id,
          url: cake.imageAlt,
          altVi: cake.vi.altSecond,
          altEn: cake.en.altSecond,
          kind: ProductImageKind.DETAIL,
          isPrimary: false,
          sortOrder: 2,
        },
      ],
    });

    // Variants
    for (let vIdx = 0; vIdx < cake.variants.length; vIdx++) {
      const v = cake.variants[vIdx];
      const variantSku = `${cake.sku}-${v.sizeCm}-${v.flavorCode.toUpperCase()}`;
      await prisma.productVariant.upsert({
        where: { sku: variantSku },
        update: {
          sizeCm: v.sizeCm,
          servingsLabelVi: v.servingsVi,
          servingsLabelEn: v.servingsEn,
          flavorCode: v.flavorCode,
          flavorLabelVi: v.flavorVi,
          flavorLabelEn: v.flavorEn,
          priceVnd: v.priceVnd,
          sortOrder: vIdx + 1,
          isAvailable: true,
        },
        create: {
          productId: product.id,
          sku: variantSku,
          sizeCm: v.sizeCm,
          servingsLabelVi: v.servingsVi,
          servingsLabelEn: v.servingsEn,
          flavorCode: v.flavorCode,
          flavorLabelVi: v.flavorVi,
          flavorLabelEn: v.flavorEn,
          priceVnd: v.priceVnd,
          sortOrder: vIdx + 1,
          isAvailable: true,
        },
      });
    }
  }

  // Clean up legacy category slugs after all 15 products are reassigned
  const activeSlugs = CATEGORIES.map((c) => c.slug);
  await prisma.category.deleteMany({
    where: {
      slug: { notIn: activeSlugs },
      products: { none: {} },
    },
  });

  // 4. Custom Cake Studio Options
  const studioOptionBatches: Array<{
    group: CustomCakeOptionGroup;
    items: ReadonlyArray<{
      code: string;
      labelVi: string;
      labelEn: string;
      priceDeltaVnd: number;
      hex?: string;
    }>;
  }> = [
    { group: CustomCakeOptionGroup.SHAPE, items: STUDIO_SHAPES },
    {
      group: CustomCakeOptionGroup.DIAMETER,
      items: STUDIO_DIAMETERS.map((d) => ({
        code: `${d.cm}cm`,
        labelVi: d.labelVi,
        labelEn: d.labelEn,
        priceDeltaVnd: d.basePriceVnd,
      })),
    },
    {
      group: CustomCakeOptionGroup.TIER,
      items: STUDIO_TIERS.map((t) => ({
        code: `${t.count}-tier`,
        labelVi: t.labelVi,
        labelEn: t.labelEn,
        priceDeltaVnd: t.surchargeVnd,
      })),
    },
    { group: CustomCakeOptionGroup.SPONGE, items: STUDIO_SPONGES },
    { group: CustomCakeOptionGroup.FILLING, items: STUDIO_FILLINGS },
    { group: CustomCakeOptionGroup.CREAM, items: STUDIO_CREAMS },
    { group: CustomCakeOptionGroup.CREAM_COLOR, items: STUDIO_CREAM_COLORS },
    { group: CustomCakeOptionGroup.BORDER, items: STUDIO_BORDERS },
    { group: CustomCakeOptionGroup.TOPPING, items: STUDIO_TOPPINGS },
    { group: CustomCakeOptionGroup.FRUIT, items: STUDIO_FRUITS },
    { group: CustomCakeOptionGroup.FLOWER, items: STUDIO_FLOWERS },
    { group: CustomCakeOptionGroup.CANDLE, items: STUDIO_CANDLES },
    { group: CustomCakeOptionGroup.STYLE, items: STUDIO_STYLES },
  ];

  for (const batch of studioOptionBatches) {
    for (let idx = 0; idx < batch.items.length; idx++) {
      const item = batch.items[idx];
      await prisma.customCakeOption.upsert({
        where: { group_code: { group: batch.group, code: item.code } },
        update: {
          labelVi: item.labelVi,
          labelEn: item.labelEn,
          priceDeltaVnd: item.priceDeltaVnd,
          hexColor: item.hex ?? null,
          sortOrder: idx + 1,
          isAvailable: true,
        },
        create: {
          group: batch.group,
          code: item.code,
          labelVi: item.labelVi,
          labelEn: item.labelEn,
          priceDeltaVnd: item.priceDeltaVnd,
          hexColor: item.hex ?? null,
          sortOrder: idx + 1,
          isAvailable: true,
        },
      });
    }
  }

  // 5. Delivery Zones
  for (const z of DELIVERY_ZONES) {
    await prisma.deliveryZone.upsert({
      where: { code: z.code },
      update: z,
      create: z,
    });
  }

  // 6. Delivery Slots & 30-day Production Capacity
  const slots = [];
  for (const s of DELIVERY_SLOTS) {
    const slot = await prisma.deliverySlot.upsert({
      where: { code: s.code },
      update: s,
      create: s,
    });
    slots.push(slot);
  }

  const todayVn = getVietnamClock().dateStr;
  for (let dayOffset = 0; dayOffset < 30; dayOffset++) {
    const date = addDaysToYmd(todayVn, dayOffset);
    await prisma.productionCapacity.upsert({
      where: { date_slotKey: { date, slotKey: "DAILY" } },
      update: {},
      create: {
        date,
        slotKey: "DAILY",
        slotId: null,
        maxCakes: 24,
        bookedCakes: 0,
        isClosed: false,
        allowRushOrders: true,
      },
    });
    for (const slot of slots) {
      await prisma.productionCapacity.upsert({
        where: { date_slotKey: { date, slotKey: slot.id } },
        update: {},
        create: {
          date,
          slotKey: slot.id,
          slotId: slot.id,
          maxCakes: slot.defaultCapacity,
          bookedCakes: 0,
          isClosed: false,
          allowRushOrders: true,
        },
      });
    }
  }

  // 7. Demo Promotions / Coupons (real configurable vouchers)
  const now = new Date();
  const nextYear = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

  await prisma.coupon.upsert({
    where: { code: "MAISON10" },
    update: {},
    create: {
      code: "MAISON10",
      descriptionVi: "Giảm 10% (tối đa 120.000đ) cho đơn bánh từ 400.000đ",
      descriptionEn: "10% off (up to 120,000 VND) on orders from 400,000 VND",
      discountType: CouponDiscountType.PERCENTAGE,
      discountValue: 10,
      minOrderVnd: 400000,
      maxDiscountVnd: 120000,
      startsAt: new Date(now.getTime() - 24 * 60 * 60 * 1000),
      endsAt: nextYear,
      usageLimit: 500,
      perUserLimit: 3,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: "WELCOME50K" },
    update: {},
    create: {
      code: "WELCOME50K",
      descriptionVi: "Giảm trực tiếp 50.000đ cho đơn hàng đầu tiên từ 350.000đ",
      descriptionEn: "50,000 VND off your first order from 350,000 VND",
      discountType: CouponDiscountType.FIXED_AMOUNT,
      discountValue: 50000,
      minOrderVnd: 350000,
      maxDiscountVnd: 50000,
      startsAt: new Date(now.getTime() - 24 * 60 * 60 * 1000),
      endsAt: nextYear,
      usageLimit: 1000,
      perUserLimit: 1,
      isActive: true,
    },
  });

  console.log("[seed] Completed: 5 categories, 15 unique cakes, studio options, zones, 30-day capacity & coupons.");
}

main()
  .catch((err) => {
    console.error("[seed] Failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
