import React, { useState } from 'react';
import { toast } from 'sonner';
import { Save, Plus, Trash2, User, Video, Key, Brain, Globe, Mic, Heart, Sparkles, ImagePlus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { generateAvatar } from '@/services/ai/avatarService';
import { useSettingsStore } from '@/stores/settingsStore';
import type { Settings, CharacterProfile, MemoryItem, Language } from '@/types';

interface SettingsPanelProps {
    isOpen: boolean;
    onClose: () => void;
    onCloseAutoFocus: (event: Event) => void;
    settings: Settings;
    onSettingsChange: (updates: Partial<Settings>) => void;
    characterProfile: CharacterProfile;
    onCharacterProfileChange: (updates: Partial<CharacterProfile>) => void;
    /** @deprecated SettingsPanel reads memory directly from the Zustand store. */
    memory?: MemoryItem[];
    /** @deprecated SettingsPanel uses addMemory directly from the Zustand store. */
    onAddMemory?: (item: MemoryItem) => void;
    /** @deprecated SettingsPanel uses deleteMemory directly from the Zustand store. */
    onDeleteMemory?: (id: string) => void;
    onSave?: () => void;
}

/** Compress image to fit in localStorage */
const compressImage = (dataUrl: string): Promise<string> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            const size = 512;
            canvas.width = size;
            canvas.height = size;
            if (ctx) {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, size, size);
                ctx.drawImage(img, 0, 0, size, size);
                resolve(canvas.toDataURL('image/jpeg', 0.7));
            } else {
                reject(new Error('Canvas context creation failed'));
            }
        };
        img.onerror = (e) => reject(e);
        img.src = dataUrl;
    });
};

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
    isOpen, onClose, onCloseAutoFocus, settings, onSettingsChange,
    characterProfile, onCharacterProfileChange,
    onSave
}) => {
    // Read memory directly from the Zustand store so the Long-Term Memory
    // section updates live when mid-conversation summarization adds new
    // facts — no page reload needed.
    const memory = useSettingsStore((s) => s.memory);
    const addMemory = useSettingsStore((s) => s.addMemory);
    const deleteMemory = useSettingsStore((s) => s.deleteMemory);

    const [newMemory, setNewMemory] = useState('');
    const [avatarPrompt, setAvatarPrompt] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [generationError, setGenerationError] = useState('');

    if (!isOpen) return null;

    const handleAddMemory = () => {
        if (!newMemory.trim()) return;
        const trimmed = newMemory.trim();
        const alreadyExists = memory.some((m) => m.fact.toLowerCase() === trimmed.toLowerCase());
        if (alreadyExists) {
            toast.error('That fact is already in your memory.');
            return;
        }
        addMemory({ id: Date.now().toString(), fact: trimmed });
        setNewMemory('');
    };

    const handleGenerateAvatar = async () => {
        if (!avatarPrompt.trim()) return;
        setIsGenerating(true);
        setGenerationError('');

        try {
            const rawImageUrl = await generateAvatar(avatarPrompt);
            try {
                const compressedUrl = await compressImage(rawImageUrl);
                onCharacterProfileChange({ avatar: compressedUrl });
            } catch {
                onCharacterProfileChange({ avatar: rawImageUrl });
            }
        } catch (error: any) {
            setGenerationError(error?.message || 'Failed to generate avatar. Please try again later.');
        } finally {
            setIsGenerating(false);
        }
    };

    const handleRemoveAvatar = () => {
        onCharacterProfileChange({ avatar: undefined });
    };

    return (
        <Sheet open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
        <SheetContent onCloseAutoFocus={onCloseAutoFocus} className="w-full gap-0 bg-card sm:max-w-md [&>button:last-child]:grid [&>button:last-child]:size-11 [&>button:last-child]:place-items-center">
            <div className="shrink-0 border-b p-5 pr-20">
                <SheetTitle className="font-display text-2xl font-normal">Chat settings</SheetTitle>
                <SheetDescription className="mt-1">Manage Liza’s profile, memory, and calls.</SheetDescription>
            </div>

            <ScrollArea className="flex-1 min-h-0">
                <div className="space-y-2 p-4 sm:p-6">
                    <Tabs defaultValue="character">
                        <TabsList aria-label="Chat settings categories" className="mb-4 grid h-12 w-full grid-cols-3 rounded-full border bg-muted">
                            <TabsTrigger value="character">Profile</TabsTrigger>
                            <TabsTrigger value="memory">Memory</TabsTrigger>
                            <TabsTrigger value="system">System</TabsTrigger>
                        </TabsList>

                        <TabsContent value="character" className="space-y-6">
                            {/* Character Identity */}
                            <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
                                <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                                    <User className="w-4 h-4" /> Character Identity
                                </h3>
                                <div className="space-y-2">
                                    <Label>Name</Label>
                                    <Input value={characterProfile.name} onChange={(e) => onCharacterProfileChange({ name: e.target.value })} className="bg-card border-border" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Personality</Label>
                                    <Textarea
                                        value={characterProfile.personality}
                                        onChange={(e) => onCharacterProfileChange({ personality: e.target.value })}
                                        className="bg-card border-border min-h-[80px]"
                                        placeholder="Playful, flirty, cozy, witty, and deeply caring..."
                                    />
                                    <p className="text-xs text-muted-foreground">Core personality traits used in all conversations</p>
                                </div>
                            </div>

                            {/* Visual Avatar */}
                            <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
                                <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                                    <ImagePlus className="w-4 h-4" /> Visual Avatar
                                </h3>
                                <div className="p-4 rounded-xl bg-muted border border-border space-y-4">
                                    {characterProfile.avatar ? (
                                        <div className="flex flex-col items-center gap-3">
                                            <img
                                                src={characterProfile.avatar}
                                                alt="Avatar"
                                                className="w-28 h-28 rounded-full object-cover border-4 border-primary shadow-lg shadow-primary/10"
                                            />
                                            <button onClick={handleRemoveAvatar} className="text-xs text-destructive hover:text-destructive underline">
                                                Remove Avatar
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="w-28 h-28 mx-auto rounded-full bg-card flex items-center justify-center border-2 border-dashed border-border">
                                            <span className="text-muted-foreground text-xs">No Avatar</span>
                                        </div>
                                    )}

                                    <div className="space-y-2">
                                        <Input
                                            value={avatarPrompt}
                                            onChange={(e) => setAvatarPrompt(e.target.value)}
                                            placeholder="Describe appearance (e.g., cute girl with pink hair)"
                                            className="bg-card border-border text-sm"
                                        />
                                        <Button
                                            onClick={handleGenerateAvatar}
                                            disabled={isGenerating || !avatarPrompt.trim()}
                                            className="w-full disabled:opacity-40"
                                        >
                                            {isGenerating ? (
                                                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating...</>
                                            ) : (
                                                <><ImagePlus className="w-4 h-4 mr-2" /> Generate New Avatar</>
                                            )}
                                        </Button>
                                        {generationError && (
                                            <p className="text-xs text-destructive">{generationError}</p>
                                        )}
                                        <p className="text-xs text-muted-foreground">Avatar generation uses Pollinations.ai (free). Set POLLINATIONS_API_KEY for higher limits.</p>
                                    </div>
                                </div>
                            </div>
                        </TabsContent>

                        <TabsContent value="memory" className="space-y-6">
                            <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
                                <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                                    <Brain className="w-4 h-4" /> Long-Term Memory
                                </h3>
                                <div className="flex gap-2">
                                    <Input value={newMemory} onChange={(e) => setNewMemory(e.target.value)} placeholder="Add a fact about you..." className="bg-card border-border" onKeyDown={(e) => e.key === 'Enter' && handleAddMemory()} />
                                    <Button onClick={handleAddMemory} size="icon">
                                        <Plus className="w-4 h-4" />
                                    </Button>
                                </div>
                                <div className="space-y-2">
                                    {memory.length === 0 ? (
                                        <div className="text-center py-8 text-muted-foreground text-sm">No memories stored yet.</div>
                                    ) : (
                                        memory.map((mem) => (
                                            <div key={mem.id} className="group flex items-start justify-between p-3 rounded-lg bg-card hover:bg-secondary transition-colors">
                                                <span className="text-sm text-foreground">{mem.fact}</span>
                                                <button onClick={() => deleteMemory(mem.id)} className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </TabsContent>

                        <TabsContent value="system" className="space-y-6">
                            {/* Language Selection */}
                            <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
                                <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                                    <Globe className="w-4 h-4" /> Language
                                </h3>
                                <div className="space-y-2">
                                    <Label>Conversation Language</Label>
                                    <Select value={settings.language} onValueChange={(v) => onSettingsChange({ language: v as Language })}>
                                        <SelectTrigger aria-label="Conversation language" className="bg-card">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="bg-card border-border">
                                            <SelectItem value="English" className="text-foreground">🇬🇧 English</SelectItem>
                                            <SelectItem value="Sinhala" className="text-foreground">🇱🇰 Sinhala (සිංහල)</SelectItem>
                                            <SelectItem value="Tamil" className="text-foreground">🇮🇳 Tamil (தமிழ்)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <p className="text-xs text-muted-foreground">Sets language for both text and voice responses</p>
                                </div>
                            </div>

                            {/* Voice Settings */}
                            <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
                                <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                                    <Mic className="w-4 h-4" /> Voice & Tone
                                </h3>
                                <div className="space-y-2">
                                    <Label>Voice Name</Label>
                                    <Select value={settings.voiceName} onValueChange={(v) => onSettingsChange({ voiceName: v })}>
                                        <SelectTrigger aria-label="Voice name" className="bg-card">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="bg-card border-border">
                                            <SelectItem value="Kore" className="text-foreground">Kore (Warm, Feminine)</SelectItem>
                                            <SelectItem value="Aoede" className="text-foreground">Aoede (Bright, Cheerful)</SelectItem>
                                            <SelectItem value="Puck" className="text-foreground">Puck (Playful, Upbeat)</SelectItem>
                                            <SelectItem value="Charon" className="text-foreground">Charon (Deep, Smooth)</SelectItem>
                                            <SelectItem value="Fenrir" className="text-foreground">Fenrir (Rich, Calm)</SelectItem>
                                            <SelectItem value="Zephyr" className="text-foreground">Zephyr (Soft, Natural)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <p className="text-xs text-muted-foreground">Controls the AI voice in voice/call mode</p>
                                </div>
                            </div>

                            {/* Emotional Intelligence */}
                            <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
                                <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                                    <Sparkles className="w-4 h-4" /> Emotional Intelligence
                                </h3>
                                <div className="space-y-3">
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <Label>Emotion Intensity</Label>
                                            <span className="text-xs text-primary font-mono">{settings.emotionIntensity}%</span>
                                        </div>
                                        <Slider
                                            value={[settings.emotionIntensity]}
                                            onValueChange={([v]) => onSettingsChange({ emotionIntensity: v })}
                                            min={0}
                                            max={100}
                                            step={5}
                                            className="w-full"
                                        />
                                        <p className="text-xs text-muted-foreground">How strongly Liza reacts to your mood</p>
                                    </div>
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <Label className="flex items-center gap-1.5">
                                                <Heart className="w-3.5 h-3.5 text-primary" />
                                                Flirt Intensity
                                            </Label>
                                            <span className="text-xs text-primary font-mono">{settings.flirtIntensity}%</span>
                                        </div>
                                        <Slider
                                            value={[settings.flirtIntensity]}
                                            onValueChange={([v]) => onSettingsChange({ flirtIntensity: v })}
                                            min={0}
                                            max={100}
                                            step={5}
                                            className="w-full"
                                        />
                                        <p className="text-xs text-muted-foreground">Controls romantic/flirty tone intensity</p>
                                    </div>
                                </div>
                            </div>

                            {/* Video Call Mode */}
                            <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
                                <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                                    <Video className="w-4 h-4" /> Video Call Mode
                                </h3>
                                <div className="p-4 rounded-xl bg-secondary border border-border space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div className="space-y-0.5">
                                            <Label>Enable Video Avatar</Label>
                                            <p className="text-xs text-muted-foreground">Talk with real-time video avatar (HeyGen)</p>
                                        </div>
                                        <Switch checked={settings.videoMode} onCheckedChange={(c) => onSettingsChange({ videoMode: c })} />
                                    </div>

                                    {settings.videoMode && (
                                        <div className="space-y-3 pt-2 border-t border-border">
                                            <div className="space-y-2">
                                                <Label htmlFor="call-liveavatar-key" className="flex items-center gap-1.5">
                                                    <Key className="w-3 h-3" /> LiveAvatar API key
                                                </Label>
                                                <Input
                                                    type="password"
                                                    id="call-liveavatar-key"
                                                    value={settings.heygenApiKey || ''}
                                                    onChange={(e) => onSettingsChange({ heygenApiKey: e.target.value })}
                                                    placeholder="Enter your LiveAvatar API key"
                                                    className="bg-card border-border text-sm"
                                                />
                                                <p className="text-xs text-muted-foreground">
                                                    Get a key and avatar ID in{' '}
                                                    <a href="https://app.liveavatar.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                                                        LiveAvatar
                                                    </a>
                                                </p>
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="call-liveavatar-id">LiveAvatar ID</Label>
                                                <Input
                                                    id="call-liveavatar-id"
                                                    value={settings.avatarId === 'default' ? '' : settings.avatarId ?? ''}
                                                    onChange={(e) => onSettingsChange({ avatarId: e.target.value })}
                                                    placeholder="Avatar UUID or sandbox"
                                                    className="bg-card border-border text-sm"
                                                />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </TabsContent>
                    </Tabs>
                </div>
            </ScrollArea>

            <div className="p-6 border-t border-border bg-card shrink-0">
                <Button onClick={onSave} className="w-full bg-primary text-primary-foreground hover:shadow-lg hover:shadow-primary/10">
                    <Save className="w-4 h-4 mr-2" />
                    Done
                </Button>
            </div>
        </SheetContent>
        </Sheet>
    );
};
