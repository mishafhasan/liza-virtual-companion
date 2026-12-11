import { Link } from 'react-router-dom';
import { ArrowRight, BriefcaseBusiness, Clock, Flame, Languages, MessageCircle, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useUserStats } from '@/hooks/useUserStats';

const modes = [
    { title: 'Chat with Liza', description: 'Talk about your day and choose a personality that suits you.', path: '/chat', action: 'Open chat', icon: MessageCircle, tone: 'bg-secondary' },
    { title: 'Language learning', description: 'Practice English, Tamil, or Sinhala and get feedback as you go.', path: '/language', action: 'Practice a language', icon: Languages, tone: 'bg-sage' },
    { title: 'Mock interviews', description: 'Rehearse for a role and get feedback on how you answered.', path: '/interview', action: 'Set up an interview', icon: BriefcaseBusiness, tone: 'bg-blush' },
];

export function ModeSelectionPage() {
    const { stats, displayName, loading, recentActivity, formatTimeSpent, formatStreak } = useUserStats();
    const languageProgress = Math.min(100, Math.floor((stats?.language_xp ?? 0) / 10));
    const totals = [
        { label: 'Total XP', value: stats?.total_xp.toLocaleString() ?? '0', icon: Zap },
        { label: 'Day streak', value: stats ? formatStreak(stats.current_streak) : '0 days', icon: Flame },
        { label: 'Time spent', value: stats ? formatTimeSpent(stats.total_time_seconds) : '0 min', icon: Clock },
    ];
    const recentChat = recentActivity?.mode === 'entertainment' ? recentActivity : undefined;
    const resumePath = recentChat?.conversation_session_id ? '/chat?session=' + encodeURIComponent(recentChat.conversation_session_id) : '/chat';

    return (
        <div className="app-wrap app-page space-y-10 py-7 sm:space-y-14 sm:py-12">
            <section className="grid items-end gap-8 rounded-[1.5rem] border border-border bg-secondary p-6 sm:rounded-[2rem] sm:p-10 lg:grid-cols-[1.1fr_.9fr]" aria-labelledby="dashboard-title">
                <div className="min-w-0">
                    <h1 id="dashboard-title" className="app-title [overflow-wrap:anywhere]">
                        Welcome back{!loading && displayName ? <>, <em>{displayName}.</em></> : '.'}
                    </h1>
                    <p className="mt-4 max-w-md text-muted-foreground">Pick up a conversation or make time to practice something new.</p>
                    {recentChat && (
                        <Button asChild className="mt-6">
                            <Link to={resumePath}>Continue your conversation <ArrowRight aria-hidden="true" /></Link>
                        </Button>
                    )}
                </div>
                <dl aria-label="Your activity" aria-busy={loading} className="grid min-w-0 grid-cols-3 divide-x divide-border rounded-2xl border bg-card">
                    {totals.map(({ label, value, icon: Icon }) => (
                        <div key={label} className="flex min-w-0 flex-col gap-2 px-2.5 py-4 sm:px-4">
                            <Icon className="size-4 text-primary" aria-hidden="true" />
                            <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
                            <dd className="text-base font-semibold tabular-nums [overflow-wrap:anywhere] sm:text-lg">{loading ? '…' : value}</dd>
                        </div>
                    ))}
                </dl>
            </section>

            <section aria-labelledby="modes-title">
                <h2 id="modes-title" className="app-section-title mb-5">What would you like to do?</h2>
                <div className="grid gap-4 md:grid-cols-3">
                    {modes.map(({ title, description, path, action, icon: Icon, tone }) => (
                        <Link to={path} key={path} className="app-mode-card group">
                            <div className={'app-mode-icon ' + tone}><Icon className="size-6" aria-hidden="true" /></div>
                            <div>
                                <h3 className="font-display text-2xl leading-tight tracking-tight">{title}</h3>
                                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
                            </div>
                            {path === '/language' && languageProgress > 0 && (
                                <div className="w-full">
                                    <span className="text-xs font-medium text-muted-foreground">Progress · {languageProgress}%</span>
                                    <Progress value={languageProgress} aria-label="Language learning progress" className="mt-2" />
                                </div>
                            )}
                            <span className="mt-auto flex w-full items-center justify-between gap-3 border-t pt-4 text-sm font-semibold text-primary">
                                {action} <ArrowRight className="size-4 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-1" aria-hidden="true" />
                            </span>
                        </Link>
                    ))}
                </div>
            </section>
        </div>
    );
}
