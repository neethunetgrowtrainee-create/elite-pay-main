import { Link } from 'react-router-dom'
import { useTheme } from '@/contexts/ThemeContext'
import {
  Zap,
  Shield,
  Globe,
  BarChart3,
  Code,
  ArrowRight,
  Check,
  Sun,
  Moon,
  CreditCard,
  Lock,
  TrendingUp,
  ChevronRight,
  Github,
  Twitter,
  ShieldAlert,
  MessageCircle,
} from 'lucide-react'

import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'

export function LandingPage() {
  const { toggleTheme } = useTheme()

  return (
    <div className="min-h-screen bg-[#060818] dark:bg-[#060818]">
      <Navbar variant="marketing" />

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 sm:pt-40 sm:pb-28 overflow-hidden">
        {/* Background decorations */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-brand-500/10 blur-3xl" />
          <div className="absolute top-20 -left-40 w-96 h-96 rounded-full bg-purple-500/10 blur-3xl" />
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full h-px bg-gradient-to-r from-transparent via-brand-500/20 to-transparent" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-50 dark:bg-brand-500/10 border border-brand-200 dark:border-brand-500/20 mb-8 animate-fade-in">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse" />
            <span className="text-xs font-semibold text-brand-700 dark:text-brand-400">Scale your business globally with ease</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-8xl font-black text-surface-900 dark:text-white animate-slide-up max-w-5xl mx-auto leading-[1.05]">
            The Simplest & Safest Way to <br />
            <span className="gradient-text drop-shadow-[0_0_15px_rgba(139,92,246,0.3)]">Accept Online Payments</span>
          </h1>

          <p className="mt-8 text-lg sm:text-xl text-surface-600 dark:text-surface-400 max-w-2xl mx-auto animate-slide-up leading-relaxed" style={{ animationDelay: '0.1s' }}>
            Get your money settled faster with no hidden fees. Built for global startups, creators, and modern businesses who value <span className="text-white font-semibold">security above all else</span>.
          </p>

          <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-6 animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <Link
              to="/signup"
              className="group relative inline-flex items-center gap-3 px-10 py-5 rounded-2xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xl shadow-2xl shadow-brand-500/40 transition-all duration-300 hover:-translate-y-1 overflow-hidden"
            >
              <span className="relative z-10">Create Free Account</span>
              <div className="absolute inset-0 bg-gradient-to-r from-brand-400/20 to-purple-600/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
              <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform relative z-10" />
            </Link>
            <Link
              to="#features"
              className="inline-flex items-center gap-2 px-10 py-5 rounded-2xl border border-white/10 text-surface-300 font-bold text-xl hover:bg-white/5 hover:border-white/20 transition-all duration-300"
            >
              See How it Works
            </Link>
          </div>

      
        </div>
      </section>

      {/* Trust Section */}
      <section className="py-20 bg-brand-50/50 dark:bg-brand-900/10 border-y border-brand-100 dark:border-brand-900/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-surface-900 dark:text-white mb-12">Your Money is Safe. Every Step of the Way.</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center mb-4">
                <Lock className="w-6 h-6 text-brand-600 dark:text-brand-400" />
              </div>
              <h3 className="text-lg font-bold text-surface-900 dark:text-white mb-2">Bank-Grade Security</h3>
              <p className="text-surface-600 dark:text-surface-400 text-sm">We use the same high-level encryption as top global banks to protect your data and money.</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center mb-4">
                <ShieldAlert className="w-6 h-6 text-brand-600 dark:text-brand-400" />
              </div>
              <h3 className="text-lg font-bold text-surface-900 dark:text-white mb-2">Real-Time Monitoring</h3>
              <p className="text-surface-600 dark:text-surface-400 text-sm">Our advanced loops check every transaction to stop fraud before it reaches your shop.</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center mb-4">
                <TrendingUp className="w-6 h-6 text-brand-600 dark:text-brand-400" />
              </div>
              <h3 className="text-lg font-bold text-surface-900 dark:text-white mb-2">Direct Bank Settlements</h3>
              <p className="text-surface-600 dark:text-surface-400 text-sm">Know exactly when your earnings will hit your bank account. No middleman hold-ups.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 sm:py-28 border-t border-surface-200 dark:border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <p className="text-sm font-semibold text-brand-600 dark:text-brand-400 mb-3">Simple & Reliable</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-surface-900 dark:text-white">
              Everything You Need to Grow Online
            </h2>
            <p className="mt-4 text-lg text-surface-500 dark:text-surface-400 max-w-2xl mx-auto">
              A complete payment setup built for modern businesses & professionals
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                icon: Shield,
                title: 'Safe Checkout',
                desc: 'Give your customers a smooth experience with localized checkout options in 135+ currencies.',
                color: 'text-emerald-400',
                bg: 'bg-emerald-500/10',
                border: 'border-emerald-500/20',
              },
              {
                icon: Globe,
                title: 'Easy Integration',
                desc: 'Integrate ElitePayX with your website or app in just a few minutes. No complex setup.',
                color: 'text-blue-400',
                bg: 'bg-blue-500/10',
                border: 'border-blue-500/20',
              },
              {
                icon: ShieldAlert,
                title: 'Fraud Check',
                desc: 'Smart monitoring to ensure you only get legitimate payments. We watch your back.',
                color: 'text-amber-400',
                bg: 'bg-amber-500/10',
                border: 'border-amber-500/20',
              },
              {
                icon: BarChart3,
                title: 'Simple Dashboard',
                desc: 'See all your earnings and customer details in one easy view. No accounting degree needed.',
                color: 'text-violet-400',
                bg: 'bg-violet-500/10',
                border: 'border-violet-500/20',
              },
            ].map((feature, i) => (
              <div 
                key={feature.title} 
                className={`glass-card p-8 border ${feature.border} hover:bg-white/[0.08] transition-all duration-500 group relative overflow-hidden`}
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                  <feature.icon className="w-16 h-16" />
                </div>
                <div className={`w-14 h-14 rounded-2xl ${feature.bg} flex items-center justify-center mb-6 border ${feature.border} shadow-lg shadow-brand-500/5 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500`}>
                  <feature.icon className={`w-7 h-7 ${feature.color}`} />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{feature.title}</h3>
                <p className="text-sm text-surface-400 leading-relaxed group-hover:text-surface-300 transition-colors">
                  {feature.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* High-Risk Payments Section */}
      <section id="high-risk" className="py-20 sm:py-28 bg-surface-50 dark:bg-[#0d1137] border-t border-surface-200 dark:border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <p className="text-sm font-semibold text-brand-600 dark:text-brand-400 mb-3">High-Risk Support</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-surface-900 dark:text-white">
              High-Risk Payment Processing
            </h2>
            <p className="mt-4 text-lg text-surface-500 dark:text-surface-400 max-w-3xl mx-auto">
              Built for teams that need stable processing, careful controls, and a workflow designed to reduce disruption.
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-10 items-start">
            <div className="space-y-5">
              <div className="glass-card p-6">
                <h3 className="text-xl font-bold text-surface-900 dark:text-white mb-3">
                  A structured approach
                </h3>
                <p className="text-sm text-surface-600 dark:text-surface-400 leading-relaxed">
                  We operate in industries that may require additional operational maturity. Our infrastructure is designed to be stable, flexible, and compliance-oriented from the start.
                </p>
              </div>

              <div className="glass-card p-6">
                <h3 className="text-xl font-bold text-surface-900 dark:text-white mb-3">
                  What we focus on
                </h3>
                <ul className="space-y-3 text-sm text-surface-600 dark:text-surface-400">
                  <li className="flex items-start gap-3">
                    <span className="mt-1 w-2 h-2 rounded-full bg-brand-500" />
                    Multi-acquirer / multi-rail routing strategies to support redundancy and continuity.
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-1 w-2 h-2 rounded-full bg-brand-500" />
                    Diversified payment rails across supported methods.
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-1 w-2 h-2 rounded-full bg-brand-500" />
                    Embedded KYC/AML style workflows where applicable, aligned with expected requirements.
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-1 w-2 h-2 rounded-full bg-brand-500" />
                    Proactive risk/dispute handling designed to protect processing integrity.
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-1 w-2 h-2 rounded-full bg-brand-500" />
                    Structured payout solutions to keep operations efficient across regions.
                  </li>
                </ul>
              </div>
            </div>

            <div className="space-y-5">
              <div className="p-8 rounded-[2rem] bg-brand-600/5 border border-brand-500/20">
                <h3 className="text-xl font-bold text-surface-900 dark:text-white mb-3">
                  Built for long-term reliability
                </h3>
                <p className="text-sm text-surface-600 dark:text-surface-400 leading-relaxed">
                  Our goal is to help the platform and its users move forward with less friction—prioritizing reliability, compliance readiness, and performance.
                </p>
                <div className="mt-10 flex flex-col sm:flex-row gap-4">
                  <Link
                    to="/signup"
                    className="group relative inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-brand-600 hover:bg-brand-500 text-white font-bold shadow-xl shadow-brand-500/20 transition-all duration-300 w-full overflow-hidden"
                  >
                    <span className="relative z-10">Talk to Sales</span>
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform relative z-10" />
                  </Link>
                  <Link
                    to="/dashboard"
                    className="group inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl border border-white/10 text-white font-bold hover:bg-white/5 transition-all duration-300 w-full"
                  >
                    Platform Dashboard
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform opacity-50 group-hover:opacity-100" />
                  </Link>
                </div>
              </div>

              <div className="glass-card p-6">
                <h3 className="text-sm font-bold text-surface-900 dark:text-white mb-2">
                  Slightly ambiguous by design
                </h3>
                <p className="text-sm text-surface-600 dark:text-surface-400 leading-relaxed">
                  High-risk support requirements can vary by geography, product type, and policy. We keep the approach flexible and review based on specific operational needs.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Integration Section */}
      <section id="integration" className="py-20 sm:py-28 bg-surface-50 dark:bg-[#0d1137] border-t border-surface-200 dark:border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <p className="text-sm font-semibold text-brand-400 mb-4">Developer First</p>
              <h2 className="text-4xl sm:text-5xl font-black text-white mb-6">
                Connect in <span className="gradient-text">Minutes</span>, Not Days
              </h2>
              <p className="text-xl text-surface-400 mb-10 leading-relaxed font-medium">
                Our RESTful API is designed for absolute simplicity. Start accepting payments with just a few lines of code.
              </p>
              <div className="space-y-4">
                {[
                  'RESTful API with comprehensive documentation',
                  'Postman collection for instant testing',
                  'Webhook support for real-time event notifications',
                  'HMAC-SHA256 signed requests for security',
                  'Sandbox environment for safe testing',
                ].map((item) => (
                  <div key={item} className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center mt-0.5 shrink-0">
                      <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <span className="text-sm text-surface-700 dark:text-surface-300">{item}</span>
                  </div>
                ))}
              </div>
              <Link
                to="/docs"
                className="mt-8 group inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-brand-600 hover:bg-brand-500 text-white font-bold shadow-xl shadow-brand-500/20 transition-all duration-300 hover:-translate-y-0.5"
              >
                View API Docs
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>

            <div className="flex flex-col gap-6">
              {[
                {
                  title: 'Fast Activation',
                  desc: 'Get your API keys after approval and start integrating immediately.',
                  icon: Zap,
                },
                {
                  title: 'Postman Ready',
                  desc: 'Import our collection and test every endpoint with auto-signed requests.',
                  icon: Code,
                },
                {
                  title: 'Secure by Design',
                  desc: 'Every request is signed with HMAC-SHA256 for enterprise-grade security.',
                  icon: Shield,
                },
              ].map((item) => (
                <div key={item.title} className="glass-card p-6 flex gap-4 items-start hover:bg-white/5 transition-colors group">
                  <div className="w-10 h-10 rounded-lg bg-brand-500/10 flex items-center justify-center shrink-0 group-hover:bg-brand-500 group-hover:text-white transition-colors">
                    <item.icon className="w-5 h-5 text-brand-400 group-hover:text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white mb-1">{item.title}</h3>
                    <p className="text-sm text-surface-400 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 sm:py-28 border-t border-surface-200 dark:border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <p className="text-sm font-semibold text-brand-400 mb-4">Pricing Plans</p>
            <h2 className="text-4xl sm:text-6xl font-black text-white mb-6">
              Pricing That <span className="gradient-text">Adapts</span> to Your Business
            </h2>
            <p className="mt-4 text-xl text-surface-400 max-w-2xl mx-auto leading-relaxed font-medium">
              Simple, scalable pricing designed to grow with your business. No hidden fees, no unnecessary complexity.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {[
              {
                name: 'Starter',
                price: '2.9%',
                pricePrefix: 'Rates starting from',
                priceDetail: 'Per transaction pricing',
                desc: 'Perfect for new and growing businesses getting started with online payments.',
                features: ['Up to defined monthly volume', 'Standard API access', 'Email support', 'Basic reporting tools', 'Built-in fraud monitoring'],
                cta: 'Get Started',
                popular: false,
              },
              {
                name: 'Business',
                price: '2.5%',
                pricePrefix: 'Rates starting from',
                priceDetail: 'Per transaction pricing',
                desc: 'Built for scaling businesses that require more control, insights, and performance.',
                features: ['Higher processing volumes supported', 'Full API access', 'Priority support', 'Advanced analytics', 'Enhanced risk monitoring', 'Multi-currency support'],
                cta: 'Start Free Trial',
                popular: true,
              },
              {
                name: 'Enterprise',
                price: 'Custom',
                pricePrefix: '',
                priceDetail: 'Tailored to your operations',
                desc: 'Designed for high-volume or specialized businesses requiring dedicated infrastructure and flexibility.',
                features: ['Unlimited processing capacity', 'Dedicated infrastructure setup', 'Custom integrations', 'SLA-backed performance', 'Dedicated account management', 'Flexible settlement options'],
                cta: 'Contact Sales',
                popular: false,
              },
            ].map((plan, index) => (
              <div
                key={plan.name}
                className={`flex flex-col relative h-full glass-card p-8 transition-all duration-500 overflow-visible group ${
                  plan.popular 
                    ? 'border-brand-500/50 dark:border-brand-400/50 ring-1 ring-brand-500/20 shadow-2xl shadow-brand-500/10 scale-105 z-10' 
                    : 'hover:border-white/20'
                }`}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-gradient-to-r from-brand-600 to-purple-600 text-white text-[10px] font-bold shadow-lg shadow-brand-500/30">
                    Most Popular
                  </div>
                )}
                
                <div className="mb-6">
                  <h3 className="text-xl font-bold text-surface-900 dark:text-white mb-2">{plan.name}</h3>
                  <div className="flex flex-col">
                    {plan.pricePrefix && <span className="text-xs text-brand-400 font-bold mb-1">{plan.pricePrefix}</span>}
                    <span className="text-4xl font-extrabold text-white">{plan.price}</span>
                  </div>
                  <p className="text-sm text-surface-400 mt-1 font-medium">{plan.priceDetail}</p>
                </div>
                
                <p className="text-sm text-surface-400 mb-8 leading-relaxed italic">{plan.desc}</p>
                
                <div className="flex-1">
                  <ul className="space-y-4">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-3 group/item">
                        <div className="mt-0.5 w-5 h-5 rounded-full bg-brand-500/10 flex items-center justify-center shrink-0 border border-brand-500/20 group-hover/item:bg-brand-500/20 transition-colors">
                          <Check className="w-3 h-3 text-brand-400" />
                        </div>
                        <span className="text-sm text-surface-300 group-hover/item:text-white transition-colors">{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to="/signup"
                  className={`mt-10 group relative w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-xl font-bold transition-all duration-300 overflow-hidden ${
                    plan.popular
                      ? 'bg-brand-600 text-white shadow-xl shadow-brand-500/25 hover:shadow-brand-500/40 hover:-translate-y-0.5'
                      : 'bg-white/5 border border-white/10 text-white hover:bg-white/10 hover:border-white/20'
                  }`}
                >
                  <span className="relative z-10">{plan.cta}</span>
                  {plan.popular && (
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-shimmer" />
                  )}
                  <ArrowRight className={`w-5 h-5 transition-transform duration-300 ${plan.popular ? 'group-hover:translate-x-1' : 'group-hover:translate-x-0.5 opacity-50 group-hover:opacity-100'}`} />
                </Link>
              </div>
            ))}
          </div>

          <div className="mt-16 text-center">
            <p className="text-sm text-surface-500 dark:text-surface-400 italic">
              * Final pricing may vary based on business model, volume, and operational requirements.
            </p>
          </div>
        </div>
      </section>

   

      {/* CTA Section */}
      <section className="py-20 sm:py-28 bg-brand-600 dark:bg-brand-600 border-t border-white/5 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-brand-500/20 to-purple-600/20" />
        </div>
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-white">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Ready to grow your business?
          </h2>
          <p className="text-lg opacity-90 mb-8 max-w-3xl mx-auto leading-relaxed">
            Experience a processing solution that prioritizes your operational stability. Join hundreds of high-growth platforms that trust ElitePayX for their complex payment needs.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 mt-12">
            <Link
              to="/signup"
              className="group relative inline-flex items-center gap-3 px-12 py-5 rounded-2xl bg-white text-brand-600 font-black text-xl shadow-2xl hover:shadow-white/20 transition-all duration-500 hover:-translate-y-1"
            >
              Start Accepting Payments
              <ChevronRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
