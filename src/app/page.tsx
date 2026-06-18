import Background from "@/components/Background";
import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import Projects from "@/components/Projects";
import Publications from "@/components/Publications";
import Constellation from "@/components/Constellation";
import NowPlaying from "@/components/NowPlaying";

export default function Home() {
  return (
    <>
      <Background />
      <main className="mx-auto w-full max-w-3xl px-6">
        <Nav />
        <Hero />
        <Projects />
        <Publications />
        <Constellation />
        <div id="say-hi" className="py-14">
          <NowPlaying />
        </div>
      </main>
    </>
  );
}
