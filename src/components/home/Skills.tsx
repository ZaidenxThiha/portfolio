import { CORE_SKILLS, FOCUS_SKILLS, FUN } from "@/lib/portfolio";
import { InView, SectionHeading } from "./motion";

export function Skills() {
  return (
    <section id="skills" className="hp-sheet hp-skills">
      <div className="hp-wrap">
        <SectionHeading>Skills</SectionHeading>

        <ul className="hp-focus" aria-label="AI and data focus">
          {FOCUS_SKILLS.map((skill) => (
            <li key={skill}>{skill}</li>
          ))}
        </ul>

        <InView className="hp-levels">
          {CORE_SKILLS.map((skill, row) => (
            <div key={skill.name}>
              <span>{skill.name}</span>
              <span className="hp-pips" role="img" aria-label={`${skill.level} out of 5`}>
                {[1, 2, 3, 4, 5].map((pip) => (
                  <i
                    key={pip}
                    className={pip <= skill.level ? "is-full" : undefined}
                    style={{ transitionDelay: `${row * 40 + pip * 30}ms` }}
                  />
                ))}
              </span>
            </div>
          ))}
        </InView>

        <h3 className="hp-sub">Beyond work</h3>
        <ul className="hp-notes">
          {FUN.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
