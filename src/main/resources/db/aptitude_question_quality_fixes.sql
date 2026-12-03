-- Task 5.4.2: Narrowly scoped, idempotent SQL updates for:
-- 1. Three wording clarifications (Logical Reasoning ambiguity + plain-text "quoted" target references)
-- 2. Option permutations across tests 40-44 to eliminate repeated 4-answer cycles while maintaining exact 5/5/5/5 balance.
-- Preserves all question IDs, test IDs, test_id = 1 / question_id 1..20, results, and attempts.

-- ============================================================================
-- 1. Wording corrections (question_id 147, 162, 174)
-- ============================================================================
UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.question_text = 'Every candidate shortlisted for Round 2 solved at least two coding problems. Arjun solved fewer than two coding problems. What must be true?'
WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
  AND q.question_text = 'Every candidate shortlisted for Round 2 solved at least two coding problems. Arjun did not solve two coding problems. What must be true?';

UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.question_text = 'Improve the quoted phrase ("did not went") in the sentence: "He did not went to the office yesterday due to heavy rain."'
WHERE t.title = 'Verbal Ability Practice Test'
  AND q.question_text = 'Improve the underlined phrase: "He did not went to the office yesterday due to heavy rain."';

UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.question_text = 'Improve the quoted portion ("to collaborate effectively") for parallelism: "The internship requires strong analytical thinking, clear communication, and to collaborate effectively."'
WHERE t.title = 'Verbal Ability Practice Test'
  AND q.question_text = 'Improve the underlined portion for parallelism: "The internship requires strong analytical thinking, clear communication, and to collaborate effectively."';

-- ============================================================================
-- 2. Option permutations (guarded by prior correct_answer so reruns are no-ops)
-- ============================================================================

-- Test: Quantitative Aptitude — Intermediate & Advanced (Q100: C->B, Q101: A->C, Q116: B->A)
UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.option_b = '3/4', q.option_c = '1/2', q.correct_answer = 'B'
WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
  AND q.question_text = 'Two fair coins are tossed simultaneously. What is the probability of getting at least one head?'
  AND q.correct_answer = 'C';

UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.option_a = '24', q.option_c = '60', q.correct_answer = 'C'
WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
  AND q.question_text = 'In how many distinct ways can all the letters of the word APPLE be arranged?'
  AND q.correct_answer = 'A';

UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.option_a = '3:2', q.option_b = '2:3', q.correct_answer = 'A'
WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
  AND q.question_text = 'Two grades of rice costing Rs. 40/kg and Rs. 55/kg are blended and sold at Rs. 55.20/kg for a 20% profit. In what ratio were they mixed?'
  AND q.correct_answer = 'B';

-- Test: Logical Reasoning Practice Test (Q119: D->A, Q124: C->D, Q125: A->C)
UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.option_a = '15 m East', q.option_d = '10 m East', q.correct_answer = 'A'
WHERE t.title = 'Logical Reasoning Practice Test'
  AND q.question_text = 'Rahul walks 10 m North, turns right and walks 15 m, then turns right and walks 10 m. How far and in which direction is he from the starting point?'
  AND q.correct_answer = 'D';

UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.option_c = '88', q.option_d = '85', q.correct_answer = 'D'
WHERE t.title = 'Logical Reasoning Practice Test'
  AND q.question_text = 'If A=1, B=2, ..., Z=26 and CLOUD is coded as 55, what is the code for STORM?'
  AND q.correct_answer = 'C';

UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.option_a = 'Brother', q.option_c = 'Uncle', q.correct_answer = 'C'
WHERE t.title = 'Logical Reasoning Practice Test'
  AND q.question_text = 'A is the brother of B, B is the sister of C, and D is the son of C. How is A related to D?'
  AND q.correct_answer = 'A';

-- Test: Logical Reasoning — Analytical & Puzzles (Q142: D->C, Q149: B->A, Q152: C->D, Q155: A->B)
UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.option_c = 'C', q.option_d = 'D', q.correct_answer = 'C'
WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
  AND q.question_text = 'Six friends A, B, C, D, E, and F sit around a circular table facing the center. A sits opposite D, B sits to the immediate right of A, C sits directly between B and D, and E sits opposite B. Who sits opposite F?'
  AND q.correct_answer = 'D';

UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.option_a = '22', q.option_b = '19', q.correct_answer = 'A'
WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
  AND q.question_text = 'Observe the number triples: (4, 6 -> 20), (5, 7 -> 24), (8, 3 -> ?). What replaces the question mark?'
  AND q.correct_answer = 'B';

UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.option_c = 'B', q.option_d = 'D', q.correct_answer = 'D'
WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
  AND q.question_text = 'Seven people sit in seats 1 to 7 facing North. C is at the center (seat 4). A is immediately right of C, B is at seat 7, E sits directly between A and B, F sits directly between G and C, and D is immediately left of G. Who sits at seat 1?'
  AND q.correct_answer = 'C';

UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.option_a = '15', q.option_b = '10', q.correct_answer = 'B'
WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
  AND q.question_text = 'In a survey of 100 developers, everyone knows at least one of Java or Python. 65 know Java and 55 know Python. Half of those who know both also know Go. How many developers know Java, Python, and Go?'
  AND q.correct_answer = 'A';

-- Test: Verbal Ability Practice Test (Q160: B->A, Q165: D->A, Q166: A->D, Q174: A->B)
UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.option_a = 'Very rarely', q.option_b = 'Every single day', q.correct_answer = 'A'
WHERE t.title = 'Verbal Ability Practice Test'
  AND q.question_text = 'What does the idiom "once in a blue moon" mean?'
  AND q.correct_answer = 'B';

UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.option_a = 'Aggravate', q.option_d = 'Alleviate', q.correct_answer = 'A'
WHERE t.title = 'Verbal Ability Practice Test'
  AND q.question_text = 'Choose the word most opposite in meaning to MITIGATE.'
  AND q.correct_answer = 'D';

UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.option_a = 'Celebrate an unexpected promotion', q.option_d = 'Work or study late into the night', q.correct_answer = 'D'
WHERE t.title = 'Verbal Ability Practice Test'
  AND q.question_text = 'What does the idiom "burn the midnight oil" mean?'
  AND q.correct_answer = 'A';

UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.option_a = 'collaborating with effectively', q.option_b = 'effective collaboration', q.correct_answer = 'B'
WHERE t.title = 'Verbal Ability Practice Test'
  AND q.question_text = 'Improve the quoted portion ("to collaborate effectively") for parallelism: "The internship requires strong analytical thinking, clear communication, and to collaborate effectively."'
  AND q.correct_answer = 'A';

-- Test: Verbal Ability — Comprehension & Para-Jumbles (Q177: A->C, Q183: B->A, Q194: C->B)
UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.option_a = 'ambiguously', q.option_c = 'effortlessly', q.correct_answer = 'C'
WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
  AND q.question_text = 'Complete the sentence: "Because the instructions were remarkably clear, even first-time users completed the setup ___."'
  AND q.correct_answer = 'A';

UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.option_a = 'S P R Q', q.option_b = 'P S R Q', q.correct_answer = 'A'
WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
  AND q.question_text = 'Arrange into a coherent paragraph: P. Early prototypes were expensive and bulky, limiting them to labs. Q. Today, tiny sensors track heart rate and sleep seamlessly on a wristwatch. R. Over the past decade, advances in miniaturization drastically lowered costs. S. Wearable health technology has evolved rapidly from niche lab tools into everyday devices.'
  AND q.correct_answer = 'B';

UPDATE aptitude_questions q
JOIN aptitude_tests t ON t.test_id = q.test_id
SET q.option_b = 'glib', q.option_c = 'empirical', q.correct_answer = 'B'
WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
  AND q.question_text = 'Choose the word that fits best: "Unlike ___ promises that collapse under scrutiny, credible career guidance acknowledges trade-offs, preparation time, and iterative setbacks."'
  AND q.correct_answer = 'C';
