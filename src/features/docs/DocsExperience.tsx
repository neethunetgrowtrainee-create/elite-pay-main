import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Globe,
  Key,
  LinkIcon,
  Search,
  Shield,
  Terminal,
  Webhook,
} from 'lucide-react'

export interface DocsExample {
  label: string
  language: string
  code: string
}

export interface DocsSection {
  id: string
  label: string
  title: string
  subtitle: string
  body: string
  bullets?: string[]
  callout?: string
  endpoint?: string
  examples?: DocsExample[]
}

export interface DocsConfig {
  brandName: string
  homeLabel: string
  logoAlt: string
  logoSrc: string
  badgeLabel: string
  introTitle: string
  introSubtitle: string
  accentTextClass: string
  accentSoftClass: string
  accentBorderClass: string
  accentGradientClass: string
  sections: DocsSection[]
  onboardingChecklist: string[]
  supportText: string
}

const ICONS: Record<string, typeof BookOpen> = {
  getting_started: BookOpen,
  environments: Globe,
  sandbox: Shield,
  signing: Key,
  payment_links: LinkIcon,
  public_status: Globe,
  webhooks: Webhook,
  wordpress: BookOpen,
  errors: AlertCircle,
  onboarding: Shield,
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard.writeText(text)
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1800)
      }}
      className="absolute right-3 top-3 rounded-lg border border-white/10 bg-white/5 p-2 text-surface-500 transition hover:bg-white/10 hover:text-white"
      title="Copy snippet"
    >
      {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
    </button>
  )
}

function CodeTabs({
  examples,
  accentTextClass,
}: {
  examples: DocsExample[]
  accentTextClass: string
}) {
  const [active, setActive] = useState(examples[0]?.label ?? '')
  const current = examples.find((example) => example.label === active) ?? examples[0]

  if (!current) return null

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b1220] shadow-2xl">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-4 py-3">
        {examples.map((example) => (
          <button
            key={example.label}
            type="button"
            onClick={() => setActive(example.label)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              example.label === current.label
                ? `border ${accentTextClass} bg-white/10`
                : 'border border-transparent bg-white/5 text-surface-400 hover:text-white'
            }`}
          >
            {example.label}
          </button>
        ))}
        <span className="ml-auto text-[10px] font-bold uppercase tracking-[0.24em] text-surface-600">
          {current.language}
        </span>
      </div>
      <div className="relative">
        <CopyButton text={current.code} />
        <pre className="overflow-x-auto p-5 pt-11 text-sm leading-relaxed text-surface-200">
          <code>{current.code}</code>
        </pre>
      </div>
    </div>
  )
}

export function DocsExperience({ config }: { config: DocsConfig }) {
  const [activeSection, setActiveSection] = useState(config.sections[0]?.id ?? 'getting_started')
  const [sidebarSearch, setSidebarSearch] = useState('')

  const filteredSections = useMemo(
    () =>
      config.sections.filter((section) =>
        section.label.toLowerCase().includes(sidebarSearch.toLowerCase()),
      ),
    [config.sections, sidebarSearch],
  )

  const jumpTo = (id: string) => {
    setActiveSection(id)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="min-h-screen bg-[#07111f] text-white">
      <header className="sticky top-0 z-50 border-b border-white/5 bg-[#07111f]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-surface-400 transition hover:text-white">
              <ArrowLeft className="h-4 w-4" />
              {config.homeLabel}
            </Link>
            <div className="hidden h-5 w-px bg-white/10 sm:block" />
            <div className="hidden items-center gap-3 sm:flex">
              <img src={config.logoSrc} alt={config.logoAlt} className="h-8 w-auto object-contain" />
              <span className="text-xs font-bold uppercase tracking-[0.28em] text-surface-500">
                Merchant API Docs
              </span>
            </div>
          </div>
          <span
            className={`rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-[0.22em] ${config.accentBorderClass} ${config.accentSoftClass} ${config.accentTextClass}`}
          >
            {config.badgeLabel}
          </span>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1240px]">
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-72 shrink-0 overflow-y-auto border-r border-white/5 px-4 py-6 lg:flex lg:flex-col">
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-600" />
            <input
              value={sidebarSearch}
              onChange={(event) => setSidebarSearch(event.target.value)}
              placeholder="Search docs..."
              className="w-full rounded-xl border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-sm text-white outline-none transition focus:border-white/20"
            />
          </div>
          <nav className="space-y-1">
            {filteredSections.map((section) => {
              const Icon = ICONS[section.id] ?? BookOpen
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => jumpTo(section.id)}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition ${
                    activeSection === section.id
                      ? `${config.accentBorderClass} ${config.accentGradientClass} ${config.accentTextClass}`
                      : 'border-transparent text-surface-400 hover:border-white/10 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {section.label}
                </button>
              )
            })}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-10 sm:px-8 lg:px-14">
          <section className="mb-12">
            <div className="overflow-hidden rounded-[28px] border border-white/10 bg-[radial-gradient(circle_at_top_left,_rgba(251,191,36,0.18),_transparent_38%),linear-gradient(180deg,_rgba(255,255,255,0.08),_rgba(255,255,255,0.02))] p-8 shadow-[0_30px_80px_rgba(0,0,0,0.35)]">
              <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
                <div>
                  <p className={`mb-3 text-xs font-black uppercase tracking-[0.28em] ${config.accentTextClass}`}>
                    Merchant onboarding
                  </p>
                  <h1 className="text-4xl font-black text-white sm:text-5xl">{config.introTitle}</h1>
                  <p className="mt-4 max-w-2xl text-base leading-7 text-surface-300 sm:text-lg">
                    {config.introSubtitle}
                  </p>
                  <div className="mt-8 grid gap-4 sm:grid-cols-2">
                    {config.sections.slice(0, 4).map((section) => {
                      const Icon = ICONS[section.id] ?? Terminal
                      return (
                        <button
                          key={section.id}
                          type="button"
                          onClick={() => jumpTo(section.id)}
                          className="rounded-2xl border border-white/10 bg-black/20 p-5 text-left transition hover:-translate-y-0.5 hover:border-white/20"
                        >
                          <div className={`mb-4 inline-flex rounded-xl border p-3 ${config.accentBorderClass} ${config.accentSoftClass}`}>
                            <Icon className={`h-5 w-5 ${config.accentTextClass}`} />
                          </div>
                          <h2 className="text-lg font-bold text-white">{section.label}</h2>
                          <p className="mt-2 text-sm leading-6 text-surface-400">{section.subtitle}</p>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="rounded-[24px] border border-white/10 bg-black/25 p-6">
                  <div className="flex items-center gap-3">
                    <Shield className={`h-5 w-5 ${config.accentTextClass}`} />
                    <h2 className="text-lg font-bold text-white">Onboarding checklist</h2>
                  </div>
                  <div className="mt-5 space-y-4">
                    {config.onboardingChecklist.map((item, index) => (
                      <div key={item} className="flex gap-4 rounded-2xl border border-white/5 bg-white/[0.03] p-4">
                        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-black ${config.accentBorderClass} ${config.accentTextClass}`}>
                          {index + 1}
                        </div>
                        <p className="text-sm leading-6 text-surface-300">{item}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <div className="space-y-14 pb-24">
            {config.sections.map((section) => (
              <section key={section.id} id={section.id} className="scroll-mt-24">
                <div className="mb-6">
                  <p className={`mb-2 text-xs font-black uppercase tracking-[0.26em] ${config.accentTextClass}`}>
                    {section.label}
                  </p>
                  <h2 className="text-3xl font-black text-white">{section.title}</h2>
                  <p className="mt-2 text-base text-surface-400">{section.subtitle}</p>
                </div>

                <div className="rounded-[28px] border border-white/10 bg-white/[0.03] p-6 sm:p-8">
                  <p className="text-sm leading-7 text-surface-300">{section.body}</p>

                  {section.bullets && section.bullets.length > 0 ? (
                    <ul className="mt-5 space-y-3 text-sm leading-7 text-surface-300">
                      {section.bullets.map((bullet) => (
                        <li key={bullet} className="flex gap-3">
                          <Check className={`mt-1 h-4 w-4 shrink-0 ${config.accentTextClass}`} />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  {section.endpoint ? (
                    <div className={`mt-6 rounded-2xl border p-4 ${config.accentBorderClass} ${config.accentSoftClass}`}>
                      <p className="text-[10px] font-black uppercase tracking-[0.24em] text-surface-500">
                        Primary endpoint
                      </p>
                      <p className={`mt-2 break-all font-mono text-sm ${config.accentTextClass}`}>{section.endpoint}</p>
                    </div>
                  ) : null}

                  {section.callout ? (
                    <div className="mt-6 rounded-2xl border border-amber-400/20 bg-amber-500/10 p-4 text-sm leading-7 text-amber-100">
                      {section.callout}
                    </div>
                  ) : null}

                  {section.examples && section.examples.length > 0 ? (
                    <div className="mt-6">
                      <CodeTabs examples={section.examples} accentTextClass={config.accentTextClass} />
                    </div>
                  ) : null}
                </div>
              </section>
            ))}

            <section className="rounded-[28px] border border-white/10 bg-black/25 p-8">
              <div className="flex items-center gap-3">
                <Terminal className={`h-5 w-5 ${config.accentTextClass}`} />
                <h2 className="text-2xl font-black text-white">Support guidance</h2>
              </div>
              <p className="mt-4 max-w-3xl text-sm leading-7 text-surface-300">{config.supportText}</p>
            </section>
          </div>
        </main>
      </div>
    </div>
  )
}
