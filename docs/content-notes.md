# cards3 content notes (transcribed from storyboard images; spec = files/01_Design_Spec.docx)

Decisions (user, 23 Nov 2026): fresh build on cards2 stack (React+Vite, Vercel api/, Neon); rebuild researcher dashboard for new codes;
AI summary via Claude API (key set by user in Vercel env, never in chat); email saved only (separate table), nothing sent.

## Screen wording (verbatim from storyboard; [Name] = participant's working name)
S01 sub: A SPECULATIVE DESIGN SPACE FOR NEW LEARNING MODELS IN HIGHER EDUCATION | H1 "Imagine new ways and places for learning" | line "It can be a college, a university, a network, a space, or something new." | btn "Start designing" | "About 25–35 minutes"
S02 "Before you start" bullets:
 - This study is part of research at the Department of Design, IIT Hyderabad.
 - This is an imagination exercise and may take about 25–35 minutes.
 - We won’t ask your name or contact details. At the end, you’re welcome to leave your email if you’d like updates about this work.
 - Your answers will be used only for this study. An AI tool will turn your choices into a short description.
 - Participation is optional and you can leave at any time.
 checkbox "I am 18 or older and agree to take part." | "Which describes you best?" "Shown after you agree." chips: Student, Faculty or researcher, Administrator, Policymaker, Other | link "About this study" | btn "Continue"
S03 "Give your learning space a working name" | "You can change it later." | placeholder "University of Elsewhere" | left-panel card label "YOUR LEARNING SPACE"
S04 "What would you like to experience at [Name] that you can’t find anywhere else?" chips "I would like to..." "A place where I can..." "Unlike today's colleges, here I..." | placeholder "One sentence is enough." | pill "✦ Need a spark?"
S05 "Well begun. Who is the first learner to walk into [Name]?" "Picture one person. Choose up to 3."
   Starting out — Just finished school, first in their family to go to college, or in college but wanting something different
   Learning while working — Works and studies, has to earn while learning, or wants to change career
   Coming back — Returning after a long break, left college without finishing, or fitting learning around family
   Finding a way in — From a village or small town, new to the place, learning in another language, or living with a disability or long-term health condition
   Life-wide learning — Already an expert who keeps learning, or retired
   own: "Describe your own"
 NOTE S05 uses "walk into" (spec says avoid new text assuming building; this is storyboard wording - flag to Sal)
S06 GOVERNANCE "At [Name], who makes most decisions?" Choose one. options (shuffled): One person or a small leadership team / An elected group / The people that each decision affects / Everyone together / Add your own
   Left-panel topic titles: How decisions are made | Joining and belonging | People you learn, work or live with | How learning is organised | Where learning happens | A learning moment
S07 GOVERNANCE "Do different matters get decided in different ways?" Yes/No (full-width pills) -> "Which matters, and how?" placeholder "For example: money by an elected board, projects by the people in them." Skip
S08 MEMBERSHIP "Who can join [Name]?" Choose one. Anyone / People who meet set conditions / People that members invite / Add your own
S09 MEMBERSHIP "How do people take part in [Name]?" Choose up to 2. By enrolling in a programme / By what they contribute / For the length of a project / As a core member with a wider circle around them / Add your own. Skip
S10 EDUCATORS AND ROLES "At [Name], who helps people learn?" "Tap the group that helps most often first. Then add up to 2 more." badges MOST OFTEN / ALSO. Academic teachers, Practitioners from work, Artists and makers, Community knowledge holders, Fellow learners, Visiting experts, Family and neighbours; checkbox "No single group helps most often"; Add your own
S12 "What roles do the people you chose play at [Name]?" "Choose up to 3" ; grey "You chose: A · B · C" ; Explain, Guide, Challenge and give feedback, Judge what people achieved, Support and connect, Add your own. Skip
S13 LEARNING ORGANISATION "At [Name], how is learning shaped?" Choose up to 2. (5 options + own)
S15 LEARNING SPACES "Where does learning happen at [Name]?" "Tap the main place first. Then add up to 2 more." badges MAIN / ALSO. Add your own
Progress arrival toasts (dark pill at top of painting): after stage 1 "[Name] has a name and a purpose."; before stage 4 "One last stretch: bring it to life."
Top bar: "Topics" pill + "?" circle. Footer: "‹ Back" left; "Skip" underlined link + "Next" pill right.
S36/S37 intro: "Almost there. While we bring [Name] together, 12 quick questions about you." "How much do you agree with each statement?" Items numbered; 5 radio columns with labels.
 1 Programmes run outside accredited/approved institutions can still be intellectually rigorous.
 2 Alternative learning spaces, such as maker communities or folk schools, can be as intellectually serious as conventional colleges.
 3 I am curious about how people learn outside conventional universities.
 4 I find community-based and other alternative models of learning intellectually stimulating.
 5 If a programme matched my interests, I would seriously consider it even if it did not lead to a conventional degree or a Government-validated certificate.
 6 I would speak up in my institution or community for recognising non-mainstream learning or learning that happens outside the institution.
 (7-12: read from slide 36 image)

## Batch 2 (S14, S17, S18-S27, S30-S33)
S14 PEDAGOGY "Picture one important moment of learning at [Name]." Panels (accordion, one open): 
  1 "What are people exploring, practising or creating?" (text rows; sample "Mapping and restoring the river bank"; spark pill in box; "Add an idea") closed status "Add ideas"/"2 ideas"
  2 "What do learners do, step by step?" status "Add steps"; Step rows; example grey "Walk the river bank and map the damage"; "Add a step"
  3 "Who or what takes part?" status "Filled from your earlier answers"; chips from S10; "From your earlier answers. Change anything."; suggested chip "AI tools"; empty "Add the people or things that take part."
  4 "What might people make, understand or change?" status "Describe"; starter chips "They make…", "They understand…", "They change…"
S17 badge "✓ Shape complete" | "[Name] is taking shape." | "You’ve imagined something new. A little more, and it comes to life. About 15 minutes more." | painting | 3 bullet summary lines (e.g. "An elected group makes most decisions." / "Anyone can join. People take part by what they contribute." / "Learning happens around real problems, mostly in the community.") | "Add more detail, or continue to the activities." | outline pill "Add more detail" + primary "Continue"
S18 DISCIPLINARITIES "At [Name], how do subjects come together?" Choose one. 
S19 ASSESSMENT "At [Name], how is learning shown and judged?" rows: "What do people show?" Choose up to 2: Work they made | A performance or demonstration | A test | A talk | + Add your own ; "Who judges it?" Choose up to 2: Teachers | Fellow learners | The learners themselves | People from the community or work | + Add your own
S20 CREDENTIALS "What do people leave [Name] with?" Choose one. (own card replaces)
S22 LEARNING AND WORK "At [Name], how are learning and work connected?" Choose one.
S24 TECHNOLOGY AND AI "At [Name], how much does learning depend on AI and technology?" Choose one. (pie scene fills gold 1..5; ordered, no shuffle)
S25 "In which activities does AI have a role?" Choose up to 3.
S27 TIME AND PATHWAYS "When do most people finish their learning?" Choose up to 2.
S30 (no label) "Where does [Name] put its effort and resources?" "Place all 20 tokens. Give more to what matters most. One priority can get up to 10." token dots row (20) + "n tokens left"; rows: People — Those who teach, guide and support | Access — Low fees, grants and travel support | Spaces — Studios, labs, workshops and buildings | Knowledge resources — Books, digital tools, AI and data | Experimentation — Community work, field work and new projects | Reputation — Rankings and accreditation; − n + ; dots under each row; link "Start over"
S31 FAMILIAR PRACTICES "Which familiar practices would [Name] keep, change or drop?" "Choose one for each. Skip any you’re not sure about." "n of 8 answered". 1 Lectures 2 Exams and grades 3 Semesters and timetables 4 Degrees and certificates 5 Academic departments 6 Entry requirements 7 A single campus 8 Fixed roles: some only teach, others only learn. Keep|Change|Drop; Change opens field (ex "Short talks inside projects"); "Add a practice"
S33 TENSIONS "Which tensions does [Name] have to balance?" "Choose up to 2. Then show which way it leans." chips: Stability ↔ Change | Open to all ↔ Selective | Freedom ↔ Shared direction | Depth ↔ Breadth | Local roots ↔ Global reach | Moving freely ↔ Growing together | Well-paid work ↔ Work worth doing | Add your own. Guidance "Move the ball towards the side [Name] leans to." seesaw card per pair (poles top left/right; status "Leans towards X"/"Strongly towards X"/"Balanced"). Below: "Say more" textarea placeholder "What makes these hard to balance?"  (NOT in spec data list -> store as TRD_note; flag to Sal)
Left-panel topic titles (Deepen): How subjects meet | Showing and recognising learning | Learning and work | Technology and AI | Time and pathways | Anything else | Effort and resources | Familiar practices | First practice | Tensions to balance | How it begins
Bring to life panel items: About you | Meet [Name] | Looking back on your re/imagining | A postcard from 2040

## Batch 3 (S29, S32, S35, S37-S39)
S29 ANYTHING ELSE "What more can you tell us about [Name]?" "Add one idea that we did not ask about. A few words are enough." placeholder "For example: Time to rest and play is part of learning here."
S32 FIRST PRACTICE "Someone joins [Name] today. What is the first thing they take part in?" "Describe one practice. One sentence is enough." placeholder "For example: Every learner co-teaches one season with a river elder."
S35 label "WHERE THE RIVER BEGINS" "Who starts [Name]?" Choose up to 2. chips: Me and people close to me | A group of learners | Teachers or practitioners | A community or cooperative | A government body | An existing university | A company or foundation | Add your own
   "Why does [Name] start?" "Tap the main reason first. Then add up to 2 more." chips (MAIN/ALSO badge inside chip): A need in the community or society | A crisis, such as a flood or job losses | Something important is missing in education | Today's education does not work well for many people | A new possibility: technology, funding or law | A shared idea or dream | Add your own
   label "TURNING POINTS" "Turning point 1" placeholder "For example: The first group meets to repair homes after a flood." | "Add turning point" (up to 3)
   (WHO codes: SELF, LEARN, TEACH, COMM, GOVT, UNIV, CORP, OWN; WHY: NEED, CRIS, GAP, MISFIT, POSS, DREAM, OWN — order matches)
S37 heading "6 more" | "How much do you agree with each statement?"
 7 Mainstream higher education often values degrees or credentials more than real learning.
 8 For many students, the structure of conventional higher education is a potential obstacle to learning.
 9 It is worth asking whether the present ways of learning and degree provisions in institutions serve all students fairly.
 10 I find it worthwhile to think about what universities could look like in very different forms.
 11 Experimental ideas about what education could become feel worth exploring.
 12 I am drawn to imagining new forms of education that do not yet exist but could become possible.
 (item codes in order: S36 CL3 CL7 AO1 AO7 CI1 CI3 ; S37 CrI2 CrI3 CrI4 FI1 FI3 FI4)
S38 "Meet [Name]" + pencil icon; serif (Fraunces) paragraph; box "Would you like to change the name of [Name]?" links "Edit name" "Edit text"; primary "This is [Name]". Sample AI text style: present tense, plain.
S39 label REFLECTION "Looking back on your re/imagining" "A few words are enough." Q1 "What did you find interesting or enjoyable in this re/imagining, and where did it stretch your mind?" Q2 "What was difficult, or where did your ideas clash?" Skip.

## Batch 4 (S40, S42-S47)
S40 "A postcard from 2040" | "Write the headline that [Name] sends back to today." | postcard front preview (top) + back preview (below, live headline in Kalam) | label "Your 2040 headline" placeholder "For example: River town graduates now advise the national water mission" | helper "If you skip it, a line from your summary is used." | primary "Bring it to life". Left panel for S40 has NO painting band on main area.
 Back: headline (Kalam) left; divider; postmark circle "ELSEWHERE 2040"; stamp = launch painting (dotted perforated edge); "From: [Name], 2040" "To: Today"; two address lines; bottom-left small "Thank you for contributing to the imagination exercise on new learning models."
S42 painting dusk with lights (golden dots) | "[Name] is alive!" | "Thank you for imagining it. May it find its way into the world." | postcard (back up) | "↻ Turn over" link | primary full-width "Download postcard" | links "Email it to me" (left) "Invite another imaginator" (right). No left panel.
S43 About this study (modal/page, grey-blue painting band): headings "The study" [Study purpose, team, partner logos and ethics approval number — added by the research team] ; "AI and your answers" "An AI tool turns your choices into a short description of your learning space. [Provider and data handling — added by the research team]" ; "Contact" [Study email — added by the research team]; "Close" pill. => PLACEHOLDERS to keep until Sal supplies.
S45 offline: painting misty grey; "You're offline" "Your answers are safe on this device. They will be sent when the connection returns." primary "Try again" (right). Left panel + progress stay.
S46 welcome back: launch painting; "Welcome back to [Name]" "You stopped at: [everyday topic title]." link "Start a new one instead"; primary "Continue".
S47 saving: beside name in left card/top: dot glossy->matte + "Saved" fades in then out; no spinner. Missing answer line (accent-coloured text, not red) above footer right: "Choose one to continue". Pick limit: "Up to 3. Tap one to swap." Own option "n / 50".
