import Background from "@/components/Background";
import ConstellationLayer from "@/components/ConstellationLayer";
import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import Projects from "@/components/Projects";
import Publications from "@/components/Publications";
import NowPlaying from "@/components/NowPlaying";

export default function Home() {
  return (
    <>
      <Background />
      <ConstellationLayer />
      <main className="relative z-10 mx-auto w-full max-w-3xl px-6">
        <Nav />
        <Hero />
        <Projects />
        <Publications />
        <div id="say-hi" className="py-14">
          <NowPlaying />
        </div>
      </main>
    </>
  );
}
