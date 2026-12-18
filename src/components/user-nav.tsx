import Link from "next/link";
import { getOptionalUser } from "@/lib/auth";
import { ThemeToggle } from "./theme-toggle";
import { MobileNav } from "./mobile-nav";
import { QuickSearch } from "./quick-search";
import { UserMenu } from "./user-menu";

export async function UserNav() {
  const user = await getOptionalUser();

  if (!user) {
    return (
      <div className="flex shrink-0 items-center gap-2">
        <QuickSearch />
        <ThemeToggle />
        <div className="hidden items-center gap-2 lg:flex">
          <Link href="/masuk" className="btn-ghost whitespace-nowrap px-3 py-2">
            Masuk
          </Link>
          <Link href="/daftar" className="btn-primary whitespace-nowrap px-4 py-2">
            Daftar gratis
          </Link>
        </div>
        <MobileNav isLoggedIn={false} />
      </div>
    );
  }

  return (
    <div className="flex shrink-0 items-center gap-2">
      <QuickSearch />
      <ThemeToggle />
      <UserMenu name={user.name} email={user.email} />
      <MobileNav isLoggedIn={true} userName={user.name} userEmail={user.email} />
    </div>
  );
}
