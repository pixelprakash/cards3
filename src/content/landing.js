// The landing page and study information, from "Landing page.docx" (27 Nov 2026). The wording is the document's.
// It replaces the S01 wording of the design spec. The time line under Begin is kept from the spec.
//
// Research note: the full "About the study" paragraph names the IDEA scale, whose 12 statements participants answer later.
// So that it cannot sway those answers, the landing page shows one neutral sentence, and the full paragraph appears only
// after a participant has finished (the last screen, and "About this study" from then on). Do not add it to the landing
// page, the page description or the shared-link text without the research team's approval.

export const BRAND = {
  name: "Futures of Learning",
  summary: "A speculative design space for imagining new futures of higher education.",
  begin: "Begin",
  time: "About 25–35 minutes",
};

export const INQUIRY = { note: "Design as inquiry.", line: "A future requires", accent: "what does not yet exist." };

export const STUDY = {
  title: "About the study",
  neutral: "This exercise is one instrument within a doctoral work.",
  full: "This exercise is one instrument within a doctoral work on Emergent Learning Communities and the Alternative Futures of Higher Education. The full work involves a multiple-case study of emergent learning communities in India, the development of the IDEA scale (Individual Disposition toward Educational Alternatives), tested with more than 1,000 respondents across two rounds, and a speculative design space, of which this exercise is part.",
  department: "Department of Design, IIT Hyderabad",
  ai: "If you ask for it, an AI tool (Claude, made by Anthropic) turns your choices into a short story about your learning space. The story is fiction. Your answers will be used only for this study.",
  ethics: "",    // the ethics approval number, from the research team: it appears in "About this study" once filled in
  contact: "",   // a contact email address for participants: the same
  team: [
    { name: "Prof. Deepak John Mathew", role: "Research Guide" },
    { name: "Dr. Salil Sahadevan", role: "Researcher" },
    { name: "Mr. Musunuri Naga Sai Sri Surya Prakash", role: "Research Assistant" },
  ],
};

export const QUOTE = { text: "The future exists first in imagination, then in will, then in reality.", by: "Barbara M Hubbard", role: "futurist and author" };

// A/B comparison of the two designs. Only the look differs: questions, wording, rules and saving are the same.
//   mode "switch"  a switch above every screen, to show and compare the two (what is set now)
//   mode "split"   each new visitor is given A or B by chance, with no switch: this is a real A/B test
//   mode "A" / "B" everyone gets that design, with no switch
// Every response records the design it began in, how it came to it, and every design it was seen in.
export const DESIGN = {
  mode: "switch",
  start: "B",   // what a first visit shows while mode is "switch"
  versions: [{ id: "A", short: "Light", name: "Light, with the watercolour paintings (the earlier design)" }, { id: "B", short: "New", name: "The new design" }],
};

// The opening picture of design B. Version 1 follows the research pack ("do not add buildings or people to it"). Versions 2, 3 and 4
// show a university building (4 as a paper model), so before data collection the research team should choose ONE: set `version`, and set `toggle` to false.
// While the switch is on, which picture a participant saw is not recorded.
export const HERO = {
  version: 4,   // V4 for now (30 November 2026)
  toggle: true,
  looks: [{ v: 1, name: "Sunrise" }, { v: 2, name: "The dome that opens" }, { v: 3, name: "The dome that turns to glass" }, { v: 4, name: "The next page is yours" }],
};
