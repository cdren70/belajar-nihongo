import { getOptionalUser } from "@/lib/auth";
import { getUserProfile } from "@/lib/data/user-data";
import { HydrateProfilePrefs } from "./hydrate-profile-prefs";

export async function ProfilePreferencesSync() {
  const user = await getOptionalUser();
  if (!user) return null;

  const profile = await getUserProfile(user.id, user.name);

  return (
    <HydrateProfilePrefs
      userId={user.id}
      showFurigana={profile.showFurigana}
      showRomaji={profile.showRomaji}
      jpFontScale={profile.jpFontScale}
    />
  );
}
