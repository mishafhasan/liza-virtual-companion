import React, { useRef, useEffect } from 'react';
import { Send, LogOut, Mic } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import type { Message, LanguageSession } from '@/types';
import { LANGUAGE_DATA } from '@/data/mockData';
import { useAuth } from '@/stores/authStore';
import { useVoiceInput } from '@/hooks/useVoiceInput';

interface LanguageSessionViewProps {
    session: LanguageSession | null;
    messages: Message[];
    input: string;
    setInput: (val: string) => void;
    onSend: () => void;
    onEndSession: () => void;
    loading?: boolean;
}

export const LanguageSessionView: React.FC<LanguageSessionViewProps> = ({
    session, messages, input, setInput, onSend, onEndSession, loading = false
}) => {
    const { user } = useAuth();
    const scrollRef = useRef<HTMLDivElement>(null);

    // Browser-native speech-to-text feeds recognized text into the input box.
    const { isListening, supported: micSupported, toggle: toggleVoice } = useVoiceInput({
        language: session?.language,
        onResult: (text) => setInput(text),
    });

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages]);

    if (!session) return null;

    return (
        <div className="flex flex-col app-workspace bg-background">
            <div className="z-20 flex items-center justify-between gap-3 border-b bg-card px-3 py-3 sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                    <div className="hidden size-10 place-items-center rounded-lg bg-sage text-xs font-bold uppercase text-success sm:grid" aria-hidden="true">{session.language.slice(0, 2)}</div>
                    <div className="min-w-0">
                        <h1 className="font-display text-lg leading-tight sm:text-2xl">{LANGUAGE_DATA[session.language].name} practice</h1>
                        <div className="text-xs text-muted-foreground capitalize">{session.level} · {session.goal.replace('-', ' ')}</div>
                    </div>
                </div>
                <Button variant="outline" onClick={onEndSession} className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive">
                    <LogOut className="w-4 h-4 mr-2" />
                    End Session
                </Button>
            </div>

            <ScrollArea className="min-h-0 flex-1">
                <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
                    {messages.map((msg) => (
                        <div key={msg.id} className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                            <div className="flex-shrink-0 mt-1">
                                {msg.role === 'assistant' ? (
                                    <Avatar className="w-8 h-8">
                                        <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                                            L
                                        </AvatarFallback>
                                    </Avatar>
                                ) : (
                                    <Avatar className="w-8 h-8">
                                        <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                                            {user?.name ? user.name.slice(0, 2).toUpperCase() : 'U'}
                                        </AvatarFallback>
                                    </Avatar>
                                )}
                            </div>
                            <div className={`max-w-[80%] p-4 rounded-2xl ${msg.role === 'user'
                                ? 'bg-primary text-primary-foreground rounded-tr-none'
                                : 'bg-card border border-border text-foreground rounded-tl-none'
                                }`}>
                                <div className="whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere]">{msg.content}</div>
                            </div>
                        </div>
                    ))}
                    {loading && (
                        <div className="flex items-start gap-3">
                            <div className="flex-shrink-0 mt-1">
                                <Avatar className="w-8 h-8">
                                    <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                                        L
                                    </AvatarFallback>
                                </Avatar>
                            </div>
                            <div className="max-w-[80%] p-4 rounded-2xl bg-card border border-border text-foreground rounded-tl-none">
                                <span className="inline-flex gap-1">
                                    <span className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
                                    <span className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
                                    <span className="w-2 h-2 rounded-full bg-primary animate-bounce" />
                                </span>
                            </div>
                        </div>
                    )}
                    <div ref={scrollRef} />
                </div>
            </ScrollArea>

            <div className="p-4 bg-card border-t border-border backdrop-blur-xl">
                <div className="max-w-3xl mx-auto flex items-center gap-3">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleVoice(input)}
                        disabled={!micSupported}
                        title={micSupported ? (isListening ? 'Stop voice input' : 'Start voice input') : 'Voice input not supported in this browser'}
                        className={`shrink-0 ${isListening
                            ? 'text-destructive bg-destructive/10 hover:bg-destructive/10 hover:text-destructive animate-pulse'
                            : 'text-muted-foreground hover:text-primary hover:bg-secondary'
                        }`}
                    >
                        <Mic className="w-5 h-5" />
                    </Button>
                    <div className="flex-1 relative">
                        <Input
                            aria-label="Practice message"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && !loading && onSend()}
                            disabled={loading}
                            placeholder={`Type your response in ${LANGUAGE_DATA[session.language].name}...`}
                            className="w-full bg-card focus-visible:ring-ring/50 disabled:opacity-60"
                        />
                    </div>
                    <Button
                        onClick={onSend}
                        disabled={!input.trim() || loading}
                        aria-label="Send practice message"
                    >
                        <Send className="w-4 h-4" />
                    </Button>
                </div>
            </div>
        </div>
    );
};
