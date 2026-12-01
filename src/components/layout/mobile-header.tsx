import Image from "next/image";
import Link from "next/link";

/** Slim logo bar at the top on tablets/phones, where the sidebar is hidden. */
export function MobileHeader() {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center border-b border-line bg-white/95 px-4 backdrop-blur lg:hidden">
      <Link href="/" aria-label="Casava Construction Hub, go to Home">
        <Image src="/logo.png" alt="Casava Construction" width={542} height={160} priority className="h-10 w-auto" />
      </Link>
    </header>
  );
}
