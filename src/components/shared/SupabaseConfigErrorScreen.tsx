import React from 'react';
import { AlertTriangle, Database } from 'lucide-react';
import { LogoDisplay } from './LizaLogo';

/**
 * Full-page blocker shown when Supabase is not configured.
 *
 * The app requires a backend — there is no local-only mode. If the deploy is
 * missing `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`, every authenticated
 * route and the login page render this instead of the UI.
 */
export const SupabaseConfigErrorScreen: React.FC = () => {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="flex flex-col items-center gap-4 mb-8">
          <LogoDisplay width={120} height={40} />
        </div>
        <div className="bg-card backdrop-blur-3xl border border-destructive/30 rounded-3xl p-8 shadow-lg">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-destructive" />
            </div>
            <h1 className="text-xl font-bold text-foreground">Backend not configured</h1>
          </div>
          <p className="text-foreground mb-6 leading-relaxed">
            Liza requires a Supabase backend to run. This deployment is missing
            the required environment variables, so the app cannot start.
          </p>
          <div className="bg-muted rounded-xl p-4 border border-border mb-6">
            <div className="flex items-center gap-2 mb-3 text-sm text-muted-foreground">
              <Database className="w-4 h-4" />
              <span className="font-mono">Required environment variables</span>
            </div>
            <pre className="text-xs font-mono text-primary overflow-x-auto">
{`VITE_SUPABASE_URL=your_project_url
VITE_SUPABASE_ANON_KEY=your_anon_key`}
            </pre>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            If you're the developer, set these in your{' '}
            <code className="text-primary font-mono">.env.local</code> file or
            in your Vercel project settings, then redeploy. Get your keys at{' '}
            <a
              href="https://supabase.com"
              target="_blank"
              rel="noreferrer"
              className="text-primary underline hover:text-primary"
            >
              supabase.com
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );
};
