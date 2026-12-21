import { Mail, Phone } from "lucide-react";
import { GithubIcon, LinkedinIcon } from "@/components/icons";
import { ABOUT } from "@/lib/portfolio";
import { AvatarSlot } from "./Avatar";
import { InView } from "./motion";

const LINKS = [
  { icon: Mail, label: "Email", href: "mailto:gghex645@gmail.com" },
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
      <InView className="hp-wrap hp-contact-inner">
        <h2>
          <span className="hp-mask"><span>Let&apos;s build</span></span>{" "}
          <span className="hp-mask"><span>something useful.</span></span>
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
      </InView>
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
