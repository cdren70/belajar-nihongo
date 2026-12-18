"use client";

import { useEffect } from "react";
import {
  useReadingPreferences,
  type JpFontScale,
} from "@/components/preferences-provider";

const SYNCED_USER_KEY = "bn_synced_user_id";

type HydrateProfilePrefsProps = {
  userId: string;
  showFurigana: boolean;
  showRomaji: boolean;
  jpFontScale: JpFontScale;
};

/**
 * Menyinkronkan preferensi baca dari profil Supabase ke penyimpanan lokal perangkat
 * pertama kali pengguna login di perangkat baru, tanpa menimpa perubahan lokal saat sesi berjalan.
 */
export function HydrateProfilePrefs({
  userId,
  showFurigana,
  showRomaji,
  jpFontScale,
}: HydrateProfilePrefsProps) {
  const { updatePrefs } = useReadingPreferences();

  useEffect(() => {
    try {
      const alreadySyncedFor = localStorage.getItem(SYNCED_USER_KEY);
      if (alreadySyncedFor === userId) return;

      updatePrefs({ showFurigana, showRomaji, jpFontScale });
      localStorage.setItem(SYNCED_USER_KEY, userId);
    } catch {
      // Abaikan jika penyimpanan lokal dibatasi
    }
  }, [userId, showFurigana, showRomaji, jpFontScale, updatePrefs]);

  return null;
}
