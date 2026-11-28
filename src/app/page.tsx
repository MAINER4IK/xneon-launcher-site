import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Screenshot from "@/components/Screenshot";
import Features from "@/components/Features";
import Import from "@/components/Import";
import Download from "@/components/Download";
import Stats from "@/components/Stats";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Screenshot />
        <Features />
        <Import />
        <Download />
        <Stats />
      </main>
      <Footer />
    </>
  );
}
