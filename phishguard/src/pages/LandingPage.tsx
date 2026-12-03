import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, BookOpen, Shield, ShieldCheck } from 'lucide-react';

export function LandingPage() {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Three-zone Top Navigation */}
      <header className="border-b border-slate-800/80 bg-slate-950/95 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            <Shield className="w-5 h-5 text-blue-400 shrink-0" aria-hidden="true" />
            <span>PhishGuard</span>
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#problem" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Challenge
            </a>
            <a href="#capabilities" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#workflow" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#safety" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Safety Standard
            </a>
          </nav>

          <div className="shrink-0">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 whitespace-nowrap shrink-0"
            >
              <span>Sign In</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-sm font-medium text-blue-400 mb-3">
            University & Enterprise Security Awareness
          </p>
          <h1
            className="font-display font-bold text-white tracking-tight leading-[1.12] text-balance"
            style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
          >
            Turn phishing mistakes into security awareness.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
            PhishGuard equips universities and organizations to train students, faculty, and
            employees inside a safe, controlled inbox—delivering instant teachable moments and
            department-level analytics without collecting real credentials.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/login?role=admin"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 whitespace-nowrap"
            >
              <span>Admin Login</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/login?role=learner"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold bg-slate-900 text-slate-100 border border-slate-700 hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 whitespace-nowrap"
            >
              <span>Learner Login</span>
            </Link>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-800 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
            <span>Zero real emails sent</span>
            <span aria-hidden="true">·</span>
            <span>Zero credentials stored</span>
            <span aria-hidden="true">·</span>
            <span>8 realistic campus & HR templates</span>
          </div>
        </div>

        <div className="lg:col-span-6 flex">
          <div className="w-full rounded-2xl overflow-hidden border border-slate-800 bg-slate-900 flex items-center justify-center min-h-[300px]">
            {!imgError ? (
              <img
                src="/src/assets/images/hero_campus_security_1795094401111.jpg"
                alt="University cybersecurity awareness operations center with students and staff collaborating"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="p-10 text-center space-y-3 bg-gradient-to-br from-slate-900 to-slate-800 w-full h-full flex flex-col items-center justify-center">
                <ShieldCheck className="w-12 h-12 text-blue-400" aria-hidden="true" />
                <p className="text-sm font-medium text-slate-200">
                  Controlled Campus Phishing Simulation Environment
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Problem & Solution */}
      <section id="problem" className="border-t border-slate-800/80 bg-slate-900/50 py-14">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Why annual slide decks fail against modern social engineering
            </h2>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <h3 className="text-base font-semibold text-white">The Problem</h3>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Students and staff face convincing IT password resets, payroll changes, and shared
                document lures every week. Passive compliance videos are forgotten long before a
                real urgent email arrives.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <h3 className="text-base font-semibold text-white">The PhishGuard Solution</h3>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Targeted in-app simulations let learners practice spotting red flags safely. One
                click opens a supportive Teachable Moment and micro-quiz that locks in lasting
                recognition habits.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section id="capabilities" className="py-16 bg-slate-50 text-slate-900">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Built for safe security training across every department
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Everything security administrators need to run structured campaigns and measure
              progress without operational risk.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-5 rounded-xl bg-white border border-slate-200 p-7 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-5">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">01. Safe Simulations</h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  Deliver realistic phishing scenarios exclusively inside an isolated in-app
                  simulated inbox using fictional domains. No real SMTP mail leaves the platform and
                  no sensitive data is ever collected.
                </p>
              </div>
              <p className="mt-6 text-xs font-medium text-slate-500">
                8 curated campus & workplace templates · Easy, Medium & Hard tiers
              </p>
            </div>

            <div className="md:col-span-4 rounded-xl bg-white border border-slate-200 p-7 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-5">
                  <BookOpen className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">02. Instant Teachable Moments</h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  When a learner clicks a simulated link, PhishGuard immediately walks through the
                  missed red flags, explains the safe action, and reinforces judgment with a
                  focused micro-quiz.
                </p>
              </div>
              <p className="mt-6 text-xs font-medium text-slate-500">
                Supportive feedback · Zero shaming · Achievement badges
              </p>
            </div>

            <div className="md:col-span-3 rounded-xl bg-white border border-slate-200 p-7 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-5">
                  <BarChart3 className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">03. Actionable Analytics</h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  Track click rates, report rates, quiz accuracy, and department-wise security
                  scores in real time, with one-click CSV exports.
                </p>
              </div>
              <p className="mt-6 text-xs font-medium text-slate-500">
                Department comparisons · CSV reporting
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Overview */}
      <section id="workflow" className="py-16 bg-white text-slate-900 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            Closed-loop awareness workflow
          </h2>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: 'Step 01',
                title: 'Launch Campaign',
                desc: 'Admins pick a prebuilt template, target a department or group, and launch into the simulated inbox.',
              },
              {
                step: 'Step 02',
                title: 'Learner Inspects Email',
                desc: 'Students or employees review sender details and choose to report phishing, mark safe, or click.',
              },
              {
                step: 'Step 03',
                title: 'Teachable Moment',
                desc: 'Clicks trigger an instant breakdown of red flags and a 1-question micro-quiz to cement the lesson.',
              },
              {
                step: 'Step 04',
                title: 'Measure Resilience',
                desc: 'Dashboards update live with department scores, difficulty breakdowns, and learner badges.',
              },
            ].map((item) => (
              <div key={item.step} className="rounded-xl border border-slate-200 p-6 bg-slate-50">
                <div className="text-xs font-mono font-semibold text-blue-700">{item.step}</div>
                <h3 className="mt-2 text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Safety Footer */}
      <footer id="safety" className="mt-auto bg-slate-950 border-t border-slate-800 py-10 text-slate-400">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-base font-bold text-white">
              <Shield className="w-4 h-4 text-blue-400" aria-hidden="true" />
              <span>PhishGuard</span>
            </div>
            <p className="mt-2 text-xs text-slate-400 max-w-xl leading-relaxed">
              Educational Simulation Disclaimer: PhishGuard is a controlled educational phishing
              simulation platform. No real emails are sent, no external phishing websites are
              hosted, and no real passwords, OTPs, or financial credentials are ever collected or
              stored.
            </p>
          </div>
          <div className="flex items-center gap-6 text-sm shrink-0">
            <Link to="/login?role=admin" className="text-slate-300 hover:text-white whitespace-nowrap">
              Admin Login
            </Link>
            <Link to="/login?role=learner" className="text-slate-300 hover:text-white whitespace-nowrap">
              Learner Login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
