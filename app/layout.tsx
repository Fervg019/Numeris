import type { Metadata } from "next";
import { Inter, Newsreader } from "next/font/google";
import { Motion } from "@/components/Motion";
import { Sound } from "@/components/Sound";
import { SITE } from "@/lib/site";
import "katex/dist/katex.min.css";
import "./globals.css";
import "./practice.css";
import "./levels.css";

const display = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-display",
  display: "swap",
});

const body = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
  display: "swap",
});

const title = "Cambridge O Level Maths (4024) practice · numeris";
const description =
  "Free Cambridge O Level Maths (4024) practice with hints, step-by-step solutions and a retry list.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title,
  description,
  applicationName: "numeris",
  robots: SITE.indexable
    ? { index: true, follow: true }
    : { index: false, follow: false, nocache: true },
  openGraph: {
    title,
    description,
    type: "website",
    siteName: "numeris",
    url: "/",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "numeris: free O Level Maths practice.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og.png"],
  },
};

const themeBoot = `try{if('scrollRestoration' in history)history.scrollRestoration='manual';window.scrollTo(0,0);requestAnimationFrame(function(){window.scrollTo(0,0);});window.addEventListener('load',function(){window.scrollTo(0,0);});window.addEventListener('pageshow',function(){window.scrollTo(0,0);});var d=document.documentElement,l=localStorage.getItem('numeris.level');if(l)d.dataset.theme=l;var dark=localStorage.getItem('numeris.mode')==='dark';if(dark)d.dataset.mode='dark';var m=document.querySelector('meta[name="theme-color"]');if(!m){m=document.createElement('meta');m.name='theme-color';document.head.appendChild(m);}m.setAttribute('content',dark?'#0f1411':'#f4efe4');}catch(e){}try{var d=document.documentElement;d.classList.add('motion-pending');var go=function(){requestAnimationFrame(function(){requestAnimationFrame(function(){d.classList.remove('motion-pending');d.classList.add('motion-ready');});});};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-theme="o"
      className={`${display.variable} ${body.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body suppressHydrationWarning>
        <Motion />
        <Sound />
        {children}
      </body>
    </html>
  );
}
