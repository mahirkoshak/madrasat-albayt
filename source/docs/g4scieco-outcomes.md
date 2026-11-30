# Grade 4 science, «الأنظمة البيئية»: outcomes, questions and misconceptions

Unit file: `src/units/g4scieco.js`. Prepared 30 Nov 2026 (steps 1, 2 and 6 of the "deeper, not bigger" plan).

## Sources

| What | Found? | Source |
|---|---|---|
| Official learning outcomes | Yes | ETEC (هيئة تقويم التعليم والتدريب), *وثيقة نواتج التعلم للاختبارات الوطنية 2026*, natural sciences, domain 3-1-5. The grade-6 outcomes cover the whole grade 4–6 band; there are no separate grade-4 outcomes. media.etec.gov.sa/media/sszdnh2h |
| Teacher's guide (دليل المعلم) | **No** | Not publicly available; it is given to teachers through the Ministry's platforms. Lesson objectives were not taken from memory. If the guide can be obtained, compare its lesson objectives with the matrix below. |
| NCC standards documents | Not used | The ETEC outcomes document is the official, public statement of what is tested. |
| Misconceptions | Yes | Original studies, listed at the end. |

## Matrix: outcome → current content and questions → gaps

Outcome codes are ETEC grade 6, science 3-1-5. Questions marked **new** replace weaker ones.

| Outcome | Lesson content | Questions | Gap |
|---|---|---|---|
| **1-3-1-5-6.1** Describe the community and its populations | Lesson 1: organism → population → community → ecosystem; habitat | e4, e52 **new**, e36, e39, e9 | None |
| **1-3-1-5-6.2** Relations between organisms, and their interaction with non-living parts | Lesson 2: food, predators, competition. Lesson 1 defines abiotic factors but **has no example of one affecting living things** | e51 **new**, e58 **new** | **Lesson text gap:** no worked example of an abiotic factor changing a population (e.g. light, water). Questions now test it; the lesson doesn't teach it yet. |
| **1-3-1-5-6.3** Effect of changes in a community on the survival of species | Lesson 3: changes, extinction | e56 **new** (+why), e57 **new**, e27, e34 | None |
| **2-3-1-5-6.1** Living and non-living components and how they interact | Lesson 1 | e1, e49 **new** (+why), e50 **new**, e35, e11 | None |
| **2-3-1-5-6.2** Causes of habitat change and their effects | Lesson 3: nature, living things, humans | e28, e47, e45 | None |
| **2-3-1-5-6.3** Identify resulting problems and judge whether solutions are enough | Lesson 3: protecting the environment | e48 | **Gap:** no question asks the child to judge whether a solution is enough, only to recognise one. |
| Outcome 2 stem: effect of resource availability | Lesson 2: competition | e58 **new**, e51 **new** | None |
| **3-3-1-5-6.1** Matter cycling and energy transfer through food chains; roles (producer, consumer, decomposer, predator, prey) | Lesson 2 | e13, e15, e23, e55 **new**, e16, e59 **new** (+why), e25, e43, e60 **new**, e61 **new**, e42, e44, e22 (+why), e24 | None |
| **3-3-1-5-6.2** Classify organisms as self-feeding / not self-feeding (ذاتية / غير ذاتية التغذية) | Lesson 2 uses «منتج / مستهلك» | e54 **new** (+why), e41 | **Vocabulary gap:** the official terms ذاتية التغذية / غير ذاتية التغذية don't appear in the unit. |
| **4-3-1-5-6.1** Physical factors that affect survival in particular habitats | Lesson 1: biomes | e8, e53 **new**, e38 | None |
| **4-3-1-5-6.2** Predict how organisms will change when their environment changes | Lesson 3 (the chapter's skill is التوقع) | e56, e57, e62 **new** (+why) | None |
| **4-3-1-5-6.3** Structural and behavioural adaptations | Not in this unit | — | Covered in the grade 3 and grade 5 ecosystem units, not here. Matches the book. |
| **5-3-1-5-6.1** Human impact, positive and negative | Lesson 3 | e26, e46, e31, e63 **new** | Before this change only negative impact was tested; e63 adds a positive one. |
| **5-3-1-5-6.3** Propose solutions to protect the environment | Lesson 3 | e48 | **Partial:** recognition only; the child never proposes a solution. |

**Content that serves no official outcome:** diet labels (آكل أعشاب / لحوم / قارت) and biome names (التندرا…) go beyond the outcome wording, but they are in the textbook the child is tested on at school, so they stay.

## What changed in the questions (48 → 44)

- **Removed (19):** e2, e3, e5, e6, e7, e10, e12, e14, e17, e18, e19, e20, e21, e29, e30, e32, e33, e37, e40. These were duplicates, or definition recall that a diagnostic question now covers.
- **New (15):** e49–e63. All are applied situations, not definitions.
- **Changed:** e22 has new options built on misconception M7.
- **«لماذا؟» second step (7 questions):** e49, e52, e54, e56, e59, e22, e62. After a right answer, the child answers a short "why?". A right answer for a wrong reason shows up there. The step is recorded separately (`<id>w`).
- **Every wrong option** now has its own explanation of the idea behind it, and a tag (`mc`) naming the misconception. The first wrong pick is counted per child in `learn.tags`, ready for the analysis step.

## Misconception catalogue

| ID | Misconception | Questions | Source |
|---|---|---|---|
| M1 | Living = moves or gives energy (sun, wind and fire are alive; plants, fungi and seeds are not) | e49, e50, e35, e49w | Tamir, Gal-Choppin & Nussinovitz (1981), *JRST* 18(3) 241–248; Stavy & Wax (1989), *Human Development* 32, 88–94 |
| M2 | Plants take ready-made food from soil, fertiliser or water | e54, e54w, e13, e51, e59w | Wandersee (1983), cross-age study of photosynthesis misconceptions, *Proc. Int. Seminar on Misconceptions*, Cornell |
| M3 | The food-chain arrow means "eats", or is read backwards | e55, e15, e44 | Preston (2018), *American Biology Teacher* 80(5) 331–338 |
| M4 | Big, fierce animals eat meat; small, gentle ones eat plants | e60, e61, e58, e55, e22w | Gallegos, Jerezano & Flores (1994), *JRST* 31(3), children in grades 3–5 |
| M5 | A change affects only what is directly linked, or changes everything in the same direction | e56, e56w, e57, e51 | Griffiths & Grant (1985), *JRST* 22(5) 421–436; Grotzer & Basca (2003), *J. Biol. Educ.* 38(1) 16–29 |
| M6 | The top predator eats everything below it | e57 | Griffiths & Grant (1985) |
| M7 | Energy grows or collects going up the chain or pyramid, or is reused | e22, e22w, e24 | Lin & Hu (2003), *IJSE* 25(12) 1529–1544 |
| M8 | Dead things disappear on their own or are broken by wind and rain, with no decomposers | e59, e59w | Leach, Driver, Scott & Wood-Robinson (1996a), *IJSE* 18(1) 19–34 |
| M9 | An organism changes its body or diet because it needs to | e56, e58, e62, e62w | Engel Clough & Wood-Robinson (1985), *J. Biol. Educ.* 19(2) 125–130 |
| M10 | Thinking about one individual instead of a population | e52 | Leach, Driver, Scott & Wood-Robinson (1996b), *IJSE* 18(2) 129–141 |
| M11 | Two animals are unrelated unless one eats the other (competition not seen) | e58 | Leach et al. (1996b) |

**Not documented (tag `U`):** wrong options that are vocabulary mix-ups (e.g. population vs community), and the options in e53 and e63. I found no study of these as misconceptions in this age group, so they are marked as such rather than given an invented label.

## Not done yet (by request)

Steps 3–5 (answer log export, pre-check and delayed check, analysis) and a teacher review. The gaps above are recorded but not filled: filling the lesson-text gap for 1-3-1-5-6.2 means adding content, which waits for your decision.
