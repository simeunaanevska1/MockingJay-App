import {
  ArrowRight,
  BookOpen,
  SquarePen,
  SquareTerminal,
} from 'lucide-react';
import heroTreeImg from '../../assets/images/landing_hero_tree_1798622843516.jpg';
import type { NexoraState, PathId, ViewRoute } from '../../types/nexora';

interface LandingViewProps {
  state: NexoraState;
  theme: 'dark' | 'light';
  onNavigate: (view: ViewRoute) => void;
  onOpenPath: (pathId: PathId) => void;
}

interface PillarDef {
  id: string;
  title: string;
  description: string;
  icon: typeof BookOpen;
}

const PILLARS: PillarDef[] = [
  {
    id: 'theory',
    title: '1. Learn the theory',
    description:
      'I collect and organize lectures and resources worth taking slowly.',
    icon: BookOpen,
  },
  {
    id: 'practice',
    title: '2. Try it hands-on',
    description:
      'I test ideas in projects and labs to see how they really behave.',
    icon: SquareTerminal,
  },
  {
    id: 'notes',
    title: '3. Write it down',
    description:
      'I record what I learned in my own words, so I can return to it.',
    icon: SquarePen,
  },
];

interface StudyCardDef {
  pathId: PathId;
  title: string;
  description: string;
  fallbackStatus: string;
  highlightFallback: boolean;
}

const STUDY_CARDS: StudyCardDef[] = [
  {
    pathId: 'cybersecurity',
    title: 'Cybersecurity',
    description:
      'Networking, Linux hardening, cryptography, web security, pentesting, SOC operations, CTF practice',
    fallbackStatus: 'Modules in development',
    highlightFallback: true,
  },
  {
    pathId: 'cloud',
    title: 'Cloud computing',
    description:
      'Cloud fundamentals, AWS, GCP, IAM security, VPC networking, Infrastructure as Code',
    fallbackStatus: 'Modules in development',
    highlightFallback: true,
  },
  {
    pathId: 'devops',
    title: 'Systems & Infrastructure',
    description:
      'Linux internals, Docker, Kubernetes, shell scripting, automation, monitoring',
    fallbackStatus: 'Planning phase',
    highlightFallback: false,
  },
];

export function LandingView({
  state,
  theme,
  onNavigate,
  onOpenPath,
}: LandingViewProps) {
  const isDark = theme === 'dark';

  const getPathStatus = (card: StudyCardDef) => {
    const mods = state.pathModules[card.pathId] ?? [];
    const lessonCount = mods.reduce((sum, m) => sum + m.lessons.length, 0);
    if (lessonCount > 0) {
      return {
        label: `${mods.length} ${mods.length === 1 ? 'module' : 'modules'} · ${lessonCount} ${
          lessonCount === 1 ? 'lesson' : 'lessons'
        }`,
        accent: true,
      };
    }
    return {
      label: card.fallbackStatus,
      accent: card.highlightFallback,
    };
  };

  return (
    <div className="space-y-12 sm:space-y-14 pb-6 nx-fade-in">
      {/* Hero Banner */}
      <section
        className={`relative rounded-2xl border overflow-hidden p-7 sm:p-10 lg:p-12 ${
          isDark
            ? 'bg-[#0D1117] border-[#262D38]'
            : 'bg-[#FFFFFF] border-[#E2DCD0]'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse 55% 65% at 10% 35%, rgba(224,164,77,0.18), transparent 72%), radial-gradient(ellipse 45% 55% at 88% 50%, rgba(224,164,77,0.12), transparent 74%)'
              : 'radial-gradient(ellipse 55% 65% at 10% 35%, rgba(224,164,77,0.12), transparent 72%), radial-gradient(ellipse 45% 55% at 88% 50%, rgba(224,164,77,0.08), transparent 74%)',
          }}
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
          <div className="lg:col-span-6 space-y-5">
            <h1
              className="text-3xl sm:text-4xl lg:text-[46px] font-bold leading-[1.1] tracking-[-0.025em] nx-text-primary"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              My personal corner of the web for learning deeply
            </h1>
            <p className="text-sm sm:text-base leading-relaxed nx-text-secondary max-w-[50ch]">
              I built Mockingjay to slow down, connect theory with hands-on
              experiments, and keep what I learn in one place: materials,
              lessons, and the notes I write along the way.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('paths')}
                className="px-5 py-2.5 rounded-lg nx-btn-primary text-sm font-semibold transition-colors cursor-pointer"
              >
                See what I&apos;m studying
              </button>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className={`px-5 py-2.5 rounded-lg text-sm font-semibold border transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-[#161B22] border-[#303846] text-[#F0F3F6] hover:border-[#E0A44D]'
                    : 'bg-[#FFFFFF] border-[#D8D1C4] text-[#0D1117] hover:border-[#E0A44D]'
                }`}
              >
                About me
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex items-center justify-center lg:justify-end">
            <div className="relative w-full max-w-[460px]">
              <img
                src={heroTreeImg}
                alt="Illustration of a glowing amber knowledge tree connected to notes and a terminal window"
                className={`w-full h-auto rounded-2xl select-none pointer-events-none ${
                  isDark
                    ? 'mix-blend-lighten'
                    : 'shadow-lg border border-[#262D38]'
                }`}
                style={
                  isDark
                    ? {
                        WebkitMaskImage:
                          'radial-gradient(ellipse 90% 88% at 50% 50%, #000 62%, transparent 100%)',
                        maskImage:
                          'radial-gradient(ellipse 90% 88% at 50% 50%, #000 62%, transparent 100%)',
                      }
                    : undefined
                }
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section: Why Mockingjay Exists */}
      <section className="space-y-5">
        <h2
          className="text-xl sm:text-2xl font-bold tracking-tight nx-text-primary"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Why Mockingjay Exists
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.id}
                className={`relative rounded-xl p-6 border overflow-hidden transition-colors ${
                  isDark
                    ? 'bg-[#161B22] border-[#262D38] hover:border-[#E0A44D]/55'
                    : 'bg-[#FFFFFF] border-[#E2DCD0] hover:border-[#E0A44D]/70'
                }`}
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[3px]"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(224,164,77,0.35) 0%, #E0A44D 45%, #D8B878 100%)',
                  }}
                />
                <div className="flex items-start gap-4 pt-1">
                  <div
                    className={`w-10 h-10 rounded-lg shrink-0 flex items-center justify-center border ${
                      isDark
                        ? 'bg-[#1E242D] border-[#E0A44D]/40 text-[#E0A44D]'
                        : 'bg-[#FDF5EA] border-[#E0A44D]/40 text-[#B46509]'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5 min-w-0">
                    <h3 className="text-base font-bold nx-text-primary leading-snug">
                      {pillar.title}
                    </h3>
                    <p className="text-sm leading-relaxed nx-text-secondary">
                      {pillar.description}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section: What I'm studying */}
      <section className="space-y-5">
        <h2
          className="text-xl sm:text-2xl font-bold tracking-tight nx-text-primary"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          What I&apos;m studying
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {STUDY_CARDS.map((card) => {
            const status = getPathStatus(card);
            return (
              <button
                key={card.pathId}
                type="button"
                onClick={() => onOpenPath(card.pathId)}
                className={`group text-left rounded-xl p-6 border flex flex-col justify-between gap-6 transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-[#161B22] border-[#262D38] hover:border-[#E0A44D]/70'
                    : 'bg-[#FFFFFF] border-[#E2DCD0] hover:border-[#E0A44D]'
                }`}
              >
                <div className="space-y-2.5">
                  <h3 className="text-lg font-bold nx-text-primary group-hover:text-[#E0A44D] transition-colors">
                    {card.title}
                  </h3>
                  <p className="text-sm leading-relaxed nx-text-secondary">
                    {card.description}
                  </p>
                </div>
                <div
                  className={`text-sm font-medium flex items-center justify-between gap-2 ${
                    status.accent ? 'nx-text-accent' : 'nx-text-muted'
                  }`}
                >
                  <span>{status.label}</span>
                  <ArrowRight
                    className="w-4 h-4 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section: About the Space */}
      <section>
        <div
          className={`relative rounded-2xl p-7 sm:p-9 border overflow-hidden ${
            isDark
              ? 'bg-[#161B22] border-[#262D38]'
              : 'bg-[#FFFFFF] border-[#E2DCD0]'
          }`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-1/2"
            style={{
              background: isDark
                ? 'radial-gradient(ellipse 85% 95% at 100% 75%, rgba(224,164,77,0.18), transparent 72%)'
                : 'radial-gradient(ellipse 85% 95% at 100% 75%, rgba(224,164,77,0.12), transparent 72%)',
            }}
          />

          <div className="relative z-10 max-w-2xl space-y-5">
            <h2
              className="text-xl sm:text-2xl font-bold tracking-tight nx-text-primary"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              About the Space
            </h2>
            <p className="text-sm sm:text-base leading-relaxed nx-text-secondary">
              Mockingjay is still growing. I&apos;m building it as I learn.
              It&apos;s an open notebook, a personal laboratory, and a digital
              garden where curiosity meets rigor.
            </p>

            <div className="flex items-center gap-4 pt-1">
              <img
                src={state.profile.avatarUrl}
                alt={state.profile.name}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-full object-cover border border-[#262D38] shrink-0 bg-[#161B22]"
              />
              <p className="text-sm leading-relaxed nx-text-secondary">
                Hi, I&apos;m {state.profile.name || 'the builder of Mockingjay'} — an
                engineer and lifelong learner curious about how complex systems
                work.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-sm font-medium">
              <button
                type="button"
                onClick={() => onNavigate('paths')}
                className="nx-text-accent hover:underline underline-offset-4 cursor-pointer"
              >
                View All Learning Paths
              </button>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="nx-text-secondary hover:text-[#E0A44D] transition-colors cursor-pointer"
              >
                Read About Me
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
