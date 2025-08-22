// JAVIOUS MENTOR – React Single-File App (with static HTML exporter)
// Fix for: SyntaxError at line 1 due to raw HTML in a React canvas.
// This file renders the site as a React component AND lets you download a fully-static HTML file.

import React, { useMemo, useState } from "react";

// ====== THEME & BRAND ======
const BRAND = {
  name: "JAVIOUS MENTOR",
  phone: "9042257173",
  email: "mr.javiousmentor@gmail.com",
  colorDark: "#444",
  colorMid: "#555",
  colorLight: "#777",
  text: "#333",
  bg: "#f9f9f9",
};

// ====== PROVIDER CONFIG (placeholders — replace with your real IDs/URLs) ======
const PROVIDERS = {
  formspree: {
    label: "Formspree",
    type: "json",
    endpoint: "https://formspree.io/f/your-form-id", // replace
    map: (data) => ({ ...data }),
  },
  getform: {
    label: "Getform",
    type: "form",
    endpoint: "https://getform.io/f/your-getform-id", // replace
  },
  web3forms: {
    label: "Web3Forms",
    type: "json",
    endpoint: "https://api.web3forms.com/submit",
    map: (data) => ({ access_key: "YOUR_WEB3FORMS_ACCESS_KEY", ...data }), // replace
  },
  googleSheets: {
    label: "Google Sheets (Apps Script)",
    type: "json",
    endpoint: "https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec", // replace
    map: (data) => ({ ...data, source: BRAND.name }),
  },
  emailjs: {
    label: "EmailJS",
    type: "json",
    endpoint: "https://api.emailjs.com/api/v1.0/email/send",
    map: (data) => ({
      service_id: "YOUR_SERVICE_ID",
      template_id: "YOUR_TEMPLATE_ID",
      user_id: "YOUR_PUBLIC_KEY",
      template_params: data,
    }), // replace
  },
  // Netlify Forms works at build time via attributes; we also provide a JS fallback POST for SPA hosting
  netlify: {
    label: "Netlify",
    type: "form",
    endpoint: "/", // SPA fallback POST (requires Netlify hosting). Netlify static processing uses attributes on <form>.
  },
};

// ====== STYLES (same look as the static HTML) ======
const css = `
  :root { --dark: ${BRAND.colorDark}; --mid: ${BRAND.colorMid}; --light: ${BRAND.colorLight}; --text: ${BRAND.text}; --bg: ${BRAND.bg}; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Arial, sans-serif; background: var(--bg); color: var(--text); }
  header { background: var(--dark); color: #fff; padding: 15px 30px; position: sticky; top: 0; z-index: 10; }
  footer { background: var(--dark); color: #fff; padding: 15px 30px; }
  nav a { margin: 0 15px; color: white; text-decoration: none; font-weight: bold; }
  nav a:hover { text-decoration: underline; }
  .hero { padding: 80px 20px; text-align: center; background: linear-gradient(135deg, var(--mid), var(--light)); color: white; }
  .hero h1 { font-size: 2.5rem; margin-bottom: 20px; }
  .hero p { font-size: 1.1rem; margin-bottom: 20px; }
  .btn { padding: 10px 20px; border: none; border-radius: 6px; cursor: pointer; font-weight: bold; }
  .btn-primary { background: #333; color: white; }
  .btn-outline { background: white; color: #333; border: 2px solid #333; }
  section { max-width: 1000px; margin: auto; padding: 60px 20px; }
  section h2 { text-align: center; margin-bottom: 20px; font-size: 2rem; }
  .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px; }
  .card { background: white; padding: 20px; border-radius: 10px; box-shadow: 0 4px 8px rgba(0,0,0,0.1); }
  .contact-form { display: grid; gap: 15px; }
  .contact-form input, .contact-form textarea, .contact-form select { width: 100%; padding: 10px; border: 1px solid #ccc; border-radius: 6px; }
  footer { text-align: center; }
  .footer-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 20px; }
  .footer-grid h4 { margin-bottom: 10px; }
  .toolbar { display:flex; gap: 10px; justify-content:center; padding: 10px; background:#eee; border-bottom: 1px solid #ddd; }
`;

// ====== HELPERS & TESTED UTILITIES ======
function validateFormData({ name, email, message }) {
  const errors = {};
  if (!name || name.trim().length < 2) errors.name = "Name is required (min 2 chars).";
  const emailOk = /.+@.+\..+/.test(String(email || "").toLowerCase());
  if (!emailOk) errors.email = "Valid email is required.";
  if (!message || message.trim().length < 10) errors.message = "Message must be at least 10 characters.";
  return { valid: Object.keys(errors).length === 0, errors };
}

function toFormData(obj) {
  const fd = new FormData();
  Object.entries(obj).forEach(([k, v]) => fd.append(k, v));
  return fd;
}

async function postJSON(url, payload) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res;
}

async function postForm(url, formData) {
  const res = await fetch(url, { method: "POST", body: formData });
  return res;
}

// ====== MAIN COMPONENT ======
export default function JaviousMentorSite() {
  const [form, setForm] = useState({ name: "", email: "", company: "", message: "" });
  const [providers, setProviders] = useState(["formspree", "netlify"]); // default working duo
  const [status, setStatus] = useState({ state: "idle", details: "" });

  const year = useMemo(() => new Date().getFullYear(), []);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const onToggleProvider = (key) => {
    setProviders((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  async function onSubmit(e) {
    e.preventDefault();
    const { valid, errors } = validateFormData(form);
    if (!valid) {
      setStatus({ state: "error", details: Object.values(errors).join(" \n") });
      return;
    }

    setStatus({ state: "submitting", details: "Sending to providers…" });

    const results = [];
    for (const key of providers) {
      const cfg = PROVIDERS[key];
      if (!cfg) continue;

      try {
        if (cfg.type === "json") {
          const payload = cfg.map ? cfg.map(form) : form;
          const res = await postJSON(cfg.endpoint, payload);
          results.push({ key, ok: res.ok, status: res.status });
        } else if (cfg.type === "form") {
          // Special handling for Netlify: include form-name
          const fd = toFormData({ ...form, "form-name": "contact", "bot-field": "" });
          const res = await postForm(cfg.endpoint, fd);
          results.push({ key, ok: res.ok, status: res.status });
        }
      } catch (err) {
        results.push({ key, ok: false, status: 0, error: String(err) });
      }
    }

    const okAny = results.some((r) => r.ok);
    if (okAny) {
      setStatus({ state: "success", details: `Sent via: ${results.filter(r=>r.ok).map(r=>r.key).join(", ")}` });
      setForm({ name: "", email: "", company: "", message: "" });
    } else {
      setStatus({ state: "error", details: `All providers failed. Check configuration. Details: ${results.map(r=>`${r.key}:${r.status}`).join(" | ")}` });
    }
  }

  // Download a fully static HTML version
  const downloadStaticHTML = () => {
    const html = generateStaticHTML({ BRAND });
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "javious-mentor.html";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      {/* Inline styles for this single-file demo */}
      <style>{css}</style>

      {/* Developer toolbar */}
      <div className="toolbar">
        <button className="btn btn-outline" onClick={downloadStaticHTML}>Download Static HTML</button>
        <a className="btn btn-outline" href="#contact" onClick={(e)=>{e.preventDefault(); document.getElementById('contact').scrollIntoView({behavior:'smooth'});}}>Jump to Contact</a>
      </div>

      {/* Header */}
      <header>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div><strong>{BRAND.name}</strong></div>
          <nav>
            <a href="#about">About</a>
            <a href="#services">Services</a>
            <a href="#case-studies">Case Studies</a>
            <a href="#testimonials">Testimonials</a>
            <a href="#blog">Blog</a>
            <a href="#contact">Contact</a>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <div className="hero">
        <h1>{BRAND.name}  </h1>
        <p>Driving predictable traffic, leads, and revenue with proven digital marketing strategies.</p>
        <button className="btn btn-primary" onClick={() => document.getElementById("contact").scrollIntoView({ behavior: "smooth" })}>Work With Us</button>
      </div>

      {/* About */}
      <section id="about">
        <h2>About Us</h2>
        <p style={{ textAlign: "center", maxWidth: 700, margin: "auto" }}>
          We are a performance-focused digital marketing ecosystem helping businesses scale smart. With deep expertise in SEO, paid media, social, and CRO, {BRAND.name} turns challenges into predictable growth paths.
        </p>
      </section>

      {/* Services */}
      <section id="services">
        <h2>Our Services</h2>
        <div className="cards">
          <div className="card">
            <h3>SEO & Content</h3>
            <p>Technical SEO, content strategy, and link building that drives compounding growth.</p>
          </div>
          <div className="card">
            <h3>Paid Media</h3>
            <p>High-ROAS campaigns across Google, Meta, and LinkedIn with transparent reporting.</p>
          </div>
          <div className="card">
            <h3>CRO & Funnels</h3>
            <p>Optimize customer journeys with funnel audits, A/B testing, and conversion fixes.</p>
          </div>
        </div>
      </section>

      {/* Case Studies */}
      <section id="case-studies">
        <h2>Case Studies</h2>
        <div className="cards">
          <div className="card">
            <h3>D2C Skincare Brand</h3>
            <p>+312% organic traffic in 8 months via SEO and content clusters.</p>
          </div>
          <div className="card">
            <h3>B2B SaaS</h3>
            <p>3.8x ROAS through creative ad testing and funnel optimization.</p>
          </div>
          <div className="card">
            <h3>EdTech</h3>
            <p>+67% conversion lift with CRO experiments and funnel fixes.</p>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials">
        <h2>What Clients Say</h2>
        <div className="cards">
          <div className="card">“We finally broke through our growth plateau. Reporting and results unmatched.”<br /><strong>– ROSENEHA, CEO</strong></div>
          <div className="card">“Performance-first mindset with creative flair. 3x ROAS in two quarters.”<br /><strong>– JUSALEO, VP Marketing</strong></div>
          <div className="card">“Transparent, data-backed, and fast. Our conversions jumped within weeks.”<br /><strong>– JAVIOUS, Founder</strong></div>
        </div>
      </section>

      {/* Blog */}
      <section id="blog">
        <h2>Latest from the Blog</h2>
        <div className="cards">
          <div className="card">
            <h3>The 30/30/30 Ad Testing Framework</h3>
            <p>A cadence for creative testing that compounds results.</p>
          </div>
          <div className="card">
            <h3>SEO Topic Clusters That Rank</h3>
            <p>Building content journeys that convert, not just rank.</p>
          </div>
          <div className="card">
            <h3>CRO Heuristics: What to Fix First</h3>
            <p>Quick wins that lift CVR before major development work.</p>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contact">
        <h2>Contact Us</h2>
        <p style={{ textAlign: "center" }}>Phone: <strong>{BRAND.phone}</strong> | Email: <strong>{BRAND.email}</strong></p>

        {/* Provider toggles so you can pick your eco-system per submit */}
        <div className="card" style={{ margin: "20px 0" }}>
          <strong>Send to providers:</strong>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 10 }}>
            {Object.entries(PROVIDERS).map(([key, cfg]) => (
              <label key={key} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <input type="checkbox" checked={providers.includes(key)} onChange={() => onToggleProvider(key)} /> {cfg.label}
              </label>
            ))}
          </div>
          <div style={{ fontSize: 12, color: "#666", marginTop: 8 }}>
            Tip: Replace placeholder IDs/URLs in the source for live submissions.
          </div>
        </div>

        {/* Netlify-ready attributes included. Other providers handled via fetch in onSubmit. */}
        <form
          name="contact"
          method="POST"
          data-netlify="true"
          data-netlify-honeypot="bot-field"
          onSubmit={onSubmit}
          className="contact-form"
        >
          <input type="hidden" name="form-name" value="contact" />
          <input type="hidden" name="bot-field" />

          <input name="name" placeholder="Your Name" value={form.name} onChange={onChange} required />
          <input name="email" type="email" placeholder="Your Email" value={form.email} onChange={onChange} required />
          <input name="company" placeholder="Company / Website" value={form.company} onChange={onChange} />
          <textarea name="message" rows={5} placeholder="Tell us about your project" value={form.message} onChange={onChange} required />

          <button type="submit" className="btn btn-primary" disabled={status.state === "submitting"}>
            {status.state === "submitting" ? "Submitting…" : "Request Free Audit"}
          </button>
          {status.state !== "idle" && (
            <div aria-live="polite" style={{ whiteSpace: "pre-wrap", fontSize: 14, color: status.state === "error" ? "#a00" : "#0a0" }}>
              {status.details}
            </div>
          )}
        </form>
      </section>

      {/* Footer */}
      <footer>
        <div className="footer-grid">
          <div>
            <h4>{BRAND.name}</h4>
            <p>Growth-focused digital marketing ecosystem delivering predictable outcomes.</p>
          </div>
          <div>
            <h4>Services</h4>
            <ul>
              <li>SEO & Content</li>
              <li>Paid Media</li>
              <li>CRO & Funnels</li>
            </ul>
          </div>
          <div>
            <h4>Company</h4>
            <ul>
              <li>About</li>
              <li>Blog</li>
              <li>Contact</li>
            </ul>
          </div>
          <div>
            <h4>Subscribe</h4>
            {/* Static example (replace endpoint) */}
            <form action="https://formspree.io/f/your-subscribe-id" method="POST">
              <input type="email" name="email" placeholder="Your Email" />
              <button type="submit" className="btn btn-primary">Join</button>
            </form>
          </div>
        </div>
        <p style={{ fontSize: "0.8rem" }}>© {year} {BRAND.name}. All rights reserved.</p>
      </footer>
    </div>
  );
}

// ====== STATIC HTML GENERATOR ======
function generateStaticHTML({ BRAND }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${BRAND.name} – Digital Marketing</title>
  <style>${css}</style>
</head>
<body>
  <header>
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <div><strong>${BRAND.name}</strong></div>
      <nav>
        <a href="#about">About</a>
        <a href="#services">Services</a>
        <a href="#case-studies">Case Studies</a>
        <a href="#testimonials">Testimonials</a>
        <a href="#blog">Blog</a>
        <a href="#contact">Contact</a>
      </nav>
    </div>
  </header>

  <div class="hero">
    <h1>${BRAND.name} – Digital Growth Partner</h1>
    <p>Driving predictable traffic, leads, and revenue with proven digital marketing strategies.</p>
    <button class="btn btn-primary" onclick="document.getElementById('contact').scrollIntoView({behavior:'smooth'})">Work With Us</button>
  </div>

  <section id="about">
    <h2>About Us</h2>
    <p style="text-align:center; max-width:700px; margin:auto;">We are a performance-focused digital marketing ecosystem helping businesses scale smart. With deep expertise in SEO, paid media, social, and CRO, ${BRAND.name} turns challenges into predictable growth paths.</p>
  </section>

  <section id="services">
    <h2>Our Services</h2>
    <div class="cards">
      <div class="card">
        <h3>SEO & Content</h3>
        <p>Technical SEO, content strategy, and link building that drives compounding growth.</p>
      </div>
      <div class="card">
        <h3>Paid Media</h3>
        <p>High-ROAS campaigns across Google, Meta, and LinkedIn with transparent reporting.</p>
      </div>
      <div class="card">
        <h3>CRO & Funnels</h3>
        <p>Optimize customer journeys with funnel audits, A/B testing, and conversion fixes.</p>
      </div>
    </div>
  </section>

  <section id="case-studies">
    <h2>Case Studies</h2>
    <div class="cards">
      <div class="card">
        <h3>D2C Skincare Brand</h3>
        <p>+312% organic traffic in 8 months via SEO and content clusters.</p>
      </div>
      <div class="card">
        <h3>B2B SaaS</h3>
        <p>3.8x ROAS through creative ad testing and funnel optimization.</p>
      </div>
      <div class="card">
        <h3>EdTech</h3>
        <p>+67% conversion lift with CRO experiments and funnel fixes.</p>
      </div>
    </div>
  </section>

  <section id="testimonials">
    <h2>What Clients Say</h2>
    <div class="cards">
      <div class="card">“We finally broke through our growth plateau. Reporting and results unmatched.”<br><strong>– Anita, CEO</strong></div>
      <div class="card">“Performance-first mindset with creative flair. 3x ROAS in two quarters.”<br><strong>– Victor, VP Marketing</strong></div>
      <div class="card">“Transparent, data-backed, and fast. Our conversions jumped within weeks.”<br><strong>– Rahul, Founder</strong></div>
    </div>
  </section>

  <section id="blog">
    <h2>Latest from the Blog</h2>
    <div class="cards">
      <div class="card">
        <h3>The 30/30/30 Ad Testing Framework</h3>
        <p>A cadence for creative testing that compounds results.</p>
      </div>
      <div class="card">
        <h3>SEO Topic Clusters That Rank</h3>
        <p>Building content journeys that convert, not just rank.</p>
      </div>
      <div class="card">
        <h3>CRO Heuristics: What to Fix First</h3>
        <p>Quick wins that lift CVR before major development work.</p>
      </div>
    </div>
  </section>

  <section id="contact">
    <h2>Contact Us</h2>
    <p style="text-align:center;">Phone: <strong>${BRAND.phone}</strong> | Email: <strong>${BRAND.email}</strong></p>
    <form class="contact-form" name="contact" method="POST" data-netlify="true" data-netlify-honeypot="bot-field" action="https://formspree.io/f/your-form-id">
      <input type="hidden" name="form-name" value="contact" />
      <input type="hidden" name="bot-field" />
      <input type="text" name="name" placeholder="Your Name" required>
      <input type="email" name="email" placeholder="Your Email" required>
      <input type="text" name="company" placeholder="Company / Website">
      <textarea name="message" rows="5" placeholder="Tell us about your project" required></textarea>
      <button type="submit" class="btn btn-primary">Request Free Audit</button>
    </form>
  </section>

  <footer>
    <div class="footer-grid">
      <div>
        <h4>${BRAND.name}</h4>
        <p>Growth-focused digital marketing ecosystem delivering predictable outcomes.</p>
      </div>
      <div>
        <h4>Services</h4>
        <ul>
          <li>SEO & Content</li>
          <li>Paid Media</li>
          <li>CRO & Funnels</li>
        </ul>
      </div>
      <div>
        <h4>Company</h4>
        <ul>
          <li>About</li>
          <li>Blog</li>
          <li>Contact</li>
        </ul>
      </div>
      <div>
        <h4>Subscribe</h4>
        <form action="https://formspree.io/f/your-subscribe-id" method="POST">
          <input type="email" name="email" placeholder="Your Email">
          <button type="submit" class="btn btn-primary">Join</button>
        </form>
      </div>
    </div>
    <p style="font-size:0.8rem;">© ${new Date().getFullYear()} ${BRAND.name}. All rights reserved.</p>
  </footer>
</body>
</html>`;
}

// ====== SIMPLE TEST CASES (run in console) ======
(function runTests() {
  // Validate
  console.assert(validateFormData({ name: "Ja", email: "a@b.com", message: "Hello world!!!" }).valid === true, "Valid data should pass");
  console.assert(validateFormData({ name: "J", email: "bad", message: "short" }).valid === false, "Invalid data should fail");

  // Provider map smoke tests
  const sample = { name: "Neo", email: "neo@matrix.io", message: "Follow the white rabbit" };
  if (PROVIDERS.web3forms.map) {
    const out = PROVIDERS.web3forms.map(sample);
    console.assert("access_key" in out, "Web3Forms payload must include access_key");
  }
  if (PROVIDERS.emailjs.map) {
    const out = PROVIDERS.emailjs.map(sample);
    console.assert(out.template_params && out.template_params.name === "Neo", "EmailJS payload must include template_params");
  }
  // FormData helper
  const fd = toFormData(sample);
  console.assert(fd instanceof FormData, "toFormData should return FormData");
})();
