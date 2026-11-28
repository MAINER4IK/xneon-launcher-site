import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { YandexMetrika } from "@/components/YandexMetrika";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Xneon Launcher — современный лаунчер для Minecraft",
  description:
    "Быстрый, гибкий лаунчер для Minecraft с открытым исходным кодом. Поддержка модов, импорт сборок, облачное хранение.",
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className={inter.className} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=localStorage.getItem('theme')||'orange';var m={orange:{p:'0.65 0.22 40',a:'0.75 0.18 75',b:'0.08 0.01 260'},neon:{p:'0.52 0.27 300',a:'0.62 0.3 310',b:'0.10 0.02 270'},fire:{p:'0.58 0.24 25',a:'0.72 0.19 55',b:'0.11 0.02 30'},minecraft:{p:'0.65 0.2 145',a:'0.72 0.18 130',b:'0.12 0.01 260'},ocean:{p:'0.62 0.18 245',a:'0.80 0.12 240',b:'0.09 0.015 250'},gold:{p:'0.80 0.17 85',a:'0.72 0.19 55',b:'0.12 0.02 80'},rose:{p:'0.55 0.27 355',a:'0.65 0.28 350',b:'0.11 0.02 340'},arctic:{p:'0.58 0.04 230',a:'0.78 0.02 230',b:'0.09 0.01 240'}};var t=m[s]||m.orange;var r=document.documentElement;r.style.setProperty('--primary','oklch('+t.p+')');r.style.setProperty('--ring','oklch('+t.p+')');r.style.setProperty('--glow-primary','oklch('+t.p+' / 0.4)');r.style.setProperty('--accent','oklch('+t.a+')');r.style.setProperty('--glow-accent','oklch('+t.a+' / 0.4)');r.style.setProperty('--background','oklch('+t.b+')');r.style.setProperty('--sidebar','oklch('+t.b+')');r.style.setProperty('--primary-foreground','oklch(0.1 0 0)');var bp=t.b.split(' ');var bL=parseFloat(bp[0])||0.08,bC=bp[1]||'0.01',bH=bp[2]||'260';r.style.setProperty('--card','oklch('+(bL+0.018).toFixed(3)+' '+bC+' '+bH+')');r.style.setProperty('--border','oklch('+(bL+0.08).toFixed(3)+' '+bC+' '+bH+')');r.style.setProperty('--muted','oklch('+(bL+0.05).toFixed(3)+' '+bC+' '+bH+')');r.setAttribute('data-theme',s);}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-screen antialiased" style={{ "--site-glow-primary": "color-mix(in srgb, var(--primary) 40%, transparent)" } as React.CSSProperties}>
        {children}
        <YandexMetrika />
      </body>
    </html>
  );
}
