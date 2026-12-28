export type StudioShape = "ROUND" | "SQUARE" | "HEART";
export type StudioDiameter = 12 | 16 | 20 | 24;
export type StudioTiers = 1 | 2 | 3;

export interface StudioOptionDef {
  code: string;
  labelVi: string;
  labelEn: string;
  priceDeltaVnd: number;
  hex?: string;
  accentHex?: string;
  descriptionVi?: string;
  descriptionEn?: string;
}

export const STUDIO_SHAPES: readonly StudioOptionDef[] = [
  { code: "ROUND", labelVi: "Tròn cổ điển", labelEn: "Classic Round", priceDeltaVnd: 0 },
  { code: "SQUARE", labelVi: "Vuông kiến trúc", labelEn: "Architectural Square", priceDeltaVnd: 45000 },
  { code: "HEART", labelVi: "Trái tim lãng mạn", labelEn: "Romantic Heart", priceDeltaVnd: 55000 },
];

export const STUDIO_DIAMETERS: ReadonlyArray<{
  cm: StudioDiameter;
  labelVi: string;
  labelEn: string;
  servingsVi: string;
  servingsEn: string;
  basePriceVnd: number;
  maxInscriptionChars: number;
}> = [
  {
    cm: 12,
    labelVi: "12 cm · Petite",
    labelEn: "12 cm · Petite",
    servingsVi: "2–4 người",
    servingsEn: "2–4 guests",
    basePriceVnd: 320000,
    maxInscriptionChars: 18,
  },
  {
    cm: 16,
    labelVi: "16 cm · Classique",
    labelEn: "16 cm · Classique",
    servingsVi: "6–8 người",
    servingsEn: "6–8 guests",
    basePriceVnd: 440000,
    maxInscriptionChars: 28,
  },
  {
    cm: 20,
    labelVi: "20 cm · Salon",
    labelEn: "20 cm · Salon",
    servingsVi: "10–14 người",
    servingsEn: "10–14 guests",
    basePriceVnd: 620000,
    maxInscriptionChars: 40,
  },
  {
    cm: 24,
    labelVi: "24 cm · Grand",
    labelEn: "24 cm · Grand",
    servingsVi: "16–22 người",
    servingsEn: "16–22 guests",
    basePriceVnd: 840000,
    maxInscriptionChars: 54,
  },
];

export const STUDIO_TIERS: ReadonlyArray<{
  count: StudioTiers;
  labelVi: string;
  labelEn: string;
  surchargeVnd: number;
  minDiameterCm: StudioDiameter;
}> = [
  { count: 1, labelVi: "1 Tầng", labelEn: "1 Tier", surchargeVnd: 0, minDiameterCm: 12 },
  { count: 2, labelVi: "2 Tầng (cần đế ≥ 16cm)", labelEn: "2 Tiers (base ≥ 16cm)", surchargeVnd: 340000, minDiameterCm: 16 },
  { count: 3, labelVi: "3 Tầng (cần đế ≥ 20cm · Báo giá)", labelEn: "3 Tiers (base ≥ 20cm · Quote)", surchargeVnd: 780000, minDiameterCm: 20 },
];

export const STUDIO_SPONGES: readonly StudioOptionDef[] = [
  { code: "madagascar-vanilla", labelVi: "Genoise Vani Madagascar", labelEn: "Madagascar Vanilla Genoise", priceDeltaVnd: 0, hex: "#F5E4BE" },
  { code: "valrhona-cocoa", labelVi: "Cốt Socola Valrhona 70%", labelEn: "70% Valrhona Dark Cocoa", priceDeltaVnd: 40000, hex: "#4E3024" },
  { code: "uji-matcha", labelVi: "Chiffon Trà Xanh Uji", labelEn: "Uji Ceremonial Matcha Chiffon", priceDeltaVnd: 45000, hex: "#8FA373" },
  { code: "red-velvet", labelVi: "Cốt Red Velvet Cacao Đỏ", labelEn: "Artisanal Red Velvet", priceDeltaVnd: 35000, hex: "#9E363A" },
  { code: "earl-grey", labelVi: "Bông Lan Trà Bá Tước", labelEn: "Bergamot Earl Grey Sponge", priceDeltaVnd: 35000, hex: "#CBB59B" },
  { code: "sicilian-pistachio", labelVi: "Cốt Hạt Dẻ Cười Sicily", labelEn: "Sicilian Pistachio Sponge", priceDeltaVnd: 75000, hex: "#A8B89C" },
];

export const STUDIO_FILLINGS: readonly StudioOptionDef[] = [
  { code: "strawberry-compote", labelVi: "Mứt Dâu Đà Lạt Nấu Chậm", labelEn: "Slow-Cooked Da Lat Strawberry Compote", priceDeltaVnd: 35000, hex: "#B94452" },
  { code: "dark-ganache", labelVi: "Ganache Socola Đen Bỉ", labelEn: "Belgian Dark Chocolate Ganache", priceDeltaVnd: 45000, hex: "#382119" },
  { code: "passion-mango", labelVi: "Chanh Dây & Xoài Cát Hòa Lộc", labelEn: "Passionfruit & Hoa Loc Mango Curd", priceDeltaVnd: 35000, hex: "#E6A942" },
  { code: "pistachio-praline", labelVi: "Praline Hạt Dẻ Cười & Feuilletine", labelEn: "Pistachio Praline & Feuilletine Crunch", priceDeltaVnd: 85000, hex: "#91A37F" },
  { code: "rose-lychee", labelVi: "Vải Thiều & Phúc Bồn Tử Hoa Hồng", labelEn: "Lychee, Raspberry & Rosewater Compote", priceDeltaVnd: 55000, hex: "#C98792" },
  { code: "salted-caramel", labelVi: "Caramel Muối Biển & Biscoff", labelEn: "Sea Salt Caramel & Speculoos", priceDeltaVnd: 40000, hex: "#BA7B45" },
];

export const STUDIO_CREAMS: readonly StudioOptionDef[] = [
  { code: "chantilly", labelVi: "Kem Tươi Chantilly (ít ngọt)", labelEn: "Light Whipped Chantilly", priceDeltaVnd: 0 },
  { code: "swiss-buttercream", labelVi: "Kem Bơ Thụy Sĩ (giữ dáng tốt)", labelEn: "Silky Swiss Meringue Buttercream", priceDeltaVnd: 50000 },
  { code: "mascarpone", labelVi: "Kem Phô Mai Mascarpone Ý", labelEn: "Italian Mascarpone Cream", priceDeltaVnd: 65000 },
  { code: "cream-cheese", labelVi: "Kem Phô Mai Thanh Nhẹ", labelEn: "Velvet Cream Cheese Frosting", priceDeltaVnd: 55000 },
];

export const STUDIO_CREAM_COLORS: readonly StudioOptionDef[] = [
  { code: "ivory", labelVi: "Kem Ngà Ivory", labelEn: "Ivory Cream", priceDeltaVnd: 0, hex: "#F7F1E5" },
  { code: "dusty-rose", labelVi: "Hồng Phấn Dusty Rose", labelEn: "Dusty Rose", priceDeltaVnd: 20000, hex: "#DFB8BE" },
  { code: "pistachio-mist", labelVi: "Xanh Pistachio Nhạt", labelEn: "Pistachio Mist", priceDeltaVnd: 20000, hex: "#CDD7C2" },
  { code: "espresso-cocoa", labelVi: "Nâu Cacao Espresso", labelEn: "Espresso Cocoa", priceDeltaVnd: 25000, hex: "#5C4035" },
  { code: "champagne-blush", labelVi: "Hồng Đào Champagne", labelEn: "Champagne Blush", priceDeltaVnd: 20000, hex: "#EED6C4" },
  { code: "lavender-milk", labelVi: "Tím Sữa Việt Quất", labelEn: "Blueberry Milk", priceDeltaVnd: 20000, hex: "#D6CEE0" },
  { code: "charcoal-velvet", labelVi: "Than Cacao Đen Huyền", labelEn: "Noir Velvet", priceDeltaVnd: 35000, hex: "#2B2220" },
];

export const STUDIO_BORDERS: readonly StudioOptionDef[] = [
  { code: "smooth", labelVi: "Trơn tối giản (Palette Knife)", labelEn: "Minimalist Smooth", priceDeltaVnd: 0 },
  { code: "pearls", labelVi: "Viền ngọc trai kem bơ", labelEn: "Piped Buttercream Pearls", priceDeltaVnd: 30000 },
  { code: "lambeth", labelVi: "Bắt sò cổ điển Lambeth", labelEn: "Vintage Lambeth Scallop", priceDeltaVnd: 75000 },
  { code: "ribbon-swirl", labelVi: "Vân lụa gợn sóng hữu cơ", labelEn: "Organic Textured Wave", priceDeltaVnd: 40000 },
  { code: "gold-rim", labelVi: "Viền dát vàng lá 24K ăn được", labelEn: "Edible 24K Gold Leaf Rim", priceDeltaVnd: 110000 },
];

export const STUDIO_TOPPINGS: readonly StudioOptionDef[] = [
  { code: "macarons", labelVi: "3 Macaron Pháp thủ công", labelEn: "3 Artisanal French Macarons", priceDeltaVnd: 65000, hex: "#D8A3AD" },
  { code: "meringue-kisses", labelVi: "Kẹo Meringue nướng giòn", labelEn: "Crisp Meringue Kisses", priceDeltaVnd: 35000, hex: "#FAF5EE" },
  { code: "gold-leaf", labelVi: "Vàng lá 24K ăn được", labelEn: "Edible 24K Gold Leaf Flakes", priceDeltaVnd: 95000, hex: "#D9B36C" },
  { code: "chocolate-shards", labelVi: "Mảnh Socola Valrhona nghệ thuật", labelEn: "Sculpted Valrhona Chocolate Shards", priceDeltaVnd: 55000, hex: "#3D241C" },
  { code: "sugar-pearls", labelVi: "Ngọc trai đường ánh xà cừ", labelEn: "Pearlescent Sugar Pearls", priceDeltaVnd: 30000, hex: "#F0EAE1" },
  { code: "crushed-pistachio", labelVi: "Hạt dẻ cười Sicily rang vỡ", labelEn: "Roasted Sicilian Pistachio Crumb", priceDeltaVnd: 50000, hex: "#8FA876" },
];

export const STUDIO_FRUITS: readonly StudioOptionDef[] = [
  { code: "strawberries", labelVi: "Dâu tây Đà Lạt tươi", labelEn: "Fresh Da Lat Strawberries", priceDeltaVnd: 55000, hex: "#C23B46" },
  { code: "blueberries", labelVi: "Việt quất hữu cơ", labelEn: "Organic Blueberries", priceDeltaVnd: 60000, hex: "#434E75" },
  { code: "raspberries", labelVi: "Phúc bồn tử tươi", labelEn: "Fresh Raspberries", priceDeltaVnd: 75000, hex: "#B52B49" },
  { code: "figs", labelVi: "Sung Mỹ cắt lát", labelEn: "Fresh Sliced Figs", priceDeltaVnd: 80000, hex: "#763A56" },
  { code: "mango-rose", labelVi: "Hoa hồng xoài Hòa Lộc", labelEn: "Sculpted Hoa Loc Mango Rose", priceDeltaVnd: 50000, hex: "#E6A532" },
];

export const STUDIO_FLOWERS: readonly StudioOptionDef[] = [
  { code: "garden-roses", labelVi: "Hoa hồng vườn hữu cơ tông hồng phấn", labelEn: "Organic Dusty-Rose Garden Roses", priceDeltaVnd: 90000, hex: "#C98792" },
  { code: "chamomile", labelVi: "Hoa cúc họa mi ăn được", labelEn: "Edible Wild Chamomile", priceDeltaVnd: 45000, hex: "#F7F3E6" },
  { code: "dried-petals", labelVi: "Cánh hoa hồng sấy khô Pháp", labelEn: "Dried French Rose Petals", priceDeltaVnd: 40000, hex: "#B56A78" },
  { code: "orchid-spray", labelVi: "Nhánh lan hồ điệp trắng tối giản", labelEn: "Minimalist White Phalaenopsis Accent", priceDeltaVnd: 120000, hex: "#FBF9F5" },
];

export const STUDIO_CANDLES: readonly StudioOptionDef[] = [
  { code: "beeswax-taper", labelVi: "Nến sáp ong thanh mảnh (6 cây)", labelEn: "Slender Beeswax Tapers (6 pcs)", priceDeltaVnd: 35000, hex: "#D6BC8D" },
  { code: "rose-gold-numeral", labelVi: "Nến số tuổi tông Rose Gold", labelEn: "Rose-Gold Numeral Candle", priceDeltaVnd: 30000, hex: "#C98792" },
  { code: "ivory-spiral", labelVi: "Nến xoắn kem ngà kiểu Pháp", labelEn: "French Ivory Spiral Candles", priceDeltaVnd: 40000, hex: "#EDE4D4" },
];

export const STUDIO_STYLES: readonly StudioOptionDef[] = [
  { code: "minimalist-french", labelVi: "Tối giản Pháp (Editorial)", labelEn: "Minimalist French Editorial", priceDeltaVnd: 0 },
  { code: "vintage-lambeth", labelVi: "Cổ điển Hoàng Gia Lambeth", labelEn: "Vintage Lambeth Piped", priceDeltaVnd: 80000 },
  { code: "botanical-garden", labelVi: "Vườn Hoa Hữu Cơ (Botanical)", labelEn: "Organic Botanical Garden", priceDeltaVnd: 65000 },
  { code: "sculptural-modern", labelVi: "Điêu khắc Đương Đại (Palette)", labelEn: "Sculptural Palette-Knife Modern", priceDeltaVnd: 70000 },
];

export const STUDIO_INSCRIPTION_COLORS: readonly StudioOptionDef[] = [
  { code: "espresso", labelVi: "Nâu Espresso", labelEn: "Deep Espresso", priceDeltaVnd: 0, hex: "#34241F" },
  { code: "ivory", labelVi: "Kem Ngà", labelEn: "Ivory Cream", priceDeltaVnd: 0, hex: "#FAF7F2" },
  { code: "dusty-rose", labelVi: "Hồng Tro", labelEn: "Dusty Rose", priceDeltaVnd: 0, hex: "#B36874" },
  { code: "gold", labelVi: "Vàng Champagne", labelEn: "Champagne Gold", priceDeltaVnd: 15000, hex: "#B89146" },
  { code: "sage", labelVi: "Xanh Pistachio", labelEn: "Pistachio Sage", priceDeltaVnd: 0, hex: "#6F8362" },
];

export interface CustomCakeConfiguration {
  title?: string;
  shape: StudioShape;
  diameterCm: StudioDiameter;
  tiers: StudioTiers;
  spongeFlavor: string;
  fillingFlavor: string;
  creamType: string;
  creamColorHex: string;
  borderStyle: string;
  toppings: string[];
  fruits: string[];
  flowers: string[];
  candles: string[];
  inscriptionText: string;
  inscriptionColorHex: string;
  decorationStyle: string;
  referenceImageUrl?: string | null;
  notes?: string | null;
}

export interface CustomCakeValidationIssue {
  field: string;
  code: string;
  messageVi: string;
  messageEn: string;
}

export interface CustomCakeEvaluation {
  valid: boolean;
  issues: CustomCakeValidationIssue[];
  estimatedPriceVnd: number;
  requiresQuote: boolean;
  quoteReasonsVi: string[];
  quoteReasonsEn: string[];
  depositRequiredVnd: number;
  maxInscriptionChars: number;
  isMultiTier: boolean;
  preparationHours: number;
  breakdown: {
    baseDiameterVnd: number;
    shapeVnd: number;
    tiersVnd: number;
    spongeVnd: number;
    fillingVnd: number;
    creamVnd: number;
    creamColorVnd: number;
    borderVnd: number;
    styleVnd: number;
    toppingsVnd: number;
    fruitsVnd: number;
    flowersVnd: number;
    candlesVnd: number;
    inscriptionColorVnd: number;
  };
}

export function evaluateCustomCake(
  config: CustomCakeConfiguration,
  options?: { depositThresholdVnd?: number; depositPercentage?: number }
): CustomCakeEvaluation {
  const issues: CustomCakeValidationIssue[] = [];
  const quoteReasonsVi: string[] = [];
  const quoteReasonsEn: string[] = [];

  const diameterDef =
    STUDIO_DIAMETERS.find((d) => d.cm === config.diameterCm) ??
    STUDIO_DIAMETERS[1];
  const tierDef =
    STUDIO_TIERS.find((t) => t.count === config.tiers) ?? STUDIO_TIERS[0];
  const shapeDef = STUDIO_SHAPES.find((s) => s.code === config.shape);
  const spongeDef = STUDIO_SPONGES.find((s) => s.code === config.spongeFlavor);
  const fillingDef = STUDIO_FILLINGS.find(
    (f) => f.code === config.fillingFlavor
  );
  const creamDef = STUDIO_CREAMS.find((c) => c.code === config.creamType);
  const creamColorDef = STUDIO_CREAM_COLORS.find(
    (c) => c.hex?.toLowerCase() === config.creamColorHex.toLowerCase()
  );
  const borderDef = STUDIO_BORDERS.find((b) => b.code === config.borderStyle);
  const styleDef = STUDIO_STYLES.find((s) => s.code === config.decorationStyle);
  const inscColorDef = STUDIO_INSCRIPTION_COLORS.find(
    (c) => c.hex?.toLowerCase() === config.inscriptionColorHex.toLowerCase()
  );

  // Rule 1: Valid core options
  if (!shapeDef) {
    issues.push({
      field: "shape",
      code: "INVALID_SHAPE",
      messageVi: "Hình dạng bánh không hợp lệ.",
      messageEn: "Invalid cake shape.",
    });
  }
  if (!spongeDef) {
    issues.push({
      field: "spongeFlavor",
      code: "INVALID_SPONGE",
      messageVi: "Hương vị cốt bánh không được hỗ trợ.",
      messageEn: "Unsupported sponge flavor.",
    });
  }
  if (!fillingDef) {
    issues.push({
      field: "fillingFlavor",
      code: "INVALID_FILLING",
      messageVi: "Nhân bánh không được hỗ trợ.",
      messageEn: "Unsupported filling.",
    });
  }
  if (!creamDef) {
    issues.push({
      field: "creamType",
      code: "INVALID_CREAM",
      messageVi: "Loại kem phủ không hợp lệ.",
      messageEn: "Invalid cream type.",
    });
  }

  // Rule 2: Diameter vs Tier structural compatibility
  if (config.diameterCm < tierDef.minDiameterCm) {
    issues.push({
      field: "tiers",
      code: "INCOMPATIBLE_TIER_DIAMETER",
      messageVi: `Bánh ${config.tiers} tầng yêu cầu đường kính tầng đế tối thiểu ${tierDef.minDiameterCm}cm để đảm bảo kết cấu an toàn khi vận chuyển.`,
      messageEn: `A ${config.tiers}-tier cake requires a base diameter of at least ${tierDef.minDiameterCm}cm for structural stability.`,
    });
  }

  // Rule 3: Heart shape structural limit
  if (config.shape === "HEART" && config.tiers >= 3) {
    issues.push({
      field: "shape",
      code: "HEART_MAX_TWO_TIERS",
      messageVi: "Bánh hình trái tim chỉ hỗ trợ tối đa 2 tầng để giữ phom cân đối.",
      messageEn: "Heart-shaped cakes support at most 2 tiers for balanced structure.",
    });
  }
  if (config.shape === "HEART" && config.diameterCm === 12 && config.tiers > 1) {
    issues.push({
      field: "diameterCm",
      code: "HEART_PETITE_SINGLE_TIER",
      messageVi: "Bánh trái tim 12cm chỉ sản xuất 1 tầng.",
      messageEn: "12cm heart cakes are single-tier only.",
    });
  }

  // Rule 4: Whipped Chantilly cannot safely support 2+ tiers or Vintage Lambeth piping
  if (config.creamType === "chantilly" && config.tiers >= 2) {
    issues.push({
      field: "creamType",
      code: "CHANTILLY_MULTITIER_UNSUPPORTED",
      messageVi: "Kem tươi Chantilly quá mềm cho bánh nhiều tầng — vui lòng chọn Kem Bơ Thụy Sĩ hoặc Mascarpone.",
      messageEn: "Light Chantilly is too soft for multi-tier cakes — please choose Swiss Buttercream or Mascarpone.",
    });
  }
  if (
    config.creamType === "chantilly" &&
    (config.borderStyle === "lambeth" || config.decorationStyle === "vintage-lambeth")
  ) {
    issues.push({
      field: "borderStyle",
      code: "LAMBETH_REQUIRES_BUTTERCREAM",
      messageVi: "Kỹ thuật bắt sò Lambeth yêu cầu Kem Bơ Thụy Sĩ hoặc Cream Cheese để giữ nét sắc.",
      messageEn: "Vintage Lambeth piping requires Swiss Buttercream or Cream Cheese to hold crisp lines.",
    });
  }

  // Rule 5: Inscription length cap by surface area
  const trimmedInscription = (config.inscriptionText ?? "").trim();
  const maxInscriptionChars =
    config.shape === "HEART"
      ? Math.max(14, diameterDef.maxInscriptionChars - 6)
      : diameterDef.maxInscriptionChars;

  if (trimmedInscription.length > maxInscriptionChars) {
    issues.push({
      field: "inscriptionText",
      code: "INSCRIPTION_TOO_LONG",
      messageVi: `Nội dung viết trên bánh ${config.diameterCm}cm tối đa ${maxInscriptionChars} ký tự (hiện tại ${trimmedInscription.length}).`,
      messageEn: `Inscription on a ${config.diameterCm}cm cake is limited to ${maxInscriptionChars} characters (currently ${trimmedInscription.length}).`,
    });
  }

  // Rule 6: Topping/Fruit/Flower density cap
  const uniqueToppings = Array.from(new Set(config.toppings));
  const uniqueFruits = Array.from(new Set(config.fruits));
  const uniqueFlowers = Array.from(new Set(config.flowers));
  const uniqueCandles = Array.from(new Set(config.candles));

  if (uniqueToppings.length > 3) {
    issues.push({
      field: "toppings",
      code: "MAX_TOPPINGS",
      messageVi: "Vui lòng chọn tối đa 3 loại topping để giữ bố cục hài hòa.",
      messageEn: "Please select at most 3 toppings to preserve visual harmony.",
    });
  }
  if (uniqueFruits.length > 3) {
    issues.push({
      field: "fruits",
      code: "MAX_FRUITS",
      messageVi: "Vui lòng chọn tối đa 3 loại trái cây tươi.",
      messageEn: "Please select at most 3 fresh fruit selections.",
    });
  }
  if (uniqueFlowers.length > 2) {
    issues.push({
      field: "flowers",
      code: "MAX_FLOWERS",
      messageVi: "Vui lòng chọn tối đa 2 dòng hoa trang trí.",
      messageEn: "Please select at most 2 floral garnishes.",
    });
  }

  const sumOptions = (codes: string[], list: readonly StudioOptionDef[]) =>
    codes.reduce(
      (sum, code) => sum + (list.find((o) => o.code === code)?.priceDeltaVnd ?? 0),
      0
    );

  // Price calculation (integer VND)
  const tierMultiplier = config.tiers === 1 ? 1 : config.tiers === 2 ? 1.35 : 1.8;
  const breakdown = {
    baseDiameterVnd: diameterDef.basePriceVnd,
    shapeVnd: shapeDef?.priceDeltaVnd ?? 0,
    tiersVnd: tierDef.surchargeVnd,
    spongeVnd: Math.round((spongeDef?.priceDeltaVnd ?? 0) * tierMultiplier),
    fillingVnd: Math.round((fillingDef?.priceDeltaVnd ?? 0) * tierMultiplier),
    creamVnd: Math.round((creamDef?.priceDeltaVnd ?? 0) * tierMultiplier),
    creamColorVnd: creamColorDef?.priceDeltaVnd ?? 0,
    borderVnd: Math.round((borderDef?.priceDeltaVnd ?? 0) * (config.tiers > 1 ? 1.4 : 1)),
    styleVnd: styleDef?.priceDeltaVnd ?? 0,
    toppingsVnd: sumOptions(uniqueToppings, STUDIO_TOPPINGS),
    fruitsVnd: sumOptions(uniqueFruits, STUDIO_FRUITS),
    flowersVnd: sumOptions(uniqueFlowers, STUDIO_FLOWERS),
    candlesVnd: sumOptions(uniqueCandles, STUDIO_CANDLES),
    inscriptionColorVnd: inscColorDef?.priceDeltaVnd ?? 0,
  };

  // Round to nearest 1,000 VND cleanly
  const rawTotal = Object.values(breakdown).reduce((acc, v) => acc + v, 0);
  const estimatedPriceVnd = Math.round(rawTotal / 1000) * 1000;

  // Complexity & Quote rule
  if (config.tiers >= 3) {
    quoteReasonsVi.push("Bánh 3 tầng yêu cầu thợ trưởng xác nhận kết cấu và lịch giao chuyên dụng.");
    quoteReasonsEn.push("3-tier cakes require Head Pastry Chef structural and delivery review.");
  }
  if (config.referenceImageUrl && config.tiers >= 2) {
    quoteReasonsVi.push("Bánh nhiều tầng kèm ảnh tham khảo thiết kế riêng cần báo giá chính xác.");
    quoteReasonsEn.push("Multi-tier designs with a custom reference photo require bespoke quoting.");
  }
  if (estimatedPriceVnd >= 1800000) {
    quoteReasonsVi.push("Thiết kế cao cấp trên 1.800.000đ cần tư vấn xác nhận nguyên liệu tươi theo ngày.");
    quoteReasonsEn.push("Haute designs above 1,800,000 VND require chef confirmation of seasonal ingredients.");
  }
  const requiresQuote = quoteReasonsVi.length > 0;

  // Deposit calculation
  const depositThresholdVnd = options?.depositThresholdVnd ?? 1000000;
  const depositPercentage = options?.depositPercentage ?? 50;
  const depositRequiredVnd =
    estimatedPriceVnd >= depositThresholdVnd || config.tiers >= 2
      ? Math.round((estimatedPriceVnd * depositPercentage) / 100 / 1000) * 1000
      : 0;

  const preparationHours =
    config.tiers >= 3 ? 48 : config.tiers === 2 ? 24 : config.referenceImageUrl ? 12 : 6;

  return {
    valid: issues.length === 0,
    issues,
    estimatedPriceVnd,
    requiresQuote,
    quoteReasonsVi,
    quoteReasonsEn,
    depositRequiredVnd,
    maxInscriptionChars,
    isMultiTier: config.tiers >= 2,
    preparationHours,
    breakdown,
  };
}
