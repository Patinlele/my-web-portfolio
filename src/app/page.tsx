import Hero from "@/components/Hero";
import Gallery from "@/components/Gallery";
import Experience from "@/components/Experience";
import Playground from "@/components/Playground";
import About from "@/components/About";

export default function Home() {
  return (
    <main>
      <Hero />
      <Gallery />
      <Experience />
      <Playground />
      <About />
    </main>
  );
}
