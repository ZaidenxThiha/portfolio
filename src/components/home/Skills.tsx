import { CORE_SKILLS, FOCUS_SKILLS, FUN } from "@/lib/portfolio";
import { InView, SectionHeading } from "./motion";

export function Skills() {
  return (
    <section id="skills" className="hp-sheet hp-skills">
      <div className="hp-wrap">
        <SectionHeading tag="Toolbox" title="Skills" />
        <InView className="hp-levels hp-panel liquid-glass">
          {CORE_SKILLS.map((skill, row) => (
            <div key={skill.name}>
              <span>{skill.name}</span>
              <span className="hp-pips" role="img" aria-label={`${skill.level} out of 5`}>
                {[1, 2, 3, 4, 5].map((pip) => (
                  <i
                    key={pip}
                    className={pip <= skill.level ? "is-full" : undefined}
                    style={{ transitionDelay: `${row * 70 + pip * 60}ms` }}
                  />
                ))}
              </span>
            </div>
          ))}
        </InView>

        <h3 className="hp-sub">AI &amp; data focus</h3>
        <InView className="hp-focus">
          {FOCUS_SKILLS.map((skill, i) => (
            <span key={skill} className="liquid-glass" style={{ transitionDelay: `${i * 60}ms` }}>
              {skill}
            </span>
          ))}
        </InView>

        <h3 className="hp-sub">Beyond work</h3>
        <InView className="hp-notes">
          {FUN.map((note, i) => (
            <p key={note} style={{ transitionDelay: `${i * 80}ms` }}>
              {note}
            </p>
          ))}
        </InView>
      </div>
    </section>
  );
}
