import React from 'react';
import { Mic, Send, Lightbulb, CheckCircle, Clock, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { InterviewSession } from '@/types';

interface InterviewSessionViewProps {
    session: InterviewSession | null;
    input: string;
    setInput: (val: string) => void;
    onSubmit: () => void;
    onNext: () => void;
    showFeedback: boolean;
    currentFeedback: any;
    loading: boolean;
    elapsedTime: number;
}

export const InterviewSessionView: React.FC<InterviewSessionViewProps> = ({
    session, input, setInput, onSubmit, onNext, showFeedback, currentFeedback, loading, elapsedTime
}) => {
    if (!session) return null;

    const currentQuestion = session.questions[session.currentQuestionIndex];
    const progress = ((session.currentQuestionIndex) / session.questions.length) * 100;

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="app-page app-interview-session flex flex-col bg-background md:flex-row">
            <div className="flex shrink-0 flex-col border-b bg-card p-5 md:w-[34%] md:border-b-0 md:border-r md:p-6 lg:p-8">
                <div className="mb-6">
                    <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
                        <span>Question {session.currentQuestionIndex + 1} of {session.questions.length}</span>
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {formatTime(elapsedTime)}</span>
                    </div>
                    <Progress value={progress} aria-label="Interview progress" className="h-1.5" />
                </div>

                <div className="flex-1 flex flex-col justify-center animate-fade-in">
                    <span className="mb-4 inline-block w-fit rounded-full bg-blush px-3 py-1 text-xs font-medium capitalize text-foreground">
                        {currentQuestion.category} • {currentQuestion.difficulty}
                    </span>
                    <h1 className="mb-4 font-display text-2xl leading-tight lg:text-4xl">
                        {currentQuestion.question}
                    </h1>
                    {currentQuestion.expectedPoints && currentQuestion.expectedPoints.length > 0 && (
                        <div className="bg-muted border border-border rounded-xl p-4">
                            <h4 className="flex items-center gap-2 text-primary text-sm font-medium mb-2">
                                <Lightbulb className="w-4 h-4" />
                                Context Tip
                            </h4>
                            <p className="text-sm text-muted-foreground">
                                Think about your past experiences and be specific about your role.
                            </p>
                        </div>
                    )}
                </div>
            </div>

            <div className="relative flex min-w-0 flex-1 flex-col">
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
                    {!showFeedback ? (
                        <div className="max-w-3xl mx-auto h-full flex flex-col">
                            <div className="flex flex-1 items-center justify-center text-muted-foreground">
                                <div className="text-center">
                                    <div className="app-mode-icon mx-auto mb-4 bg-secondary">
                                        <Mic className="size-6" aria-hidden="true" />
                                    </div>
                                    <p>I'm listening...</p>
                                </div>
                            </div>

                            <div className="mt-8">
                                <Textarea
                                    aria-label="Your answer"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    placeholder="Type your answer here..."
                                    className="min-h-[150px] resize-y bg-card p-4 text-base"
                                />
                                <div className="flex justify-end mt-4">
                                    <Button
                                        onClick={onSubmit}
                                        disabled={!input.trim() || loading}
                                        size="lg"
                                    >
                                        Submit Answer <Send className="w-4 h-4 ml-2" />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="max-w-3xl mx-auto animate-slide-up space-y-6 pb-20">
                            <h2 className="app-section-title">Feedback</h2>

                            <div className="grid md:grid-cols-3 gap-4">
                                <div className="bg-card p-4 rounded-xl border border-border text-center">
                                    <div className="text-2xl font-bold text-success">{currentFeedback.technicalScore}</div>
                                    <div className="text-xs text-muted-foreground">Technical</div>
                                </div>
                                <div className="bg-card p-4 rounded-xl border border-border text-center">
                                    <div className="text-2xl font-bold text-primary">{currentFeedback.communicationScore}</div>
                                    <div className="text-xs text-muted-foreground">Communication</div>
                                </div>
                                <div className="bg-card p-4 rounded-xl border border-border text-center">
                                    <div className="text-2xl font-bold text-primary">{currentFeedback.confidenceScore}</div>
                                    <div className="text-xs text-muted-foreground">Confidence</div>
                                </div>
                            </div>

                            <Card className="bg-card border-border text-foreground">
                                <CardContent className="p-6 space-y-4">
                                    <div>
                                        <h4 className="text-success font-medium mb-2 flex items-center gap-2">
                                            <CheckCircle className="w-4 h-4" /> Strengths
                                        </h4>
                                        <ul className="list-disc list-inside text-foreground text-sm space-y-1">
                                            {currentFeedback.strengths.map((s: string, i: number) => <li key={i}>{s}</li>)}
                                        </ul>
                                    </div>
                                    <div>
                                        <h4 className="text-warning font-medium mb-2 flex items-center gap-2">
                                            <Lightbulb className="w-4 h-4" /> Improvements
                                        </h4>
                                        <ul className="list-disc list-inside text-foreground text-sm space-y-1">
                                            {currentFeedback.weaknesses.map((w: string, i: number) => <li key={i}>{w}</li>)}
                                            {currentFeedback.keyTakeaways.map((k: string, i: number) => <li key={i}>{k}</li>)}
                                        </ul>
                                    </div>
                                </CardContent>
                            </Card>

                            <div className="bg-sage border border-border rounded-xl p-6">
                                <h4 className="text-success font-medium mb-2">Improved Answer Example</h4>
                                <p className="text-foreground text-sm italic">{currentFeedback.improvedAnswer}</p>
                            </div>

                            <div className="flex justify-end pt-4">
                                <Button onClick={onNext} size="lg">
                                    {session.currentQuestionIndex < session.questions.length - 1 ? 'Next Question' : 'Complete Interview'}
                                    <ArrowRight className="w-4 h-4 ml-2" />
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
