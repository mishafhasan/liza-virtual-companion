import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUpRight, BriefcaseBusiness, Languages, MessageCircle } from 'lucide-react';
import { LizaLogo } from '@/components/shared/LizaLogo';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuthStore } from '@/stores/authStore';
import { HeroArt } from './landing/HeroArt';
import './landing/landing.css';

const openingLine = 'Can we talk for a minute?';

const conversations = [
    {
        id: 'chat',
        label: 'Chat',
        reply: 'Of course. Want to tell me what happened, or would you rather start with how you’re feeling?',
    },
    {
        id: 'language',
        label: 'Language',
        reply: 'Of course. In English, you can also say “Do you have a minute to talk?” Try it as if you’re checking in with a friend.',
    },
    {
        id: 'interview',
        label: 'Interview',
        reply: 'Absolutely. Let’s warm up with a common opener. Tell me a little about yourself and the role you’re applying for.',
    },
];

type ScrollCraft = {
    mount: (root: HTMLElement) => { destroy: () => void };
};

function LandingContent() {
    const rootRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const hash = window.location.hash.slice(1);
        // React mounts the anchor after a direct navigation into the SPA.
        if (hash && window.scrollY === 0) {
            document.getElementById(hash)?.scrollIntoView({ behavior: 'instant' });
        }
    }, []);

    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;

        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        let instance: ReturnType<ScrollCraft['mount']> | undefined;
        let disposed = false;

        async function syncMotion() {
            if (preference.matches) {
                instance?.destroy();
                instance = undefined;
                delete root.dataset.motion;
                return;
            }

            await import('./landing/scrollcraft.js');
            if (disposed || preference.matches || instance) return;

            const engine = (window as Window & { ScrollCraft?: ScrollCraft }).ScrollCraft;
            instance = engine?.mount(root);
            if (instance) root.dataset.motion = 'on';
        }

        const updateMotion = () => {
            void syncMotion().catch(() => {
                // The page already has a complete static composition.
            });
        };

        updateMotion();
        preference.addEventListener('change', updateMotion);
        return () => {
            disposed = true;
            preference.removeEventListener('change', updateMotion);
            instance?.destroy();
            delete root.dataset.motion;
        };
    }, []);

    return (
        <div className="liza-landing" id="top" ref={rootRef} data-sc-root>
            <a className="landing-skip" href="#landing-main">Skip to content</a>
            <header className="landing-header">
                <nav className="landing-wrap landing-nav" aria-label="Main navigation">
                    <a className="landing-logo" href="#top" aria-label="Liza, home">
                        <LizaLogo width={132} height={52} />
                    </a>
                    <div className="landing-nav-pages">
                        <a href="#preview">Conversation</a>
                        <a href="#features">Practice</a>
                    </div>
                    <div className="landing-nav-account">
                        <Link to="/login">Sign in</Link>
                        <Link className="landing-button landing-button--small" to="/signup">Get started</Link>
                    </div>
                </nav>
            </header>

            <main id="landing-main" tabIndex={-1}>
                <section className="landing-wrap landing-hero" data-sc-act="flow" aria-labelledby="landing-title">
                    <div className="landing-hero-copy">
                        <h1 id="landing-title">Talk it through <em>with Liza.</em></h1>
                        <p>Meet Liza, a friendly AI companion with a personality you can choose. Chat about your day, practice a language, or get ready for an interview.</p>
                        <div className="landing-hero-actions">
                            <Link className="landing-button" to="/signup">
                                Get started <ArrowUpRight aria-hidden="true" />
                            </Link>
                            <a className="landing-text-link" href="#preview">
                                See an example <ArrowDown aria-hidden="true" />
                            </a>
                        </div>
                    </div>
                    <HeroArt />
                </section>

                <section className="landing-personality" data-sc-act="flow" aria-labelledby="personality-title">
                    <div className="landing-wrap landing-personality-inner">
                        <MessageCircle className="landing-personality-icon" aria-hidden="true" />
                        <h2 id="personality-title">A little room to <em>think out loud.</em></h2>
                        <p>Some days you want a playful chat. Other days you need a quieter place to sort through your thoughts. Pick a personality that suits you and start with whatever’s on your mind.</p>
                    </div>
                </section>

                <section className="landing-preview" id="preview" data-sc-act="flow" aria-labelledby="preview-title">
                    <div className="landing-wrap landing-preview-inner">
                        <div className="landing-preview-copy">
                            <h2 id="preview-title">One opening line. <em>Three conversations.</em></h2>
                            <p>Pick a mode to see where the same question can lead.</p>
                        </div>
                        <div className="landing-preview-stage">
                            <div className="landing-preview-frame" data-sc-reveal="left" data-sc-reveal-at="0.12 0.50" aria-hidden="true" />
                            <Tabs className="landing-conversation" defaultValue="chat">
                                <div className="landing-conversation-title">
                                    <MessageCircle aria-hidden="true" />
                                    <span>Example conversation</span>
                                </div>
                                <TabsList className="landing-conversation-tabs" aria-label="Conversation mode">
                                    {conversations.map(({ id, label }) => (
                                        <TabsTrigger className="landing-conversation-tab" key={id} value={id}>{label}</TabsTrigger>
                                    ))}
                                </TabsList>
                                <div className="landing-message landing-message--you">
                                    <span>You</span>
                                    <p>{openingLine}</p>
                                </div>
                                {conversations.map(({ id, reply }) => (
                                    <TabsContent className="landing-message landing-message--liza" key={id} value={id}>
                                        <span>Liza</span>
                                        <p>{reply}</p>
                                    </TabsContent>
                                ))}
                            </Tabs>
                        </div>
                    </div>
                </section>

                <section className="landing-wrap landing-practice" id="features" data-sc-act="flow" aria-labelledby="practice-title">
                    <h2 id="practice-title">Practice for <em>real life.</em></h2>
                    <article className="landing-practice-row">
                        <div className="landing-practice-copy">
                            <h3><Languages aria-hidden="true" /> Language learning</h3>
                            <p>Build confidence through guided conversations in English, Tamil, or Sinhala. Get feedback on grammar and phrasing as you practice.</p>
                        </div>
                        <div className="landing-practice-example landing-practice-example--language">
                            <span className="landing-practice-decoration" data-sc-in aria-hidden="true" />
                            <span>Try saying</span>
                            <p>“Could you say that again?”</p>
                        </div>
                    </article>
                    <article className="landing-practice-row landing-practice-row--reverse">
                        <div className="landing-practice-copy">
                            <h3><BriefcaseBusiness aria-hidden="true" /> Mock interviews</h3>
                            <p>Rehearse for a specific role, add resume context if you like, and review feedback on how you answered.</p>
                        </div>
                        <div className="landing-practice-example landing-practice-example--interview">
                            <span className="landing-practice-decoration" data-sc-in aria-hidden="true" />
                            <span>Practice question</span>
                            <p>“Tell me about a time you solved a difficult problem.”</p>
                        </div>
                    </article>
                </section>

                <section className="landing-close" data-sc-act="flow" aria-labelledby="close-title">
                    <div className="landing-wrap landing-close-inner">
                        <h2 id="close-title">Start a <em>conversation.</em></h2>
                        <Link className="landing-button" to="/signup">
                            Get started <ArrowRight aria-hidden="true" />
                        </Link>
                    </div>
                </section>
            </main>

            <footer className="landing-footer">
                <div className="landing-wrap landing-footer-inner">
                    <a className="landing-logo" href="#top" aria-label="Liza, back to top">
                        <LizaLogo width={105} height={41} />
                    </a>
                    <small>© {new Date().getFullYear()} Liza AI</small>
                    <nav aria-label="Footer navigation">
                        <a href="#preview">Conversation</a>
                        <a href="#features">Practice</a>
                        <Link to="/login">Sign in</Link>
                    </nav>
                </div>
            </footer>
        </div>
    );
}

export function LandingPage() {
    const navigate = useNavigate();
    const user = useAuthStore((state) => state.user);
    const initialized = useAuthStore((state) => state.initialized);
    const initialize = useAuthStore((state) => state.initialize);
    const hasLikelySession = useMemo(() => {
        try {
            return Object.keys(localStorage).some((key) => key.startsWith('sb-') && key.endsWith('-auth-token'));
        } catch {
            return false;
        }
    }, []);

    useEffect(() => {
        void initialize();
    }, [initialize]);

    useEffect(() => {
        if (initialized && user) {
            navigate('/dashboard', { replace: true });
        }
    }, [initialized, user, navigate]);

    if (user || (!initialized && hasLikelySession)) {
        return <div className="landing-loading" role="status"><span className="sr-only">Opening Liza</span></div>;
    }

    return <LandingContent />;
}
