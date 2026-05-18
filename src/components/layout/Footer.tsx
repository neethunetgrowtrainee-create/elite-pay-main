import { Link } from 'react-router-dom'
import { Github, Twitter, Linkedin, Facebook, ArrowRight } from 'lucide-react'

export function Footer() {
  const productLinks = [
    { name: 'Payments', to: '/dashboard/payments' },
    { name: 'Payouts', to: '/dashboard/withdrawals' },
    { name: 'Billing', to: '/dashboard/ledger' },
 
  ]

  const devLinks = [

    { name: 'Webhooks', to: '/docs' },
  ]

  return (
    <footer className="relative bg-[#060818] pt-24 pb-12 overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 pointer-events-none opacity-30 overflow-hidden">
        <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-brand-500/10 blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-64 h-64 rounded-full bg-purple-500/10 blur-[100px]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8 pb-16 border-b border-white/5">
          {/* Brand Info */}
          <div className="lg:col-span-4 max-w-sm">
            <Link to="/" className="inline-flex items-center gap-2.5 group mb-6">
              <img src="/logo.png" alt="ElitePayX Logo" className="h-16 w-auto object-contain transition-transform duration-500 group-hover:scale-105" />
            </Link>
            <p className="text-surface-400 text-base leading-relaxed mb-8">
              The safest & simplest global payment infrastructure for modern businesses. Empowering developers and creators worldwide with secure, transparent financial tools.
            </p>
            <div className="flex items-center gap-4">
              {[
                { icon: Twitter, href: 'https://twitter.com' },
                { icon: Github, href: 'https://github.com' },
                { icon: Linkedin, href: 'https://linkedin.com' },
                { icon: Facebook, href: 'https://facebook.com' },
              ].map((social, i) => (
                <a 
                  key={i} 
                  href={social.href} 
                  target="_blank" 
                  rel="noreferrer"
                  className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-surface-400 hover:text-brand-400 hover:bg-brand-500/10 hover:border-brand-500/30 transition-all duration-300"
                >
                  <social.icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Links Grid */}
          <div className="lg:col-span-4 grid grid-cols-2 gap-8">
            <div>
              <h4 className="text-white font-bold mb-6">Product</h4>
              <ul className="space-y-4">
                {productLinks.map((link) => (
                  <li key={link.name}>
                    <Link to={link.to} className="text-surface-400 hover:text-white transition-colors text-sm font-medium flex items-center group">
                      <ArrowRight className="w-0 h-4 mr-0 opacity-0 group-hover:w-4 group-hover:mr-2 group-hover:opacity-100 transition-all duration-300" />
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-white font-bold mb-6">Developers</h4>
              <ul className="space-y-4">
                {devLinks.map((link) => (
                  <li key={link.name}>
                    <Link to={link.to} className="text-surface-400 hover:text-white transition-colors text-sm font-medium flex items-center group">
                      <ArrowRight className="w-0 h-4 mr-0 opacity-0 group-hover:w-4 group-hover:mr-2 group-hover:opacity-100 transition-all duration-300" />
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Newsletter / Legal */}
          <div className="lg:col-span-4">
            <h4 className="text-white font-bold mb-6">Stay in the loop</h4>
            <p className="text-surface-400 text-sm mb-6 leading-relaxed">
              Updates, news, and insights delivered to your inbox. No spam, ever.
            </p>
            <div className="flex gap-2 mb-8">
              <input 
                type="email" 
                placeholder="email@example.com" 
                className="flex-1 px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-surface-600 focus:outline-none focus:border-brand-500/50 transition-all"
              />
              <button className="px-5 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold transition-all active:scale-95">
                Join
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Area */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-surface-500 text-sm">
            © 2026 ElitePayX. All rights reserved.
          </p>
        
        </div>
      </div>
    </footer>
  )
}
