import { useState, type FormEvent } from 'react';
import { Link, useMatch, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LizaLogo } from '@/components/shared/LizaLogo';
import { SupabaseConfigErrorScreen } from '@/components/shared/SupabaseConfigErrorScreen';
import { isSupabaseEnabled } from '@/services/supabase/supabaseClient';
import { useAuth } from '@/stores/authStore';
import { HeroArt } from '../landing/HeroArt';

type AuthMode = 'login' | 'signup';

function AuthForm({ mode, loading, submit }: {
    mode: AuthMode;
    loading: boolean;
    submit: (data: FormData) => Promise<void>;
}) {
    const [showPassword, setShowPassword] = useState(false);
    const isSignup = mode === 'signup';
    const action = isSignup ? 'Create account' : 'Sign in';

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        void submit(new FormData(event.currentTarget));
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
                <div className="space-y-2">
                    <Label htmlFor="signup-name">Full name</Label>
                    <Input id="signup-name" name="name" autoComplete="name" required />
                </div>
            )}
            <div className="space-y-2">
                <Label htmlFor={mode + '-email'}>Email</Label>
                <Input id={mode + '-email'} name="email" type="email" autoComplete="email" required />
            </div>
            <div className="space-y-2">
                <Label htmlFor={mode + '-password'}>Password</Label>
                <div className="relative">
                    <Input
                        id={mode + '-password'}
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={isSignup ? 'new-password' : 'current-password'}
                        className="pr-12"
                        required
                    />
                    <button
                        type="button"
                        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-md text-muted-foreground hover:text-primary"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword(!showPassword)}
                    >
                        {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                    </button>
                </div>
            </div>
            <Button type="submit" size="lg" disabled={loading} className="mt-2 w-full gap-2">
                {loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <ArrowRight className="order-last size-4" aria-hidden="true" />}
                {action}
            </Button>
        </form>
    );
}

export function AuthPage() {
    const navigate = useNavigate();
    const { login, signup, isLoading } = useAuth();
    const mode = useMatch('/signup') ? 'signup' : 'login';

    async function submit(view: AuthMode, form: FormData) {
        const email = String(form.get('email') ?? '');
        const password = String(form.get('password') ?? '');
        try {
            if (view === 'signup') {
                await signup({ email, password, name: String(form.get('name') ?? '') });
            } else {
                await login({ email, password });
            }
            navigate('/dashboard');
        } catch (error) {
            console.error(error);
        }
    }

    if (!isSupabaseEnabled()) return <SupabaseConfigErrorScreen />;

    return (
        <div className="auth-page">
            <header className="border-b bg-card">
                <div className="app-wrap flex min-h-[4.25rem] items-center justify-between gap-3">
                    <Link to="/" className="inline-flex min-h-11 items-center rounded-md" aria-label="Liza home">
                        <LizaLogo width={116} height={44} />
                    </Link>
                    <Link to="/" className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-semibold text-primary hover:underline">
                        <ArrowLeft className="size-4" aria-hidden="true" /> Back to home
                    </Link>
                </div>
            </header>
            <main className="app-wrap auth-layout">
                <aside className="auth-visual">
                    <p className="app-title">A little room to <em>think out loud.</em></p>
                    <HeroArt />
                </aside>
                <section className="auth-card" aria-labelledby="auth-title">
                    <h1 id="auth-title" className="app-title">{mode === 'signup' ? 'Create your account.' : 'Welcome back.'}</h1>
                    <p className="mb-7 mt-3 text-sm leading-relaxed text-muted-foreground">
                        {mode === 'signup' ? 'Start a conversation or make time to practice.' : 'Sign in to pick up where you left off.'}
                    </p>
                    <Tabs value={mode} onValueChange={(value) => navigate(value === 'signup' ? '/signup' : '/login', { replace: true })}>
                        <TabsList aria-label="Account action" className="mb-3 grid h-12 w-full grid-cols-2 rounded-full p-1">
                            <TabsTrigger value="login" className="rounded-full text-muted-foreground data-[state=active]:bg-card data-[state=active]:text-primary">Sign in</TabsTrigger>
                            <TabsTrigger value="signup" className="rounded-full text-muted-foreground data-[state=active]:bg-card data-[state=active]:text-primary">Sign up</TabsTrigger>
                        </TabsList>
                        <TabsContent value="login" forceMount className="data-[state=inactive]:hidden">
                            <AuthForm mode="login" loading={isLoading} submit={(form) => submit('login', form)} />
                        </TabsContent>
                        <TabsContent value="signup" forceMount className="data-[state=inactive]:hidden">
                            <AuthForm mode="signup" loading={isLoading} submit={(form) => submit('signup', form)} />
                        </TabsContent>
                    </Tabs>
                </section>
            </main>
        </div>
    );
}
