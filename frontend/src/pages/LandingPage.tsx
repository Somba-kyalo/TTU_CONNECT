import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Code2,
  GraduationCap,
  Mail,
  Users,
  X,
  Youtube,
  Instagram,
} from "lucide-react";
import { BrandLogo } from "../components/BrandLogo";
import { useAuth } from "../context/AuthContext";

export function LandingPage() {
  const { user } = useAuth();

  const features = [
    {
      icon: GraduationCap,
      title: "Academic Discussions",
      description: "Ask questions and share knowledge.",
      accent: "bg-emerald-700",
    },
    {
      icon: Code2,
      title: "Coding & Technical Help",
      description: "Get help with programming and tech issues.",
      accent: "bg-blue-700",
    },
    {
      icon: Users,
      title: "Student Communities",
      description: "Join groups and collaborate with peers.",
      accent: "bg-emerald-800",
    },
    {
      icon: Mail,
      title: "Direct Messaging",
      description: "Chat privately with students and lecturers.",
      accent: "bg-sky-500",
    },
    {
      icon: BookOpen,
      title: "Learning Resources",
      description: "Access notes and useful materials.",
      accent: "bg-emerald-700",
    },
    {
      icon: Bell,
      title: "University Updates",
      description: "Stay informed of announcements.",
      accent: "bg-red-600",
    },
  ];

  return (
    <div className="min-h-screen overflow-hidden bg-white text-ttu-ink">
      <header className="relative z-20 border-b border-white/70 bg-white/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" aria-label="TTU Connect home">
            <BrandLogo size="md" />
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-semibold text-ttu-ink lg:flex" aria-label="Main navigation">
            <a className="border-b-2 border-ttu-green py-1" href="#home">Home</a>
            <a className="transition hover:text-ttu-green" href="#about">About</a>
            <a className="transition hover:text-ttu-green" href="#features">Features</a>
            <a className="transition hover:text-ttu-green" href="#about">Community</a>
            <a className="transition hover:text-ttu-green" href="#contact">Contact</a>
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-full border border-ttu-green px-4 py-2 text-sm font-bold text-ttu-greenDark transition hover:bg-ttu-greenSoft"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden rounded-full border border-ttu-blue/50 px-4 py-2 text-sm font-bold text-ttu-ink transition hover:bg-ttu-blueSoft sm:inline-flex"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-ttu-green px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-ttu-greenDark"
                >
                  Get Started <ArrowRight className="ml-1 inline h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="home">
        <section className="relative isolate min-h-[470px] overflow-hidden">
          <img
            src="/landing-campus.jpg"
            alt="Taita Taveta University campus"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#062f2d]/95 via-[#06413a]/80 to-[#063d50]/20" />
          <div className="relative mx-auto flex min-h-[470px] max-w-7xl items-center px-4 py-14 sm:px-6 lg:px-8">
            <div className="max-w-xl text-white">
              <div className="mb-5 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">
                <span className="h-px w-8 bg-emerald-300" />
                The Digital Home of TTU
              </div>
              <h1 className="text-4xl font-black leading-[1.02] tracking-tight sm:text-5xl lg:text-[58px]">
                One University.<br />
                One Community.<br />
                <span className="text-emerald-400">Endless Possibilities.</span>
              </h1>
              <p className="mt-5 max-w-lg text-base font-medium leading-7 text-white/90">
                Connect with students, lecturers and the entire Taita Taveta University community in one powerful digital platform.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/explore" className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-ttu-ink shadow-lg transition hover:-translate-y-0.5">
                  <Users className="h-4 w-4 text-ttu-green" />
                  Explore Community
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/register" className="inline-flex items-center gap-2 rounded-full border-2 border-white/80 px-5 py-3 text-sm font-bold text-white transition hover:bg-white hover:text-ttu-ink">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section id="about" className="grid min-h-[300px] lg:grid-cols-2">
          <div className="flex items-center bg-[#f7f8f8] px-6 py-12 sm:px-12 lg:justify-end lg:px-16">
            <div className="max-w-md lg:mr-12">
              <div className="mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
                <span className="h-px w-10 bg-emerald-700" />
                Our Community
              </div>
              <h2 className="text-3xl font-black leading-tight tracking-tight text-[#242c4b] sm:text-4xl">
                Where Ideas<br />Meet <span className="text-emerald-700">Opportunity.</span>
              </h2>
              <p className="mt-5 max-w-sm text-sm font-medium leading-6 text-ttu-muted">
                Study, collaborate, ask questions, and grow together with fellow TTU learners and lecturers.
              </p>
              <Link to="/register" className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-800">
                Join the Community
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
          <div className="relative min-h-[300px] overflow-hidden">
            <img src="/landing-community.jpg" alt="TTU students collaborating" className="absolute inset-0 h-full w-full object-cover" />
          </div>
        </section>

        <section id="features" className="bg-[#eef1f4] px-4 py-12 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="mb-7 text-center">
              <div className="mb-2 flex items-center justify-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-emerald-800">
                <span className="h-px w-10 bg-emerald-800" />
                Platform Features
                <span className="h-px w-10 bg-emerald-800" />
              </div>
              <h2 className="text-2xl font-black tracking-tight text-[#242c4b] sm:text-3xl">
                Everything Your University <span className="text-emerald-700">Community Needs.</span>
              </h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <div key={feature.title} className="flex items-center gap-4 rounded-xl bg-white p-4 shadow-[0_4px_18px_rgba(28,44,36,0.07)] transition hover:-translate-y-1">
                  <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${feature.accent} text-white`}>
                    <feature.icon className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-black text-ttu-ink">{feature.title}</h3>
                    <p className="mt-1 text-xs leading-5 text-ttu-muted">{feature.description}</p>
                  </div>
                  <ArrowRight className="h-5 w-5 shrink-0 text-ttu-ink" />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="grid min-h-[300px] lg:grid-cols-2">
          <div className="flex items-center bg-white px-6 py-12 sm:px-12 lg:justify-end lg:px-16">
            <div className="max-w-md lg:mr-12">
              <div className="mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-emerald-800">
                <span className="h-px w-10 bg-emerald-800" />
                Our University
              </div>
              <h2 className="text-3xl font-black leading-tight tracking-tight text-[#242c4b] sm:text-4xl">
                Rooted in TTU.<br />Connected to the <span className="text-emerald-700">Future.</span>
              </h2>
              <p className="mt-5 max-w-md text-sm font-medium leading-6 text-ttu-muted">
                TTU Connect is inspired by the spirit of Taita Taveta University — bringing the university community closer through technology, collaboration and shared knowledge.
              </p>
              <a href="#about" className="mt-6 inline-flex items-center gap-2 rounded-full border border-emerald-700 px-5 py-3 text-sm font-bold text-emerald-800 transition hover:bg-emerald-700 hover:text-white">
                Discover TTU
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
          <div className="relative min-h-[300px] overflow-hidden">
            <img src="/landing-university.jpg" alt="Taita Taveta University" className="absolute inset-0 h-full w-full object-cover" />
          </div>
        </section>

        <section className="bg-emerald-800 px-4 py-7 text-white sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-black sm:text-3xl">
                Your University. <span className="text-emerald-300">Your People. Your Future.</span>
              </h2>
              <p className="mt-1 text-xs font-medium text-white/75 sm:text-sm">
                Be part of a vibrant community where ideas are shared, questions are answered and opportunities begin.
              </p>
            </div>
            <Link to="/register" className="shrink-0 rounded-full bg-white px-6 py-3 text-sm font-black text-emerald-800 transition hover:bg-emerald-50">
              Join TTU Connect
            </Link>
          </div>
        </section>
      </main>

      <footer id="contact" className="bg-[#0b1334] text-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-8 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr] lg:px-8">
          <div>
            <BrandLogo size="md" showSubtitle light />
            <p className="mt-3 text-xs text-white/65">Connecting Minds, Inspiring Innovation.</p>
          </div>
          <div>
            <h3 className="text-sm font-black">Quick Links</h3>
            <div className="mt-3 grid gap-2 text-xs text-white/70">
              <a href="#home" className="hover:text-white">Home</a>
              <a href="#about" className="hover:text-white">About</a>
              <a href="#features" className="hover:text-white">Features</a>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-black">Community</h3>
            <div className="mt-3 grid gap-2 text-xs text-white/70">
              <Link to="/explore" className="hover:text-white">Join Groups</Link>
              <Link to="/qa" className="hover:text-white">Discussions</Link>
              <Link to="/explore" className="hover:text-white">Resources</Link>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-black">Contact</h3>
            <p className="mt-3 text-xs leading-5 text-white/70">Taita Taveta University<br />TTU Connect</p>
            <div className="mt-4 flex gap-2">
              {[X, Youtube, Instagram].map((Icon, index) => (
                <span key={index} className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-white/75">
                  <Icon className="h-4 w-4" />
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 py-3 text-center text-[11px] text-white/55">
          © 2026 TTU Connect. All rights reserved. | Taita Taveta University
        </div>
      </footer>
    </div>
  );
}
