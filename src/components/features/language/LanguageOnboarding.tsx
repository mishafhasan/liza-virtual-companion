import React from 'react';
import { Brain, ArrowRight, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { LanguageLower as Language, ProficiencyLevel, LearningGoal } from '@/types';
import { LANGUAGE_DATA } from '@/data/mockData';

interface LanguageOnboardingProps {
    step: number;
    setStep: (step: number) => void;
    selectedLanguage: Language;
    setSelectedLanguage: (lang: Language) => void;
    selectedLevel: ProficiencyLevel;
    setSelectedLevel: (level: ProficiencyLevel) => void;
    selectedGoal: LearningGoal;
    setSelectedGoal: (goal: LearningGoal) => void;
    onStart: () => void;
}

export const LanguageOnboarding: React.FC<LanguageOnboardingProps> = ({
    step, setStep,
    selectedLanguage, setSelectedLanguage,
    selectedLevel, setSelectedLevel,
    selectedGoal, setSelectedGoal,
    onStart
}) => {
    const languages: Language[] = ['english', 'tamil', 'sinhala'];
    const levels: ProficiencyLevel[] = ['beginner', 'intermediate', 'advanced', 'fluent'];
    const goals: LearningGoal[] = ['daily-practice', 'travel', 'work', 'study'];

    return (
        <div className="grid w-full max-w-5xl items-start gap-5 md:grid-cols-[.83fr_1.17fr] lg:gap-10">
            <div className="rounded-2xl border bg-sage p-5 sm:p-8">
                <div className="app-mode-icon mb-4 bg-card"><Brain className="size-6" aria-hidden="true" /></div>
                <h1 className="app-title">Practice a <em>language.</em></h1>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Set your level and what you want to work on. Liza will guide the conversation.</p>
                <ol aria-label="Setup steps" className="mt-6 grid gap-2 border-t border-success/20 pt-4 text-sm">
                    {['Language', 'Proficiency', 'Goal'].map((label, index) => (
                        <li key={label} aria-current={step === index + 1 ? 'step' : undefined} className={step === index + 1 ? 'font-semibold text-primary' : 'text-muted-foreground'}>
                            {index + 1}. {label}
                        </li>
                    ))}
                </ol>
            </div>

            <div className="rounded-2xl border bg-card p-5 sm:p-8">
                <Progress value={step / 3 * 100} aria-label="Setup progress" className="mb-6 h-2" />

                <div>
                    {step === 1 && (
                        <div className="space-y-4 animate-fade-in">
                            <h2 className="font-display text-2xl">Select a language</h2>
                            <div className="grid gap-3">
                                {languages.map((lang) => (
                                    <button
                                        key={lang}
                                        type="button"
                                        aria-pressed={selectedLanguage === lang}
                                        onClick={() => setSelectedLanguage(lang)}
                                        className={`flex items-center gap-4 p-4 rounded-xl border transition-colors ${selectedLanguage === lang
                                            ? 'bg-secondary border-primary text-foreground'
                                            : 'bg-card border-border text-foreground hover:bg-secondary'
                                            }`}
                                    >
                                        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-xs font-bold uppercase text-primary" aria-hidden="true">{lang.slice(0, 2)}</span>
                                        <div className="text-left">
                                            <div className="font-semibold">{LANGUAGE_DATA[lang].name}</div>
                                            <div className="text-xs text-muted-foreground">{LANGUAGE_DATA[lang].greeting}</div>
                                        </div>
                                        {selectedLanguage === lang && <div className="ml-auto w-2 h-2 rounded-full bg-primary" />}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-4 animate-fade-in">
                            <h2 className="font-display text-2xl">Your proficiency level</h2>
                            <div className="grid gap-3">
                                {levels.map((level) => (
                                    <button
                                        key={level}
                                        type="button"
                                        aria-pressed={selectedLevel === level}
                                        onClick={() => setSelectedLevel(level)}
                                        className={`p-4 rounded-xl border text-left transition-colors ${selectedLevel === level
                                            ? 'bg-secondary border-primary text-foreground'
                                            : 'bg-card border-border text-foreground hover:bg-secondary'
                                            }`}
                                    >
                                        <div className="font-semibold capitalize mb-1">{level}</div>
                                        <div className="text-xs text-muted-foreground">
                                            {level === 'beginner' && 'I know basic words and greetings'}
                                            {level === 'intermediate' && 'I can have simple conversations'}
                                            {level === 'advanced' && 'I can express complex ideas'}
                                            {level === 'fluent' && 'I speak like a native'}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-4 animate-fade-in">
                            <h2 className="font-display text-2xl">Learning goal</h2>
                            <div className="grid gap-3">
                                {goals.map((goal) => (
                                    <button
                                        key={goal}
                                        type="button"
                                        aria-pressed={selectedGoal === goal}
                                        onClick={() => setSelectedGoal(goal)}
                                        className={`p-4 rounded-xl border text-left transition-colors ${selectedGoal === goal
                                            ? 'bg-secondary border-primary text-foreground'
                                            : 'bg-card border-border text-foreground hover:bg-secondary'
                                            }`}
                                    >
                                        <div className="font-semibold capitalize mb-1">{goal.replace('-', ' ')}</div>
                                        <div className="text-xs text-muted-foreground">
                                            {goal === 'daily-practice' && 'Improve general fluency and vocabulary'}
                                            {goal === 'travel' && 'Navigate airports, hotels, and restaurants'}
                                            {goal === 'work' && 'Professional communication and business terms'}
                                            {goal === 'study' && 'Academic vocabulary and grammar'}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="flex justify-between mt-8 pt-6 border-t border-border">
                    {step > 1 ? (
                        <Button variant="ghost" onClick={() => setStep(step - 1)} className="text-muted-foreground">
                            <ArrowLeft className="w-4 h-4 mr-2" />
                            Back
                        </Button>
                    ) : (
                        <div />
                    )}

                    {step < 3 ? (
                        <Button onClick={() => setStep(step + 1)} className="bg-primary text-primary-foreground">
                            Continue
                            <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                    ) : (
                        <Button onClick={onStart} className="bg-primary text-primary-foreground">
                            Start Session
                            <Brain className="w-4 h-4 ml-2" />
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
};
