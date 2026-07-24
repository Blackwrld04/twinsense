import "./globals.css";
import NavBar from "@/components/NavBar";

export const metadata = {
  title: "TwinSense — Sepsis Early-Warning Digital Twin",
  description: "A patient-owned digital twin that watches vital signs 24/7, scores deterioration with the real NEWS2 algorithm, and escalates automatically before collapse.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');`}</style>
      </head>
      <body>
        <NavBar />
        {children}
      </body>
    </html>
  );
}
