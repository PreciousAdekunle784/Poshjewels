import type { ImageAsset } from "@/lib/commerce/types";

/** The slice of department data the navigation needs (kept small for the client bundle). */
export type NavDepartment = {
  handle: string;
  name: string;
  tagline: string;
  description: string;
  categories: { handle: string; name: string; image: ImageAsset }[];
  image: ImageAsset;
};
