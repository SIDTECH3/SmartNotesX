import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { ArrowRight, Sparkles } from "lucide-react";
import heroImage from "@/assets/hero-academic.jpg";

export const Hero = () => {
  const { toast } = useToast();

  const handleWatchDemo = () => {
    toast({
      title: "Demo",
      description: "Video demo is not wired yet. Try the live tools from the Notes page.",
    });
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-background via-primary/5 to-accent/10">
      <div className="container py-20 lg:py-32">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div className="space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center rounded-full border bg-background/50 px-3 py-1 text-sm backdrop-blur">
                <Sparkles className="mr-2 h-4 w-4 text-primary" />
                AI-Powered Education Platform
              </div>

              <h1 className="text-4xl font-bold tracking-tight lg:text-6xl">
                Transform Your
                <span className="bg-gradient-to-r from-primary via-accent to-primary-glow bg-clip-text text-transparent">
                  {" "}
                  Learning Journey
                </span>
              </h1>

              <p className="text-xl leading-relaxed text-muted-foreground">
                Generate structured notes, explore the question bank, and build assignments—each on its own page.
              </p>
            </div>

            <div className="flex flex-col gap-4 sm:flex-row">
              <Button variant="hero" size="lg" className="group" asChild>
                <Link to="/notes">
                  Start with notes
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button variant="outline" size="lg" type="button" onClick={handleWatchDemo}>
                Watch demo
              </Button>
            </div>

            <div className="flex items-center space-x-6 text-sm text-muted-foreground">
              <div className="flex items-center">
                <span className="font-semibold text-foreground">50K+</span>
                <span className="ml-1">Students</span>
              </div>
              <div className="flex items-center">
                <span className="font-semibold text-foreground">1K+</span>
                <span className="ml-1">Universities</span>
              </div>
              <div className="flex items-center">
                <span className="font-semibold text-foreground">99%</span>
                <span className="ml-1">Success rate</span>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-primary/20 to-accent/20 blur-3xl" />
            <img
              src={heroImage}
              alt="Students learning with AI assistance"
              className="relative h-auto w-full rounded-3xl shadow-2xl"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
