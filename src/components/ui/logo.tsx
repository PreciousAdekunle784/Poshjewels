import Image from "next/image";
import { site } from "@/content/site";

/**
 * The brand mark. Renders the official logo once `site.logo.src` is set (e.g. /brand/logo.svg);
 * until then, the typographic wordmark. `className` sizes the wordmark text.
 */
export function Logo({ className = "", tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  const { logo } = site;
  if (logo.src) {
    return <Image src={logo.src} alt="POSH JEWEL" width={logo.width} height={logo.height} priority className={`h-auto w-auto max-h-8 ${tone === "light" ? "invert" : ""}`} />;
  }
  return <span className={`wordmark ${className}`}>Posh Jewel</span>;
}
