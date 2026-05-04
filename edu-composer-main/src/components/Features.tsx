import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { ArrowRight, FileText, School, PenTool, BarChart, Mic, Users } from "lucide-react";
import notesIcon from "@/assets/notes-icon.jpg";
import universityIcon from "@/assets/university-icon.jpg";
import assignmentIcon from "@/assets/assignment-icon.jpg";

const toolRoutes = ["/notes", "/questions", "/assignments", "/analytics", "/capture"] as const;

const features = [
  {
    icon: FileText,
    image: notesIcon,
    title: "AI-Powered Note Generation",
    description:
      "Generate structured academic notes with headings, bullet points, examples, and summaries. Download as PDF or text format.",
    features: ["Smart topic analysis", "Structured formatting", "Multiple export formats", "Voice-to-text support"],
  },
  {
    icon: School,
    image: universityIcon,
    title: "University Question Bank",
    description:
      "Access previous year questions from top universities with AI-generated reliable answers and smart search functionality.",
    features: ["1000+ universities", "Previous year papers", "AI-generated answers", "Save to personal notes"],
  },
  {
    icon: PenTool,
    image: assignmentIcon,
    title: "Assignment Creation",
    description:
      "Create comprehensive assignments and MCQs based on any topic with detailed explanations and exam-relevant questions.",
    features: ["MCQ generator", "Multiple choice options", "Detailed explanations", "Exam-focused content"],
  },
  {
    icon: BarChart,
    image: null,
    title: "Performance Analytics",
    description:
      "Track your learning progress with detailed analytics, identify weak areas, and get personalized recommendations.",
    features: ["Progress tracking", "Performance insights", "Weak area identification", "Study recommendations"],
  },
  {
    icon: Mic,
    image: null,
    title: "Voice & OCR Support",
    description:
      "Convert voice recordings to notes and extract text from handwritten content using advanced OCR technology.",
    features: ["Voice-to-text", "Handwriting recognition", "Image text extraction", "Editable conversions"],
  },
];

export const Features = () => {
  const { toast } = useToast();

  const handleLearnMore = (featureTitle: string) => {
    toast({
      title: featureTitle,
      description: "Full documentation coming soon!",
    });
  };

  return (
    <section id="features" className="bg-gradient-to-b from-background to-muted/30 py-20">
      <div className="container">
        <div className="mb-16 text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight lg:text-4xl">
            Powerful Features for
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              {" "}
              Modern Education
            </span>
          </h2>
          <p className="mx-auto max-w-3xl text-xl text-muted-foreground">
            Everything you need to excel in your academic journey, powered by advanced AI technology
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          {features.map((feature, index) => (
            <Card
              key={feature.title}
              className="group border-0 bg-card/50 backdrop-blur transition-all duration-300 hover:-translate-y-2 hover:shadow-card"
            >
              <CardHeader className="space-y-4">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10">
                  {feature.image ? (
                    <img src={feature.image} alt={feature.title} className="h-10 w-10 object-contain" />
                  ) : (
                    <feature.icon className="h-8 w-8 text-primary" />
                  )}
                </div>
                <CardTitle className="text-center text-xl">{feature.title}</CardTitle>
                <CardDescription className="text-center leading-relaxed">{feature.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2">
                  {feature.features.map((item) => (
                    <li key={item} className="flex items-center text-sm text-muted-foreground">
                      <div className="mr-3 h-1.5 w-1.5 rounded-full bg-primary" />
                      {item}
                    </li>
                  ))}
                </ul>
                {index < toolRoutes.length ? (
                  <Button variant="ghost" className="group/button w-full" asChild>
                    <Link to={toolRoutes[index]}>
                      Open tool
                      <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover/button:translate-x-1" />
                    </Link>
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    className="group/button w-full"
                    type="button"
                    onClick={() => handleLearnMore(feature.title)}
                  >
                    Learn more
                    <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover/button:translate-x-1" />
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
