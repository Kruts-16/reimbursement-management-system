import {
  ArrowRight,
  ScanLine,
  ShieldCheck,
  Users,
  ReceiptText,
  Wallet,
  CheckCircle2,
  Clock3,
  Building2,
  UserRound,
  Layers3,
  Sparkles,
  ChevronDown,
} from "lucide-react";

const goTo = (path: string) => {
  window.location.href = path;
};

function LandingPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f7f2] text-[#172d36]">
      {/* NAVBAR */}
      {/* NAVBAR */}
<nav className="relative z-20 mx-auto flex max-w-[1440px] items-center justify-between px-6 py-6 lg:px-14">
  <a href="/" className="text-3xl font-bold tracking-tight">
    claimora<span className="text-[#159b86]">.</span>
  </a>

  <div className="hidden items-center gap-9 text-sm font-medium text-slate-600 md:flex">
    <a href="#features" className="transition hover:text-[#159b86]">Features</a>
    <a href="#workflow" className="transition hover:text-[#159b86]">How it works</a>
    <a href="#roles" className="transition hover:text-[#159b86]">Who it's for</a>
  </div>

  <div className="flex items-center gap-3">
    <button
      onClick={() => goTo("/login")}
      className="rounded-full px-4 py-3 text-sm font-semibold transition hover:bg-white"
    >
      Log in
    </button>

    {/* SIGN UP DROPDOWN */}
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-[#d6dfda] bg-white px-5 py-3 text-sm font-semibold transition hover:border-[#159b86] hover:text-[#159b86]">
        Sign up
        <ChevronDown
          size={16}
          className="transition-transform group-open:rotate-180"
        />
      </summary>

      <div className="absolute right-0 top-full z-50 mt-3 w-64 overflow-hidden rounded-2xl border border-[#e5eae4] bg-white p-2 shadow-xl">
        <button
          onClick={() => goTo("/register")}
          className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-[#eaf5ef]"
        >
          <Building2 size={20} className="text-[#159b86]" />
          <div>
            <p className="text-sm font-semibold text-[#172d36]">Admin</p>
            <p className="text-xs text-slate-500">Create a company account</p>
          </div>
        </button>

        <button
          onClick={() => goTo("/employee-signup")}
          className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-[#eaf5ef]"
        >
          <UserRound size={20} className="text-[#159b86]" />
          <div>
            <p className="text-sm font-semibold text-[#172d36]">Employee</p>
            <p className="text-xs text-slate-500">Request access or sign up</p>
          </div>
        </button>

        <button
          onClick={() => goTo("/manager-signup")}
          className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-[#eaf5ef]"
        >
          <Users size={20} className="text-[#159b86]" />
          <div>
            <p className="text-sm font-semibold text-[#172d36]">Manager</p>
            <p className="text-xs text-slate-500">Register as a manager</p>
          </div>
        </button>
      </div>
    </details>

    <button
      onClick={() => goTo("/register")}
      className="rounded-full bg-[#173b43] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#173b43]/10 transition hover:-translate-y-0.5 hover:bg-[#159b86]"
    >
      Get started <ArrowRight className="ml-2 inline" size={16}/>
    </button>
  </div>
</nav>

      {/* HERO */}
      <section className="relative mx-auto grid max-w-[1440px] items-center gap-12 px-6 pb-24 pt-12 lg:grid-cols-[1.02fr_0.98fr] lg:px-14 lg:pb-32 lg:pt-20">
        <div className="pointer-events-none absolute -left-40 top-10 h-96 w-96 rounded-full bg-[#cce9dc]/40 blur-3xl"/>
        <div className="relative z-10">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-[#dce8df] bg-white/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#168a78]">
            <Sparkles size={14}/> A clearer way to manage expenses
          </div>

          <h1 className="max-w-3xl text-5xl font-semibold leading-[1.08] tracking-[-0.055em] sm:text-6xl lg:text-[76px]">
            Expense management,
            <span className="mt-2 block font-serif font-normal italic text-[#159b86]">
              reimagined.
            </span>
          </h1>

          <p className="mt-8 max-w-xl text-lg leading-8 text-[#657579]">
            From the first receipt to the final approval, bring every expense
            into one thoughtful, transparent workspace.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <button
              onClick={() => goTo("/register")}
              className="rounded-full bg-[#173b43] px-8 py-4 text-sm font-semibold text-white shadow-xl shadow-[#173b43]/15 transition hover:-translate-y-1 hover:bg-[#159b86]"
            >
              Create your workspace <ArrowRight className="ml-3 inline" size={17}/>
            </button>
            <button
              onClick={() => goTo("/login")}
              className="rounded-full border border-[#d6dfda] bg-white px-8 py-4 text-sm font-semibold transition hover:border-[#159b86] hover:text-[#159b86]"
            >
              Sign in
            </button>
          </div>

          <div className="mt-14 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-[#e2e8e2] pt-7 text-sm text-[#647477]">
            <span className="flex items-center gap-2"><CheckCircle2 size={17} className="text-[#159b86}"/> Structured approvals</span>
            <span className="flex items-center gap-2"><CheckCircle2 size={17} className="text-[#159b86}"/> Receipt scanning</span>
            <span className="flex items-center gap-2"><CheckCircle2 size={17} className="text-[#159b86}"/> Spending insights</span>
          </div>
        </div>

        {/* VISUAL DASHBOARD PREVIEW */}
        <div className="relative z-10 mx-auto w-full max-w-[650px]">
          <div className="absolute -right-8 -top-8 h-52 w-52 rounded-full bg-[#b8e2d2]/50 blur-3xl"/>
          <div className="relative rounded-[30px] border border-white bg-white p-3 shadow-[0_35px_100px_rgba(25,62,58,0.14)] sm:p-5">
            <div className="flex items-center justify-between border-b border-slate-100 px-2 pb-5">
              <div>
                <p className="text-xs font-medium text-slate-400">CLAIMORA WORKSPACE</p>
                <p className="mt-1 text-lg font-semibold">Expense overview</p>
              </div>
              <div className="rounded-full bg-[#e7f5ee] px-3 py-2 text-xs font-semibold text-[#168a78]">
                Live workspace
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 py-5">
              <div className="rounded-2xl bg-[#f4f7f4] p-4">
                <Wallet className="mb-4 text-[#159b86]" size={22}/>
                <p className="text-xs text-slate-500">Expense tracking</p>
                <p className="mt-1 text-xl font-semibold">Organised</p>
              </div>
              <div className="rounded-2xl bg-[#f4f7f4] p-4">
                <Clock3 className="mb-4 text-[#159b86]" size={22}/>
                <p className="text-xs text-slate-500">Approval flow</p>
                <p className="mt-1 text-xl font-semibold">Structured</p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 p-4">
              <div className="mb-5 flex items-center justify-between">
                <p className="font-semibold">Recent expense activity</p>
                <ReceiptText className="text-[#159b86]" size={20}/>
              </div>
              {[
                ["Business travel", "Travel", "Pending"],
                ["Client meeting", "Meals", "Approved"],
                ["Office supplies", "Operations", "In review"],
              ].map((item, index) => (
                <div key={item[0]} className="flex items-center justify-between border-t border-slate-100 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf5ef] text-[#159b86]">
                      <ReceiptText size={18}/>
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{item[0]}</p>
                      <p className="text-xs text-slate-400">{item[1]}</p>
                    </div>
                  </div>
                  <span className={`rounded-full px-3 py-1.5 text-[10px] font-semibold ${
                    index === 1
                      ? "bg-[#e5f5eb] text-[#218653]"
                      : "bg-[#fff4df] text-[#a87520]"
                  }`}>{item[2]}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[#173b43] p-4 text-white">
              <div className="rounded-xl bg-white/10 p-3"><ShieldCheck size={23}/></div>
              <div>
                <p className="text-sm font-semibold">A more transparent process</p>
                <p className="mt-1 text-xs text-white/65">Every request. Every review. One place.</p>
              </div>
            </div>
          </div>

          <div className="absolute -bottom-7 -left-8 hidden items-center gap-3 rounded-2xl border border-white bg-white p-4 shadow-xl sm:flex">
            <div className="rounded-xl bg-[#e6f5ed] p-3 text-[#159b86]"><ScanLine size={21}/></div>
            <div>
              <p className="text-sm font-semibold">Receipt OCR</p>
              <p className="text-xs text-slate-400">Less manual entry</p>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURE STRIP */}
      <section id="features" className="border-y border-[#e6e9e2] bg-white/75 py-24">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-14">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#159b86]">A smarter expense experience</p>
            <h2 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">
              Everything connected.
              <span className="font-serif font-normal italic text-[#159b86]"> Nothing overlooked.</span>
            </h2>
            <p className="mt-5 leading-7 text-[#68787a]">
              Purposeful tools that make everyday expense handling easier for employees,
              managers and administrators.
            </p>
          </div>

          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {[
              {
                icon: ScanLine,
                number: "01",
                title: "Receipt intelligence",
                desc: "Scan receipts with Veryfi OCR and extract expense details to reduce manual data entry.",
              },
              {
                icon: Layers3,
                number: "02",
                title: "A clear approval journey",
                desc: "Route expense requests through manager and administrator approvals based on the configured policy.",
              },
              {
                icon: ShieldCheck,
                number: "03",
                title: "Unusual spending alerts",
                desc: "Use Isolation Forest and historical amount comparisons to highlight expenses that may need attention.",
              },
            ].map((feature) => (
              <article key={feature.number} className="group rounded-[26px] border border-[#e8ece6] bg-[#fbfcf9] p-8 transition duration-300 hover:-translate-y-2 hover:border-[#b8ddd0] hover:shadow-xl hover:shadow-[#173b43]/5">
                <div className="flex items-center justify-between">
                  <div className="rounded-2xl bg-[#e8f5ee] p-4 text-[#159b86]"><feature.icon size={25}/></div>
                  <span className="font-serif text-4xl text-[#d8e7df]">{feature.number}</span>
                </div>
                <h3 className="mt-9 text-xl font-semibold">{feature.title}</h3>
                <p className="mt-4 leading-7 text-[#718083]">{feature.desc}</p>
                <div className="mt-7 h-1 w-12 rounded-full bg-[#159b86] transition-all group-hover:w-20"/>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* WORKFLOW */}
      <section id="workflow" className="mx-auto max-w-[1440px] px-6 py-24 lg:px-14 lg:py-32">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#159b86]">Simple by design</p>
            <h2 className="mt-5 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              From submission
              <span className="block font-serif font-normal italic text-[#159b86]">to decision.</span>
            </h2>
            <p className="mt-6 max-w-lg leading-8 text-[#718083]">
              Claimora brings the expense journey together, giving each person
              a clear role in the process.
            </p>
            <button onClick={() => goTo("/register")} className="mt-9 rounded-full bg-[#173b43] px-7 py-4 text-sm font-semibold text-white transition hover:bg-[#159b86]">
              Start with Claimora <ArrowRight className="ml-2 inline" size={16}/>
            </button>
          </div>

          <div className="space-y-4">
            {[
              ["01", "Submit an expense", "Employees add expense details or scan a receipt."],
              ["02", "Review and approve", "Managers review assigned requests, followed by admin approval when required."],
              ["03", "Track every update", "Employees can follow the status of their submitted expenses."],
            ].map((step) => (
              <div key={step[0]} className="flex gap-5 rounded-3xl border border-[#e5eae4] bg-white p-6 shadow-sm">
                <span className="font-serif text-3xl italic text-[#159b86]">{step[0]}</span>
                <div>
                  <h3 className="text-lg font-semibold">{step[1]}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#718083]">{step[2]}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ROLES */}
      <section id="roles" className="bg-[#eaf2eb] py-24">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-14">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#159b86]">Designed around your team</p>
            <h2 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">
              One platform.
              <span className="font-serif font-normal italic text-[#159b86]"> Three perspectives.</span>
            </h2>
          </div>

          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {[
              { icon: UserRound, title: "For employees", desc: "Submit expenses, scan receipts and keep track of reimbursement requests." },
              { icon: Users, title: "For managers", desc: "Manage assigned groups and review the expenses submitted by your team." },
              { icon: Building2, title: "For administrators", desc: "Oversee company expenses, employees, groups and approval activity." },
            ].map((role) => (
              <div key={role.title} className="rounded-[26px] border border-white bg-white/80 p-8">
                <role.icon size={28} className="text-[#159b86]"/>
                <h3 className="mt-7 text-xl font-semibold">{role.title}</h3>
                <p className="mt-3 leading-7 text-[#718083]">{role.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="px-6 py-24 lg:px-14">
        <div className="relative mx-auto max-w-[1440px] overflow-hidden rounded-[34px] bg-[#173b43] px-8 py-16 text-center text-white sm:px-16 sm:py-24">
          <div className="absolute -right-20 -top-32 h-80 w-80 rounded-full bg-[#159b86]/30 blur-3xl"/>
          <div className="absolute -bottom-40 -left-20 h-80 w-80 rounded-full bg-[#159b86]/20 blur-3xl"/>
          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#8bd5bd]">Bring clarity to every expense</p>
            <h2 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">
              A better way to move expenses forward.
            </h2>
            <p className="mx-auto mt-6 max-w-xl leading-7 text-white/65">
              Make expense submission, review and tracking feel simpler with Claimora.
            </p>
            <button onClick={() => goTo("/register")} className="mt-9 rounded-full bg-[#b9e6d3] px-8 py-4 text-sm font-bold text-[#173b43] transition hover:-translate-y-1 hover:bg-white">
              Create your workspace <ArrowRight className="ml-2 inline" size={17}/>
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#e4e9e2] bg-white px-6 py-9 lg:px-14">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-5 sm:flex-row">
          <a href="/" className="text-2xl font-bold tracking-tight">claimora<span className="text-[#159b86]">.</span></a>
          <p className="text-center text-xs text-[#829092]">Thoughtful expense management, from submission to approval.</p>
          <div className="flex gap-5 text-sm font-medium text-[#657579]">
            <button onClick={() => goTo("/login")} className="hover:text-[#159b86]">Login</button>
            <button onClick={() => goTo("/register")} className="hover:text-[#159b86]">Register</button>
          </div>
        </div>
      </footer>
    </main>
  );
}

export default LandingPage;
