import { createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Scale, Mail, Lock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [{ title: "Entrar — Escritório Dra. Kelly Viana" }],
  }),
  component: AuthPage,
});

function useGreeting() {
  const [g, setG] = useState("Olá");
  useEffect(() => {
    const h = new Date().getHours();
    setG(h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite");
  }, []);
  return g;
}

function AuthPage() {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const greeting = useGreeting();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate, pathname]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Bem-vinda de volta!");
    navigate({ to: "/dashboard", replace: true });
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: window.location.origin,
      },
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Conta criada! Você já pode entrar.");
  };

  const handleGoogle = async () => {
    setLoading(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setLoading(false);
      toast.error("Não foi possível entrar com Google");
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/dashboard", replace: true });
  };

  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <div className="grid w-full max-w-5xl gap-8 lg:grid-cols-[1.1fr_1fr]">
        {/* Brand panel */}
        <div className="glass-strong relative hidden overflow-hidden rounded-3xl p-10 lg:flex lg:flex-col lg:justify-between">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-fuchsia-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-indigo-500/25 blur-3xl" />

          <div className="relative">
            <div className="inline-flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-2xl gradient-neon neon-glow">
                <Scale className="h-6 w-6 text-white" />
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Escritório</div>
                <div className="font-display text-xl font-semibold">Dra. Kelly Viana</div>
              </div>
            </div>

            <h2 className="mt-12 max-w-md font-display text-3xl leading-tight">
              <span className="neon-text">{greeting}</span>.<br />
              Toda a operação do escritório em um só lugar.
            </h2>
            <p className="mt-4 max-w-md text-sm text-muted-foreground">
              Comercial, agenda, processos, financeiro e IA gerencial trabalhando como um único organismo —
              sem planilhas, sem retrabalho.
            </p>
          </div>

          <div className="relative grid grid-cols-3 gap-3 text-center">
            {[
              { k: "10", l: "estágios do funil" },
              { k: "24/7", l: "monitoramento" },
              { k: "0", l: "planilhas paralelas" },
            ].map((s) => (
              <div key={s.l} className="glass rounded-xl p-3">
                <div className="font-display text-2xl font-semibold neon-text">{s.k}</div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Form */}
        <div className="glass-strong rounded-3xl p-8">
          <Tabs defaultValue="signin">
            <TabsList className="mb-6 grid w-full grid-cols-2 bg-white/5">
              <TabsTrigger value="signin">Entrar</TabsTrigger>
              <TabsTrigger value="signup">Criar conta</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <form onSubmit={handleSignIn} className="space-y-4">
                <Field icon={<Mail className="h-4 w-4" />} label="E-mail">
                  <Input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="border-white/10 bg-white/5"
                  />
                </Field>
                <Field icon={<Lock className="h-4 w-4" />} label="Senha">
                  <Input
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="border-white/10 bg-white/5"
                  />
                </Field>
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full gradient-neon text-white neon-glow hover:brightness-110"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Entrar"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4">
                <Field label="Nome completo">
                  <Input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="border-white/10 bg-white/5"
                  />
                </Field>
                <Field icon={<Mail className="h-4 w-4" />} label="E-mail">
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="border-white/10 bg-white/5"
                  />
                </Field>
                <Field icon={<Lock className="h-4 w-4" />} label="Senha">
                  <Input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="border-white/10 bg-white/5"
                  />
                </Field>
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full gradient-neon text-white neon-glow hover:brightness-110"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Criar conta"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <div className="my-6 flex items-center gap-3 text-[10px] uppercase tracking-wider text-muted-foreground">
            <div className="h-px flex-1 bg-white/10" /> ou <div className="h-px flex-1 bg-white/10" />
          </div>

          <Button
            variant="outline"
            onClick={handleGoogle}
            disabled={loading}
            className="w-full border-white/10 bg-white/5 hover:bg-white/10"
          >
            <GoogleIcon /> Continuar com Google
          </Button>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  icon,
  children,
}: {
  label: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {icon}
        {label}
      </Label>
      {children}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
      <path
        fill="#EA4335"
        d="M12 11v3.8h5.4c-.24 1.4-1.66 4.1-5.4 4.1-3.25 0-5.9-2.7-5.9-6s2.65-6 5.9-6c1.85 0 3.1.8 3.8 1.5L18.7 6c-1.7-1.6-3.9-2.5-6.7-2.5C6.86 3.5 2.7 7.66 2.7 12.9s4.16 9.4 9.3 9.4c5.37 0 8.93-3.77 8.93-9.07 0-.6-.07-1.07-.15-1.53H12z"
      />
    </svg>
  );
}
