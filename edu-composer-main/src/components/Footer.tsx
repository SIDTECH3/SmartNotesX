import { Link } from "react-router-dom";
import { Brain } from "lucide-react";

export const Footer = () => {
  return (
    <footer id="footer" className="border-t bg-muted/50">
      <div className="container py-12">
        <div className="grid gap-8 lg:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Brain className="h-8 w-8 text-primary" />
              <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-xl font-bold text-transparent">
                SmartNotesX
              </span>
            </div>
            <p className="text-muted-foreground">
              Transforming education with AI-powered tools for students and teachers worldwide.
            </p>
          </div>

          <div className="space-y-4">
            <h4 className="font-semibold">Tools</h4>
            <ul className="space-y-2 text-muted-foreground">
              <li>
                <Link to="/notes" className="hover:text-primary">
                  Note generation
                </Link>
              </li>
              <li>
                <Link to="/questions" className="hover:text-primary">
                  Question bank
                </Link>
              </li>
              <li>
                <Link to="/assignments" className="hover:text-primary">
                  Assignment creator
                </Link>
              </li>
              <li>
                <Link to="/analytics" className="hover:text-primary">
                  Performance analytics
                </Link>
              </li>
              <li>
                <Link to="/capture" className="hover:text-primary">
                  Voice & OCR
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-primary">
                  Create account
                </Link>
              </li>
              <li>
                <Link to="/library" className="hover:text-primary">
                  Your library
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="font-semibold">Universities</h4>
            <ul className="space-y-2 text-muted-foreground">
              <li>MIT</li>
              <li>Stanford</li>
              <li>Harvard</li>
              <li>IIT Delhi</li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="font-semibold">Support</h4>
            <ul className="space-y-2 text-muted-foreground">
              <li>Documentation</li>
              <li>Help center</li>
              <li>
                <a href="mailto:support@example.com" className="hover:text-primary">
                  Contact us
                </a>
              </li>
              <li>Community</li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t pt-8 text-center text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} SmartNotesX. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};
