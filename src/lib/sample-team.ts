import { SITE } from "./site";

/** Made-up branch staff, to see the chart before the real names are in. Only for a site on this computer: a live site shows the branches alone. */
const NAMES: [manager: string, consultant: string][] = [
  ["Arindam Saha", "Moumita Pal"], ["Subrata Mondal", "Rina Khatun"], ["Tapas Ghosh", "Sharmistha Roy"], ["Kaushik Dey", "Payel Dutta"],
  ["Sandip Nandi", "Ritu Biswas"], ["Amit Halder", "Sutapa Sen"], ["Imran Hossain", "Mita Sardar"], ["Pradip Kundu", "Jhuma Das"],
  ["Bikash Mukherjee", "Puja Singh"], ["Rajib Mal", "Anita Let"], ["Suman Bauri", "Kakoli Roy"], ["Mahmud Hasan", "Nusrat Jahan"],
];
const local = /^http:\/\/localhost(:\d+)?$/.test(SITE.url);
export const sampleStaff = (branch: number) => {
  const pair = local ? NAMES[branch] : undefined;
  return pair ? [{ name: pair[0], role: "Branch manager" }, { name: pair[1], role: "Tour consultant" }] : [];
};
