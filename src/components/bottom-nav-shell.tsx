import { getOptionalUser } from "@/lib/auth";
import { MobileBottomNav } from "./mobile-bottom-nav";

export async function BottomNavShell() {
  const user = await getOptionalUser();
  return <MobileBottomNav isLoggedIn={Boolean(user)} />;
}
