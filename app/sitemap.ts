import { nav } from "./shared";
export default function sitemap() {
  return Object.keys(nav).map((path) => ({
    url: "https://niksxp.xyz/" + path,
  }));
}
