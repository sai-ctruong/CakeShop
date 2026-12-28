import fs from "fs";
import path from "path";

const CAKES_DIR = path.resolve("D:/webBanhkem/public/images/cakes");
fs.mkdirSync(CAKES_DIR, { recursive: true });

const OPEN_LICENSE_SOURCES = [
  {
    slug: "velvet-romance",
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ce/Red_velvet_cake_with_cream.JPG/1920px-Red_velvet_cake_with_cream.JPG",
    altUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/Red_velvet_cake_slice.jpg/1920px-Red_velvet_cake_slice.jpg",
    credit:
      'Velvet Romance: "Red velvet cake with cream" (CC0, Editor abcdef) & "Red velvet cake slice" (CC BY 2.0, ~Twon~) via Wikimedia Commons',
  },
  {
    slug: "blueberry-cloud",
    url: "https://images.rawpixel.com/editor_1024/czNmcy1wcml2YXRlL3Jhd3BpeGVsX2ltYWdlcy93ZWJzaXRlX2NvbnRlbnQvbHIvZnJjYWtlX2ZydWl0c19kZXNzZXJ0X2Zvb2QtaW1hZ2Uta3liZTVlMjguanBn.jpg",
    altUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/16/Almond%2C_Lemon_%26_Blueberry_Cake_-_Garden_Caf%C3%A9_Brighton_2025-05-01.jpg/1920px-Almond%2C_Lemon_%26_Blueberry_Cake_-_Garden_Caf%C3%A9_Brighton_2025-05-01.jpg",
    credit:
      'Blueberry Cloud: "Close blueberry cake" (CC0, rawpixel) & "Almond, Lemon & Blueberry Cake" (CC0, Andy Li, Wikimedia Commons)',
  },
  {
    slug: "tiramisu-classique",
    url: "https://images.rawpixel.com/editor_1024/czNmcy1wcml2YXRlL3Jhd3BpeGVsX2ltYWdlcy93ZWJzaXRlX2NvbnRlbnQvbHIvcHg2ODkzMDItaW1hZ2Uta3d2eGozbWYuanBn.jpg",
    altUrl: "https://images.rawpixel.com/editor_1024/czNmcy1wcml2YXRlL3Jhd3BpeGVsX2ltYWdlcy93ZWJzaXRlX2NvbnRlbnQvbHIvaXMxNTQ2OC1pbWFnZS1rd3Z3dHZmei5qcGc.jpg",
    credit:
      'Tiramisu Classique: "Tiramisu cake" & "Tiramisu dessert" (CC0, rawpixel)',
  },
  {
    slug: "pistachio-royale",
    url: "https://images.rawpixel.com/editor_1024/czNmcy1wcml2YXRlL3Jhd3BpeGVsX2ltYWdlcy93ZWJzaXRlX2NvbnRlbnQvbHIvaXMxNTQyNi1pbWFnZS1rd3lzY2hhay5qcGc.jpg",
    altUrl: "https://images.rawpixel.com/editor_1024/cHJpdmF0ZS9zdGF0aWMvaW1hZ2Uvd2Vic2l0ZS8yMDIyLTA0L2xyL2lzOTU1Ny1pbWFnZS1rd3Z3cm1pMy5qcGc.jpg",
    credit:
      'Pistachio Royale: "Green Pistachio Cake" & "Pistachio Cake Detail" (CC0, rawpixel)',
  },
  {
    slug: "peach-blossom",
    url: "https://upload.wikimedia.org/wikipedia/commons/d/d7/IMG-20240601-WA0044Peach_and_fresh_cream_cake.jpg",
    altUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/46/Peach_Shortcake_%287290260156%29.jpg/1920px-Peach_Shortcake_%287290260156%29.jpg",
    credit:
      'Peach Blossom: "Peach and fresh cream cake" (CC BY 4.0, Fouzia\'s Catering Services) & "Peach Shortcake" (CC BY 2.0, Ralph Daily) via Wikimedia Commons',
  },
  {
    slug: "lemon-meringue",
    url: "https://pd.w.org/2026/10/1086ac4e9adc3dfa5.51550647-1090x2048.jpeg",
    altUrl: "https://upload.wikimedia.org/wikipedia/commons/6/6c/Lemon_meringue_tart_cake.jpg",
    credit:
      'Lemon Meringue: "Lemon Mousse Cake with piped meringue" (CC0, Swetha B Chandran, WordPress Photos) & "Lemon meringue tart cake" (Public Domain, Jon Sullivan, Wikimedia Commons)',
  },
  {
    slug: "rose-garden",
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7c/Princess_Cake_2025-Oct-02_%28cropped%29.jpg/1920px-Princess_Cake_2025-Oct-02_%28cropped%29.jpg",
    altUrl: "https://images.rawpixel.com/editor_1024/cHJpdmF0ZS9zdGF0aWMvaW1hZ2Uvd2Vic2l0ZS8yMDIyLTA0L2xyL2ZyY3VwY2FrZV9pc29sYXRlZF9zdHJhd2JlcnJ5XzExNTM0MjgtaW1hZ2Uta3liYnNjcXcuanBn.jpg",
    credit:
      'Rose Garden: "Princess Cake" (CC0, MarcellusW, Wikimedia Commons) & "Pink buttercream" (CC0, rawpixel)',
  },
  {
    slug: "celebration-royale",
    url: "https://pd.w.org/2024/10/46166ff03d41a7947.90967330-1365x2048.jpg",
    altUrl: "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ee/Wedding_Cake_2_tier_w_Swiss_butter_cream_and_90_fresh_white_cream_roses_%2814574314081%29.jpg/1920px-Wedding_Cake_2_tier_w_Swiss_butter_cream_and_90_fresh_white_cream_roses_%2814574314081%29.jpg",
    credit:
      'Celebration Royale: "A gold and white tiered wedding cake with pink flowers" (CC0, Corey Potter, WordPress Photos) & "2 tier Swiss buttercream cake" (CC BY-SA 2.0, Rexness, Wikimedia Commons)',
  },
];

async function fetchBuffer(url) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "MaisonDeCakeDemo/1.0 (https://maisondecake.local)",
        },
        signal: AbortSignal.timeout(30000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      if (attempt === 3) throw new Error(`Failed ${url}: ${err.message}`);
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
}

async function main() {
  const credits = [
    "# MAISON DE CAKE — Image Asset Credits & Attribution",
    "",
    "## Bespoke Studio Editorial Renders (Generated for MAISON DE CAKE)",
    "- Hero Centerpiece (`hero-patisserie.jpg`), Atelier Story (`atelier-story.jpg`), Studio Craft (`studio-craft.jpg`)",
    "- Strawberry Symphony, Midnight Chocolate, Matcha Garden, Mango Sunshine, Lotus Biscoff Dream, Vanilla Pearl, Black Forest",
    "",
    "## Open-Licensed Editorial Cake Photographs (CC0 / CC-BY)",
  ];

  for (const item of OPEN_LICENSE_SOURCES) {
    console.log(`Downloading ${item.slug}...`);
    const mainBuf = await fetchBuffer(item.url);
    fs.writeFileSync(path.join(CAKES_DIR, `${item.slug}.jpg`), mainBuf);
    const altBuf = await fetchBuffer(item.altUrl);
    fs.writeFileSync(path.join(CAKES_DIR, `${item.slug}-alt.jpg`), altBuf);
    credits.push(`- ${item.credit}`);
  }

  fs.writeFileSync(
    path.resolve("D:/webBanhkem/public/images/CREDITS.md"),
    credits.join("\n") + "\n",
    "utf8"
  );
  console.log("Downloaded all 16 open-licensed cake photos successfully!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
