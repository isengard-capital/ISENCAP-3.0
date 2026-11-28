import { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { contact, site } from '../content';
import { rich } from '../lib/rich';
import { useInView } from '../hooks/useInView';
import InvestorLogin from './InvestorLogin';
import './Contact.css';

/* The local time where the team works (Dubai and Mauritius are both GMT+4). */
function useLocalTime() {
  const make = () => {
    try {
      return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    } catch {
      return '';
    }
  };
  const [t, setT] = useState(make);
  useEffect(() => {
    const id = window.setInterval(() => setT(make()), 15000);
    return () => window.clearInterval(id);
  }, []);
  return t;
}

/* ──────────────────────────────────────────────────────────────────────────
   Contact, as prichard.hu's "Have an exciting project?" card: one large
   glass panel — on the left the invitation, a short blue rule and the ways
   to reach the firm in blue; on the right, where prichard.hu has its
   enquiry form, the investor sign-in.
   ────────────────────────────────────────────────────────────────────────── */
export default function Contact({ onOpenPortal = () => {} }) {
  const [copied, setCopied] = useState(false);
  const [ref, inView] = useInView({ once: true });
  const time = useLocalTime();

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.location.href = `mailto:${site.email}`;
    }
  };

  return (
    <section id="contact" className="sec contact" aria-labelledby="contact-title">
      <div className="container">
        <div className={`ccard${inView ? ' is-in' : ''}`} ref={ref}>
          <div className="ccard__info">
            <span className="label">{contact.eyebrow}</span>
            <h2 className="ccard__title" id="contact-title">
              {rich(contact.title)}
            </h2>
            <p className="ccard__intro">{contact.intro}</p>
            <span className="rule" aria-hidden="true" />

            <div className="ccard__reach">
              <a className="ccard__email" href={`mailto:${site.email}`}>
                {site.email}
                <ArrowUpRight aria-hidden="true" />
              </a>
              <button type="button" className="ccard__copy" onClick={copyEmail}>
                {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <div className="ccard__cols">
              <div className="ccard__block">
                <h3>{contact.officeTitle}</h3>
                <address>
                  {site.address.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </address>
              </div>
              <div className="ccard__block">
                <h3>{contact.teamTitle}</h3>
                <p>{contact.teamText}</p>
                <p className="ccard__time">
                  <span className="ccard__live" aria-hidden="true" />
                  {time && <span className="ccard__clock">{time}</span>}
                  {contact.teamDetail}
                </p>
              </div>
            </div>
          </div>

          <div className="ccard__login">
            <InvestorLogin onOpenPortal={onOpenPortal} />
          </div>
        </div>
      </div>
    </section>
  );
}
