import list from "../../content/photos.json";
export type Photo = { file: string; place: string; title: string; author: string; license: string; licenseUrl: string | null; page: string; tours: string[] };
export const PHOTOS = list as Photo[];
/** Large, openly licensed photos. Tours without one keep the owner's own picture. */
export const photoFor = (slug: string) => PHOTOS.find((p) => p.tours.includes(slug)) ?? null;
/** The credit for a picture, if it is one of these. A tour's picture can be changed, so ask by file and not by tour. */
export const creditFor = (file: string | null) => PHOTOS.find((p) => p.file === file) ?? null;
/** The old site's own pictures are too small to fill a screen. */
export const isLarge = (file: string | null) => !!file && !file.startsWith("/media/tours/");
