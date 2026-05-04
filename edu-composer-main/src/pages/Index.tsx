import { Link } from "react-router-dom";
import { Hero } from "@/components/Hero";
import { Features } from "@/components/Features";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, BarChart2, BookOpen, Mic, PenTool, School } from "lucide-react";

const Index = () => {
  return (
    <>
      <Hero />
      <section className="border-y bg-muted/20 py-14">
        <div className="container">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Open a tool</h2>
            <p className="mt-2 text-muted-foreground">
              Jump straight into the tool you need—each opens on its own page.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <Card className="transition-shadow hover:shadow-md">
              <CardHeader>
                <BookOpen className="mb-2 h-8 w-8 text-primary" />
                <CardTitle className="text-lg">Notes</CardTitle>
                <CardDescription>Turn any topic into structured study notes.</CardDescription>
              </CardHeader>
              <div className="px-6 pb-6">
                <Button variant="academic" className="w-full" asChild>
                  <Link to="/notes">
                    Go to notes
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </Card>
            <Card className="transition-shadow hover:shadow-md">
              <CardHeader>
                <School className="mb-2 h-8 w-8 text-primary" />
                <CardTitle className="text-lg">Question bank</CardTitle>
                <CardDescription>Browse by school or search by subject.</CardDescription>
              </CardHeader>
              <div className="px-6 pb-6">
                <Button variant="academic" className="w-full" asChild>
                  <Link to="/questions">
                    Go to questions
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </Card>
            <Card className="transition-shadow hover:shadow-md">
              <CardHeader>
                <PenTool className="mb-2 h-8 w-8 text-primary" />
                <CardTitle className="text-lg">Assignments</CardTitle>
                <CardDescription>Build practice quizzes with explanations.</CardDescription>
              </CardHeader>
              <div className="px-6 pb-6">
                <Button variant="academic" className="w-full" asChild>
                  <Link to="/assignments">
                    Go to assignments
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </Card>
            <Card className="transition-shadow hover:shadow-md">
              <CardHeader>
                <BarChart2 className="mb-2 h-8 w-8 text-primary" />
                <CardTitle className="text-lg">Analytics</CardTitle>
                <CardDescription>Charts from your saved library activity.</CardDescription>
              </CardHeader>
              <div className="px-6 pb-6">
                <Button variant="academic" className="w-full" asChild>
                  <Link to="/analytics">
                    Open analytics
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </Card>
            <Card className="transition-shadow hover:shadow-md">
              <CardHeader>
                <Mic className="mb-2 h-8 w-8 text-primary" />
                <CardTitle className="text-lg">Voice & OCR</CardTitle>
                <CardDescription>Dictate or scan text from photos in the browser.</CardDescription>
              </CardHeader>
              <div className="px-6 pb-6">
                <Button variant="academic" className="w-full" asChild>
                  <Link to="/capture">
                    Open capture
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </section>
      <Features />
    </>
  );
};

export default Index;
