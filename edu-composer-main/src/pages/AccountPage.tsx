import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/context/AuthContext";
import { apiJson, getErrorMessage } from "@/lib/api";
import { Loader2 } from "lucide-react";
import { format } from "date-fns";

type MeResponse = {
  success?: boolean;
  user?: { id: string; email: string; name: string; createdAt?: string };
  error?: string;
};

const AccountPage = () => {
  const navigate = useNavigate();
  const { token, setToken } = useAuth();
  const { toast } = useToast();
  const [user, setUser] = useState<MeResponse["user"] | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const { ok, data } = await apiJson<MeResponse>("/auth/me");
        if (cancelled) return;
        if (!ok) {
          throw new Error(getErrorMessage(data, "Could not load profile"));
        }
        const u = data.user ?? null;
        setUser(u);
        setDisplayName(u?.name || "");
      } catch (e) {
        if (!cancelled) {
          toast({
            title: "Session issue",
            description: e instanceof Error ? e.message : "Please sign in again",
            variant: "destructive",
          });
          setToken(null);
          navigate("/login", { replace: true });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [token, navigate, setToken, toast]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSavingProfile(true);
    try {
      const { ok, data } = await apiJson<MeResponse>("/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({ name: displayName.trim() }),
      });
      if (!ok) {
        throw new Error(getErrorMessage(data, "Could not update profile"));
      }
      setUser(data.user ?? null);
      toast({ title: "Profile updated" });
    } catch (e) {
      toast({
        title: "Update failed",
        description: e instanceof Error ? e.message : "Try again",
        variant: "destructive",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const logout = async () => {
    setLoggingOut(true);
    try {
      await apiJson("/auth/logout", { method: "POST" });
    } catch {
      /* ignore */
    } finally {
      setToken(null);
      setLoggingOut(false);
      toast({ title: "Signed out" });
      navigate("/", { replace: true });
    }
  };

  if (!token) {
    return null;
  }

  return (
    <section className="py-16 md:py-24">
      <div className="container max-w-lg space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Your account</CardTitle>
            <CardDescription>Your profile and sign-out options.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {loading ? (
              <div className="flex justify-center py-8 text-muted-foreground">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : user ? (
              <>
                <dl className="space-y-2 text-sm">
                  <div>
                    <dt className="text-muted-foreground">Email</dt>
                    <dd className="font-medium">{user.email}</dd>
                  </div>
                  {user.createdAt ? (
                    <div>
                      <dt className="text-muted-foreground">Member since</dt>
                      <dd className="font-medium">{format(new Date(user.createdAt), "MMMM d, yyyy")}</dd>
                    </div>
                  ) : null}
                </dl>

                <form className="space-y-3 border-t pt-4" onSubmit={(e) => void saveProfile(e)}>
                  <label className="text-sm font-medium" htmlFor="profile-name">
                    Display name
                  </label>
                  <Input
                    id="profile-name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    autoComplete="name"
                  />
                  <Button type="submit" size="sm" disabled={savingProfile || !displayName.trim()}>
                    {savingProfile ? "Saving…" : "Save name"}
                  </Button>
                </form>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No profile data.</p>
            )}

            <div className="flex flex-wrap gap-3 border-t pt-4">
              <Button type="button" variant="outline" disabled={loggingOut} onClick={() => void logout()}>
                {loggingOut ? "Signing out…" : "Sign out"}
              </Button>
              <Button type="button" variant="secondary" asChild>
                <Link to="/library">Your library</Link>
              </Button>
              <Button type="button" variant="secondary" asChild>
                <Link to="/questions">Question bank</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

export default AccountPage;
