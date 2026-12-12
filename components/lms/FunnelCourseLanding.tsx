'use client';

import React, { useState } from 'react';
import {
  Activity,
  ArrowDown,
  BadgeCheck,
  BookOpen,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  CircuitBoard,
  Cloud,
  Cog,
  Cpu,
  GraduationCap,
  Headset,
  Home,
  Megaphone,
  MonitorSmartphone,
  PlayCircle,
  Presentation,
  Smartphone,
  Truck,
  Users,
  Verified,
  Wallet,
  Wifi,
  Wrench,
} from 'lucide-react';
import type { LmsFunnel } from '@/types/lms';
import { funnelApi } from '@/services/lms';

const scrollTo = (id: string) => {
  if (typeof document !== 'undefined') document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
};

/** Enroll form — exact Stitch design + functional lead submit. */
const CtaEnrollForm: React.FC<{ slug: string }> = ({ slug }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [track, setTrack] = useState('track1');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      await funnelApi.submitFunnelLead(slug, {
        first_name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        data: { track },
      });
      setDone(true);
    } catch {
      setError('Something went wrong. Please try again or call +91 755 492 8810.');
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-2xl bg-[#f0fdfa] p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-[#0d9488]" />
        <h4 className="mt-3 text-lg font-bold text-[#121c28]">Application Submitted!</h4>
        <p className="mt-1 text-sm text-[#3d4947]">
          Our admissions counselor will contact you on WhatsApp shortly to unlock your robotics trainer kit.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h3 className="text-lg font-bold text-[#121c28]">Reserve Your Seat</h3>
      <p className="mb-5 mt-1 text-sm text-[#3d4947]">Select your track and unlock your robotics trainer kit.</p>
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="rt-name" className="mb-1 block text-xs font-bold text-[#121c28]">Full Name</label>
          <input id="rt-name" type="text" value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Rahul Sharma"
            className="w-full rounded-lg border border-[#bcc9c6] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0d9488]" />
        </div>
        <div>
          <label htmlFor="rt-email" className="mb-1 block text-xs font-bold text-[#121c28]">Email Address</label>
          <input id="rt-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="rahul@example.com"
            className="w-full rounded-lg border border-[#bcc9c6] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0d9488]" />
        </div>
        <div>
          <label htmlFor="rt-phone" className="mb-1 block text-xs font-bold text-[#121c28]">WhatsApp Phone Number</label>
          <input id="rt-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="+91 98765 43210"
            className="w-full rounded-lg border border-[#bcc9c6] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0d9488]" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-bold text-[#121c28]">Program Track Selection</label>
          <div className="space-y-2">
            <label className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition-colors ${track === 'track1' ? 'border-[#0d9488] bg-[#f0fdfa]' : 'border-[#bcc9c6] bg-[#f2f3ff] hover:border-[#0d9488]'}`}>
              <div className="flex items-center gap-2.5">
                <input type="radio" name="rt-track" value="track1" checked={track === 'track1'} onChange={() => setTrack('track1')} className="text-[#0d9488] focus:ring-[#0d9488]" />
                <div>
                  <p className="text-sm font-bold text-[#121c28]">Track 1: Starter Foundation</p>
                  <p className="text-xs text-[#3d4947]">20-Hour Program</p>
                </div>
              </div>
              <span className="text-sm font-bold text-[#0d9488]">₹9,999</span>
            </label>
            <label className={`flex cursor-pointer items-center justify-between rounded-xl border-2 p-3 transition-colors ${track === 'track2' ? 'border-[#0d9488] bg-[#f0fdfa]' : 'border-[#0d9488] bg-[#f0fdfa]'}`}>
              <div className="flex items-center gap-2.5">
                <input type="radio" name="rt-track" value="track2" checked={track === 'track2'} onChange={() => setTrack('track2')} className="text-[#0d9488] focus:ring-[#0d9488]" />
                <div>
                  <p className="text-sm font-bold text-[#121c28]">Track 2: Professional Master</p>
                  <p className="text-xs font-medium text-[#0d9488]">Placement &amp; Refundable</p>
                </div>
              </div>
              <span className="text-sm font-bold text-[#0d9488]">₹34,999</span>
            </label>
          </div>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <button type="submit" disabled={submitting}
          className="mt-2 w-full rounded-xl bg-[#0d9488] py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-[#005049] active:scale-95 disabled:opacity-60">
          {submitting ? 'Submitting…' : 'Enroll Today'}
        </button>
        <p className="pt-1 text-center text-xs text-[#3d4947]">*Track 2 job assistance + refund terms provided in writing at enrollment.</p>
      </form>
    </div>
  );
};

/** Robotics Trainer course funnel — exact conversion of the Stitch design. */
const FunnelCourseLanding: React.FC<{ funnel: LmsFunnel }> = ({ funnel }) => {
  const config = (funnel.config ?? {}) as Record<string, any>;
  const courses = (config.courses ?? []) as Array<{
    id?: number; badge?: string; pill?: string; meta?: string; tagline?: string; title?: string;
    price_total?: string; total_note?: string; fee?: string; kit_cost?: string; booklet?: string;
    features?: string[]; cta?: { label?: string }; highlight?: boolean;
  }>;

  return (
    <div className="bg-[#f9fafb] text-[#121c28]">
      {/* ─── HERO ─── */}
      <section className="relative overflow-hidden border-b border-[#bcc9c6] bg-white pt-12 pb-20">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-[480px] w-[760px] -translate-x-1/2 rounded-full bg-[#9cf2e8]/20 blur-3xl" />
        <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 px-6 md:px-8 lg:grid-cols-12">
          {/* Left hero content */}
          <div className="space-y-6 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#ccfbf1] bg-[#f0fdfa] px-4 py-1.5 shadow-sm">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#0d9488]" />
              <span className="text-xs font-semibold tracking-wider text-[#0d9488]">JOBLUMIN × PARICHHAT TECHNOLOGIES</span>
            </span>
            <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-[#121c28] sm:text-5xl lg:text-6xl">
              Become a Robotics Trainer
            </h1>
            <p className="max-w-2xl text-lg text-[#3d4947]">
              Two career programs to master microcontrollers, run labs and plan syllabi — from 20 hours to 6 months.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button type="button" onClick={() => scrollTo('courses')} className="inline-flex items-center gap-2 rounded-xl bg-[#0d9488] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#005049] active:scale-95">
                Explore the 2 Courses <ArrowDown className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => scrollTo('curriculum')} className="inline-flex items-center gap-2 rounded-xl border-2 border-[#0d9488] px-6 py-3.5 text-sm font-semibold text-[#0d9488] transition-all hover:bg-[#f0fdfa] active:scale-95">
                <PlayCircle className="h-4 w-4" /> Watch the 90-min Webinar
              </button>
            </div>
            {/* Quick metrics ribbon */}
            <div className="grid max-w-lg grid-cols-3 gap-4 border-t border-[#bcc9c6] pt-6">
              <div><p className="text-xl font-bold text-[#0d9488]">50,000+</p><p className="text-xs text-[#3d4947]">Classroom Hours</p></div>
              <div><p className="text-xl font-bold text-[#0d9488]">100%</p><p className="text-xs text-[#3d4947]">Hands-On Kits</p></div>
              <div><p className="text-xl font-bold text-[#825100]">NEP 2020</p><p className="text-xs text-[#3d4947]">Aligned Curriculum</p></div>
            </div>
          </div>

          {/* Right hero visual card */}
          <div className="lg:col-span-5">
            <div className="relative flex flex-col gap-5 rounded-2xl border border-[#bcc9c6] bg-white p-6 shadow-lg">
              <div className="flex items-center justify-between border-b border-[#bcc9c6] pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-emerald-500" />
                  <span className="text-xs font-bold text-[#121c28]">Instructor Cohort Status</span>
                </div>
                <span className="text-xs font-semibold text-[#0d9488]">25 Seats / Batch</span>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-[#ccfbf1] bg-[#f0fdfa] p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#0d9488] shadow-sm"><Users className="h-4 w-4" /></div>
                    <div><p className="text-xs font-bold text-[#121c28]">50K+ Students Trained</p><p className="text-[11px] text-[#3d4947]">Across Parichhat partner labs</p></div>
                  </div>
                  <span className="rounded bg-[#9cf2e8]/40 px-2 py-0.5 text-[11px] font-bold text-[#0d9488]">Verified</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#bcc9c6] bg-[#f2f3ff] p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#825100] shadow-sm"><BookOpen className="h-4 w-4" /></div>
                    <div><p className="text-xs font-bold text-[#121c28]">NEP 2020 Coding Mandate</p><p className="text-[11px] text-[#3d4947]">Class 6–12 Robotics syllabus</p></div>
                  </div>
                  <span className="rounded bg-[#ffddb8] px-2 py-0.5 text-[11px] font-bold text-[#825100]">Govt Standard</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#ccfbf1] bg-[#f0fdfa] p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#0d9488] shadow-sm"><Wallet className="h-4 w-4" /></div>
                    <div><p className="text-xs font-bold text-[#121c28]">₹2.5 – 3.5 LPA Entry Package</p><p className="text-[11px] text-[#3d4947]">Fresh Robotics &amp; ATL trainers</p></div>
                  </div>
                  <span className="rounded bg-[#9cf2e8]/40 px-2 py-0.5 text-[11px] font-bold text-[#0d9488]">Placement</span>
                </div>
              </div>
              {/* Bullet checklist */}
              <div className="space-y-2.5 pt-2">
                <div className="flex items-center gap-2.5 text-sm text-[#121c28]"><CheckCircle2 className="h-4 w-4 text-[#0d9488]" /> Hardware kits shipped to your doorstep</div>
                <div className="flex items-center gap-2.5 text-sm text-[#121c28]"><CheckCircle2 className="h-4 w-4 text-[#0d9488]" /> Live mentorship &amp; lab simulations</div>
                <div className="flex items-center gap-2.5 text-sm text-[#121c28]"><CheckCircle2 className="h-4 w-4 text-[#0d9488]" /> Recognized certification</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── PROGRAM COMPARISON / COURSE CARDS ─── */}
      <section className="border-b border-[#bcc9c6] bg-[#f9fafb] py-16" id="courses">
        <div className="mx-auto w-full max-w-7xl px-6 md:px-8">
          <div className="mx-auto mb-12 max-w-3xl text-center">
            <span className="mb-3 inline-block rounded-full border border-[#ccfbf1] bg-[#f0fdfa] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#0d9488]">Program Comparison</span>
            <h2 className="text-3xl font-bold tracking-tight text-[#121c28] sm:text-4xl">Two Career Programs</h2>
            <p className="mt-2 text-[#3d4947]">Choose the accelerated foundation or the complete professional career track.</p>
          </div>
          <div className="mx-auto grid max-w-5xl grid-cols-1 items-stretch gap-8 md:grid-cols-2">
            {courses.map((course) => (
              <article key={course.id ?? course.badge} className={`relative flex flex-col justify-between rounded-2xl bg-white p-8 shadow-sm transition-shadow hover:shadow-md ${course.highlight ? 'border-2 border-[#0d9488] shadow-xl' : 'border border-[#bcc9c6]'}`}>
                {course.highlight && (
                  <span className="absolute -top-3.5 right-8 flex items-center gap-1.5 rounded-full border border-[#fde68a] bg-[#fef3c7] px-3 py-1 text-xs font-bold text-[#d97706] shadow-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#d97706]" /> ★ MOST POPULAR &amp; REFUNDABLE
                  </span>
                )}
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${course.highlight ? 'border border-[#ccfbf1] bg-[#f0fdfa] font-bold text-[#0d9488]' : 'border border-[#bcc9c6] bg-[#f2f3ff] text-[#3d4947]'}`}>
                      {course.pill ?? course.badge}
                    </span>
                    <span className={`text-xs ${course.highlight ? 'font-semibold text-[#0d9488]' : 'text-[#3d4947]'}`}>{course.meta}</span>
                  </div>
                  <h3 className="text-xl font-bold text-[#121c28]">{course.title}</h3>
                  <p className="mt-1 text-sm text-[#3d4947]">{course.tagline ?? course.duration}</p>
                  <div className="mt-6 flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold text-[#121c28]">{course.price_total}</span>
                    <span className="text-xs text-[#3d4947]">{course.total_note ?? 'total all-inclusive'}</span>
                  </div>
                  <div className={`mt-4 space-y-1 rounded-xl border p-3.5 text-sm ${course.highlight ? 'border-[#ccfbf1] bg-[#f0fdfa]' : 'border-[#bcc9c6] bg-[#f2f3ff]'}`}>
                    <div className="flex justify-between text-xs"><span>Course fee</span><span className={`font-semibold ${course.highlight ? 'text-[#0d9488]' : ''}`}>{course.fee}</span></div>
                    <div className="flex justify-between text-xs"><span>Hardware Kit</span><span className="font-semibold">{course.kit_cost}</span></div>
                    <div className={`flex justify-between pt-1 text-xs font-medium text-[#0d9488] ${course.highlight ? 'border-t border-[#ccfbf1]' : 'border-t border-[#bcc9c6]/60'}`}>
                      <span>Physical Booklet (Worth ₹499)</span><span className="font-bold">{course.booklet}</span>
                    </div>
                  </div>
                  <div className="mt-6 space-y-3">
                    {(course.features ?? []).map((feature) => (
                      <div key={feature} className="flex items-start gap-2.5">
                        {course.highlight && /refund/i.test(feature) ? (
                          <Verified className="mt-0.5 h-4 w-4 shrink-0 text-[#0d9488]" />
                        ) : (
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0d9488]" />
                        )}
                        <span className={`text-sm text-[#121c28] ${course.highlight && /refund/i.test(feature) ? 'font-semibold text-[#0d9488]' : ''}`}>{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className={`mt-8 border-t pt-6 ${course.highlight ? 'border-[#ccfbf1]' : 'border-[#bcc9c6]'}`}>
                  <button type="button" onClick={() => scrollTo('enroll')} className={`inline-flex w-full items-center justify-center rounded-xl py-3 text-sm font-bold transition-all active:scale-95 ${course.highlight ? 'bg-[#0d9488] text-white shadow-md hover:bg-[#005049]' : 'border-2 border-[#0d9488] text-[#0d9488] hover:bg-[#f0fdfa]'}`}>
                    {course.cta?.label ?? 'Enroll Now'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CURRICULUM TIMELINE ─── */}
      <section className="border-b border-[#bcc9c6] bg-white py-16" id="curriculum">
        <div className="mx-auto w-full max-w-7xl px-6 md:px-8">
          <div className="mx-auto mb-16 max-w-3xl text-center">
            <span className="mb-3 inline-block rounded-full border border-[#ccfbf1] bg-[#f0fdfa] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#0d9488]">Syllabus Architecture</span>
            <h2 className="text-3xl font-bold tracking-tight text-[#121c28] sm:text-4xl">What You&apos;ll Learn — The 10-Week Core Syllabus</h2>
            <p className="mt-2 text-[#3d4947]">A battle-tested progression from bare electronics to full classroom mastery.</p>
          </div>
          <div className="relative mx-auto max-w-4xl">
            <div className="absolute bottom-8 left-6 top-8 hidden w-0.5 bg-[#bcc9c6] sm:block" />
            <div className="space-y-6">
              {[
                { n: '01', tag: 'Week 1–2 · Foundation', title: 'Electronics & Arduino Fundamentals', desc: "Breadboards, Ohm's law, digital and analog I/O, circuit pull-ups, PWM motor regulation, and breadboard prototyping rigor." },
                { n: '02', tag: 'Week 3–4 · Sensor Interfacing', title: 'Sensors & Actuators Mastery', desc: 'Ultrasonic HC-SR04, IR obstacle avoidance, LDR photodiodes, DHT11 temp/humidity sensors, SG90 micro-servos, and DC geared motors.' },
                { n: '03', tag: 'Week 5–6 · Connectivity', title: 'ESP8266 / ESP32 + IoT Cloud', desc: 'Wi-Fi station and access point protocols, HTTP/MQTT transmission, Blynk mobile interface design, and cloud telemetry streaming dashboards.' },
                { n: '04', tag: 'Week 7 · Kinematics & Power', title: 'Robotics Projects & Motor Control', desc: 'Dual H-Bridge L298N driver integration, 2WD differential drive kinematics, Li-Ion power buck converters, and chassis stability.' },
                { n: '05', tag: 'Week 8 · EdTech Tools', title: 'Simulation + Block Coding', desc: 'Tinkercad Circuits, Wokwi virtual prototyping, Scratch visual blocks transition pedagogy into structured Arduino C++ code.' },
                { n: '06', tag: 'Week 9 · Diagnostic Rigor', title: 'Advanced Projects & Live Troubleshooting', desc: 'Oscilloscope basics, logic analyzers, common short circuit triage, hardware noise filtering, and rapid classroom bench fix routines.' },
                { n: '07', tag: 'Week 10 · Master Pedagogy', title: 'Trainer Skills & Career Prep', desc: 'Lesson planning, school lab inventory governance, NEP 2020 experiential mandates, and a mandatory 15-minute live mock classroom teaching audit.' },
              ].map((w) => (
                <div key={w.n} className={`relative flex items-start gap-5 rounded-2xl border p-5 shadow-sm ${w.n === '07' ? 'border-[#ccfbf1] bg-[#f0fdfa]' : 'border-[#bcc9c6] bg-white transition-colors hover:border-[#ccfbf1]'}`}>
                  <div className={`z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border text-lg font-bold ${w.n === '07' ? 'border-transparent bg-[#0d9488] text-white' : 'border-[#ccfbf1] bg-[#f0fdfa] text-[#0d9488]'}`}>{w.n}</div>
                  <div>
                    <span className="text-xs font-bold uppercase text-[#0d9488]">{w.tag}</span>
                    <h3 className="mt-0.5 font-bold text-[#121c28]">{w.title}</h3>
                    <p className="mt-1 text-sm text-[#3d4947]">{w.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── CAPSTONES PORTFOLIO ─── */}
      <section className="border-b border-[#bcc9c6] bg-[#f9fafb] py-16">
        <div className="mx-auto w-full max-w-7xl px-6 md:px-8">
          <div className="mx-auto mb-14 max-w-3xl text-center">
            <span className="mb-3 inline-block rounded-full border border-[#ccfbf1] bg-[#f0fdfa] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#0d9488]">Provable Credentials</span>
            <h2 className="text-3xl font-bold tracking-tight text-[#121c28] sm:text-4xl">Build Your Portfolio</h2>
            <p className="mt-2 text-[#3d4947]">Employers and schools hire on tangible proof. Walk away with 4 working hardware systems.</p>
          </div>
          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2">
            {[
              { n: '01', tag: 'Robotics Rover', title: 'Obstacle-Avoider Robot', desc: 'Autonomous rover using ultrasonic radar sweeping on micro-servo, infrared edge cliff detection, dual H-bridge motor drivers, and fail-safe obstacle evasion algorithms.', meta: 'Arduino UNO · HC-SR04 · L298N Driver' },
              { n: '02', tag: 'IoT Telemetry', title: 'IoT Weather Station', desc: 'Real-time environmental telemetric node with ESP32, DHT11 temperature/humidity sensor, 0.96" I2C OLED display, and continuous JSON cloud telemetry streaming.', meta: 'ESP32 Wi-Fi · DHT11 · OLED Display' },
              { n: '03', tag: 'Automation', title: 'Smart Home Automation', desc: 'Multi-appliance AC controller leveraging ESP8266 NodeMCU, 4-channel optocoupled relay board, low-latency mobile Wi-Fi app, and manual override tactile switches.', meta: 'ESP8266 · 4-Ch Relay · Blynk IoT' },
              { n: '04', tag: 'Core Assessment', title: 'Line-Following Car & Live Demo', desc: 'High-precision IR phototransistor array with calibrated PID tracking algorithm + a mandatory live 15-minute simulated classroom teaching demonstration to qualify.', meta: '5-Array IR Sensor · PID Algorithm · Demo Audit' },
            ].map((c) => (
              <div key={c.n} className="flex flex-col justify-between rounded-2xl border border-[#bcc9c6] bg-white p-7 shadow-sm transition-all hover:border-[#ccfbf1] hover:shadow-md">
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#ccfbf1] bg-[#f0fdfa] text-lg font-bold text-[#0d9488]">{c.n}</span>
                    <span className="rounded-full bg-[#f2f3ff] px-3 py-1 text-xs font-semibold text-[#3d4947]">{c.tag}</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#121c28]">{c.title}</h3>
                  <p className="mt-2 text-sm text-[#3d4947]">{c.desc}</p>
                </div>
                <div className="mt-6 flex items-center gap-2 border-t border-[#bcc9c6] pt-4 text-xs font-semibold text-[#0d9488]">
                  <Cpu className="h-4 w-4" /> {c.meta}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── HARDWARE KIT + CERTIFICATION ─── */}
      <section className="border-b border-[#bcc9c6] bg-white py-16" id="kit">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 px-6 md:px-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <span className="inline-block rounded-full border border-[#ccfbf1] bg-[#f0fdfa] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#0d9488]">Physical Deliverable</span>
            <h2 className="text-3xl font-bold tracking-tight text-[#121c28] sm:text-4xl">Hands-On Hardware Kit Shipped To You</h2>
            <p className="text-[#3d4947]">No virtual toys or screen-only simulations. Real industrial microcontrollers, sensors, tools, and chassis components shipped straight to your postal address.</p>
            <div className="grid grid-cols-1 gap-3.5 pt-2 sm:grid-cols-2">
              {[
                { icon: CircuitBoard, label: 'Arduino UNO R3 + Arduino Nano' },
                { icon: Wifi, label: 'ESP8266 & ESP32 Dual Core (Track 2)' },
                { icon: Activity, label: 'Sensor Suite: Ultrasonic, IR, DHT11, LDR' },
                { icon: Cog, label: 'Actuator Suite: SG90 Servos, Gear Motors' },
                { icon: Wrench, label: 'Soldering Station, Multi-meter & Wires' },
                { icon: Smartphone, label: 'Robotic 2WD Smart Car Chassis & Wheels' },
              ].map((k) => (
                <div key={k.label} className="flex items-center gap-3 rounded-xl border border-[#bcc9c6] bg-[#f9fafb] p-3.5">
                  <k.icon className="h-5 w-5 text-[#0d9488]" />
                  <span className="text-sm font-semibold text-[#121c28]">{k.label}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-[#ccfbf1] bg-[#f0fdfa] p-4">
              <Truck className="h-6 w-6 text-[#0d9488]" />
              <span className="text-sm font-medium text-[#121c28]">Free express courier shipping across India with tracking and transit insurance.</span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-2xl border-2 border-[#0d9488]/40 bg-white p-7 shadow-xl">
              <div className="pointer-events-none absolute -bottom-12 -right-12 opacity-5"><Verified className="h-52 w-52 text-[#0d9488]" /></div>
              <div className="flex items-center justify-between border-b border-[#bcc9c6] pb-5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-[#0d9488]">Official Credential</span>
                  <h3 className="mt-0.5 font-bold text-[#121c28]">Robotics Master Trainer</h3>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#0d9488] bg-[#f0fdfa] text-[#0d9488]"><Verified className="h-6 w-6" /></div>
              </div>
              <div className="space-y-3 py-4">
                <p className="text-xs text-[#3d4947]">ISSUED BY: JOBLUMIN × PARICHHAT TECHNOLOGIES BHOPAL</p>
                <div className="space-y-2.5 pt-2">
                  {[
                    ['100% Practical Evaluation:', 'No rote theory exams'],
                    ['Project-Based Assessment:', 'Verified working prototypes'],
                    ['Live Teaching Demo:', 'Pedagogy and syllabus thesis evaluated'],
                    ['Permanent Validity:', 'Hardware and portfolio yours to keep forever'],
                  ].map(([strong, rest]) => (
                    <div key={strong} className="flex items-start gap-2.5 text-sm text-[#121c28]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0d9488]" />
                      <span><strong>{strong}</strong> {rest}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[#bcc9c6] pt-4">
                <span className="text-xs text-[#3d4947]">SERIAL: JL-PRC-2024-RMT</span>
                <span className="rounded border border-[#ccfbf1] bg-[#f0fdfa] px-2 py-0.5 text-xs font-bold text-[#0d9488]">QR Verifiable</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── CAREER OUTCOMES ─── */}
      <section className="border-b border-[#bcc9c6] bg-[#f9fafb] py-16" id="outcomes">
        <div className="mx-auto w-full max-w-7xl px-6 md:px-8">
          <div className="mx-auto mb-14 max-w-3xl text-center">
            <span className="mb-3 inline-block rounded-full border border-[#ccfbf1] bg-[#f0fdfa] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#0d9488]">Industry Demand</span>
            <h2 className="text-3xl font-bold tracking-tight text-[#121c28] sm:text-4xl">Where Our Trainers Work</h2>
            <p className="mt-2 text-[#3d4947]">From top CBSE/ICSE international schools to STEM innovation hubs.</p>
          </div>
          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: GraduationCap, title: 'Robotics Trainer', desc: 'K-12 Atal Tinkering Labs (ATL) and formal school robotics laboratories.' },
              { icon: BookOpen, title: 'STEM Curriculum Instructor', desc: 'Private EdTech academies, robotics institutes, and coding training centers.' },
              { icon: Building2, title: 'College Lab Instructor', desc: 'Polytechnic institutes, vocational colleges, and undergraduate engineering labs.' },
              { icon: MonitorSmartphone, title: 'IoT Trainer', desc: 'Vocational upskilling institutes and corporate hardware training programs.' },
              { icon: Cog, title: 'Embedded Systems Assistant', desc: 'Rapid prototyping labs, maker spaces, and early-stage IoT hardware startups.' },
              { icon: Megaphone, title: 'Freelance Workshop Trainer', desc: 'High-margin weekend school bootcamps, summer robotics workshops, and competitions.' },
            ].map((o) => (
              <div key={o.title} className="rounded-2xl border border-[#bcc9c6] bg-white p-6 shadow-sm transition-all hover:border-[#ccfbf1] hover:shadow-md">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-[#ccfbf1] bg-[#f0fdfa] text-[#0d9488]"><o.icon className="h-5 w-5" /></div>
                <h3 className="font-bold text-[#121c28]">{o.title}</h3>
                <p className="mt-1 text-sm text-[#3d4947]">{o.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FAQ ─── */}
      <section className="border-b border-[#bcc9c6] bg-white py-16" id="faq">
        <div className="mx-auto w-full max-w-4xl px-6 md:px-8">
          <div className="mb-12 text-center">
            <span className="mb-3 inline-block rounded-full border border-[#ccfbf1] bg-[#f0fdfa] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#0d9488]">Clarifications</span>
            <h2 className="text-3xl font-bold tracking-tight text-[#121c28] sm:text-4xl">Frequently Asked Questions</h2>
          </div>
          <div className="space-y-4">
            {[
              ['Do I need prior coding or engineering knowledge?', 'No. We begin with intuitive visual block coding in Tinkercad and scratch concepts before transitioning into structured C++ for Arduino and IoT protocols.'],
              ['How does the 100% Course Fee Refund policy work for Track 2?', 'When you enroll in Track 2 (Professional Master Trainer) and complete the required 4 capstones, live mock demonstrations, and accept placement through our school network, your entire ₹19,999 course tuition is refunded back to your account.'],
              ['When does the physical hardware kit arrive?', 'Hardware kits are dispatched via express courier within 48 hours of enrollment confirmation and typically reach your address within 3 to 5 business days anywhere in India.'],
            ].map(([q, a]) => (
              <div key={q} className="rounded-xl border border-[#bcc9c6] bg-[#f9fafb] p-5">
                <h4 className="font-bold text-[#121c28]">{q}</h4>
                <p className="mt-1.5 text-sm text-[#3d4947]">{a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FINAL CTA + LEAD FORM ─── */}
      <section className="bg-gradient-to-br from-[#0d9488] to-[#005049] py-16" id="enroll">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 px-6 md:px-8 lg:grid-cols-12">
          <div className="space-y-6 text-white lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1 text-xs">
              <span className="h-2 w-2 rounded-full bg-emerald-300" /> Admissions Open for Next Month&apos;s Cohort
            </span>
            <h2 className="text-4xl font-extrabold leading-[1.15] tracking-tight sm:text-5xl">Ready to Become a Robotics Trainer?</h2>
            <p className="max-w-xl text-lg text-white/90">Schools across India are actively recruiting certified robotics instructors under the NEP 2020 experiential education mandate. Secure your seat today.</p>
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3"><Calendar className="h-5 w-5 text-[#9cf2e8]" /><span><strong>Next Cohort Start:</strong> 1st of Upcoming Month</span></div>
              <div className="flex items-center gap-3"><Users className="h-5 w-5 text-[#9cf2e8]" /><span><strong>Strict Cohort Size:</strong> Capped at 25 trainees per batch for 1:1 attention</span></div>
              <div className="flex items-center gap-3"><Headset className="h-5 w-5 text-[#9cf2e8]" /><span><strong>Trainer Admissions Helpline:</strong> +91 755 492 8810 / info@joblumin.in</span></div>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#bcc9c6] bg-white p-7 text-[#121c28] shadow-2xl">
              <CtaEnrollForm slug={funnel.slug} />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default FunnelCourseLanding;