import "@fontsource-variable/inter";
import "@fontsource/barlow-condensed/800.css";
import "@fontsource/barlow-condensed/800-italic.css";
import "@fontsource/exo-2/900-italic.css";
import "./style.css";
export const metadata = {
  other: { "google-adsense-account": "ca-pub-7801390256645241" },
  metadataBase: new URL("https://niksxp.xyz"),
  description:
    "NiksXP – Svaka igra. Nova avantura. Gaming videozapisi, novosti i zajednica na hrvatskom jeziku.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hr">
      <body>{children}</body>
    </html>
  );
}
