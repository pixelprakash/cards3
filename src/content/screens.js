// All wording, options and answer codes, taken from files/01_Design_Spec.docx and the storyboard screens.
// "{name}" is replaced by the participant's working name. Do not use the words "institution" or "optional" in new text
// (spec section 3); the only fixed research items that may use them are the 12 statements and the consent bullet.

export const INSTRUMENT = "v3.0";
export const PROMPT_VERSION = "P1";

// ---------- Topics (colour pair, motif, everyday title, grey academic label) ----------
// `screens` are the screen ids of the topic. Progress fills by topic (spec 7).
export const THEMES = {
  start:    { main: "#B03A0B", second: "#F3CDB4" },
  gov:      { main: "#C2603A", second: "#F2B78A" },
  mem:      { main: "#2F5D7C", second: "#A9CCE0" },
  people:   { main: "#4F7A55", second: "#B9D6A2" },
  org:      { main: "#B87A1E", second: "#EDD49A" },
  spaces:   { main: "#2E7F7A", second: "#A9DCD2" },
  ped:      { main: "#6B4E8A", second: "#E6BCCB" },
  dis:      { main: "#5A5FA8", second: "#CBBDEB" },
  show:     { main: "#A23D52", second: "#F2BCB2" },
  work:     { main: "#6E7A2E", second: "#DCD47E" },
  tech:     { main: "#2D3E6E", second: "#F3C66B" },
  time:     { main: "#9A5F24", second: "#F4D9A8" },
  else:     { main: "#6E6A62", second: "#D9CFC2" },
  act:      { main: "#8A4F2E", second: "#E8C9A0" },
  life:     { main: "#4F7A55", second: "#B9D6A2" },
};

export const STAGES = [
  { id: "imagine", name: "Imagine" },
  { id: "shape", name: "Shape" },
  { id: "deepen", name: "Deepen" },
  { id: "bring", name: "Bring to life" },
];

export const TOPICS = [
  { id: "name", stage: "imagine", title: "Working name", label: "", theme: "start", screens: ["S03"] },
  { id: "opening", stage: "imagine", title: "Opening question", label: "", theme: "start", screens: ["S04"] },
  { id: "learner", stage: "imagine", title: "First learner", label: "", theme: "start", screens: ["S05"] },

  { id: "gov", stage: "shape", title: "How decisions are made", label: "GOVERNANCE", theme: "gov", screens: ["S06", "S07"] },
  { id: "mem", stage: "shape", title: "Joining and belonging", label: "MEMBERSHIP", theme: "mem", screens: ["S08", "S09"] },
  { id: "people", stage: "shape", title: "People you learn, work or live with", label: "EDUCATORS AND ROLES", theme: "people", screens: ["S10", "S12"] },
  { id: "org", stage: "shape", title: "How learning is organised", label: "LEARNING ORGANISATION", theme: "org", screens: ["S13"] },
  { id: "spaces", stage: "shape", title: "Where learning happens", label: "LEARNING SPACES", theme: "spaces", screens: ["S15"] },
  { id: "ped", stage: "shape", title: "A learning moment", label: "PEDAGOGY", theme: "ped", screens: ["S14"] },

  { id: "dis", stage: "deepen", title: "How subjects meet", label: "DISCIPLINARITIES", theme: "dis", screens: ["S18"], detail: true },
  { id: "show", stage: "deepen", title: "Showing and recognising learning", label: "ASSESSMENT", theme: "show", screens: ["S19", "S20"], detail: true },
  { id: "work", stage: "deepen", title: "Learning and work", label: "LEARNING AND WORK", theme: "work", screens: ["S22"], detail: true },
  { id: "tech", stage: "deepen", title: "Technology and AI", label: "TECHNOLOGY AND AI", theme: "tech", screens: ["S24", "S25"], detail: true },
  { id: "time", stage: "deepen", title: "Time and pathways", label: "TIME AND PATHWAYS", theme: "time", screens: ["S27"], detail: true },
  { id: "else", stage: "deepen", title: "Anything else", label: "ANYTHING ELSE", theme: "else", screens: ["S29"], detail: true },
  { id: "effort", stage: "deepen", title: "Effort and resources", label: "", theme: "act", screens: ["S30"] },
  { id: "practices", stage: "deepen", title: "Familiar practices", label: "FAMILIAR PRACTICES", theme: "act", screens: ["S31"] },
  { id: "first", stage: "deepen", title: "First practice", label: "FIRST PRACTICE", theme: "act", screens: ["S32"] },
  { id: "tensions", stage: "deepen", title: "Tensions to balance", label: "TENSIONS", theme: "act", screens: ["S33"] },
  { id: "begins", stage: "deepen", title: "How it begins", label: "WHERE THE RIVER BEGINS", theme: "act", screens: ["S35"] },

  { id: "about", stage: "bring", title: "About you", label: "", theme: "life", screens: ["S36", "S37"] },
  { id: "meet", stage: "bring", title: "Meet {name}", label: "", theme: "life", screens: ["S38"] },
  { id: "look", stage: "bring", title: "Looking back on your re/imagining", label: "REFLECTION", theme: "life", screens: ["S39"] },
  { id: "card", stage: "bring", title: "A postcard from 2040", label: "", theme: "life", screens: ["S40"] },
];

// ---------- Screen order (spec section 2). S15 comes before S14. S18-S29 only on the "Add more detail" path. ----------
export const ORDER = [
  "S01", "S02", "S03", "S04", "S05",
  "S06", "S07", "S08", "S09", "S10", "S12", "S13", "S15", "S14", "S17",
  "S18", "S19", "S20", "S22", "S24", "S25", "S27", "S29",
  "S30", "S31", "S32", "S33", "S35",
  "S36", "S37", "S38", "S39", "S40", "S42",
];
export const DETAIL_SCREENS = ["S18", "S19", "S20", "S22", "S24", "S25", "S27", "S29"];

// Painting band height as a share of the screen (spec 5.1)
export const BAND = { moment: 0.5, first: 0.33, follow: 0.2, dense: 0.15 };

// ---------- Choice screens ----------
// kind: "single" (one code, stored in `col`), "multi" (0/1 columns `${prefix}_${code}`), "main" (first tap = main).
// scenes: option scene files are public/img/scenes/<screen>/<NN>.webp, NN = `img` (position in the pack).
// own: the river-stone "Add your own" item (label shown on the screen).
export const CHOICE = {
  S05: {
    kind: "multi", prefix: "FL", max: 3, required: true, band: "first", own: "Describe your own",
    q: "Well begun. Who is the first learner to walk into {name}?", hint: "Picture one person. Choose up to 3.",
    options: [
      { code: "START", img: 1, label: "Starting out", sub: "Just finished school, first in their family to go to college, or in college but wanting something different" },
      { code: "WORK", img: 2, label: "Learning while working", sub: "Works and studies, has to earn while learning, or wants to change career" },
      { code: "BACK", img: 3, label: "Coming back", sub: "Returning after a long break, left college without finishing, or fitting learning around family" },
      { code: "WAYIN", img: 4, label: "Finding a way in", sub: "From a village or small town, new to the place, learning in another language, or living with a disability or long-term health condition" },
      { code: "LIFE", img: 5, label: "Life-wide learning", sub: "Already an expert who keeps learning, or retired" },
    ],
  },
  S06: {
    kind: "single", col: "GOV_Q1", required: true, band: "first", own: "Add your own",
    q: "At {name}, who makes most decisions?", hint: "Choose one",
    options: [
      { code: "LEAD", img: 1, label: "One person or a small leadership team" },
      { code: "ELECT", img: 2, label: "An elected group" },
      { code: "AFFECT", img: 3, label: "The people that each decision affects" },
      { code: "ALL", img: 4, label: "Everyone together" },
    ],
  },
  S08: {
    kind: "single", col: "MEM_Q1", required: true, band: "first", own: "Add your own",
    q: "Who can join {name}?", hint: "Choose one",
    options: [
      { code: "ANY", img: 1, label: "Anyone" },
      { code: "COND", img: 2, label: "People who meet set conditions" },
      { code: "INVITE", img: 3, label: "People that members invite" },
    ],
  },
  S09: {
    kind: "multi", prefix: "MEM_Q2", max: 2, required: false, band: "follow", own: "Add your own",
    q: "How do people take part in {name}?", hint: "Choose up to 2",
    options: [
      { code: "ENROL", img: 1, label: "By enrolling in a programme" },
      { code: "CONTRIB", img: 2, label: "By what they contribute" },
      { code: "PROJECT", img: 3, label: "For the length of a project" },
      { code: "CORE", img: 4, label: "As a core member with a wider circle around them" },
    ],
  },
  S10: {
    kind: "main", prefix: "PEO", mainCol: "PEO_MAIN", max: 3, required: true, band: "first", own: "Add your own",
    q: "At {name}, who helps people learn?", hint: "Tap the group that helps most often first. Then add up to 2 more.",
    badge: "MOST OFTEN", noneLabel: "No single group helps most often",
    options: [
      { code: "ACAD", img: 1, label: "Academic teachers" },
      { code: "PRAC", img: 2, label: "Practitioners from work" },
      { code: "ART", img: 3, label: "Artists and makers" },
      { code: "COMM", img: 4, label: "Community knowledge holders" },
      { code: "PEER", img: 5, label: "Fellow learners" },
      { code: "VISIT", img: 6, label: "Visiting experts" },
      { code: "FAM", img: 7, label: "Family and neighbours" },
    ],
  },
  S12: {
    kind: "multi", prefix: "ROLE", max: 3, required: false, band: "follow", own: "Add your own",
    q: "What roles do the people you chose play at {name}?", hint: "Choose up to 3", youChose: "S10",
    options: [
      { code: "EXPL", img: 1, label: "Explain" },
      { code: "GUIDE", img: 2, label: "Guide" },
      { code: "CHAL", img: 3, label: "Challenge and give feedback" },
      { code: "JUDGE", img: 4, label: "Judge what people achieved" },
      { code: "SUPP", img: 5, label: "Support and connect" },
    ],
  },
  S13: {
    kind: "multi", prefix: "ORG", max: 2, required: true, band: "first", own: "Add your own",
    q: "At {name}, how is learning shaped?", hint: "Choose up to 2",
    options: [
      { code: "COURSE", img: 1, label: "Through set courses and semesters, as most colleges do now" },
      { code: "PROJ", img: 2, label: "Around projects and real-world problems" },
      { code: "GROUP", img: 3, label: "In small groups that stay together" },
      { code: "APPR", img: 4, label: "Alongside a practitioner, as an apprentice" },
      { code: "SELF", img: 5, label: "On one's own, with guidance when needed" },
    ],
  },
  S15: {
    kind: "main", prefix: "PLC", mainCol: "PLC_MAIN", max: 3, required: true, band: "first", own: "Add your own",
    q: "Where does learning happen at {name}?", hint: "Tap the main place first. Then add up to 2 more.",
    badge: "MAIN",
    options: [
      { code: "CLASS", img: 1, label: "Classrooms" },
      { code: "STUDIO", img: 2, label: "Studios, workshops and labs" },
      { code: "WORK", img: 3, label: "Workplaces" },
      { code: "PUBLIC", img: 4, label: "Community and public spaces" },
      { code: "HOME", img: 5, label: "Homes" },
      { code: "OUT", img: 6, label: "Outdoors and nature" },
      { code: "ONLINE", img: 7, label: "Online" },
    ],
  },
  S18: {
    kind: "single", col: "DIS", required: false, band: "first", own: "Add your own",
    q: "At {name}, how do subjects come together?", hint: "Choose one",
    options: [
      { code: "SEP", img: 1, label: "Subjects stay separate, each in its own department" },
      { code: "SIDE", img: 2, label: "Subjects sit side by side" },
      { code: "MIXED", img: 3, label: "Subjects are mixed" },
      { code: "THEMES", img: 4, label: "Real-world problems and themes come first; subjects gather around them" },
    ],
  },
  S20: {
    kind: "single", col: "CRED", ownCol: "CRED_OWN", required: false, band: "first", own: "Add your own", ownReplaces: true,
    q: "What do people leave {name} with?", hint: "Choose one",
    options: [
      { code: "DEGREE", img: 1, label: "A degree or certificate from {name}" },
      { code: "LICENCE", img: 2, label: "A licence or endorsement from employers or professions" },
      { code: "PORTFOLIO", img: 3, label: "A public portfolio endorsed by peers or the community" },
      { code: "NONE", img: 4, label: "Nothing formal" },
    ],
  },
  S22: {
    kind: "single", col: "WORK", required: false, band: "first", own: "Add your own",
    q: "At {name}, how are learning and work connected?", hint: "Choose one",
    options: [
      { code: "PREP", img: 1, label: "People learn first, then go into work" },
      { code: "EARN", img: 2, label: "People learn while they earn a living" },
      { code: "WORKIS", img: 3, label: "The work itself is where people learn" },
      { code: "OWNSAKE", img: 4, label: "People learn for its own sake, not for a living" },
    ],
  },
  S24: {
    kind: "single", col: "TECH_Q1", required: false, band: "first", ordered: true, noOwn: true,
    q: "At {name}, how much does learning depend on AI and technology?", hint: "Choose one",
    options: [
      { code: "1", img: 1, label: "Very little: people do the work, and AI has a small part" },
      { code: "2", img: 2, label: "People lead, and AI is a daily tool" },
      { code: "3", img: 3, label: "People and AI share the work" },
      { code: "4", img: 4, label: "AI leads, and people guide and examine" },
      { code: "5", img: 5, label: "AI does most of the educational work" },
    ],
  },
  S25: {
    kind: "multi", prefix: "AI", max: 3, required: false, band: "follow", own: "Add your own",
    q: "In which activities does AI have a role?", hint: "Choose up to 3",
    options: [
      { code: "LEARN", img: 1, label: "Helping people learn (explaining, practice, feedback)" },
      { code: "TEACH", img: 2, label: "Supporting those who teach or guide" },
      { code: "EVAL", img: 3, label: "Judging what people have learned (evaluation)" },
      { code: "ADMIN", img: 4, label: "Running the place (administration)" },
      { code: "CONNECT", img: 5, label: "Connecting people with each other and with work" },
    ],
  },
  S27: {
    kind: "multi", prefix: "FIN", max: 2, required: false, band: "first", own: "Add your own",
    q: "When do most people finish their learning?", hint: "Choose up to 2",
    options: [
      { code: "SET", img: 1, label: "After a set length of time (for example, 3 years)" },
      { code: "SHOW", img: 2, label: "When they show they can do what they set out to do" },
      { code: "READY", img: 3, label: "When they decide they are ready" },
      { code: "NONE", img: 4, label: "There is no finish line; people keep coming back" },
    ],
  },
};

// S19: two chip rows (text chips, with the river-stone chip at the end)
export const ASSESSMENT = {
  q: "At {name}, how is learning shown and judged?",
  rows: [
    { id: "show", col: "ASM_SHOW", title: "What do people show?", hint: "Choose up to 2", max: 2, options: [
      { code: "WORK", label: "Work they made" }, { code: "PERF", label: "A performance or demonstration" },
      { code: "TEST", label: "A test" }, { code: "TALK", label: "A talk" } ] },
    { id: "judge", col: "ASM_JUDGE", title: "Who judges it?", hint: "Choose up to 2", max: 2, options: [
      { code: "TEACH", label: "Teachers" }, { code: "PEER", label: "Fellow learners" },
      { code: "SELF", label: "The learners themselves" }, { code: "COMM", label: "People from the community or work" } ] },
  ],
};

// S35: who starts (chips, up to 2), why (first tap = MAIN, then up to 2 ALSO), turning points (up to 3)
export const BEGINS = {
  who: { title: "Who starts {name}?", hint: "Choose up to 2", max: 2, options: [
    { code: "SELF", label: "Me and people close to me" }, { code: "LEARN", label: "A group of learners" },
    { code: "TEACH", label: "Teachers or practitioners" }, { code: "COMM", label: "A community or cooperative" },
    { code: "GOVT", label: "A government body" }, { code: "UNIV", label: "An existing university" },
    { code: "CORP", label: "A company or foundation" } ] },
  why: { title: "Why does {name} start?", hint: "Tap the main reason first. Then add up to 2 more.", max: 3, options: [
    { code: "NEED", label: "A need in the community or society" }, { code: "CRIS", label: "A crisis, such as a flood or job losses" },
    { code: "GAP", label: "Something important is missing in education" }, { code: "MISFIT", label: "Today's education does not work well for many people" },
    { code: "POSS", label: "A new possibility: technology, funding or law" }, { code: "DREAM", label: "A shared idea or dream" } ] },
  turning: { label: "TURNING POINTS", example: "For example: The first group meets to repair homes after a flood.", max: 3 },
};

// ---------- Other screens ----------
export const ROLES = [
  { code: "STU", label: "Student" }, { code: "FAC", label: "Faculty or researcher" }, { code: "ADM", label: "Administrator" },
  { code: "POL", label: "Policymaker" }, { code: "OTH", label: "Other" },
];

export const CONSENT_BULLETS = [
  "This study is part of research at the Department of Design, IIT Hyderabad.",
  "This is an imagination exercise and may take about 25–35 minutes.",
  "We won’t ask your name or contact details. At the end, you’re welcome to leave your email if you’d like updates about this work.",
  "Your answers will be used only for this study. An AI tool will turn your choices into a short description.",
  "Participation is optional and you can leave at any time.",
];

export const OPENING = {
  q: "What would you like to experience at {name} that you can’t find anywhere else?",
  chips: ["I would like to...", "A place where I can...", "Unlike today's colleges, here I..."],
  placeholder: "One sentence is enough.",
};

// PLACEHOLDER: the pack says "the 10 prompts" but does not list them. These ten are written for the build and
// must be approved or replaced by Sal. Place-neutral (no buildings assumed).
export const SPARKS = [
  "Imagine the first morning. What is the first sound you hear?",
  "A learner arrives who has never studied this way. What do they find?",
  "What would you stop doing, if nobody would mind?",
  "Picture a day when nothing is graded. What do people do instead?",
  "Who would you most like to learn from, and where are they?",
  "What does a mistake look like here, and what happens next?",
  "Imagine ten years from now. What do the people who left remember?",
  "What does it cost to take part, and who pays?",
  "A stranger asks what you do all day. What do you say?",
  "What is the smallest thing that would make this feel alive?",
];

export const PEDAGOGY = {
  q: "Picture one important moment of learning at {name}.",
  parts: [
    { id: 1, title: "What are people exploring, practising or creating?", empty: "Add ideas", unit: ["idea", "ideas"] },
    { id: 2, title: "What do learners do, step by step?", empty: "Add steps", unit: ["step", "steps"] },
    { id: 3, title: "Who or what takes part?", empty: "Add people or things", unit: ["person", "people"], prefill: "Filled from your earlier answers" },
    { id: 4, title: "What might people make, understand or change?", empty: "Describe", unit: ["answer", "answers"] },
  ],
  stepExample: "Walk the river bank and map the damage",
  whoNote: "From your earlier answers. Change anything.",
  whoEmpty: "Add the people or things that take part.",
  outcomeChips: ["They make…", "They understand…", "They change…"],
};

export const HALFWAY = {
  badge: "Shape complete", heading: "{name} is taking shape.",
  line: "You’ve imagined something new. A little more, and it comes to life. About 15 minutes more.",
  ask: "Add more detail, or continue to the activities.",
  detail: "Add more detail", cont: "Continue",
};

export const MORE = {
  q: "What more can you tell us about {name}?", hint: "Add one idea that we did not ask about. A few words are enough.",
  placeholder: "For example: Time to rest and play is part of learning here.",
};
export const FIRST_PRACTICE = {
  q: "Someone joins {name} today. What is the first thing they take part in?", hint: "Describe one practice. One sentence is enough.",
  placeholder: "For example: Every learner co-teaches one season with a river elder.",
};
export const YESNO = {
  q: "Do different matters get decided in different ways?", follow: "Which matters, and how?",
  placeholder: "For example: money by an elected board, projects by the people in them.",
};

export const JARS = [
  { code: "P", name: "People", sub: "Those who teach, guide and support" },
  { code: "A", name: "Access", sub: "Low fees, grants and travel support" },
  { code: "S", name: "Spaces", sub: "Studios, labs, workshops and buildings" },
  { code: "K", name: "Knowledge resources", sub: "Books, digital tools, AI and data" },
  { code: "E", name: "Experimentation", sub: "Community work, field work and new projects" },
  { code: "R", name: "Reputation", sub: "Rankings and accreditation" },
];
export const TOKENS = { total: 20, perJar: 10 };
export const JAR_PAIR = {
  P: ["#4F7A55", "#B9D6A2"], A: ["#2F5D7C", "#A9CCE0"], S: ["#2E7F7A", "#A9DCD2"],
  K: ["#2D3E6E", "#F3C66B"], E: ["#8A4F2E", "#E8C9A0"], R: ["#A23D52", "#F2BCB2"],
};

export const PRACTICES = [
  { code: "LECT", label: "Lectures" }, { code: "EXAM", label: "Exams and grades" },
  { code: "SEM", label: "Semesters and timetables" }, { code: "DEG", label: "Degrees and certificates" },
  { code: "DEPT", label: "Academic departments" }, { code: "ENTRY", label: "Entry requirements" },
  { code: "CAMPUS", label: "A single campus" }, { code: "ROLES", label: "Fixed roles: some only teach, others only learn" },
];

export const TENSIONS = [
  { code: "STAB", a: "Stability", b: "Change" }, { code: "OPEN", a: "Open to all", b: "Selective" },
  { code: "FREE", a: "Freedom", b: "Shared direction" }, { code: "DEPTH", a: "Depth", b: "Breadth" },
  { code: "LOCAL", a: "Local roots", b: "Global reach" }, { code: "FLOW", a: "Moving freely", b: "Growing together" },
  { code: "WORTH", a: "Well-paid work", b: "Work worth doing" },
];

// The 12 statements are fixed research items (spec 3). Do not change their words. Item codes are never shown.
export const STATEMENTS = [
  { code: "CL3", scale: "EEA", text: "Programmes run outside accredited/approved institutions can still be intellectually rigorous." },
  { code: "CL7", scale: "EEA", text: "Alternative learning spaces, such as maker communities or folk schools, can be as intellectually serious as conventional colleges." },
  { code: "AO1", scale: "EEA", text: "I am curious about how people learn outside conventional universities." },
  { code: "AO7", scale: "EEA", text: "I find community-based and other alternative models of learning intellectually stimulating." },
  { code: "CI1", scale: "EEA", text: "If a programme matched my interests, I would seriously consider it even if it did not lead to a conventional degree or a Government-validated certificate." },
  { code: "CI3", scale: "EEA", text: "I would speak up in my institution or community for recognising non-mainstream learning or learning that happens outside the institution." },
  { code: "CrI2", scale: "CIO", text: "Mainstream higher education often values degrees or credentials more than real learning." },
  { code: "CrI3", scale: "CIO", text: "For many students, the structure of conventional higher education is a potential obstacle to learning." },
  { code: "CrI4", scale: "CIO", text: "It is worth asking whether the present ways of learning and degree provisions in institutions serve all students fairly." },
  { code: "FI1", scale: "CIO", text: "I find it worthwhile to think about what universities could look like in very different forms." },
  { code: "FI3", scale: "CIO", text: "Experimental ideas about what education could become feel worth exploring." },
  { code: "FI4", scale: "CIO", text: "I am drawn to imagining new forms of education that do not yet exist but could become possible." },
];
export const SCALE = ["Strongly disagree", "Disagree", "Neither agree nor disagree", "Agree", "Strongly agree"];

export const REFLECTION = {
  hint: "A few words are enough.",
  q1: "What did you find interesting or enjoyable in this re/imagining, and where did it stretch your mind?",
  q2: "What was difficult, or where did your ideas clash?",
};

export const POSTCARD = {
  hint: "Write the headline that {name} sends back to today.",
  label: "Your 2040 headline", example: "For example: River town graduates now advise the national water mission",
  skip: "If you skip it, a line from your summary is used.", max: 90,
  thanks: "Thank you for contributing to the imagination exercise on new learning models.",
};

export const ALIVE = {
  heading: "{name} is alive!", line: "Thank you for imagining it. May it find its way into the world.",
};

// S43 About this study: placeholders until the research team supplies the final text (the pack marks these as theirs).
export const ABOUT = [
  { h: "The study", p: "[Study purpose, team, partner logos and ethics approval number — added by the research team]" },
  { h: "AI and your answers", p: "An AI tool turns your choices into a short description of your learning space. [Provider and data handling — added by the research team]" },
  { h: "Contact", p: "[Study email — added by the research team]" },
];

// Short everyday sentences for the Halfway summary (no AI, spec S17) and for the fallback list if the AI fails.
export const SENTENCES = {
  GOV_Q1: { LEAD: "One person or a small leadership team makes most decisions.", ELECT: "An elected group makes most decisions.", AFFECT: "The people that each decision affects make most decisions.", ALL: "Everyone together makes most decisions." },
  MEM_Q1: { ANY: "Anyone can join.", COND: "People who meet set conditions can join.", INVITE: "People that members invite can join." },
  MEM_Q2: { ENROL: "by enrolling in a programme", CONTRIB: "by what they contribute", PROJECT: "for the length of a project", CORE: "as a core member with a wider circle around them" },
  ORG: { COURSE: "through set courses and semesters", PROJ: "around real problems", GROUP: "in small groups that stay together", APPR: "alongside a practitioner", SELF: "on one's own, with guidance" },
  PLC: { CLASS: "in classrooms", STUDIO: "in studios, workshops and labs", WORK: "in workplaces", PUBLIC: "in the community", HOME: "at home", OUT: "outdoors", ONLINE: "online" },
};

export const ALL_SCREENS = [...ORDER, "S43", "S44", "S45", "S46", "S47"];
