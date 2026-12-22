import { Mail, Phone } from "lucide-react";
import { GithubIcon, LinkedinIcon } from "@/components/icons";
import { ABOUT } from "@/lib/portfolio";
import { AvatarSlot } from "./Avatar";
import { PathGrid } from "./PathGrid";

const LINKS = [
  { icon: Mail, label: "gghex645@gmail.com", href: "mailto:gghex645@gmail.com" },
  { icon: Phone, label: "Phone", href: "tel:+84842308045" },
  { icon: GithubIcon, label: "GitHub", href: "https://github.com/ZaidenxThiha" },
  {
    icon: LinkedinIcon,
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/thiha-aung-726384330",
  },
];

export function Contact() {
  return (
    <section id="contact" className="hp-contact">
      <div className="hp-contact-field">
        <PathGrid start={[0.5, 0.72]} end={[0.1, 0.8]} />
      </div>
      <div className="hp-wrap hp-contact-inner">
        <h2>
          Let&apos;s build <br />
          something useful.
        </h2>
        <p>I&apos;m open to AI, data, and software opportunities. Reach out anytime.</p>
        <div className="hp-links">
          {LINKS.map(({ icon: Icon, label, href }) => (
            <a
              key={label}
              href={href}
              target={href.startsWith("http") ? "_blank" : undefined}
              rel="noopener noreferrer"
            >
              <Icon className="h-5 w-5" /> {label}
            </a>
          ))}
        </div>
      </div>
      <div className="hp-peek">
        <AvatarSlot name="contact" className="hp-slot-contact" />
      </div>
      <footer className="hp-foot">
        <span>
          © 2026 {ABOUT.name}, {ABOUT.location}
        </span>
        <a href="#top">Back to top</a>
      </footer>
    </section>
  );
}
