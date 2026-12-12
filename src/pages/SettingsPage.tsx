import React, { useState } from 'react';
import { User as UserIcon, Globe, Mic, Heart, Sparkles, Brain, Plus, Trash2, Save, Video, Key } from 'lucide-react';
import { useSettings } from '@/stores/settingsStore';
import { useAuth } from '@/stores/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import type { Language } from '@/types';
import { toast } from 'sonner';

const settingsSections = [
    ['account', 'Account'],
    ['companion', 'Companion'],
    ['voice', 'Language and voice'],
    ['emotions', 'Emotion settings'],
    ['video', 'Video calls'],
    ['memory', 'Memory'],
];

/**
 * Full-page settings.
 *
 * Previously this page just told users to open the chat sidebar. It now edits
 * the same Zustand-backed settings directly, so configuration is reachable from
 * the header menu and persists immediately (the store auto-saves).
 */
export const SettingsPage: React.FC = () => {
    const {
        settings, updateSettings,
        characterProfile, updateCharacterProfile,
        memory, addMemory, deleteMemory,
    } = useSettings();
    const { user, updateProfile } = useAuth();

    const [newMemory, setNewMemory] = useState('');
    const [displayName, setDisplayName] = useState(user?.name ?? '');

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

    const handleSaveProfile = () => {
        if (displayName.trim().length >= 2) {
            updateProfile({ name: displayName.trim() });
        } else {
            toast.error('Name must be at least 2 characters.');
        }
    };

    return (
        <div className="app-wrap app-page py-8 sm:py-12">
            <div className="mb-8 border-b pb-6">
                <h1 className="app-title">Settings</h1>
                <p className="mt-3 text-muted-foreground">Manage your account and choose how Liza talks with you.</p>
            </div>
            <div className="grid items-start gap-7 md:grid-cols-[12rem_minmax(0,1fr)] lg:gap-12">
                <nav aria-label="Settings sections" className="hidden md:sticky md:top-[calc(var(--app-header-height)+1.25rem)] md:grid md:gap-1">
                    {settingsSections.map(([id, label]) => (
                        <a className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium hover:bg-muted hover:text-primary" key={id} href={'#' + id}>{label}</a>
                    ))}
                </nav>
                <div className="min-w-0 max-w-3xl space-y-5">

                    {/* Account */}
                    <Card id="account" className="app-settings-section gap-4 p-5 sm:p-6">
                        <h2 className="flex items-center gap-2 font-display text-2xl">
                            <UserIcon className="w-4 h-4" /> Account
                        </h2>
                        <div className="space-y-2">
                            <Label htmlFor="display-name">Display Name</Label>
                            <div className="flex gap-2">
                                <Input id="display-name"
                                    value={displayName}
                                    onChange={(e) => setDisplayName(e.target.value)}
                                    className="bg-card border-border text-foreground"
                                />
                                <Button onClick={handleSaveProfile} variant="secondary">Save</Button>
                            </div>
                            <p className="text-xs text-muted-foreground">{user?.email}</p>
                        </div>
                    </Card>

                    {/* Companion personality */}
                    <Card id="companion" className="app-settings-section gap-4 p-5 sm:p-6">
                        <h2 className="flex items-center gap-2 font-display text-2xl">
                            <Heart className="w-4 h-4 text-primary" /> Companion
                        </h2>
                        <div className="space-y-2">
                            <Label htmlFor="companion-name">Name</Label>
                            <Input id="companion-name"
                                value={characterProfile.name}
                                onChange={(e) => updateCharacterProfile({ name: e.target.value })}
                                className="bg-card border-border text-foreground"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="companion-personality">Personality</Label>
                            <Textarea id="companion-personality"
                                value={characterProfile.personality}
                                onChange={(e) => updateCharacterProfile({ personality: e.target.value })}
                                className="bg-card border-border text-foreground min-h-[80px]"
                            />
                        </div>
                    </Card>

                    {/* Language & voice */}
                    <Card id="voice" className="app-settings-section gap-4 p-5 sm:p-6">
                        <h2 className="flex items-center gap-2 font-display text-2xl">
                            <Globe className="w-4 h-4" /> Language &amp; Voice
                        </h2>
                        <div className="space-y-2">
                            <Label className="text-foreground">Conversation Language</Label>
                            <Select value={settings.language} onValueChange={(v) => updateSettings({ language: v as Language })}>
                                <SelectTrigger aria-label="Conversation language"><SelectValue /></SelectTrigger>
                                <SelectContent className="bg-card border-border">
                                    <SelectItem value="English" className="text-foreground">English</SelectItem>
                                    <SelectItem value="Sinhala" className="text-foreground">Sinhala (සිංහල)</SelectItem>
                                    <SelectItem value="Tamil" className="text-foreground">Tamil (தமிழ்)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-foreground flex items-center gap-1.5"><Mic className="w-3.5 h-3.5" /> Voice</Label>
                            <Select value={settings.voiceName} onValueChange={(v) => updateSettings({ voiceName: v })}>
                                <SelectTrigger aria-label="Voice"><SelectValue /></SelectTrigger>
                                <SelectContent className="bg-card border-border">
                                    <SelectItem value="Kore" className="text-foreground">Kore (Warm, Feminine)</SelectItem>
                                    <SelectItem value="Aoede" className="text-foreground">Aoede (Bright, Cheerful)</SelectItem>
                                    <SelectItem value="Puck" className="text-foreground">Puck (Playful, Upbeat)</SelectItem>
                                    <SelectItem value="Charon" className="text-foreground">Charon (Deep, Smooth)</SelectItem>
                                    <SelectItem value="Fenrir" className="text-foreground">Fenrir (Rich, Calm)</SelectItem>
                                    <SelectItem value="Zephyr" className="text-foreground">Zephyr (Soft, Natural)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </Card>

                    {/* Emotional intelligence */}
                    <Card id="emotions" className="app-settings-section gap-4 p-5 sm:p-6">
                        <h2 className="flex items-center gap-2 font-display text-2xl">
                            <Sparkles className="w-4 h-4" /> Emotional Intelligence
                        </h2>
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label className="text-foreground">Emotion Intensity</Label>
                                <span className="text-xs text-primary font-mono">{settings.emotionIntensity}%</span>
                            </div>
                            <Slider aria-label="Emotion intensity" value={[settings.emotionIntensity]} onValueChange={([v]) => updateSettings({ emotionIntensity: v })} min={0} max={100} step={5} />
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label className="text-foreground flex items-center gap-1.5"><Heart className="w-3.5 h-3.5 text-primary" /> Flirt Intensity</Label>
                                <span className="text-xs text-primary font-mono">{settings.flirtIntensity}%</span>
                            </div>
                            <Slider aria-label="Flirt intensity" value={[settings.flirtIntensity]} onValueChange={([v]) => updateSettings({ flirtIntensity: v })} min={0} max={100} step={5} />
                        </div>
                    </Card>

                    {/* Video avatar */}
                    <Card id="video" className="app-settings-section gap-4 p-5 sm:p-6">
                        <h2 className="flex items-center gap-2 font-display text-2xl">
                            <Video className="w-4 h-4" /> Video Call Mode
                        </h2>
                        <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label className="text-foreground">Enable Video Avatar</Label>
                                <p className="text-xs text-muted-foreground">Real-time video avatar (HeyGen)</p>
                            </div>
                            <Switch aria-label="Enable video avatar" checked={settings.videoMode} onCheckedChange={(c) => updateSettings({ videoMode: c })} />
                        </div>
                        {settings.videoMode && (
                            <div className="space-y-2 pt-2 border-t border-border">
                                <Label htmlFor="liveavatar-key" className="text-foreground flex items-center gap-1.5"><Key className="w-3 h-3" /> LiveAvatar API key</Label>
                                <Input
                                    type="password"
                                    id="liveavatar-key"
                                    value={settings.heygenApiKey || ''}
                                    onChange={(e) => updateSettings({ heygenApiKey: e.target.value })}
                                    placeholder="Enter your LiveAvatar API key"
                                    className="bg-card border-border text-foreground text-sm"
                                />
                                <Label htmlFor="liveavatar-id" className="text-foreground">LiveAvatar ID</Label>
                                <Input
                                    id="liveavatar-id"
                                    value={settings.avatarId === 'default' ? '' : settings.avatarId ?? ''}
                                    onChange={(e) => updateSettings({ avatarId: e.target.value })}
                                    placeholder="Avatar UUID or sandbox"
                                    className="bg-card border-border text-foreground text-sm"
                                />
                            </div>
                        )}
                    </Card>

                    {/* Memory */}
                    <Card id="memory" className="app-settings-section gap-4 p-5 sm:p-6">
                        <h2 className="flex items-center gap-2 font-display text-2xl">
                            <Brain className="w-4 h-4" /> Long-Term Memory
                        </h2>
                        <div className="flex gap-2">
                            <Input aria-label="Fact to remember"
                                value={newMemory}
                                onChange={(e) => setNewMemory(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleAddMemory()}
                                placeholder="Add a fact about you..."
                                className="bg-card border-border text-foreground"
                            />
                            <Button onClick={handleAddMemory} size="icon" aria-label="Add memory"><Plus className="w-4 h-4" /></Button>
                        </div>
                        <div className="space-y-2">
                            {memory.length === 0 ? (
                                <p className="text-center py-6 text-muted-foreground text-sm">No memories stored yet.</p>
                            ) : (
                                memory.map((mem) => (
                                    <div key={mem.id} className="flex items-center justify-between gap-2 rounded-lg border bg-muted pl-3">
                                        <span className="min-w-0 text-sm text-foreground [overflow-wrap:anywhere]">{mem.fact}</span>
                                        <Button variant="ghost" size="icon" onClick={() => deleteMemory(mem.id)} aria-label={'Remove memory: ' + mem.fact} className="text-destructive hover:text-destructive">
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                ))
                            )}
                        </div>
                    </Card>

                    <p className="text-xs text-muted-foreground flex items-center gap-1.5 pb-4">
                        <Save className="w-3 h-3" /> Changes are saved automatically.
                    </p>
                </div>
            </div>
        </div>
    );
};
