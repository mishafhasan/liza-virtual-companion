import React, { useRef, useState } from 'react';
import { ArrowRight, Upload, Building2, FileText, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import type { InterviewRole, InterviewDifficulty } from '@/types';

interface InterviewSetupProps {
    selectedRole: InterviewRole;
    setSelectedRole: (role: InterviewRole) => void;
    customRole: string;
    setCustomRole: (role: string) => void;
    selectedDifficulty: InterviewDifficulty;
    setSelectedDifficulty: (diff: InterviewDifficulty) => void;
    interviewType: string;
    setInterviewType: (type: any) => void;
    companyName: string;
    setCompanyName: (name: string) => void;
    jobDescription: string;
    setJobDescription: (desc: string) => void;
    resumeText: string;
    setResumeText: (text: string) => void;
    onStart: () => void;
    loading: boolean;
}

/** Max resume size we'll read client-side (256 KB of text is plenty). */
const MAX_RESUME_BYTES = 256 * 1024;

export const InterviewSetup: React.FC<InterviewSetupProps> = ({
    selectedRole, setSelectedRole,
    customRole, setCustomRole,
    selectedDifficulty, setSelectedDifficulty,
    interviewType, setInterviewType,
    companyName, setCompanyName,
    jobDescription, setJobDescription,
    resumeText, setResumeText,
    onStart, loading
}) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [resumeFileName, setResumeFileName] = useState('');

    const handleResumeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const isText = file.type.startsWith('text/') || /\.(txt|md)$/i.test(file.name);
        if (!isText) {
            toast.error('Please upload a .txt or .md file, or paste your resume text below.');
            return;
        }
        if (file.size > MAX_RESUME_BYTES) {
            toast.error('Resume file is too large (max 256 KB).');
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            setResumeText(String(reader.result || ''));
            setResumeFileName(file.name);
            toast.success(`Loaded ${file.name}`);
        };
        reader.onerror = () => toast.error('Could not read that file.');
        reader.readAsText(file);
    };

    const clearResume = () => {
        setResumeText('');
        setResumeFileName('');
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    return (
        <div className="mx-auto max-w-5xl">
            <div className="mb-6 rounded-2xl border bg-blush p-5 sm:p-8">
                <h1 className="app-title">Set up your <em>interview.</em></h1>
                <p className="mt-3 text-muted-foreground">Choose the role and the kind of questions you want to practice.</p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-6">
                    <Card className="gap-5 p-5 sm:p-6">
                        <h2 className="font-display text-2xl">Role details</h2>

                        <div className="space-y-2">
                            <Label className="text-foreground">Target Role</Label>
                            <Select value={selectedRole} onValueChange={(v) => setSelectedRole(v as InterviewRole)}>
                                <SelectTrigger aria-label="Target role" className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-card border-border">
                                    <SelectItem value="frontend">Frontend Developer</SelectItem>
                                    <SelectItem value="backend">Backend Developer</SelectItem>
                                    <SelectItem value="fullstack">Fullstack Developer</SelectItem>
                                    <SelectItem value="devops">DevOps Engineer</SelectItem>
                                    <SelectItem value="data-scientist">Data Scientist</SelectItem>
                                    <SelectItem value="product-manager">Product Manager</SelectItem>
                                    <SelectItem value="custom">Custom Role</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {selectedRole === 'custom' && (
                            <div className="space-y-2 animate-fade-in">
                                <Label htmlFor="custom-interview-role">Role title</Label>
                                <Input
                                    id="custom-interview-role"
                                    value={customRole}
                                    onChange={(e) => setCustomRole(e.target.value)}
                                    placeholder="e.g. Mobile Developer"
                                    className="bg-card border-border text-foreground"
                                />
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label className="text-foreground">Experience Level</Label>
                            <Select value={selectedDifficulty} onValueChange={(v) => setSelectedDifficulty(v as InterviewDifficulty)}>
                                <SelectTrigger aria-label="Experience level" className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-card border-border">
                                    <SelectItem value="junior">Junior (0-2 years)</SelectItem>
                                    <SelectItem value="mid">Mid-Level (2-5 years)</SelectItem>
                                    <SelectItem value="senior">Senior (5+ years)</SelectItem>
                                    <SelectItem value="lead">Lead / Staff</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-foreground">Interview Type</Label>
                            <div className="flex flex-wrap gap-2">
                                {(['behavioral', 'technical', 'mixed'] as const).map((type) => (
                                    <button
                                        key={type}
                                        type="button"
                                        aria-pressed={interviewType === type}
                                        onClick={() => setInterviewType(type)}
                                        className={`min-h-11 rounded-full px-3 text-sm border transition-colors ${interviewType === type
                                            ? 'bg-secondary border-primary text-primary font-semibold'
                                            : 'bg-card border-border text-muted-foreground hover:bg-secondary'
                                            }`}
                                    >
                                        <span className="capitalize">{type}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </Card>

                </div>

                <div className="space-y-6">
                    <Card className="gap-5 p-5 sm:p-6">
                        <h2 className="font-display text-2xl">Optional context</h2>

                        <div className="space-y-2">
                            <Label htmlFor="interview-company">Target company</Label>
                            <div className="relative">
                                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <Input
                                    id="interview-company"
                                    value={companyName}
                                    onChange={(e) => setCompanyName(e.target.value)}
                                    placeholder="e.g. Google, Startup Inc."
                                    className="pl-9 bg-card border-border text-foreground"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="interview-description">Job description</Label>
                            <Textarea
                                id="interview-description"
                                value={jobDescription}
                                onChange={(e) => setJobDescription(e.target.value)}
                                placeholder="Paste the job description here to tailor questions..."
                                className="bg-card border-border text-foreground min-h-[100px]"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="interview-resume">Resume</Label>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".txt,.md,text/plain"
                                onChange={handleResumeUpload}
                                className="hidden"
                            />
                            {resumeText ? (
                                <div className="flex items-center justify-between gap-2 p-3 rounded-xl border border-border bg-sage">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <FileText className="w-4 h-4 text-success shrink-0" />
                                        <span className="text-sm text-foreground truncate">
                                            {resumeFileName || 'Resume text added'}
                                        </span>
                                    </div>
                                    <Button variant="ghost" size="icon" onClick={clearResume} aria-label="Clear resume" className="text-destructive">
                                        <X className="w-4 h-4" />
                                    </Button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="w-full rounded-xl border border-dashed border-input bg-muted p-4 text-center transition-colors hover:bg-secondary"
                                >
                                    <Upload className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
                                    <p className="text-sm text-foreground">Upload Resume (.txt / .md)</p>
                                    <p className="text-xs text-muted-foreground mt-1">or paste the text below</p>
                                </button>
                            )}
                            <Textarea
                                id="interview-resume"
                                value={resumeText}
                                onChange={(e) => setResumeText(e.target.value)}
                                placeholder="Paste your resume text here to tailor questions to your experience..."
                                className="bg-card border-border text-foreground min-h-[80px]"
                            />
                        </div>
                    </Card>
                </div>
            </div>
            <div className="mt-6 flex justify-end">
                <Button size="lg" onClick={onStart} disabled={loading || (selectedRole === 'custom' && !customRole)} className="w-full sm:w-auto">
                    {loading ? 'Generating questions…' : 'Start interview'}
                    {!loading && <ArrowRight aria-hidden="true" />}
                </Button>
            </div>
        </div>
    );
};
