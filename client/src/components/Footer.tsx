import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Github, Instagram, Linkedin, Mail, Headphones, Wrench, X } from 'lucide-react';

type PolicyDoc = 'privacy' | 'terms' | null;

export function Footer() {
  const [policyModal, setPolicyModal] = useState<PolicyDoc>(null);

  return (
    <>
      {/* Distinct Dark Navy Footer contrasting the Light White + Cyan outer website */}
      <footer className="relative z-10 w-full bg-gradient-to-b from-[#101D3A] to-[#0B152C] text-slate-300 border-t border-cyan-400/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
            {/* Column 1 - Brand */}
            <div className="space-y-4">
              <Link to="/" className="inline-flex items-center gap-2.5 group">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] flex items-center justify-center text-white shadow-md shadow-cyan-500/25">
                  <Bot className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <span className="font-extrabold text-base tracking-tight text-white block leading-none">
                    SUPPORTX <span className="text-[#06D6E8]">AI</span>
                  </span>
                  <span className="text-[11px] text-cyan-200/80 block mt-0.5">
                    Support Smarter. Respond Faster.
                  </span>
                </div>
              </Link>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xs">
                AI-powered customer support and intelligent shopping assistance across verified marketplaces.
              </p>

              <div className="flex items-center gap-2.5 pt-1">
                {[
                  { label: 'GitHub (placeholder)', Icon: Github, href: '#github' },
                  { label: 'LinkedIn (placeholder)', Icon: Linkedin, href: '#linkedin' },
                  { label: 'Instagram (placeholder)', Icon: Instagram, href: '#instagram' },
                ].map(({ label, Icon, href }) => (
                  <a
                    key={label}
                    href={href}
                    onClick={(e) => e.preventDefault()}
                    aria-label={label}
                    title={label}
                    className="w-9 h-9 rounded-xl bg-[#17365A]/75 border border-cyan-400/25 text-cyan-300 hover:text-white hover:bg-[#4775FF]/30 hover:border-cyan-300 flex items-center justify-center transition"
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>

            {/* Column 2 - Quick Links */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Quick Links
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm">
                {[
                  { label: 'Home', to: '/' },
                  { label: 'Dashboard', to: '/dashboard' },
                  { label: 'AI Chat', to: '/chat' },
                  { label: 'Orders', to: '/orders' },
                  { label: 'Products', to: '/products' },
                  { label: 'Support Tickets', to: '/tickets' },
                ].map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className="text-cyan-300/90 hover:text-[#06D6E8] hover:underline underline-offset-4 transition"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3 - Support */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Support
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm">
                <li>
                  <Link
                    to="/support"
                    className="text-cyan-300/90 hover:text-[#06D6E8] hover:underline underline-offset-4 transition"
                  >
                    Help Center
                  </Link>
                </li>
                <li>
                  <Link
                    to="/support"
                    className="text-cyan-300/90 hover:text-[#06D6E8] hover:underline underline-offset-4 transition"
                  >
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link
                    to="/support"
                    className="text-cyan-300/90 hover:text-[#06D6E8] hover:underline underline-offset-4 transition"
                  >
                    FAQs
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setPolicyModal('privacy')}
                    className="text-cyan-300/90 hover:text-[#06D6E8] hover:underline underline-offset-4 transition text-left"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setPolicyModal('terms')}
                    className="text-cyan-300/90 hover:text-[#06D6E8] hover:underline underline-offset-4 transition text-left"
                  >
                    Terms &amp; Conditions
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 4 - Contact */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Contact
              </h3>
              <ul className="space-y-2.5 text-xs sm:text-sm">
                <li className="flex items-start gap-2.5 text-slate-300">
                  <Mail className="w-4 h-4 text-[#06D6E8] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <span className="block text-[11px] text-slate-400">Support Email</span>
                    <span className="text-white font-medium">support@supportx.ai</span>
                  </span>
                </li>
                <li>
                  <Link
                    to="/support"
                    className="inline-flex items-center gap-2 text-cyan-300/90 hover:text-white transition"
                  >
                    <Headphones className="w-4 h-4 text-[#06D6E8] shrink-0" aria-hidden="true" />
                    <span>Customer Support</span>
                  </Link>
                </li>
                <li>
                  <Link
                    to="/tickets"
                    className="inline-flex items-center gap-2 text-cyan-300/90 hover:text-white transition"
                  >
                    <Wrench className="w-4 h-4 text-[#06D6E8] shrink-0" aria-hidden="true" />
                    <span>Technical Assistance</span>
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Footer Bar */}
          <div className="mt-10 pt-6 border-t border-cyan-400/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3 text-center sm:text-left">
              <span className="text-slate-200">© 2026 SUPPORTX AI. All rights reserved.</span>
              <span className="hidden sm:inline text-cyan-400/40">•</span>
              <span>Made with care by the SUPPORTX AI Team.</span>
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setPolicyModal('privacy')}
                className="text-cyan-300 hover:text-white transition"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setPolicyModal('terms')}
                className="text-cyan-300 hover:text-white transition"
              >
                Terms &amp; Conditions
              </button>
            </div>
          </div>
        </div>
      </footer>

      {policyModal && (
        <div className="fixed inset-0 z-50 bg-[#101D3A]/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white text-[#101D3A] border border-cyan-200 rounded-2xl max-w-md w-full p-6 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between border-b border-cyan-100 pb-3">
              <h4 className="text-base font-bold text-[#101D3A]">
                {policyModal === 'privacy' ? 'Privacy Policy (Placeholder)' : 'Terms & Conditions (Placeholder)'}
              </h4>
              <button
                type="button"
                onClick={() => setPolicyModal(null)}
                aria-label="Close modal"
                className="p-1 rounded-lg text-slate-500 hover:text-[#101D3A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {policyModal === 'privacy'
                ? 'SUPPORTX AI processes session, order, and support interactions strictly within configured application storage. Configure official legal policy documentation here before production release.'
                : 'Simulated Demo Orders, product comparison results, and AI assistance inside SUPPORTX AI are governed by platform policies. Configure full legal terms here before production release.'}
            </p>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setPolicyModal(null)}
                style={{ backgroundImage: 'linear-gradient(90deg, #8B2CF5 0%, #4775FF 50%, #06D6E8 100%)' }}
                className="px-4 py-2 rounded-xl text-white text-xs font-semibold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
