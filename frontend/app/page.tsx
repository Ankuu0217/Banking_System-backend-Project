import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  Check,
  Heart,
  KeyRound,
  Landmark,
  LayoutDashboard,
  MailCheck,
  Plus,
  Scale,
  ShieldCheck,
  Sparkles,
  Wallet,
  ArrowLeftRight,
} from "lucide-react";
import { Logo } from "@/components/ui";
import { getToken } from "@/lib/server";
import { FadeRise, Reveal, Stagger, StaggerItem } from "@/components/motion";
import { ThemeToggle } from "@/components/theme";

/* Landing rebuilt to the supplied DESIGN.md recipes:
   centered promise → liquid-light product stage → pastel proof mosaic →
   dark product theater → layered capability deck → FAQ → glowing close.
   All copy and numbers are original / substantiated backend facts. */

function Doodle() {
  /* Original pencil-style sketch: a person riding a coin toward a ledger. */
  return (
    <svg viewBox="0 0 240 200" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="hero-doodle">
      {/* coin rocket body */}
      <path d="M38 158 C70 132 128 104 178 66 C196 52 210 38 214 26 C202 30 186 42 168 58 C118 102 72 136 44 166 C38 162 36 162 38 158 Z" />
      <circle cx="176" cy="72" r="17" />
      <path d="M168 66 l4 6 M176 62 l1 8 M184 66 l-3 6" strokeWidth="1.4" />
      {/* fins */}
      <path d="M58 148 C44 150 32 160 26 176 C42 176 56 168 64 158" />
      <path d="M74 132 C66 120 66 106 74 94 C84 108 84 122 80 134" />
      {/* person */}
      <circle cx="128" cy="62" r="13" />
      <path d="M120 54 C126 48 136 48 141 55" strokeWidth="1.6" />
      <path d="M126 75 C118 88 112 100 110 112" />
      <path d="M124 84 C136 78 148 70 156 60" />
      <path d="M156 60 l10 -8 M166 52 l-2 10" strokeWidth="1.6" />
      <path d="M118 92 C106 96 96 104 90 114" />
      <path d="M110 112 C100 122 92 130 84 136" />
      <path d="M112 110 C122 118 132 122 142 124" />
      {/* ledger book in hand */}
      <path d="M158 40 l22 -6 4 20 -22 6 z" />
      <path d="M164 42 l14 -3 M165 49 l14 -3" strokeWidth="1.3" />
      {/* hearts, rays, hatching */}
      <path d="M52 62 c-4 -7 -16 -5 -16 3 c0 7 9 11 16 17 c7 -6 16 -10 16 -17 c0 -8 -12 -10 -16 -3z" strokeWidth="1.6" />
      <path d="M206 118 l14 -4 M210 132 l14 2 M198 104 l10 -10" strokeWidth="1.6" />
      <path d="M30 120 l18 4 M26 134 l20 2" strokeWidth="1.3" />
    </svg>
  );
}

function LiquidLight() {
  return (
    <div className="liquid-light" aria-hidden="true">
      <svg viewBox="0 0 1200 520" preserveAspectRatio="none">
        <defs>
          <filter id="liquid-blur" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="42" />
          </filter>
        </defs>
        <g filter="url(#liquid-blur)" fill="none" strokeLinecap="round">
          <path d="M-40 430 C260 380 520 300 820 170 C980 100 1100 60 1260 30"
            stroke="#d0b2ff" strokeWidth="150" opacity="0.75" />
          <path d="M-40 460 C300 420 580 330 880 200 C1020 140 1140 100 1260 80"
            stroke="#ffeed8" strokeWidth="95" opacity="0.9" />
          <path d="M-60 480 C180 460 380 410 560 340"
            stroke="#e8400d" strokeWidth="110" opacity="0.65" />
        </g>
      </svg>
    </div>
  );
}

function EmailForm({ dark = false, loggedIn }: { dark?: boolean; loggedIn: boolean }) {
  if (loggedIn) {
    return (
      <div className="hero-ctas">
        <Link href="/dashboard" className={`btn ${dark ? "btn-light" : "btn-primary"}`}>
          Open your dashboard <ArrowRight size={15} />
        </Link>
        <Link href="/transfer" className="btn btn-ghost" style={dark ? { color: "#fff", borderColor: "rgba(255,255,255,0.3)" } : undefined}>
          Make a transfer
        </Link>
      </div>
    );
  }
  return (
    <form className={`email-form${dark ? " dark" : ""}`} action="/register" method="get">
      <label htmlFor={dark ? "closing-email" : "hero-email"} className="sr-only" style={{ position: "absolute", left: -9999 }}>
        Email address
      </label>
      <input
        id={dark ? "closing-email" : "hero-email"}
        type="email"
        name="email"
        placeholder="you@example.com"
        autoComplete="email"
      />
      <button type="submit" className={`btn ${dark ? "btn-light" : "btn-primary"}`}>
        Open account <ArrowRight size={15} />
      </button>
    </form>
  );
}

function TrustRow() {
  return (
    <div>
      <div className="trust-row" aria-label="Backend guarantees">
        <span><Check size={13} /> Double-entry ledger</span>
        <span className="divider" aria-hidden="true" />
        <span><Check size={13} /> Idempotent transfers</span>
        <span className="divider" aria-hidden="true" />
        <span><Check size={13} /> ACID-safe</span>
      </div>
    </div>
  );
}

const CAPABILITIES = [
  {
    color: "var(--color-lemon)",
    icon: ShieldCheck,
    title: "Authentication that respects your session",
    body: "Register and log in with bcrypt-hashed passwords. Your JWT lives in an httpOnly cookie — never in browser JavaScript — and is blacklisted the moment you log out.",
    points: ["3-day JWT with server-side blacklist", "Password never leaves the backend hashed", "Clean 401s for expired or revoked tokens"],
    rows: [["Session", "httpOnly cookie"], ["Token lifetime", "3 days"], ["On logout", "Blacklisted"]],
  },
];

export default async function LandingPage() {
  const loggedIn = Boolean(await getToken());

  return (
    <div className="landing">
      {/* ── Promise ─────────────────────────────────────────────────── */}
      <div className="wide">
        <header className="topnav">
          <Logo />
          <nav className="nav-links" aria-label="Primary">
            <a href="#proof">Proof</a>
            <a href="#theater">Product</a>
            <a href="#capabilities">Capabilities</a>
            <a href="#faq">FAQ</a>
            <ThemeToggle />
            {loggedIn ? (
              <Link href="/dashboard" className="btn btn-primary">
                Open dashboard <ArrowRight size={15} />
              </Link>
            ) : (
              <>
                <Link href="/login">Log in</Link>
                <Link href="/register" className="btn btn-primary">
                  Create account <ArrowRight size={15} />
                </Link>
              </>
            )}
          </nav>
        </header>

        <section className="hero">
          <FadeRise delay={0}>
          <a className="announce-chip" href="#capabilities">
            <span className="tag">New</span>{" "}
            Double-entry ledger, now with a face
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
          </FadeRise>
          <FadeRise delay={0.08}>
          <h1>
            Banking that keeps <em>perfect</em> books.
          </h1>
          </FadeRise>
          <FadeRise delay={0.16}>
          <p className="lede">
            Open an INR account in seconds and move money with transfers your
            ledger can prove — every rupee, accounted for twice.
          </p>
          </FadeRise>
          <FadeRise delay={0.24}>
            <EmailForm loggedIn={loggedIn} />
            <TrustRow />
          </FadeRise>

          <div className="hero-stage">
            <LiquidLight />
            <Doodle />
            <FadeRise delay={0.34} y={28}><div className="product-frame">
              <div className="product-panel">
                <div className="product-topbar">
                  <span className="dot" /><span className="dot" /><span className="dot" />
                  <span style={{ marginLeft: 8 }}>Aura Bank · Dashboard</span>
                  <span className="badge badge-local" style={{ marginLeft: "auto" }}>Illustrative demo</span>
                </div>
                <div className="product-body">
                  <aside className="product-side" aria-hidden="true">
                    <span className="side-link active"><LayoutDashboard size={16} /> Dashboard</span>
                    <span className="side-link"><Wallet size={16} /> Accounts</span>
                    <span className="side-link"><ArrowLeftRight size={16} /> Transfer</span>
                    <span className="side-link"><BookOpenCheck size={16} /> Ledger</span>
                  </aside>
                  <div className="product-main">
                    <div className="demo-label">Total balance · INR · demo data</div>
                    <div className="product-balance">₹50,000.00</div>
                    <div className="small dim">Across 2 accounts · computed from the ledger, never stored</div>
                    <div className="product-accounts">
                      <div className="product-account" style={{ background: "linear-gradient(160deg,var(--color-white) 55%,var(--color-lemon))" }}>
                        <div className="row-between">
                          <strong style={{ fontWeight: 500 }}>INR account</strong>
                          <span className="badge badge-active">Active</span>
                        </div>
                        <div className="amt" style={{ marginTop: 12 }}>₹45,000.00</div>
                        <div className="small faint">Balance from ledger</div>
                      </div>
                      <div className="product-account" style={{ background: "linear-gradient(160deg,var(--color-white) 55%,var(--color-mint))" }}>
                        <div className="row-between">
                          <strong style={{ fontWeight: 500 }}>INR account</strong>
                          <span className="badge badge-active">Active</span>
                        </div>
                        <div className="amt" style={{ marginTop: 12 }}>₹5,000.00</div>
                        <div className="small faint">Balance from ledger</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            </FadeRise>
            <div className="notify-card notify-a" aria-hidden="true">
              <span className="notify-icon" style={{ background: "var(--color-mint)" }}><Check size={17} /></span>
              <div>
                <strong>Transfer completed</strong>
                <span>₹5,000 settled · debit and credit written together</span>
              </div>
            </div>
            <div className="notify-card notify-b" aria-hidden="true">
              <span className="notify-icon" style={{ background: "var(--color-lemon)" }}><Scale size={17} /></span>
              <div>
                <strong>Ledger balanced</strong>
                <span>Every DEBIT has its matching CREDIT</span>
              </div>
            </div>
            <p className="demo-note">
              Illustrative interface with demo balances — your real balance appears after login,
              computed live from your ledger.
            </p>
          </div>
        </section>
      </div>

      {/* ── Pastel proof mosaic ─────────────────────────────────────── */}
      <section className="chapter porcelain" id="proof" aria-labelledby="proof-heading">
        <div className="wide">
          <Reveal><div className="chapter-head">
            <span className="eyebrow">Proof, not promises</span>
            <h2 className="chapter-title" id="proof-heading">
              Real mechanics. <em>Real</em> numbers.
            </h2>
            <p>
              Every figure below comes straight from how the backend actually
              works — no invented customers, no borrowed logos.
            </p>
          </div></Reveal>
          <svg className="proof-arrow" width="72" height="44" viewBox="0 0 72 44" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6 C24 26 44 34 62 34 M62 34 l-12 -2 M62 34 l-4 -11" />
          </svg>
          <Stagger className="proof-mosaic" inView>
            <StaggerItem className="metric-tile lemon">
              <div>
                <div className="metric">2×</div>
                <p className="metric-desc">ledger entries written for every single transfer</p>
              </div>
              <span className="metric-foot">Double-entry</span>
            </StaggerItem>
            <StaggerItem className="metric-tile mint">
              <div>
                <div className="metric">0</div>
                <p className="metric-desc">duplicate charges when a transfer is retried</p>
              </div>
              <span className="metric-foot">Idempotency keys</span>
            </StaggerItem>
            <StaggerItem className="proof-wide">
              <p>
                “Balances are never stored. They are computed from the ledger
                itself — so there is no number that can quietly drift.”
              </p>
              <span className="metric-foot">How Aura Bank balances work</span>
            </StaggerItem>
            <StaggerItem className="metric-tile pink">
              <div>
                <div className="metric">₹ INR</div>
                <p className="metric-desc">native Indian formatting on every amount</p>
              </div>
              <span className="metric-foot">en-IN formatting</span>
            </StaggerItem>
            <StaggerItem className="metric-tile violet">
              <div>
                <div className="metric">3 days</div>
                <p className="metric-desc">JWT lifetime, blacklisted instantly on logout</p>
              </div>
              <span className="metric-foot">Session security</span>
            </StaggerItem>
            <StaggerItem className="proof-wide">
              <p>
                Transfers run inside MongoDB sessions: if the debit, the credit
                or the transaction record fails, everything rolls back.
              </p>
              <span className="metric-foot">ACID transactions</span>
            </StaggerItem>
            <StaggerItem className="metric-tile mint">
              <div>
                <div className="metric">8</div>
                <p className="metric-desc">backend endpoints, each mapped to a real screen</p>
              </div>
              <span className="metric-foot">One-to-one API mapping</span>
            </StaggerItem>
            <StaggerItem className="metric-tile lemon">
              <div>
                <div className="metric">100%</div>
                <p className="metric-desc">of ledger entries are immutable once written</p>
              </div>
              <span className="metric-foot">Tamper-proof books</span>
            </StaggerItem>
            <StaggerItem className="proof-wide">
              <p>
                Welcome and transaction emails land in your inbox, so account
                activity is visible even when the dashboard is closed.
              </p>
              <span className="metric-foot">Email notifications</span>
            </StaggerItem>
          </Stagger>
        </div>
      </section>

      {/* ── Dark product theater ────────────────────────────────────── */}
      <section className="chapter dark" id="theater" aria-labelledby="theater-heading">
        <div className="wide">
          <Reveal><div className="chapter-head">
            <span className="eyebrow">The transfer, up close</span>
            <h2 className="chapter-title" id="theater-heading">
              Review it. Send it. <em>Prove</em> it.
            </h2>
            <p>
              Pick your account, enter a destination and amount, and review
              every detail — including the idempotency key that makes retries safe.
            </p>
            <Link href={loggedIn ? "/transfer" : "/register"} className="btn btn-light">
              {loggedIn ? "Make a transfer" : "Try it with an account"} <ArrowRight size={15} />
            </Link>
          </div></Reveal>
          <Reveal><div className="theater">
            <div className="product-frame">
              <div className="product-panel">
                <div className="product-topbar">
                  <span className="dot" /><span className="dot" /><span className="dot" />
                  <span style={{ marginLeft: 8 }}>Aura Bank · Review transfer</span>
                  <span className="badge badge-local" style={{ marginLeft: "auto" }}>Illustrative demo</span>
                </div>
                <dl className="transfer-mock">
                  <div className="mock-row"><dt>From</dt><dd>INR account · ₹45,000.00</dd></div>
                  <div className="mock-row"><dt>To account</dt><dd className="mono">6b2670c8…ca1c</dd></div>
                  <div className="mock-row"><dt>Amount</dt><dd>₹5,000.00</dd></div>
                  <div className="mock-row"><dt>Idempotency key</dt><dd className="mono">9f2c…a41b</dd></div>
                  <div className="mock-row" style={{ borderBottom: "none" }}>
                    <dt>Ledger writes</dt><dd>DEBIT + CREDIT, atomically</dd>
                  </div>
                </dl>
              </div>
            </div>
            <div className="notify-card notify-a" aria-hidden="true">
              <span className="notify-icon" style={{ background: "var(--color-violet)" }}><KeyRound size={17} /></span>
              <div>
                <strong>Safe to retry</strong>
                <span>Same key, same transaction — never a double charge</span>
              </div>
            </div>
            <div className="notify-card notify-b" aria-hidden="true">
              <span className="notify-icon" style={{ background: "var(--color-pink)" }}><MailCheck size={17} /></span>
              <div>
                <strong>Email sent</strong>
                <span>Transaction notification delivered to your inbox</span>
              </div>
            </div>
          </div></Reveal>
        </div>
      </section>

      {/* ── Layered capability deck ─────────────────────────────────── */}
      <section className="chapter" id="capabilities" aria-labelledby="cap-heading">
        <div className="wide">
          <Reveal><div className="chapter-head">
            <span className="eyebrow">Capabilities</span>
            <h2 className="chapter-title" id="cap-heading">
              Serious mechanics, <em>human</em> surface.
            </h2>
            <p>Four systems working together so your money is always explainable.</p>
          </div></Reveal>
          <Reveal><div className="deck-wrap">
            <div className="deck-atmosphere" aria-hidden="true" />
            <div className="deck">
              <div className="deck-strip s1"><span className="diamond" style={{ background: "var(--color-pink)" }} /> System initial funds</div>
              <div className="deck-strip s2"><span className="diamond" style={{ background: "var(--color-violet)" }} /> Idempotent transfers</div>
              <div className="deck-panel">
                <div className="deck-copy">
                  <span className="feature-icon" style={{ background: CAPABILITIES[0].color }}>
                    <ShieldCheck size={19} />
                  </span>
                  <h3 style={{ marginTop: 18 }}>{CAPABILITIES[0].title}</h3>
                  <p>{CAPABILITIES[0].body}</p>
                  <ul>
                    {CAPABILITIES[0].points.map((point) => (
                      <li key={point}>
                        <span className="check-dot"><Check size={11} strokeWidth={3} /></span>
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="deck-ui" aria-hidden="true">
                  {CAPABILITIES[0].rows.map(([label, value]) => (
                    <div className="ui-row" key={label}>
                      <span className="dim">{label}</span>
                      <strong style={{ fontWeight: 500 }}>{value}</strong>
                    </div>
                  ))}
                  <div className="ui-row" style={{ background: "var(--btn-bg)", color: "var(--btn-fg)", borderColor: "transparent" }}>
                    <span style={{ display: "inline-flex", gap: 9, alignItems: "center" }}>
                      <Sparkles size={16} /> Plus: double-entry ledger, ACID transfers,
                      email notifications and role-gated initial funds.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div></Reveal>
        </div>
      </section>

      {/* ── FAQ ─────────────────────────────────────────────────────── */}
      <section className="chapter porcelain" id="faq" aria-labelledby="faq-heading">
        <div className="wide">
          <Reveal><div className="faq">
            <div>
              <span className="eyebrow">Questions</span>
              <h2 className="chapter-title" id="faq-heading" style={{ marginTop: 14 }}>
                Before you <em>open</em> an account
              </h2>
              <p className="dim" style={{ maxWidth: 380 }}>
                Straight answers about how Aura Bank and its backend actually behave.
              </p>
              <Heart size={20} aria-hidden="true" style={{ marginTop: 12 }} />
            </div>
            <div>
              {[
                ["How is my balance calculated?",
                  "From the ledger, every time. Each transfer writes a DEBIT entry for the sender and a CREDIT entry for the receiver, and your balance is credits minus debits. There is no stored balance field that could drift out of sync."],
                ["What happens if I retry a transfer?",
                  "Nothing bad. Every transfer carries a unique idempotency key generated in the interface. If the same key reaches the backend twice, it returns the original transaction instead of moving money again."],
                ["Can I send money from someone else's account?",
                  "No. The backend only allows transfers from accounts that belong to your logged-in user, and the interface only ever offers your own accounts as the source."],
                ["How do I receive money?",
                  "Share your account ID — it is shown on your account card with a copy button. Anyone with an Aura Bank account can transfer to that ID, and system users can seed opening funds."],
                ["What happens when I log out?",
                  "Your token is added to a server-side blacklist with a three-day auto-expiry, matching the token lifetime. Even if the token were copied, the backend would reject it."],
              ].map(([q, a]) => (
                <details className="faq-item" key={q}>
                  <summary>
                    {q}
                    <span className="faq-plus"><Plus size={15} /></span>
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div></Reveal>
        </div>
      </section>

      {/* ── Glowing closing + directory ─────────────────────────────── */}
      <section className="closing on-dark" aria-labelledby="closing-heading">
        <div className="wide">
          <Reveal><h2 className="closing-statement" id="closing-heading">
            Your money, perfectly{" "}
            <span className="glow-word" data-text="ledgered">ledgered</span>
          </h2></Reveal>
          <EmailForm dark loggedIn={loggedIn} />
          <TrustRow />

          <footer className="directory">
            <div className="directory-brand">
              <Logo />
              <p>
                A Next.js frontend for the Banking System backend — double-entry
                bookkeeping with a human face.
              </p>
            </div>
            <nav aria-label="Product">
              <h4>Product</h4>
              <ul>
                <li><Link href="/dashboard">Dashboard</Link></li>
                <li><Link href="/accounts">Accounts</Link></li>
                <li><Link href="/transfer">Transfer</Link></li>
                <li><Link href="/activity">Activity</Link></li>
                <li><Link href="/system">System funds</Link></li>
              </ul>
            </nav>
            <nav aria-label="Account">
              <h4>Account</h4>
              <ul>
                <li><Link href="/register">Create account</Link></li>
                <li><Link href="/login">Log in</Link></li>
                <li><Link href="/settings">Settings</Link></li>
              </ul>
            </nav>
            <nav aria-label="Project">
              <h4>Project</h4>
              <ul>
                <li>
                  <a href="https://github.com/Ankuu0217/Banking_System-backend-Project" target="_blank" rel="noreferrer">
                    GitHub repository <ArrowUpRight size={13} />
                  </a>
                </li>
                <li><a href="#proof">Proof</a></li>
                <li><a href="#capabilities">Capabilities</a></li>
                <li><a href="#faq">FAQ</a></li>
              </ul>
            </nav>
          </footer>
          <div className="legal-row">
            <span>© {new Date().getFullYear()} Aura Bank — built on the Banking System backend.</span>
            <span style={{ display: "inline-flex", gap: 7, alignItems: "center" }}>
              <Landmark size={14} aria-hidden="true" /> Double-entry · Idempotent · ACID
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
