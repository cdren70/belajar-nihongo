export type VerbGroup = "I" | "II" | "III";

export type VerbConjugationRow = {
  arti: string;
  group: VerbGroup;
  masu: string;
  masuKana: string;
  te: string;
  nai: string;
  jisho: string;
  ta: string;
  irregular?: boolean;
  note?: string;
};

export type ReadingRow = {
  label: string;
  jp: string;
  kana: string;
  romaji: string;
  special?: boolean;
  note?: string;
};

export type CounterGuide = {
  id: string;
  suffix: string;
  kana: string;
  title: string;
  usage: string;
  question: { jp: string; kana: string; romaji: string };
  items: { num: string; jp: string; kana: string; romaji: string; special?: boolean }[];
};

export type FamilyRow = {
  relasi: string;
  sendiriKanji: string;
  sendiriKana: string;
  sendiriRomaji: string;
  orangLainKanji: string;
  orangLainKana: string;
  orangLainRomaji: string;
};

export const VERB_GROUP_RULES = [
  {
    group: "I" as const,
    title: "Golongan I (Godan / Vokal い sebelum ます)",
    summary:
      "Mayoritas kata kerja dengan bunyi akhiran kolom い sebelum ます (かきます, のみます, はなします). Termasuk beberapa kata jebakan berakhiran ～ります yang masuk Gol. I.",
    teRule:
      "い・ち・り → って | み・び・に → んで | き → いて (kecuali 行きます → 行って) | ぎ → いで | し → して",
    traps: "Kata jebakan Gol. I (bukan Gol. II): 帰ります (pulang), 切ります (memotong), 知ります (tahu), 入ります (masuk), 走ります (berlari).",
  },
  {
    group: "II" as const,
    title: "Golongan II (Ichidan / Vokal え sebelum ます)",
    summary:
      "Hampir semua kata kerja berakhiran bunyi え sebelum ます (たべます, ねます, おしえます) ditambah beberapa kata kerja pendek bunyi い (みます, おきます, かります, います).",
    teRule: "Paling mudah: cukup buang ます lalu langsung ganti dengan て / ない / る / た.",
    traps: "Contoh pendek Gol. II berakhiran い: 見ます (melihat), 起きます (bangun), 借ります (meminjam), 降ります (turun), 浴びます (mandi).",
  },
  {
    group: "III" as const,
    title: "Golongan III (Tidak Beraturan / Irregular)",
    summary:
      "Hanya ada 2 kata kerja inti: 来ます (きます = datang) dan します (melakukan) beserta semua kata kerja gabungan [Kata Benda + します] seperti 勉強します, 運動します.",
    teRule: "来ます → 来て (きて) · 来ない (こない) · 来る (くる) · 来た (きた) | します → して · しない · する · した",
    traps: "Perhatikan perubahan bacaan Kanji 来: き (ます/て/た), こ (ない), く (kamus).",
  },
];

export const VERB_CONJUGATIONS: VerbConjugationRow[] = [
  { arti: "membeli", group: "I", masu: "買います", masuKana: "かいます", te: "買って", nai: "買わない", jisho: "買う", ta: "買った", note: "Akhiran い → わない (bukan あない)" },
  { arti: "menunggu", group: "I", masu: "待ちます", masuKana: "まちます", te: "待って", nai: "待たない", jisho: "待つ", ta: "待った" },
  { arti: "pulang", group: "I", masu: "帰ります", masuKana: "かえります", te: "帰って", nai: "帰らない", jisho: "帰る", ta: "帰った", note: "Jebakan: masuk Gol. I" },
  { arti: "minum", group: "I", masu: "飲みます", masuKana: "のみます", te: "飲んで", nai: "飲まない", jisho: "飲む", ta: "飲んだ" },
  { arti: "bermain", group: "I", masu: "遊びます", masuKana: "あそびます", te: "遊んで", nai: "遊ばない", jisho: "遊ぶ", ta: "遊んだ" },
  { arti: "mati", group: "I", masu: "死にます", masuKana: "しにます", te: "死んで", nai: "死なない", jisho: "死ぬ", ta: "死んだ" },
  { arti: "menulis", group: "I", masu: "書きます", masuKana: "かきます", te: "書いて", nai: "書かない", jisho: "書く", ta: "書いた" },
  { arti: "berenang", group: "I", masu: "泳ぎます", masuKana: "およぎます", te: "泳いで", nai: "泳がない", jisho: "泳ぐ", ta: "泳いだ" },
  { arti: "berbicara", group: "I", masu: "話します", masuKana: "はなします", te: "話して", nai: "話さない", jisho: "話す", ta: "話した" },
  { arti: "pergi", group: "I", masu: "行きます", masuKana: "いきます", te: "行って", nai: "行かない", jisho: "行く", ta: "行った", irregular: true, note: "Pengecualian wajib: 行って / 行った (bukan 行いて)" },
  { arti: "ada (benda)", group: "I", masu: "あります", masuKana: "あります", te: "あって", nai: "ない", jisho: "ある", ta: "あった", irregular: true, note: "Bentuk ない singkatnya langsung ない (bukan あらない)" },
  { arti: "makan", group: "II", masu: "食べます", masuKana: "たべます", te: "食べて", nai: "食べない", jisho: "食べる", ta: "食べた" },
  { arti: "tidur", group: "II", masu: "寝ます", masuKana: "ねます", te: "寝て", nai: "寝ない", jisho: "寝る", ta: "寝た" },
  { arti: "mengajar", group: "II", masu: "教えます", masuKana: "おしえます", te: "教えて", nai: "教えない", jisho: "教える", ta: "教えた" },
  { arti: "melihat", group: "II", masu: "見ます", masuKana: "みます", te: "見て", nai: "見ない", jisho: "見る", ta: "見た" },
  { arti: "bangun tidur", group: "II", masu: "起きます", masuKana: "おきます", te: "起きて", nai: "起きない", jisho: "起きる", ta: "起きた" },
  { arti: "meminjam", group: "II", masu: "借ります", masuKana: "かります", te: "借りて", nai: "借りない", jisho: "借りる", ta: "借りた" },
  { arti: "memakai (baju)", group: "II", masu: "着ます", masuKana: "きます", te: "着て", nai: "着ない", jisho: "着る", ta: "着た" },
  { arti: "ada (makhluk)", group: "II", masu: "います", masuKana: "います", te: "いて", nai: "いない", jisho: "いる", ta: "いた" },
  { arti: "datang", group: "III", masu: "来ます", masuKana: "きます", te: "来て (きて)", nai: "来ない (こない)", jisho: "来る (くる)", ta: "来た (きた)", irregular: true, note: "Bacaan Kanji 来 berubah di bentuk ない & kamus" },
  { arti: "melakukan", group: "III", masu: "します", masuKana: "します", te: "して", nai: "しない", jisho: "する", ta: "した", irregular: true },
  { arti: "belajar", group: "III", masu: "勉強します", masuKana: "べんきょうします", te: "勉強して", nai: "勉強しない", jisho: "勉強する", ta: "勉強した" },
];

export const NUMBERS_REFERENCE: ReadingRow[] = [
  { label: "0", jp: "零 / ゼロ", kana: "れい / ゼロ", romaji: "rei / zero" },
  { label: "1", jp: "一", kana: "いち", romaji: "ichi" },
  { label: "2", jp: "二", kana: "に", romaji: "ni" },
  { label: "3", jp: "三", kana: "さん", romaji: "san" },
  { label: "4", jp: "四", kana: "よん / し", romaji: "yon / shi", special: true, note: "よん paling umum dipakai" },
  { label: "5", jp: "五", kana: "ご", romaji: "go" },
  { label: "6", jp: "六", kana: "ろく", romaji: "roku" },
  { label: "7", jp: "七", kana: "なな / しち", romaji: "nana / shichi", special: true, note: "なな paling umum dipakai" },
  { label: "8", jp: "八", kana: "はち", romaji: "hachi" },
  { label: "9", jp: "九", kana: "きゅう / く", romaji: "kyuu / ku", special: true },
  { label: "10", jp: "十", kana: "じゅう", romaji: "juu" },
  { label: "100", jp: "百", kana: "ひゃく", romaji: "hyaku" },
  { label: "300", jp: "三百", kana: "さんびゃく", romaji: "sanbyaku", special: true, note: "Rendaku: ひゃく → びゃく" },
  { label: "600", jp: "六百", kana: "ろっぴゃく", romaji: "roppyaku", special: true, note: "Sokuon: ろく + ひゃく → ろっぴゃく" },
  { label: "800", jp: "八百", kana: "はっぴゃく", romaji: "happyaku", special: true, note: "Sokuon: はち + ひゃく → はっぴゃく" },
  { label: "1.000", jp: "千", kana: "せん", romaji: "sen" },
  { label: "3.000", jp: "三千", kana: "さんぜん", romaji: "sanzen", special: true, note: "Rendaku: せん → ぜん" },
  { label: "8.000", jp: "八千", kana: "はっせん", romaji: "hassen", special: true, note: "Sokuon: はち + せん → はっせん" },
  { label: "10.000", jp: "一万", kana: "いちまん", romaji: "ichiman", note: "Jepang mengelompokkan angka per 4 digit (10.000 = 1万)" },
  { label: "100.000", jp: "十万", kana: "じゅうまん", romaji: "juuman" },
];

export const HOURS_REFERENCE: ReadingRow[] = [
  { label: "Jam 1", jp: "1時", kana: "いちじ", romaji: "ichi-ji" },
  { label: "Jam 2", jp: "2時", kana: "にじ", romaji: "ni-ji" },
  { label: "Jam 3", jp: "3時", kana: "さんじ", romaji: "san-ji" },
  { label: "Jam 4", jp: "4時", kana: "よじ", romaji: "yo-ji", special: true, note: "Bukan よんじ" },
  { label: "Jam 5", jp: "5時", kana: "ごじ", romaji: "go-ji" },
  { label: "Jam 6", jp: "6時", kana: "ろくじ", romaji: "roku-ji" },
  { label: "Jam 7", jp: "7時", kana: "しちじ", romaji: "shichi-ji", special: true, note: "Bukan ななじ" },
  { label: "Jam 8", jp: "8時", kana: "はちじ", romaji: "hachi-ji" },
  { label: "Jam 9", jp: "9時", kana: "くじ", romaji: "ku-ji", special: true, note: "Bukan きゅうじ" },
  { label: "Jam 10", jp: "10時", kana: "じゅうじ", romaji: "juu-ji" },
  { label: "Jam 11", jp: "11時", kana: "じゅういちじ", romaji: "juuichi-ji" },
  { label: "Jam 12", jp: "12時", kana: "じゅうにじ", romaji: "juuni-ji" },
  { label: "Jam berapa?", jp: "何時", kana: "なんじ", romaji: "nan-ji" },
];

export const MINUTES_REFERENCE: ReadingRow[] = [
  { label: "1 menit", jp: "1分", kana: "いっぷん", romaji: "ippun", special: true },
  { label: "2 menit", jp: "2分", kana: "にふん", romaji: "nifun" },
  { label: "3 menit", jp: "3分", kana: "さんぷん", romaji: "sanpun", special: true },
  { label: "4 menit", jp: "4分", kana: "よんぷん", romaji: "yonpun", special: true },
  { label: "5 menit", jp: "5分", kana: "ごふん", romaji: "gofun" },
  { label: "6 menit", jp: "6分", kana: "ろっぷん", romaji: "roppun", special: true },
  { label: "7 menit", jp: "7分", kana: "ななふん", romaji: "nanafun" },
  { label: "8 menit", jp: "8分", kana: "はっぷん", romaji: "happun", special: true },
  { label: "9 menit", jp: "9分", kana: "きゅうふん", romaji: "kyuufun" },
  { label: "10 menit", jp: "10分", kana: "じゅっぷん", romaji: "juppun", special: true },
  { label: "15 menit", jp: "15分", kana: "じゅうごふん", romaji: "juugofun" },
  { label: "30 menit / setengah", jp: "30分 / 半", kana: "さんじゅっぷん / はん", romaji: "sanjuppun / han", special: true },
  { label: "Berapa menit?", jp: "何分", kana: "なんぷん", romaji: "nanpun", special: true },
];

export const DAYS_OF_WEEK: ReadingRow[] = [
  { label: "Senin", jp: "月曜日", kana: "げつようび", romaji: "getsuyoubi", note: "Kanji 月 = Bulan" },
  { label: "Selasa", jp: "火曜日", kana: "かようび", romaji: "kayoubi", note: "Kanji 火 = Api" },
  { label: "Rabu", jp: "水曜日", kana: "すいようび", romaji: "suiyoubi", note: "Kanji 水 = Air" },
  { label: "Kamis", jp: "木曜日", kana: "もくようび", romaji: "mokuyoubi", note: "Kanji 木 = Pohon" },
  { label: "Jumat", jp: "金曜日", kana: "きんようび", romaji: "kinyoubi", note: "Kanji 金 = Emas/Logam" },
  { label: "Sabtu", jp: "土曜日", kana: "どようび", romaji: "doyoubi", note: "Kanji 土 = Tanah" },
  { label: "Minggu", jp: "日曜日", kana: "にちようび", romaji: "nichiyoubi", note: "Kanji 日 = Matahari" },
  { label: "Hari apa?", jp: "何曜日", kana: "なんようび", romaji: "nanyoubi" },
];

export const MONTHS_REFERENCE: ReadingRow[] = [
  { label: "Januari", jp: "1月", kana: "いちがつ", romaji: "ichigatsu" },
  { label: "Februari", jp: "2月", kana: "にがつ", romaji: "nigatsu" },
  { label: "Maret", jp: "3月", kana: "さんがつ", romaji: "sangatsu" },
  { label: "April", jp: "4月", kana: "しがつ", romaji: "shigatsu", special: true, note: "Bukan よんがつ" },
  { label: "Mei", jp: "5月", kana: "ごがつ", romaji: "gogatsu" },
  { label: "Juni", jp: "6月", kana: "ろくがつ", romaji: "rokugatsu" },
  { label: "Juli", jp: "7月", kana: "しちがつ", romaji: "shichigatsu", special: true, note: "Bukan なながつ" },
  { label: "Agustus", jp: "8月", kana: "はちがつ", romaji: "hachigatsu" },
  { label: "September", jp: "9月", kana: "くがつ", romaji: "kugatsu", special: true, note: "Bukan きゅうがつ" },
  { label: "Oktober", jp: "10月", kana: "じゅうがつ", romaji: "juugatsu" },
  { label: "November", jp: "11月", kana: "じゅういちがつ", romaji: "juuichigatsu" },
  { label: "Desember", jp: "12月", kana: "じゅうにがつ", romaji: "juunigatsu" },
  { label: "Bulan apa?", jp: "何月", kana: "なんがつ", romaji: "nangatsu" },
];

export const DATES_REFERENCE: ReadingRow[] = [
  { label: "Tgl 1", jp: "1日", kana: "ついたち", romaji: "tsuitachi", special: true },
  { label: "Tgl 2", jp: "2日", kana: "ふつか", romaji: "futsuka", special: true },
  { label: "Tgl 3", jp: "3日", kana: "みっか", romaji: "mikka", special: true },
  { label: "Tgl 4", jp: "4日", kana: "よっか", romaji: "yokka", special: true },
  { label: "Tgl 5", jp: "5日", kana: "いつか", romaji: "itsuka", special: true },
  { label: "Tgl 6", jp: "6日", kana: "むいか", romaji: "muika", special: true },
  { label: "Tgl 7", jp: "7日", kana: "なのか", romaji: "nanoka", special: true },
  { label: "Tgl 8", jp: "8日", kana: "ようか", romaji: "youka", special: true },
  { label: "Tgl 9", jp: "9日", kana: "ここのか", romaji: "kokonoka", special: true },
  { label: "Tgl 10", jp: "10日", kana: "とおか", romaji: "tooka", special: true },
  { label: "Tgl 11", jp: "11日", kana: "じゅういちにち", romaji: "juuichinichi" },
  { label: "Tgl 14", jp: "14日", kana: "じゅうよっか", romaji: "juuyokka", special: true },
  { label: "Tgl 17", jp: "17日", kana: "じゅうしちにち", romaji: "juushichinichi" },
  { label: "Tgl 19", jp: "19日", kana: "じゅうくにち", romaji: "juukunichi" },
  { label: "Tgl 20", jp: "20日", kana: "はつか", romaji: "hatsuka", special: true, note: "Sangat sering keluar di ujian JLPT N5!" },
  { label: "Tgl 24", jp: "24日", kana: "にじゅうよっか", romaji: "nijuuyokka", special: true },
  { label: "Tgl 30", jp: "30日", kana: "さんじゅうにち", romaji: "sanjuunichi" },
  { label: "Tgl 31", jp: "31日", kana: "さんじゅういちにち", romaji: "sanjuuichinichi" },
  { label: "Tanggal berapa?", jp: "何日", kana: "なんにち", romaji: "nannichi" },
];

export const COUNTERS_REFERENCE: CounterGuide[] = [
  {
    id: "tsu",
    suffix: "～つ",
    kana: "つ",
    title: "Benda Umum (1–10)",
    usage: "Buah-buahan (apel, jeruk), kursi, kamar, atau benda umum yang tidak punya satuan khusus. Di atas 10 memakai angka biasa.",
    question: { jp: "いくつ", kana: "いくつ", romaji: "ikutsu" },
    items: [
      { num: "1", jp: "一つ", kana: "ひとつ", romaji: "hitotsu", special: true },
      { num: "2", jp: "二つ", kana: "ふたつ", romaji: "futatsu", special: true },
      { num: "3", jp: "三つ", kana: "みっつ", romaji: "mittsu", special: true },
      { num: "4", jp: "四つ", kana: "よっつ", romaji: "yottsu", special: true },
      { num: "5", jp: "五つ", kana: "いつつ", romaji: "itsutsu", special: true },
      { num: "6", jp: "六つ", kana: "むっつ", romaji: "muttsu", special: true },
      { num: "7", jp: "七つ", kana: "ななつ", romaji: "nanatsu", special: true },
      { num: "8", jp: "八つ", kana: "やっつ", romaji: "yattsu", special: true },
      { num: "9", jp: "九つ", kana: "ここのつ", romaji: "kokonotsu", special: true },
      { num: "10", jp: "十", kana: "とお", romaji: "too", special: true },
    ],
  },
  {
    id: "nin",
    suffix: "～人",
    kana: "にん",
    title: "Jumlah Orang",
    usage: "Menghitung manusia (anggota keluarga, siswa, rekan kerja). Wajib hafal 1 orang (ひとり), 2 orang (ふたり), dan 4 orang (よにん).",
    question: { jp: "何人", kana: "なんにん", romaji: "nannin" },
    items: [
      { num: "1", jp: "一人", kana: "ひとり", romaji: "hitori", special: true },
      { num: "2", jp: "二人", kana: "ふたり", romaji: "futari", special: true },
      { num: "3", jp: "三人", kana: "さんにん", romaji: "sannin" },
      { num: "4", jp: "四人", kana: "よにん", romaji: "yonin", special: true },
      { num: "5", jp: "五人", kana: "ごにん", romaji: "gonin" },
      { num: "6", jp: "六人", kana: "ろくにん", romaji: "rokunin" },
      { num: "7", jp: "七人", kana: "しちにん / ななにん", romaji: "shichinin" },
      { num: "8", jp: "八人", kana: "はちにん", romaji: "hachinin" },
      { num: "9", jp: "九人", kana: "きゅうにん", romaji: "kyuunin" },
      { num: "10", jp: "十人", kana: "じゅうにん", romaji: "juunin" },
    ],
  },
  {
    id: "mai",
    suffix: "～枚",
    kana: "まい",
    title: "Benda Tipis & Pipih",
    usage: "Kertas, prangko (切手), kartu pos, foto, kemeja, piring, tiket. Tidak ada perubahan bunyi khusus!",
    question: { jp: "何枚", kana: "なんまい", romaji: "nanmai" },
    items: [
      { num: "1", jp: "1枚", kana: "いちまい", romaji: "ichimai" },
      { num: "2", jp: "2枚", kana: "にまい", romaji: "nimai" },
      { num: "3", jp: "3枚", kana: "さんまい", romaji: "sanmai" },
      { num: "4", jp: "4枚", kana: "よんまい", romaji: "yonmai" },
      { num: "5", jp: "5枚", kana: "ごまい", romaji: "gomai" },
      { num: "6", jp: "6枚", kana: "ろくまい", romaji: "rokumai" },
      { num: "7", jp: "7枚", kana: "ななまい", romaji: "nanamai" },
      { num: "8", jp: "8枚", kana: "はちまい", romaji: "hachimai" },
      { num: "9", jp: "9枚", kana: "きゅうまい", romaji: "kyuumai" },
      { num: "10", jp: "10枚", kana: "じゅうまい", romaji: "juumai" },
    ],
  },
  {
    id: "dai",
    suffix: "～台",
    kana: "だい",
    title: "Mesin & Kendaraan",
    usage: "Mobil, sepeda, motor, komputer, TV, AC, kamera. Tidak ada perubahan bunyi khusus!",
    question: { jp: "何台", kana: "なんだい", romaji: "nandai" },
    items: [
      { num: "1", jp: "1台", kana: "いちだい", romaji: "ichidai" },
      { num: "2", jp: "2台", kana: "にだい", romaji: "nidai" },
      { num: "3", jp: "3台", kana: "さんだい", romaji: "sandai" },
      { num: "4", jp: "4台", kana: "よんだい", romaji: "yondai" },
      { num: "5", jp: "5台", kana: "ごだい", romaji: "godai" },
      { num: "6", jp: "6台", kana: "ろくだい", romaji: "rokudai" },
      { num: "7", jp: "7台", kana: "ななだい", romaji: "nanadai" },
      { num: "8", jp: "8台", kana: "はちだい", romaji: "hachidai" },
      { num: "9", jp: "9台", kana: "きゅうだい", romaji: "kyuudai" },
      { num: "10", jp: "10台", kana: "じゅうだい", romaji: "juudai" },
    ],
  },
  {
    id: "hon",
    suffix: "～本",
    kana: "ほん",
    title: "Benda Panjang & Silinder",
    usage: "Pensil, pulpen, payung, botol, pisang, pohon, sungai, film/video. Perhatikan perubahan ほん → ぽん / ぼん.",
    question: { jp: "何本", kana: "なんぼん", romaji: "nanbon" },
    items: [
      { num: "1", jp: "1本", kana: "いっぽん", romaji: "ippon", special: true },
      { num: "2", jp: "2本", kana: "にほん", romaji: "nihon" },
      { num: "3", jp: "3本", kana: "さんぼん", romaji: "sanbon", special: true },
      { num: "4", jp: "4本", kana: "よんほん", romaji: "yonhon" },
      { num: "5", jp: "5本", kana: "ごほん", romaji: "gohon" },
      { num: "6", jp: "6本", kana: "ろっぽん", romaji: "roppon", special: true },
      { num: "7", jp: "7本", kana: "ななほん", romaji: "nanahon" },
      { num: "8", jp: "8本", kana: "はっぽん", romaji: "happon", special: true },
      { num: "9", jp: "9本", kana: "きゅうほん", romaji: "kyuuhon" },
      { num: "10", jp: "10本", kana: "じゅっぽん", romaji: "juppon", special: true },
    ],
  },
  {
    id: "kai",
    suffix: "～回 / ～階",
    kana: "かい",
    title: "Frekuensi (回) & Lantai Gedung (階)",
    usage: "Menghitung berapa kali (～回) dan lantai gedung (～階). Khusus lantai 3 (3階) dibaca さんがい dan 'lantai berapa?' dibaca なんがい.",
    question: { jp: "何回 / 何階", kana: "なんかい / なんがい", romaji: "nankai / nangai" },
    items: [
      { num: "1", jp: "1回 / 1階", kana: "いっかい", romaji: "ikkai", special: true },
      { num: "2", jp: "2回 / 2階", kana: "にかい", romaji: "nikai" },
      { num: "3", jp: "3回 / 3階", kana: "さんかい / さんがい", romaji: "sankai / sangai", special: true },
      { num: "4", jp: "4回 / 4階", kana: "よんかい", romaji: "yonkai" },
      { num: "5", jp: "5回 / 5階", kana: "ごかい", romaji: "gokai" },
      { num: "6", jp: "6回 / 6階", kana: "ろっかい", romaji: "rokkai", special: true },
      { num: "7", jp: "7回 / 7階", kana: "ななかい", romaji: "nanakai" },
      { num: "8", jp: "8回 / 8階", kana: "はっかい", romaji: "hakkai", special: true },
      { num: "9", jp: "9回 / 9階", kana: "きゅうかい", romaji: "kyuukai" },
      { num: "10", jp: "10回 / 10階", kana: "じゅっかい", romaji: "jukkai", special: true },
    ],
  },
  {
    id: "hiki",
    suffix: "～匹",
    kana: "ひき",
    title: "Hewan Kecil & Sedang",
    usage: "Kucing, anjing, ikan, serangga. Pola perubahan bunyinya identik dengan ～本 (1, 3, 6, 8, 10).",
    question: { jp: "何匹", kana: "なんびき", romaji: "nanbiki" },
    items: [
      { num: "1", jp: "1匹", kana: "いっぴき", romaji: "ippiki", special: true },
      { num: "2", jp: "2匹", kana: "にひき", romaji: "nihiki" },
      { num: "3", jp: "3匹", kana: "さんびき", romaji: "sanbiki", special: true },
      { num: "4", jp: "4匹", kana: "よんひき", romaji: "yonhiki" },
      { num: "5", jp: "5匹", kana: "ごひき", romaji: "gohiki" },
      { num: "6", jp: "6匹", kana: "ろっぴき", romaji: "roppiki", special: true },
      { num: "7", jp: "7匹", kana: "ななひき", romaji: "nanahiki" },
      { num: "8", jp: "8匹", kana: "はっぴき", romaji: "happiki", special: true },
      { num: "9", jp: "9匹", kana: "きゅうひき", romaji: "kyuuhiki" },
      { num: "10", jp: "10匹", kana: "じゅっぴき", romaji: "juppiki", special: true },
    ],
  },
];

export const FAMILY_REFERENCE: FamilyRow[] = [
  { relasi: "Keluarga", sendiriKanji: "家族", sendiriKana: "かぞく", sendiriRomaji: "kazoku", orangLainKanji: "ご家族", orangLainKana: "ごかぞく", orangLainRomaji: "gokazoku" },
  { relasi: "Orang tua", sendiriKanji: "両親", sendiriKana: "りょうしん", sendiriRomaji: "ryoushin", orangLainKanji: "ご両親", orangLainKana: "ごりょうしん", orangLainRomaji: "goryoushin" },
  { relasi: "Ayah", sendiriKanji: "父", sendiriKana: "ちち", sendiriRomaji: "chichi", orangLainKanji: "お父さん", orangLainKana: "おとうさん", orangLainRomaji: "otousan" },
  { relasi: "Ibu", sendiriKanji: "母", sendiriKana: "はは", sendiriRomaji: "haha", orangLainKanji: "お母さん", orangLainKana: "おかあさん", orangLainRomaji: "okaasan" },
  { relasi: "Kakak laki-laki", sendiriKanji: "兄", sendiriKana: "あに", sendiriRomaji: "ani", orangLainKanji: "お兄さん", orangLainKana: "おにいさん", orangLainRomaji: "oniisan" },
  { relasi: "Kakak perempuan", sendiriKanji: "姉", sendiriKana: "あね", sendiriRomaji: "ane", orangLainKanji: "お姉さん", orangLainKana: "おねえさん", orangLainRomaji: "oneesan" },
  { relasi: "Adik laki-laki", sendiriKanji: "弟", sendiriKana: "おとうと", sendiriRomaji: "otouto", orangLainKanji: "弟さん", orangLainKana: "おとうとさん", orangLainRomaji: "otoutosan" },
  { relasi: "Adik perempuan", sendiriKanji: "妹", sendiriKana: "いもうと", sendiriRomaji: "imouto", orangLainKanji: "妹さん", orangLainKana: "いもうとさん", orangLainRomaji: "imoutosan" },
  { relasi: "Kakek", sendiriKanji: "祖父", sendiriKana: "そふ", sendiriRomaji: "sofu", orangLainKanji: "おじいさん", orangLainKana: "おじいさん", orangLainRomaji: "ojiisan" },
  { relasi: "Nenek", sendiriKanji: "祖母", sendiriKana: "そぼ", sendiriRomaji: "sobo", orangLainKanji: "おばあさん", orangLainKana: "おばあさん", orangLainRomaji: "obaasan" },
  { relasi: "Suami", sendiriKanji: "夫 / 主人", sendiriKana: "おっと / しゅじん", sendiriRomaji: "otto / shujin", orangLainKanji: "ご主人", orangLainKana: "ごしゅじん", orangLainRomaji: "goshujin" },
  { relasi: "Istri", sendiriKanji: "妻 / 家内", sendiriKana: "つま / かない", sendiriRomaji: "tsuma / kanai", orangLainKanji: "奥さん", orangLainKana: "おくさん", orangLainRomaji: "okusan" },
  { relasi: "Anak", sendiriKanji: "子ども", sendiriKana: "こども", sendiriRomaji: "kodomo", orangLainKanji: "お子さん", orangLainKana: "おこさん", orangLainRomaji: "okosan" },
];
