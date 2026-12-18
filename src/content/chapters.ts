export type Level = "N5" | "N4";

export type ChapterMeta = {
  bab: number;
  level: Level;
  /** Tema bab dalam bahasa Indonesia */
  tema: string;
  /** Pola tata bahasa utama */
  fokus: string;
  /** Kata kunci tambahan (romaji / istilah umum) untuk memudahkan pencarian */
  keywords?: string;
};

/**
 * Peta 50 bab mengikuti urutan kurikulum Minna no Nihongo 1 & 2.
 * Tema dan deskripsi ditulis sendiri; hanya urutan pola tata bahasa yang diikuti.
 */
export const CHAPTERS: ChapterMeta[] = [
  { bab: 1, level: "N5", tema: "Perkenalan diri", fokus: "～は～です", keywords: "wa desu perkenalan nama umur" },
  { bab: 2, level: "N5", tema: "Benda di sekitar kita", fokus: "これ・それ・あれ", keywords: "kore sore are kono sono ano kepemilikan" },
  { bab: 3, level: "N5", tema: "Tempat dan harga", fokus: "ここ・そこ・あそこ、いくら", keywords: "koko soko asoko dochira ikura lokasi harga" },
  { bab: 4, level: "N5", tema: "Waktu dan kegiatan harian", fokus: "～時、～ます・～ました", keywords: "ji fun masu mashita jam waktu" },
  { bab: 5, level: "N5", tema: "Pergi, datang, dan pulang", fokus: "行きます・来ます・帰ります", keywords: "ikimasu kimasu kaerimasu transportasi kendaraan" },
  { bab: 6, level: "N5", tema: "Makan, minum, dan mengajak", fokus: "～を～ます、～ませんか", keywords: "o tabemasu nomimasu masen ka mashou ajakan makan minum" },
  { bab: 7, level: "N5", tema: "Memberi dan menerima barang", fokus: "あげます・もらいます", keywords: "agemasu moraimasu kashimasu karimasu mou mada alat" },
  { bab: 8, level: "N5", tema: "Menggambarkan sesuatu", fokus: "い形容詞・な形容詞", keywords: "kata sifat i na keiyoushi dou donna deskripsi" },
  { bab: 9, level: "N5", tema: "Suka, pandai, dan alasan", fokus: "好き・上手・わかります、～から", keywords: "suki kirai jouzu heta wakarimasu kara doushite alasan" },
  { bab: 10, level: "N5", tema: "Keberadaan benda dan orang", fokus: "あります・います", keywords: "arimasu imasu posisi ue shita mae ushiro naka tonari ya" },
  { bab: 11, level: "N5", tema: "Menghitung dan jangka waktu", fokus: "助数詞、～かかります", keywords: "hitotsu futatsu hitori futari mai dai kai kakarimasu durasi hitung" },
  { bab: 12, level: "N5", tema: "Masa lampau dan perbandingan", fokus: "～でした、～より～", keywords: "deshita katta kunakatta yori dochira ichiban perbandingan lampau" },
  { bab: 13, level: "N5", tema: "Keinginan", fokus: "欲しい、～たい", keywords: "hoshii tai keinginan tujuan ni ikimasu nanika dokoka" },
  { bab: 14, level: "N5", tema: "Meminta tolong", fokus: "て形、～てください", keywords: "te kei kudasai bentuk te te imasu mashou ka tolong" },
  { bab: 15, level: "N5", tema: "Izin dan larangan", fokus: "～てもいいです、～てはいけません", keywords: "te mo ii ikemasen izin larangan shitte imasu shirimasu sunde imasu" },
  { bab: 16, level: "N5", tema: "Merangkai kegiatan", fokus: "～て、～てから", keywords: "te kara kute de douyatte dono norimasu orimasu ciri fisik" },
  { bab: 17, level: "N5", tema: "Kewajiban dan larangan halus", fokus: "ない形、～なければなりません", keywords: "nai kei nakereba nakutemo ii naide kudasai madeni bentuk nai wajib" },
  { bab: 18, level: "N5", tema: "Kemampuan dan hobi", fokus: "辞書形、～ことができます", keywords: "jishokei koto ga dekimasu shumi mae ni nakanaka zehi kamus hobi" },
  { bab: 19, level: "N5", tema: "Pengalaman", fokus: "～たことがあります、～たり", keywords: "ta kei koto ga arimasu tari narimasu dandan pengalaman perubahan" },
  { bab: 20, level: "N5", tema: "Ragam bahasa santai", fokus: "普通形", keywords: "futsukei kasual santai kedo un uun teru bentuk biasa" },
  { bab: 21, level: "N5", tema: "Menyampaikan pendapat", fokus: "～と思います、～と言いました", keywords: "to omoimasu to iimashita deshou ni tsuite pendapat opini kutipan" },
  { bab: 22, level: "N5", tema: "Menjelaskan kata benda", fokus: "名詞修飾", keywords: "meishi shuushoku anak kalimat penjelas kimasu hakimasu kaburimasu kakemasu jikan yakusoku" },
  { bab: 23, level: "N5", tema: "Ketika dan akibat", fokus: "～とき、～と", keywords: "toki to ketika akibat arah jalan watarimasu magarimasu" },
  { bab: 24, level: "N5", tema: "Memberi dan menerima bantuan", fokus: "くれます、～てあげます", keywords: "kuremasu te agemasu te moraimasu te kuremasu bantuan memberi menerima" },
  { bab: 25, level: "N5", tema: "Pengandaian", fokus: "～たら、～ても", keywords: "tara temo moshi ikura pengandaian kalau jika meskipun" },
  { bab: 26, level: "N4", tema: "Meminta penjelasan", fokus: "～んです" },
  { bab: 27, level: "N4", tema: "Bentuk dapat", fokus: "可能形" },
  { bab: 28, level: "N4", tema: "Sambil melakukan dan alasan", fokus: "～ながら、～し" },
  { bab: 29, level: "N4", tema: "Keadaan dan penyesalan", fokus: "～ています、～てしまいます" },
  { bab: 30, level: "N4", tema: "Persiapan", fokus: "～てあります、～ておきます" },
  { bab: 31, level: "N4", tema: "Rencana dan niat", fokus: "意向形、～つもり" },
  { bab: 32, level: "N4", tema: "Saran dan perkiraan", fokus: "～ほうがいい、～かもしれません" },
  { bab: 33, level: "N4", tema: "Perintah dan larangan tegas", fokus: "命令形・禁止形" },
  { bab: 34, level: "N4", tema: "Mengikuti petunjuk", fokus: "～とおりに、～あとで" },
  { bab: 35, level: "N4", tema: "Syarat", fokus: "～ば" },
  { bab: 36, level: "N4", tema: "Tujuan dan kebiasaan", fokus: "～ように、～ようにします" },
  { bab: 37, level: "N4", tema: "Kalimat pasif", fokus: "受身形" },
  { bab: 38, level: "N4", tema: "Menjadikan kalimat sebagai benda", fokus: "～の" },
  { bab: 39, level: "N4", tema: "Sebab dan perasaan", fokus: "～て・～で、～ので" },
  { bab: 40, level: "N4", tema: "Pertanyaan tidak langsung", fokus: "～か、～かどうか" },
  { bab: 41, level: "N4", tema: "Memberi dan menerima dengan sopan", fokus: "いただきます・くださいます" },
  { bab: 42, level: "N4", tema: "Tujuan dan kegunaan", fokus: "～ために、～のに" },
  { bab: 43, level: "N4", tema: "Kelihatannya", fokus: "～そうです（様態）" },
  { bab: 44, level: "N4", tema: "Terlalu, mudah, dan sulit", fokus: "～すぎます、～やすい・にくい" },
  { bab: 45, level: "N4", tema: "Jika terjadi dan meskipun", fokus: "～場合は、～のに" },
  { bab: 46, level: "N4", tema: "Tahapan suatu kegiatan", fokus: "～ところです、～たばかり" },
  { bab: 47, level: "N4", tema: "Kabar dan dugaan", fokus: "～そうです（伝聞）、～ようです" },
  { bab: 48, level: "N4", tema: "Menyuruh dan membiarkan", fokus: "使役形" },
  { bab: 49, level: "N4", tema: "Bahasa hormat (Keigo)", fokus: "尊敬語", keywords: "keigo sonkeigo sopan hormat" },
  { bab: 50, level: "N4", tema: "Bahasa merendah (Keigo)", fokus: "謙譲語", keywords: "keigo kenjougo sopan merendah" },
];

/** Bab yang materinya sudah tersedia. Akan bertambah seiring pengisian konten. */
export const AVAILABLE_CHAPTERS = new Set<number>([
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25,
]);

export type CurriculumUnit = {
  id: number;
  level: Level;
  judul: string;
  deskripsi: string;
  startBab: number;
  endBab: number;
};

/** 10 Unit pembelajaran (5 bab per unit) agar silabus 50 bab terstruktur dan nyaman dipantau. */
export const CURRICULUM_UNITS: CurriculumUnit[] = [
  {
    id: 1,
    level: "N5",
    judul: "Pondasi Kalimat & Rutinitas Dasar",
    deskripsi: "Perkenalan, benda sekitar, lokasi, waktu, serta perpindahan tempat.",
    startBab: 1,
    endBab: 5,
  },
  {
    id: 2,
    level: "N5",
    judul: "Aktivitas Harian, Deskripsi & Posisi",
    deskripsi: "Kata kerja objek, memberi–menerima, kata sifat い/な, rasa suka, dan keberadaan.",
    startBab: 6,
    endBab: 10,
  },
  {
    id: 3,
    level: "N5",
    judul: "Perbandingan, Keinginan & Bentuk て",
    deskripsi: "Satuan hitung, perbandingan lampau, keinginan, permintaan sopan, dan izin.",
    startBab: 11,
    endBab: 15,
  },
  {
    id: 4,
    level: "N5",
    judul: "Rangkaian Aksi, Kewajiban & Pengalaman",
    deskripsi: "Bentuk ない, bentuk kamus, kemampuan, pengalaman た, dan ragam santai.",
    startBab: 16,
    endBab: 20,
  },
  {
    id: 5,
    level: "N5",
    judul: "Opini, Modifikasi Kalimat & Syarat N5",
    deskripsi: "Pendapat, anak kalimat kata benda, waktu とき, bantuan, dan pengandaian たら.",
    startBab: 21,
    endBab: 25,
  },
  {
    id: 6,
    level: "N4",
    judul: "Nuansa Penjelasan, Potensial & Keadaan",
    deskripsi: "Pola ～んです, bentuk dapat (可能形), sambil ながら, dan persiapan.",
    startBab: 26,
    endBab: 30,
  },
  {
    id: 7,
    level: "N4",
    judul: "Niat, Saran, Perintah & Pengandaian ば",
    deskripsi: "Bentuk maksud (意向形), saran, larangan tegas, petunjuk, dan syarat ば.",
    startBab: 31,
    endBab: 35,
  },
  {
    id: 8,
    level: "N4",
    judul: "Tujuan, Kalimat Pasif & Alasan Halus",
    deskripsi: "Kebiasaan ように, pasif (受身形), nominalisasi の, sebab ので, dan tanya sisipan.",
    startBab: 36,
    endBab: 40,
  },
  {
    id: 9,
    level: "N4",
    judul: "Kesopanan, Penampilan & Dugaan",
    deskripsi: "Memberi sopan, tujuan ために, kelihatannya そうです, terlalu すぎます, dan situasi.",
    startBab: 41,
    endBab: 45,
  },
  {
    id: 10,
    level: "N4",
    judul: "Tahapan Aksi, Kausatif & Bahasa Hormat (Keigo)",
    deskripsi: "Tahapan ところ, kabar angin, kausatif (使役形), Sonkeigo, dan Kenjougo.",
    startBab: 46,
    endBab: 50,
  },
];
