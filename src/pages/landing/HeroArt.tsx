import { useState } from 'react';

const sources = import.meta.glob<string>('/src/assets/landing/*.{webp,png}', {
    eager: true,
    import: 'default',
    query: '?url',
});

function source(name: string) {
    return sources[`/src/assets/landing/${name}.webp`] ?? sources[`/src/assets/landing/${name}.png`];
}

const desktop = source('hero-studio-desktop');
const mobile = source('hero-studio-mobile');
const glass = source('hero-glass');
const foreground = source('hero-foreground');
const hasImageSet = desktop && mobile && glass && foreground;

type HeroLayer = 'studio' | 'glass' | 'foreground';

export function HeroArt() {
    const [loaded, setLoaded] = useState<Record<HeroLayer, boolean>>({
        studio: false,
        glass: false,
        foreground: false,
    });
    const ready = loaded.studio && loaded.glass && loaded.foreground;

    function track(layer: HeroLayer, visible: boolean) {
        setLoaded((current) => ({ ...current, [layer]: visible }));
    }

    return (
        <div className="landing-hero-art" data-art={ready ? 'images' : 'css'} aria-hidden="true">
            <div className="landing-art-camera">
                <div className="landing-art-scene">
                    <div className="landing-art-plate" data-sc-parallax="-0.15">
                        {hasImageSet && (
                            <picture className="landing-art-image">
                                <source media="(max-width: 760px)" srcSet={mobile} width={900} height={1200} />
                                <img src={desktop} alt="" fetchPriority="high" width={1448} height={1086}
                                    onLoad={() => track('studio', true)} onError={() => track('studio', false)} />
                            </picture>
                        )}
                    </div>
                    <div className="landing-art-light" data-sc-parallax="-0.26" />
                    <div className="landing-art-subject" data-sc-parallax="0.56">
                        <span className="landing-art-fallback landing-art-ribbons">
                            <span className="landing-ribbon landing-ribbon--violet" />
                            <span className="landing-ribbon landing-ribbon--blush" />
                            <span className="landing-ribbon landing-ribbon--violet landing-ribbon--overlap" />
                        </span>
                        {hasImageSet && (
                            <img className="landing-art-image" src={glass} alt="" width={1200} height={1200}
                                onLoad={() => track('glass', true)} onError={() => track('glass', false)} />
                        )}
                    </div>
                    <div className="landing-art-near" data-sc-parallax="1.02">
                        <span className="landing-art-fallback landing-art-arc" />
                        {hasImageSet && (
                            <img className="landing-art-image" src={foreground} alt="" width={900} height={600}
                                onLoad={() => track('foreground', true)} onError={() => track('foreground', false)} />
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
