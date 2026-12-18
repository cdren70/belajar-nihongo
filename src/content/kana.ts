export type KanaCell = {
  h: string;
  k: string;
  r: string;
  wordJp: string;
  wordMeaning: string;
};

export type KanaRow = {
  rowLabel: string;
  cols: (KanaCell | null)[];
};

/** 46 Huruf Dasar (Gojuon / Seion) dalam tata letak 5 kolom autentik (a-i-u-e-o). */
export const BASIC_KANA_ROWS: KanaRow[] = [
  {
    rowLabel: "Vokal",
    cols: [
      { h: "あ", k: "ア", r: "a", wordJp: "あさ", wordMeaning: "pagi" },
      { h: "い", k: "イ", r: "i", wordJp: "いえ", wordMeaning: "rumah" },
      { h: "う", k: "ウ", r: "u", wordJp: "うみ", wordMeaning: "laut" },
      { h: "え", k: "エ", r: "e", wordJp: "えき", wordMeaning: "stasiun" },
      { h: "お", k: "オ", r: "o", wordJp: "おちゃ", wordMeaning: "teh" },
    ],
  },
  {
    rowLabel: "K",
    cols: [
      { h: "か", k: "カ", r: "ka", wordJp: "かさ", wordMeaning: "payung" },
      { h: "き", k: "キ", r: "ki", wordJp: "きっぷ", wordMeaning: "tiket" },
      { h: "く", k: "ク", r: "ku", wordJp: "くつ", wordMeaning: "sepatu" },
      { h: "け", k: "ケ", r: "ke", wordJp: "けさ", wordMeaning: "tadi pagi" },
      { h: "こ", k: "コ", r: "ko", wordJp: "こえ", wordMeaning: "suara" },
    ],
  },
  {
    rowLabel: "S",
    cols: [
      { h: "さ", k: "サ", r: "sa", wordJp: "さかな", wordMeaning: "ikan" },
      { h: "し", k: "シ", r: "shi", wordJp: "しごと", wordMeaning: "pekerjaan" },
      { h: "す", k: "ス", r: "su", wordJp: "すし", wordMeaning: "sushi" },
      { h: "せ", k: "セ", r: "se", wordJp: "せんせい", wordMeaning: "guru" },
      { h: "そ", k: "ソ", r: "so", wordJp: "そら", wordMeaning: "langit" },
    ],
  },
  {
    rowLabel: "T",
    cols: [
      { h: "た", k: "タ", r: "ta", wordJp: "たべもの", wordMeaning: "makanan" },
      { h: "ち", k: "チ", r: "chi", wordJp: "ちず", wordMeaning: "peta" },
      { h: "つ", k: "ツ", r: "tsu", wordJp: "つくえ", wordMeaning: "meja" },
      { h: "て", k: "テ", r: "te", wordJp: "てがみ", wordMeaning: "surat" },
      { h: "と", k: "ト", r: "to", wordJp: "とけい", wordMeaning: "jam" },
    ],
  },
  {
    rowLabel: "N",
    cols: [
      { h: "な", k: "ナ", r: "na", wordJp: "なつ", wordMeaning: "musim panas" },
      { h: "に", k: "ニ", r: "ni", wordJp: "にほん", wordMeaning: "Jepang" },
      { h: "ぬ", k: "ヌ", r: "nu", wordJp: "いぬ", wordMeaning: "anjing" },
      { h: "ね", k: "ネ", r: "ne", wordJp: "ねこ", wordMeaning: "kucing" },
      { h: "の", k: "ノ", r: "no", wordJp: "のみもの", wordMeaning: "minuman" },
    ],
  },
  {
    rowLabel: "H",
    cols: [
      { h: "は", k: "ハ", r: "ha", wordJp: "はな", wordMeaning: "bunga" },
      { h: "ひ", k: "ヒ", r: "hi", wordJp: "ひと", wordMeaning: "orang" },
      { h: "ふ", k: "フ", r: "fu", wordJp: "ふゆ", wordMeaning: "musim dingin" },
      { h: "へ", k: "ヘ", r: "he", wordJp: "へや", wordMeaning: "kamar" },
      { h: "ほ", k: "ホ", r: "ho", wordJp: "ほん", wordMeaning: "buku" },
    ],
  },
  {
    rowLabel: "M",
    cols: [
      { h: "ま", k: "マ", r: "ma", wordJp: "まち", wordMeaning: "kota" },
      { h: "み", k: "ミ", r: "mi", wordJp: "みず", wordMeaning: "air" },
      { h: "む", k: "ム", r: "mu", wordJp: "むし", wordMeaning: "serangga" },
      { h: "め", k: "メ", r: "me", wordJp: "めがね", wordMeaning: "kacamata" },
      { h: "も", k: "モ", r: "mo", wordJp: "もり", wordMeaning: "hutan" },
    ],
  },
  {
    rowLabel: "Y",
    cols: [
      { h: "や", k: "ヤ", r: "ya", wordJp: "やま", wordMeaning: "gunung" },
      null,
      { h: "ゆ", k: "ユ", r: "yu", wordJp: "ゆき", wordMeaning: "salju" },
      null,
      { h: "よ", k: "ヨ", r: "yo", wordJp: "よる", wordMeaning: "malam" },
    ],
  },
  {
    rowLabel: "R",
    cols: [
      { h: "ら", k: "ラ", r: "ra", wordJp: "らいげつ", wordMeaning: "bulan depan" },
      { h: "り", k: "リ", r: "ri", wordJp: "りんご", wordMeaning: "apel" },
      { h: "る", k: "ル", r: "ru", wordJp: "ひる", wordMeaning: "siang" },
      { h: "れ", k: "レ", r: "re", wordJp: "れきし", wordMeaning: "sejarah" },
      { h: "ろ", k: "ロ", r: "ro", wordJp: "ろく", wordMeaning: "enam" },
    ],
  },
  {
    rowLabel: "W / N",
    cols: [
      { h: "わ", k: "ワ", r: "wa", wordJp: "わたし", wordMeaning: "saya" },
      null,
      { h: "ん", k: "ン", r: "n", wordJp: "かばん", wordMeaning: "tas" },
      null,
      { h: "を", k: "ヲ", r: "wo (o)", wordJp: "みずをのむ", wordMeaning: "partikel objek" },
    ],
  },
];

/** 25 Huruf Dakuten (゛) & Handakuten (゜). */
export const DAKUTEN_KANA_ROWS: KanaRow[] = [
  {
    rowLabel: "G",
    cols: [
      { h: "が", k: "ガ", r: "ga", wordJp: "がくせい", wordMeaning: "pelajar" },
      { h: "ぎ", k: "ギ", r: "gi", wordJp: "ぎんこう", wordMeaning: "bank" },
      { h: "ぐ", k: "グ", r: "gu", wordJp: "ぐあい", wordMeaning: "kondisi" },
      { h: "げ", k: "ゲ", r: "ge", wordJp: "げんき", wordMeaning: "sehat" },
      { h: "ご", k: "ゴ", r: "go", wordJp: "ごはん", wordMeaning: "nasi" },
    ],
  },
  {
    rowLabel: "Z",
    cols: [
      { h: "ざ", k: "ザ", r: "za", wordJp: "ざっし", wordMeaning: "majalah" },
      { h: "じ", k: "ジ", r: "ji", wordJp: "じかん", wordMeaning: "waktu" },
      { h: "ず", k: "ズ", r: "zu", wordJp: "ちず", wordMeaning: "peta" },
      { h: "ぜ", k: "ゼ", r: "ze", wordJp: "ぜんぶ", wordMeaning: "semua" },
      { h: "ぞ", k: "ゾ", r: "zo", wordJp: "かぞく", wordMeaning: "keluarga" },
    ],
  },
  {
    rowLabel: "D",
    cols: [
      { h: "だ", k: "ダ", r: "da", wordJp: "だいがく", wordMeaning: "universitas" },
      { h: "ぢ", k: "ヂ", r: "ji (di)", wordJp: "はなぢ", wordMeaning: "mimisan" },
      { h: "づ", k: "ヅ", r: "zu (du)", wordJp: "つづく", wordMeaning: "berlanjut" },
      { h: "で", k: "デ", r: "de", wordJp: "でんしゃ", wordMeaning: "kereta" },
      { h: "ど", k: "ド", r: "do", wordJp: "まど", wordMeaning: "jendela" },
    ],
  },
  {
    rowLabel: "B",
    cols: [
      { h: "ば", k: "バ", r: "ba", wordJp: "バス", wordMeaning: "bus" },
      { h: "び", k: "ビ", r: "bi", wordJp: "びょういん", wordMeaning: "rumah sakit" },
      { h: "ぶ", k: "ブ", r: "bu", wordJp: "しんぶん", wordMeaning: "koran" },
      { h: "べ", k: "ベ", r: "be", wordJp: "べんきょう", wordMeaning: "belajar" },
      { h: "ぼ", k: "ボ", r: "bo", wordJp: "ぼうし", wordMeaning: "topi" },
    ],
  },
  {
    rowLabel: "P",
    cols: [
      { h: "ぱ", k: "パ", r: "pa", wordJp: "パン", wordMeaning: "roti" },
      { h: "ぴ", k: "ピ", r: "pi", wordJp: "えんぴつ", wordMeaning: "pensil" },
      { h: "ぷ", k: "プ", r: "pu", wordJp: "きっぷ", wordMeaning: "tiket" },
      { h: "ぺ", k: "ペ", r: "pe", wordJp: "ペン", wordMeaning: "pena" },
      { h: "ぽ", k: "ポ", r: "po", wordJp: "さんぽ", wordMeaning: "jalan-jalan" },
    ],
  },
];

/** 33 Kombinasi Yoon (ゃ・ゅ・ょ). */
export const YOON_KANA_ROWS: KanaRow[] = [
  {
    rowLabel: "KY",
    cols: [
      { h: "きゃ", k: "キャ", r: "kya", wordJp: "おきゃくさん", wordMeaning: "tamu" },
      { h: "きゅ", k: "キュ", r: "kyu", wordJp: "きゅう", wordMeaning: "sembilan" },
      { h: "きょ", k: "キョ", r: "kyo", wordJp: "きょう", wordMeaning: "hari ini" },
    ],
  },
  {
    rowLabel: "SH",
    cols: [
      { h: "しゃ", k: "シャ", r: "sha", wordJp: "しゃしん", wordMeaning: "foto" },
      { h: "しゅ", k: "シュ", r: "shu", wordJp: "しゅみ", wordMeaning: "hobi" },
      { h: "しょ", k: "ショ", r: "sho", wordJp: "しょくどう", wordMeaning: "kantin" },
    ],
  },
  {
    rowLabel: "CH",
    cols: [
      { h: "ちゃ", k: "チャ", r: "cha", wordJp: "おちゃ", wordMeaning: "teh" },
      { h: "ちゅ", k: "チュ", r: "chu", wordJp: "ちゅうごく", wordMeaning: "Tiongkok" },
      { h: "ちょ", k: "チョ", r: "cho", wordJp: "ちょっと", wordMeaning: "sebentar" },
    ],
  },
  {
    rowLabel: "NY",
    cols: [
      { h: "にゃ", k: "ニャ", r: "nya", wordJp: "にゃんこ", wordMeaning: "anak kucing" },
      { h: "にゅ", k: "ニュ", r: "nyu", wordJp: "ぎゅうにゅう", wordMeaning: "susu sapi" },
      { h: "にょ", k: "ニョ", r: "nyo", wordJp: "にょうぼう", wordMeaning: "istri" },
    ],
  },
  {
    rowLabel: "HY",
    cols: [
      { h: "ひゃ", k: "ヒャ", r: "hya", wordJp: "ひゃく", wordMeaning: "seratus" },
      { h: "ひゅ", k: "ヒュ", r: "hyu", wordJp: "ヒューズ", wordMeaning: "sekring" },
      { h: "ひょ", k: "ヒョ", r: "hyo", wordJp: "ひょう", wordMeaning: "tabel" },
    ],
  },
  {
    rowLabel: "MY",
    cols: [
      { h: "みゃ", k: "ミャ", r: "mya", wordJp: "みゃく", wordMeaning: "denyut nadi" },
      { h: "みゅ", k: "ミュ", r: "myu", wordJp: "ミュージック", wordMeaning: "musik" },
      { h: "みょ", k: "ミョ", r: "myo", wordJp: "みょうじ", wordMeaning: "nama marga" },
    ],
  },
  {
    rowLabel: "RY",
    cols: [
      { h: "りゃ", k: "リャ", r: "rya", wordJp: "りゃくご", wordMeaning: "singkatan" },
      { h: "りゅ", k: "リュ", r: "ryu", wordJp: "りゅうがく", wordMeaning: "studi luar negeri" },
      { h: "りょ", k: "リョ", r: "ryo", wordJp: "りょこう", wordMeaning: "wisata" },
    ],
  },
  {
    rowLabel: "GY",
    cols: [
      { h: "ぎゃ", k: "ギャ", r: "gya", wordJp: "ぎゃく", wordMeaning: "kebalikan" },
      { h: "ぎゅ", k: "ギュ", r: "gyu", wordJp: "ぎゅうにく", wordMeaning: "daging sapi" },
      { h: "ぎょ", k: "ギョ", r: "gyo", wordJp: "きんぎょ", wordMeaning: "ikan mas" },
    ],
  },
  {
    rowLabel: "J",
    cols: [
      { h: "じゃ", k: "ジャ", r: "ja", wordJp: "じゃがいも", wordMeaning: "kentang" },
      { h: "じゅ", k: "ジュ", r: "ju", wordJp: "じゅう", wordMeaning: "sepuluh" },
      { h: "じょ", k: "ジョ", r: "jo", wordJp: "じょうず", wordMeaning: "mahir" },
    ],
  },
  {
    rowLabel: "BY",
    cols: [
      { h: "びゃ", k: "ビャ", r: "bya", wordJp: "さんびゃく", wordMeaning: "tiga ratus" },
      { h: "びゅ", k: "ビュ", r: "byu", wordJp: "インタビュー", wordMeaning: "wawancara" },
      { h: "びょ", k: "ビョ", r: "byo", wordJp: "びょうき", wordMeaning: "sakit" },
    ],
  },
  {
    rowLabel: "PY",
    cols: [
      { h: "ぴゃ", k: "ピャ", r: "pya", wordJp: "ろっぴゃく", wordMeaning: "enam ratus" },
      { h: "ぴゅ", k: "ピュ", r: "pyu", wordJp: "コンピュータ", wordMeaning: "komputer" },
      { h: "ぴょ", k: "ピョ", r: "pyo", wordJp: "はっぴょう", wordMeaning: "presentasi" },
    ],
  },
];

export const ALL_BASIC_KANA_CELLS: KanaCell[] = BASIC_KANA_ROWS.flatMap((row) =>
  row.cols.filter((c): c is KanaCell => c !== null),
);

export const ALL_DAKUTEN_KANA_CELLS: KanaCell[] = DAKUTEN_KANA_ROWS.flatMap((row) =>
  row.cols.filter((c): c is KanaCell => c !== null),
);

export const ALL_YOON_KANA_CELLS: KanaCell[] = YOON_KANA_ROWS.flatMap((row) =>
  row.cols.filter((c): c is KanaCell => c !== null),
);

export const ALL_KANA_CELLS: KanaCell[] = [
  ...ALL_BASIC_KANA_CELLS,
  ...ALL_DAKUTEN_KANA_CELLS,
  ...ALL_YOON_KANA_CELLS,
];
