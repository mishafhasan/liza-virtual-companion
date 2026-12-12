import React, { useRef, useEffect, useState } from 'react';
import { Send, Plus, Video, Phone, Settings, MoreVertical, Globe, PanelLeft, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { EMOTION_COLORS, EMOTION_LABELS } from '@/constants';
import type { Conversation, AIPersonality, User, EmotionType, Language } from '@/types';

interface ChatAreaProps {
    conversation: Conversation | null;
    loading: boolean;
    input: string;
    setInput: (val: string) => void;
    onSend: () => void;
    onNewChat: () => void;
    user: User | null;
    sidebarOpen: boolean;
    setSidebarOpen: (open: boolean) => void;
    historyTrigger: React.Ref<HTMLButtonElement>;
    isVideoMode: boolean;
    setIsVideoMode: (mode: boolean) => void;
    onVoiceMode: (trigger: HTMLButtonElement) => void;
    onSettings: (trigger: HTMLButtonElement) => void;
    personality: AIPersonality;
    setPersonality: (p: AIPersonality) => void;
    // Emotion & Language props
    currentEmotion?: EmotionType;
    emotionIntensity?: number;
    language?: Language;
    onLanguageChange?: (lang: Language) => void;
    characterProfile?: { name: string; avatar?: string };
}

export const ChatArea: React.FC<ChatAreaProps> = ({
    conversation, loading, input, setInput, onSend, onNewChat, user,
    sidebarOpen, setSidebarOpen, historyTrigger, isVideoMode, setIsVideoMode,
    onVoiceMode, onSettings, personality, setPersonality,
    currentEmotion = 'neutral', emotionIntensity = 50, language = 'English', onLanguageChange,
    characterProfile
}) => {
    const scrollRef = useRef<HTMLDivElement>(null);
    const optionsTrigger = useRef<HTMLButtonElement>(null);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'nearest' });
        }
    }, [conversation?.messages, loading]);

    return (
        <div className="flex-1 flex flex-col min-w-0 bg-background relative h-full">
            {/* Chat Header */}
            <div className="z-20 flex shrink-0 items-center justify-between gap-1 border-b bg-card px-2 py-2 sm:px-4">
                <div className="flex min-w-0 items-center gap-1 sm:gap-3">
                    <Button ref={historyTrigger} variant="ghost" size="icon" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Conversation history" aria-expanded={sidebarOpen} className="text-primary">
                        <PanelLeft className="size-5" aria-hidden="true" />
                    </Button>
                    <div className="min-w-0">
                        <h1 className="truncate font-display text-lg leading-tight sm:text-2xl">Chat with Liza</h1>
                        {conversation && <p className="hidden max-w-40 truncate text-xs text-muted-foreground sm:block">{conversation.title}</p>}
                    </div>
                </div>

                {/* Action Buttons (Video & Phone always visible) */}
                <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setIsVideoMode(!isVideoMode)}
                        className={`${isVideoMode ? 'text-primary bg-secondary' : 'text-muted-foreground hover:text-primary'}`}
                        title="Toggle video avatar" aria-label="Toggle video avatar" aria-pressed={isVideoMode}>
                        <Video className="w-5 h-5" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={(event) => onVoiceMode(event.currentTarget)} className="text-primary" title="Start call" aria-label="Start call">
                        <Phone className="size-5" aria-hidden="true" />
                    </Button>

                    {/* Desktop specific buttons */}
                    <div className="hidden xl:flex items-center gap-2">
                        {/* Emotion Indicator */}
                        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-card border border-border transition-colors"
                             title={`Detected mood: ${EMOTION_LABELS[currentEmotion]}`}>
                            <div className="w-2 h-2 rounded-full animate-pulse" 
                                 style={{ backgroundColor: EMOTION_COLORS[currentEmotion]?.primary || EMOTION_COLORS.neutral.primary }} />
                            <span className="text-xs text-muted-foreground">{EMOTION_LABELS[currentEmotion]}</span>
                        </div>

                        {/* Quick Language Switcher */}
                        <Select value={language} onValueChange={(v) => onLanguageChange?.(v as Language)}>
                            <SelectTrigger size="sm" aria-label="Conversation language" className="w-28 bg-card text-xs gap-1">
                                <Globe className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-card border-border">
                                <SelectItem value="English" className="text-foreground text-xs">English</SelectItem>
                                <SelectItem value="Sinhala" className="text-foreground text-xs">සිංහල</SelectItem>
                                <SelectItem value="Tamil" className="text-foreground text-xs">தமிழ்</SelectItem>
                            </SelectContent>
                        </Select>

                        <div className="h-6 w-[1px] bg-muted" />

                        <Button variant="ghost" size="icon" onClick={(event) => onSettings(event.currentTarget)} className="text-muted-foreground hover:text-primary" aria-label="Chat settings" title="Chat settings">
                            <Settings className="w-5 h-5" />
                        </Button>
                        <div className="h-6 w-[1px] bg-muted mx-1" />
                        <div className="flex items-center gap-2">
                            <span className="text-muted-foreground text-xs">Personality:</span>
                            <Select value={personality} onValueChange={(v) => setPersonality(v as AIPersonality)}>
                                <SelectTrigger size="sm" aria-label="Personality" className="w-32 bg-card">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-card border-border">
                                    <SelectItem value="friendly" className="text-foreground">Friendly</SelectItem>
                                    <SelectItem value="professional" className="text-foreground">Professional</SelectItem>
                                    <SelectItem value="witty" className="text-foreground">Witty</SelectItem>
                                    <SelectItem value="empathetic" className="text-foreground">Empathetic</SelectItem>
                                    <SelectItem value="analytical" className="text-foreground">Analytical</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Mobile Options (Popover) */}
                    <div className="flex xl:hidden items-center">
                        <Popover open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                            <PopoverTrigger asChild>
                                <Button ref={optionsTrigger} variant="ghost" size="icon" aria-label="Conversation options" className="text-muted-foreground hover:text-primary">
                                    <MoreVertical className="w-5 h-5" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-56 bg-card border-border text-foreground p-3 flex flex-col gap-3" align="end">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs text-muted-foreground">Emotion</span>
                                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-card border border-border">
                                        <div className="w-2 h-2 rounded-full animate-pulse" 
                                             style={{ backgroundColor: EMOTION_COLORS[currentEmotion]?.primary || EMOTION_COLORS.neutral.primary }} />
                                        <span className="text-xs text-foreground">{EMOTION_LABELS[currentEmotion]}</span>
                                    </div>
                                </div>
                                
                                <div className="flex items-center justify-between">
                                    <span className="text-xs text-muted-foreground">Language</span>
                                    <Select value={language} onValueChange={(v) => onLanguageChange?.(v as Language)}>
                                        <SelectTrigger aria-label="Conversation language" className="w-28 bg-card text-xs">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="bg-card border-border">
                                            <SelectItem value="English" className="text-foreground text-xs">English</SelectItem>
                                            <SelectItem value="Sinhala" className="text-foreground text-xs">සිංහල</SelectItem>
                                            <SelectItem value="Tamil" className="text-foreground text-xs">தமிழ்</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="flex items-center justify-between">
                                    <span className="text-xs text-muted-foreground">Personality</span>
                                    <Select value={personality} onValueChange={(v) => setPersonality(v as AIPersonality)}>
                                        <SelectTrigger aria-label="Personality" className="w-28 bg-card text-xs">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="bg-card border-border z-50">
                                            <SelectItem value="friendly" className="text-foreground">Friendly</SelectItem>
                                            <SelectItem value="professional" className="text-foreground">Professional</SelectItem>
                                            <SelectItem value="witty" className="text-foreground">Witty</SelectItem>
                                            <SelectItem value="empathetic" className="text-foreground">Empathetic</SelectItem>
                                            <SelectItem value="analytical" className="text-foreground">Analytical</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="h-px bg-muted my-1" />
                                
                                <div className="flex justify-center">
                                    <Button variant="secondary" className="w-full" onClick={() => {
                                        setIsMobileMenuOpen(false);
                                        if (optionsTrigger.current) onSettings(optionsTrigger.current);
                                    }}>
                                        <Settings className="size-4" aria-hidden="true" />
                                        Chat settings
                                    </Button>
                                </div>
                            </PopoverContent>
                        </Popover>
                    </div>
                </div>
            </div>

            {isVideoMode && (
                <div className="flex justify-center p-3 bg-muted border-b border-border">
                    <Button variant="outline" onClick={(event) => onVoiceMode(event.currentTarget)}>
                        Start video call
                    </Button>
                </div>
            )}

            {/* Messages Area */}
            <ScrollArea className="flex-1 min-h-0">
                <div className="p-4 sm:p-6">
                    {!conversation ? (
                        <div className="mx-auto my-4 flex min-h-[min(26rem,55dvh)] max-w-2xl flex-col items-center justify-center rounded-[1.5rem] border bg-secondary px-4 py-7 text-center sm:my-8 sm:p-8">
                            <div className="app-mode-icon mb-4 bg-card"><MessageCircle className="size-6" aria-hidden="true" /></div>
                            <h2 className="app-section-title mb-3">Start a conversation.</h2>
                            <p className="mb-6 max-w-sm text-sm leading-relaxed text-muted-foreground">Choose a personality that suits you and talk about whatever’s on your mind.</p>
                            <Button onClick={onNewChat}>
                                <Plus className="w-4 h-4 mr-2" />
                                Start a new chat
                            </Button>
                        </div>
                    ) : (
                        <div className="space-y-4 max-w-3xl mx-auto">
                            {conversation.messages.map((msg) => (
                                <div key={msg.id} className={`flex items-end gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    {msg.role === 'assistant' && (
                                        <div className="flex-shrink-0 mb-1">
                                            <Avatar className="w-8 h-8">
                                                {characterProfile?.avatar && (
                                                    <AvatarImage src={characterProfile.avatar} alt={characterProfile.name} className="object-cover" />
                                                )}
                                                <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                                                    {characterProfile?.name ? characterProfile.name.charAt(0).toUpperCase() : 'L'}
                                                </AvatarFallback>
                                            </Avatar>
                                        </div>
                                    )}
                                    <div className={`max-w-[75%] px-4 py-3 ${msg.role === 'user'
                                        ? 'bg-primary text-primary-foreground rounded-2xl rounded-br-md shadow-lg shadow-primary/10'
                                        : 'bg-secondary text-foreground rounded-2xl rounded-bl-md shadow-lg shadow-foreground/5 border border-border'
                                        }`}>
                                        <div className="whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">{msg.content}</div>
                                        <div className={`text-xs mt-1.5 ${msg.role === 'user' ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                                            {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                    </div>
                                    {msg.role === 'user' && (
                                        <div className="flex-shrink-0 mb-1">
                                            <Avatar className="w-7 h-7">
                                                <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                                                    {user?.name ? user.name.slice(0, 2).toUpperCase() : 'U'}
                                                </AvatarFallback>
                                            </Avatar>
                                        </div>
                                    )}
                                </div>
                            ))}
                            {loading && (
                                <div className="flex items-end gap-2 justify-start">
                                    <div className="flex-shrink-0 mb-1">
                                        <Avatar className="w-8 h-8">
                                            {characterProfile?.avatar && (
                                                <AvatarImage src={characterProfile.avatar} alt={characterProfile.name} className="object-cover" />
                                            )}
                                            <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                                                {characterProfile?.name ? characterProfile.name.charAt(0).toUpperCase() : 'L'}
                                            </AvatarFallback>
                                        </Avatar>
                                    </div>
                                    <div className="bg-secondary border border-border px-5 py-4 rounded-2xl rounded-bl-md shadow-lg shadow-foreground/5">
                                        <div className="flex gap-1.5">
                                            <div className="w-2 h-2 rounded-full bg-primary animate-typing-dot" />
                                            <div className="w-2 h-2 rounded-full bg-primary animate-typing-dot-delay-1" />
                                            <div className="w-2 h-2 rounded-full bg-primary animate-typing-dot-delay-2" />
                                        </div>
                                    </div>
                                </div>
                            )}
                            <div ref={scrollRef} />
                        </div>
                    )}
                </div>
            </ScrollArea>

            {/* Input */}
            <div className="w-full bg-card backdrop-blur-xl border-t border-border p-3 sm:p-4 z-40 flex-shrink-0">
                <div className="max-w-3xl mx-auto w-full">
                    <div className="flex items-center gap-2 bg-card border border-border rounded-2xl px-3 py-1.5 focus-within:border-primary focus-within:ring-1 focus-within:ring-ring/30 transition-colors">
                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && !loading && input.trim() && onSend()}
                            aria-label="Message Liza"
                            placeholder={conversation ? 'Type your message...' : 'Start a new chat first...'}
                            className="flex-1 bg-transparent border-0 text-foreground placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0 text-sm h-10"
                            disabled={!conversation}
                        />
                        <Button
                            aria-label="Send message"
                            onClick={onSend}
                            disabled={!conversation || !input.trim() || loading}
                            size="icon"
                        >
                            <Send className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};
