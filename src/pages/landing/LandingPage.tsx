import { Link } from 'react-router-dom'
import {
  Zap,
  Shield,
  Globe,
  BarChart3,
  Code,
  ArrowRight,
  Check,
  CreditCard,
  Lock,
  TrendingUp,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react'

import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'

export function LandingPage() {
  const features = [
    {
      icon: Shield,
      title: 'Secure Checkout',
      desc: 'Modern checkout flows built for trust, speed, and conversion across global customers.',
    },
    {
      icon: Globe,
      title: 'Global Payments',
      desc: 'Accept payments across regions with flexible payment rails and multi-currency support.',
    },
    {
      icon: ShieldAlert,
      title: 'Smart Risk Control',
      desc: 'Real-time fraud checks and dispute workflows to keep your business protected.',
    },
    {
      icon: BarChart3,
      title: 'Live Analytics',
      desc: 'Track revenue, settlements, customers, and performance from one clean dashboard.',
    },
  ]

  const pricingPlans = [
    {
      name: 'Starter',
      price: '2.9%',
      detail: 'Per transaction',
      desc: 'For startups and creators launching online payments.',
      features: [
        'Standard checkout',
        'API access',
        'Basic analytics',
        'Email support',
        'Fraud monitoring',
      ],
      popular: false,
      cta: 'Get Started',
    },
    {
      name: 'Business',
      price: '2.5%',
      detail: 'Per transaction',
      desc: 'For growing teams that need more control and performance.',
      features: [
        'Advanced checkout',
        'Full API access',
        'Priority support',
        'Advanced analytics',
        'Multi-currency support',
        'Enhanced risk monitoring',
      ],
      popular: true,
      cta: 'Start Free Trial',
    },
    {
      name: 'Enterprise',
      price: 'Custom',
      detail: 'Tailored pricing',
      desc: 'For high-volume platforms with custom payment requirements.',
      features: [
        'Custom infrastructure',
        'Dedicated account manager',
        'Custom integrations',
        'SLA-backed support',
        'Flexible settlements',
        'Enterprise risk workflows',
      ],
      popular: false,
      cta: 'Contact Sales',
    },
  ]

  return (
    <div className="min-h-screen bg-[#050714] text-white">
      <Navbar variant="marketing" />

      <main className="overflow-hidden">
        <section className="relative pt-32 pb-24 sm:pt-40 sm:pb-32">
          <div className="absolute inset-0 -z-10">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.28),transparent_35%),radial-gradient(circle_at_top_right,rgba(168,85,247,0.24),transparent_35%),linear-gradient(180deg,#050714_0%,#080b1f_55%,#050714_100%)]" />
            <div className="absolute left-1/2 top-20 h-72 w-72 -translate-x-1/2 rounded-full bg-cyan-500/20 blur-3xl" />
            <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          </div>

          <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
            <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300 backdrop-blur-xl">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-lg shadow-emerald-400/50" />
              Premium payment infrastructure for modern businesses
            </div>

            <h1 className="mx-auto max-w-6xl text-4xl font-black tracking-tight text-white sm:text-6xl lg:text-7xl">
              Accept payments faster with a{' '}
              <span className="bg-gradient-to-r from-cyan-300 via-indigo-300 to-fuchsia-300 bg-clip-text text-transparent">
                modern fintech platform
              </span>
            </h1>

            <p className="mx-auto mt-8 max-w-3xl text-base leading-8 text-slate-300 sm:text-xl">
              ElitePayX helps businesses launch secure checkout, manage settlements,
              monitor risk, and scale payment operations through one clean dashboard.
            </p>

            <div className="mt-12 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                to="/signup"
                className="group inline-flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-indigo-500 to-fuchsia-500 px-8 py-4 text-base font-bold text-white shadow-2xl shadow-indigo-500/30 transition-all duration-300 hover:-translate-y-1 hover:shadow-fuchsia-500/30 sm:w-auto"
              >
                Create Free Account
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Link>

              <Link
                to="#features"
                className="inline-flex w-full items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-8 py-4 text-base font-bold text-white backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:bg-white/10 sm:w-auto"
              >
                Explore Features
                <ChevronRight className="h-5 w-5" />
              </Link>
            </div>

            <div className="mx-auto mt-16 grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                ['99.9%', 'Platform uptime'],
                ['135+', 'Currency support'],
                ['24/7', 'Risk monitoring'],
              ].map(([value, label]) => (
                <div
                  key={label}
                  className="rounded-3xl border border-white/10 bg-white/[0.06] p-6 backdrop-blur-xl"
                >
                  <p className="text-3xl font-black text-white">{value}</p>
                  <p className="mt-2 text-sm text-slate-400">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-white/10 bg-white/[0.03] py-16">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
            {[
              {
                icon: Lock,
                title: 'Bank-grade security',
                desc: 'Encrypted payment flows designed to protect customers and merchants.',
              },
              {
                icon: TrendingUp,
                title: 'Fast settlements',
                desc: 'Track earnings clearly and understand when payouts reach your account.',
              },
              {
                icon: CreditCard,
                title: 'Smooth checkout',
                desc: 'Give customers a clean, fast, and professional payment experience.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-3xl border border-white/10 bg-white/[0.06] p-7 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:bg-white/[0.09]"
              >
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/30 to-fuchsia-500/30">
                  <item.icon className="h-6 w-6 text-cyan-200" />
                </div>
                <h3 className="text-lg font-bold text-white">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="features" className="py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto mb-16 max-w-3xl text-center">
              <p className="text-sm font-bold uppercase tracking-[0.25em] text-cyan-300">
                Features
              </p>
              <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">
                Everything needed to run payments online
              </h2>
              <p className="mt-5 text-lg leading-8 text-slate-400">
                A professional payment stack with checkout, risk tools, analytics,
                and developer-friendly integration.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((feature) => (
                <div
                  key={feature.title}
                  className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.06] p-7 backdrop-blur-xl transition-all duration-300 hover:-translate-y-2 hover:border-indigo-400/40 hover:bg-white/[0.09]"
                >
                  <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-indigo-500/20 blur-2xl transition-all group-hover:bg-fuchsia-500/20" />
                  <div className="relative mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/10">
                    <feature.icon className="h-7 w-7 text-cyan-200" />
                  </div>
                  <h3 className="relative text-xl font-bold">{feature.title}</h3>
                  <p className="relative mt-4 text-sm leading-6 text-slate-400">
                    {feature.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="high-risk" className="border-y border-white/10 bg-[#080b1f] py-24 sm:py-32">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.25em] text-fuchsia-300">
                High-risk support
              </p>
              <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">
                Built for complex payment operations
              </h2>
              <p className="mt-6 text-lg leading-8 text-slate-400">
                Support for businesses that need stable processing, structured risk
                controls, and flexible settlement workflows.
              </p>
            </div>

            <div className="rounded-[2rem] border border-white/10 bg-white/[0.06] p-8 backdrop-blur-xl">
              <ul className="space-y-5">
                {[
                  'Multi-rail payment strategy for continuity',
                  'KYC/AML-style workflows where applicable',
                  'Risk and dispute monitoring',
                  'Flexible payout and settlement options',
                  'Operational review based on business needs',
                ].map((item) => (
                  <li key={item} className="flex gap-3 text-sm text-slate-300">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                <Link
                  to="/signup"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-6 py-4 font-bold text-[#080b1f] transition-all duration-300 hover:-translate-y-1"
                >
                  Talk to Sales
                  <ArrowRight className="h-5 w-5" />
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-6 py-4 font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
                >
                  Dashboard
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section id="integration" className="py-24 sm:py-32">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.25em] text-cyan-300">
                Developer first
              </p>
              <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">
                Integrate payments in minutes
              </h2>
              <p className="mt-6 text-lg leading-8 text-slate-400">
                Connect your app or website using simple APIs, signed requests,
                webhooks, and sandbox testing.
              </p>

              <div className="mt-8 space-y-4">
                {[
                  'REST API with clear documentation',
                  'Webhook support for payment events',
                  'HMAC-SHA256 signed requests',
                  'Sandbox testing environment',
                  'Postman-ready developer workflow',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <Check className="h-5 w-5 text-emerald-300" />
                    <span className="text-sm text-slate-300">{item}</span>
                  </div>
                ))}
              </div>

              <Link
                to="/docs"
                className="mt-10 inline-flex items-center gap-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-8 py-4 font-bold text-white shadow-xl shadow-cyan-500/20 transition-all duration-300 hover:-translate-y-1"
              >
                View API Docs
                <ArrowRight className="h-5 w-5" />
              </Link>
            </div>

            <div className="rounded-[2rem] border border-white/10 bg-slate-950/80 p-6 shadow-2xl shadow-indigo-500/10">
              <div className="mb-5 flex gap-2">
                <span className="h-3 w-3 rounded-full bg-red-400" />
                <span className="h-3 w-3 rounded-full bg-yellow-400" />
                <span className="h-3 w-3 rounded-full bg-green-400" />
              </div>

              <pre className="overflow-x-auto text-sm leading-7 text-slate-300">
                <code>{`const payment = await elitepayx.payments.create({
  amount: 2500,
  currency: "USD",
  customer: "customer_id",
  success_url: "/success",
});

return payment.checkout_url;`}</code>
              </pre>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                  { icon: Zap, label: 'Fast setup' },
                  { icon: Code, label: 'Clean API' },
                  { icon: Shield, label: 'Secure' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-white/10 bg-white/[0.05] p-4"
                  >
                    <item.icon className="mb-3 h-5 w-5 text-cyan-300" />
                    <p className="text-sm font-semibold">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="pricing" className="border-y border-white/10 bg-[#080b1f] py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto mb-16 max-w-3xl text-center">
              <p className="text-sm font-bold uppercase tracking-[0.25em] text-fuchsia-300">
                Pricing
              </p>
              <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">
                Plans that scale with your business
              </h2>
              <p className="mt-5 text-lg leading-8 text-slate-400">
                Simple pricing options for startups, growing teams, and enterprise platforms.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {pricingPlans.map((plan) => (
                <div
                  key={plan.name}
                  className={`relative flex flex-col rounded-[2rem] border p-8 backdrop-blur-xl transition-all duration-300 hover:-translate-y-2 ${
                    plan.popular
                      ? 'border-fuchsia-400/50 bg-gradient-to-b from-fuchsia-500/15 to-white/[0.06] shadow-2xl shadow-fuchsia-500/20'
                      : 'border-white/10 bg-white/[0.06] hover:bg-white/[0.09]'
                  }`}
                >
                  {plan.popular && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500 px-4 py-2 text-xs font-bold">
                      Most Popular
                    </div>
                  )}

                  <h3 className="text-2xl font-black">{plan.name}</h3>
                  <p className="mt-3 text-sm leading-6 text-slate-400">{plan.desc}</p>

                  <div className="mt-8">
                    <span className="text-5xl font-black">{plan.price}</span>
                    <p className="mt-2 text-sm text-slate-400">{plan.detail}</p>
                  </div>

                  <ul className="mt-8 flex-1 space-y-4">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex gap-3 text-sm text-slate-300">
                        <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  <Link
                    to="/signup"
                    className={`mt-10 inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-4 font-bold transition-all duration-300 ${
                      plan.popular
                        ? 'bg-white text-[#080b1f] hover:-translate-y-1'
                        : 'border border-white/10 bg-white/5 text-white hover:bg-white/10'
                    }`}
                  >
                    {plan.cta}
                    <ArrowRight className="h-5 w-5" />
                  </Link>
                </div>
              ))}
            </div>

            <p className="mt-10 text-center text-sm text-slate-500">
              * Final pricing may vary based on business model, volume, and operational requirements.
            </p>
          </div>
        </section>

        <section className="relative py-24 sm:py-32">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.28),transparent_40%)]" />
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            <div className="rounded-[2.5rem] border border-white/10 bg-white/[0.07] p-8 backdrop-blur-xl sm:p-14">
              <h2 className="text-3xl font-black tracking-tight sm:text-5xl">
                Ready to launch better payments?
              </h2>
              <p className="mx-auto mt-5 max-w-3xl text-lg leading-8 text-slate-300">
                Start accepting payments with a secure, modern, and scalable platform
                designed for professional online businesses.
              </p>

              <div className="mt-10 flex justify-center">
                <Link
                  to="/signup"
                  className="group inline-flex items-center gap-3 rounded-2xl bg-gradient-to-r from-indigo-500 to-fuchsia-500 px-9 py-5 text-lg font-black text-white shadow-2xl shadow-indigo-500/30 transition-all duration-300 hover:-translate-y-1"
                >
                  Start Accepting Payments
                  <ChevronRight className="h-6 w-6 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
