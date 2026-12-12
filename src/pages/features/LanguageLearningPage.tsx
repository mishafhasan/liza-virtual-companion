import React from 'react';
import { useLanguageSession } from '@/hooks/useLanguageSession';
import { LanguageOnboarding } from '@/components/features/language/LanguageOnboarding';
import { LanguageSessionView } from '@/components/features/language/LanguageSessionView';
import { LanguageSummary } from '@/components/features/language/LanguageSummary';

export const LanguageLearningPage: React.FC = () => {
    const {
        view, setView,
        step, setStep,
        selectedLanguage, setSelectedLanguage,
        selectedLevel, setSelectedLevel,
        selectedGoal, setSelectedGoal,
        input, setInput,
        messages,
        currentSession,
        loading,
        startSession,
        sendMessage,
        endSession
    } = useLanguageSession();

    if (view === 'onboarding') {
        return (
            <div className="app-wrap app-page flex justify-center py-7 sm:py-12">
                <LanguageOnboarding
                    step={step}
                    setStep={setStep}
                    selectedLanguage={selectedLanguage}
                    setSelectedLanguage={setSelectedLanguage}
                    selectedLevel={selectedLevel}
                    setSelectedLevel={setSelectedLevel}
                    selectedGoal={selectedGoal}
                    setSelectedGoal={setSelectedGoal}
                    onStart={startSession}
                />
            </div>
        );
    }

    if (view === 'session') {
        return (
            <LanguageSessionView
                session={currentSession}
                messages={messages}
                input={input}
                setInput={setInput}
                onSend={sendMessage}
                onEndSession={endSession}
                loading={loading}
            />
        );
    }

    if (view === 'summary') {
        return (
            <div className="app-wrap app-page py-8 sm:py-12">
                <LanguageSummary
                    session={currentSession!}
                    onRestart={() => {
                        setView('onboarding');
                        setStep(1);
                    }}
                />
            </div>
        );
    }

    return null;
};
