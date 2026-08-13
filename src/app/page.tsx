import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(ellipse_at_top_left,_#ece7df_0%,_#fafaf9_40%,_#f0fdf9_100%)]">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#d6d3d140_1px,transparent_1px),linear-gradient(to_bottom,#d6d3d140_1px,transparent_1px)] bg-size-[48px_48px]" />
      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-16">
        <p className="font-display text-5xl tracking-tight text-stone-900 sm:text-6xl">
          ReachFlow
        </p>
        <h1 className="mt-6 max-w-2xl text-2xl font-medium leading-snug text-stone-800 sm:text-3xl">
          From who you want to reach to real conversations — with approval at
          every step.
        </h1>
        <p className="mt-4 max-w-xl text-base text-stone-600">
          Discover prospects, qualify them with AI, write personalized outreach,
          approve what gets sent, and track replies in one command center.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/signup">
            <Button size="lg">Get started</Button>
          </Link>
          <Link href="/login">
            <Button size="lg" variant="outline">
              Sign in
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
