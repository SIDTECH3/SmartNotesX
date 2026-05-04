import { Link, NavLink } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Brain } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "text-sm font-medium text-muted-foreground transition-colors hover:text-primary",
    isActive && "text-primary",
  );

export const Navigation = () => {
  const { token } = useAuth();

  return (
    <nav className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex cursor-pointer items-center space-x-2">
          <Brain className="h-8 w-8 text-primary" />
          <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-xl font-bold text-transparent">
            SmartNotesX
          </span>
        </Link>

        <div className="hidden items-center space-x-6 md:flex">
          <NavLink to="/" className={linkClass} end>
            Home
          </NavLink>
          <NavLink to="/notes" className={linkClass}>
            Notes
          </NavLink>
          <NavLink to="/questions" className={linkClass}>
            Questions
          </NavLink>
          <NavLink to="/assignments" className={linkClass}>
            Assignments
          </NavLink>
          <NavLink to="/analytics" className={linkClass}>
            Analytics
          </NavLink>
          <NavLink to="/capture" className={linkClass}>
            Voice & OCR
          </NavLink>
          <a
            href="/#features"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            Features
          </a>
          <a
            href="/#footer"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            Contact
          </a>
        </div>

        <div className="flex items-center space-x-2 sm:space-x-4">
          {token ? (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/library">Library</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/account">Account</Link>
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/login">Sign in</Link>
              </Button>
              <Button variant="hero" size="sm" asChild>
                <Link to="/register">Register</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};
