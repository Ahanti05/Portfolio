const skills = [
  { name: "HTML5", level: 95 },
  { name: "CSS3 / Tailwind", level: 90 },
  { name: "JavaScript", level: 85 },
  { name: "React", level: 80 },
  { name: "TypeScript", level: 75 },
  { name: "Node.js", level: 70 },
];

const tools = [
  "Git & GitHub",
  "VS Code",
  "Figma",
  "Responsive Design",
  "REST APIs",
  "Vite",
];

const SkillsSection = () => {
  return (
    <section id="skills" className="py-24 bg-card">
      <div className="container mx-auto px-6">
        <div className="max-w-6xl mx-auto">
          {/* Section Header */}
          <div className="text-center mb-16">
            <p className="text-primary font-medium mb-2">What I Know</p>
            <h2 className="font-display text-4xl md:text-5xl font-bold mb-6">
              Skills & <span className="text-gradient">Expertise</span>
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              I'm constantly learning and improving my skills to stay up-to-date with the latest technologies.
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-12">
            {/* Skills Bars */}
            <div>
              <h3 className="font-display text-2xl font-semibold mb-8">Technical Skills</h3>
              <div className="space-y-6">
                {skills.map((skill, index) => (
                  <div key={skill.name}>
                    <div className="flex justify-between mb-2">
                      <span className="font-medium">{skill.name}</span>
                      <span className="text-primary">{skill.level}%</span>
                    </div>
                    <div className="h-3 bg-secondary rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-primary rounded-full transition-all duration-1000"
                        style={{
                          width: `${skill.level}%`,
                          animationDelay: `${index * 100}ms`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tools & Technologies */}
            <div>
              <h3 className="font-display text-2xl font-semibold mb-8">Tools & Technologies</h3>
              <div className="grid grid-cols-2 gap-4">
                {tools.map((tool) => (
                  <div
                    key={tool}
                    className="p-4 bg-background rounded-xl border border-border hover:border-primary/50 transition-all duration-300 hover:shadow-glow text-center"
                  >
                    <span className="font-medium">{tool}</span>
                  </div>
                ))}
              </div>

              {/* Currently Learning */}
              <div className="mt-8 p-6 bg-primary/10 rounded-2xl border border-primary/20">
                <h4 className="font-display font-semibold mb-2 text-primary">Currently Learning</h4>
                <p className="text-muted-foreground">
                  Next.js, PostgreSQL, and advanced React patterns to expand my full-stack capabilities.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SkillsSection;
