import Link from "next/link";

/** The ARC mark and name, linking home: the same in the header and footer of every page. */
export function Brand() {
  return (
    <Link className="brand" href="/">
      {/* eslint-disable-next-line @next/next/no-img-element -- a 30px icon, already sized and compressed by the landing build */}
      <img src="/media/arc-icon.webp" alt="" width={30} height={30} />
      ARC
    </Link>
  );
}
