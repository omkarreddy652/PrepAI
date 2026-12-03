-- Idempotent additive seed script for PrepAI Aptitude Question Bank
-- Target bank: 6 tests, 120 questions across 3 categories (Quantitative Aptitude, Logical Reasoning, Verbal Ability).
-- Preserves existing test_id = 1, question_id 1..20, and all existing aptitude_test_results / aptitude_attempts.
-- Safe on both an empty database (seeds all 6 tests / 120 questions) and the populated database (adds only the 5 new tests / 100 questions).

-- ============================================================================
-- 1. Existing Baseline Test (Clean-DB Fallback Only): Quantitative Aptitude Practice Test (20 questions: 11 Easy, 9 Medium)
-- ============================================================================
INSERT INTO aptitude_tests (title, description, category, total_questions, duration_minutes, created_at)
SELECT
  'Quantitative Aptitude Practice Test',
  'Practice test covering basic quantitative aptitude questions.',
  'Quantitative Aptitude',
  20,
  30,
  NOW(6)
WHERE NOT EXISTS (
  SELECT 1 FROM aptitude_tests WHERE test_id = 1 OR title = 'Quantitative Aptitude Practice Test'
);

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'What is 15% of 200?', '20', '25', '30', '35', 'C', '15% of 200 = (15/100) × 200 = 30.', 'Easy', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND (aq.question_id = 1 OR aq.question_text = 'What is 15% of 200?'))
LIMIT 1;

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'What is the average of 10, 20, and 30?', '15', '20', '25', '30', 'B', 'Average = (10 + 20 + 30) / 3 = 20.', 'Easy', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'What is the average of 10, 20, and 30?')
LIMIT 1;

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'A number is increased from 80 to 100. What is the percentage increase?', '20%', '25%', '30%', '40%', 'B', 'Increase = 100 - 80 = 20. Percentage increase = (20/80) × 100 = 25%.', 'Medium', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'A number is increased from 80 to 100. What is the percentage increase?')
LIMIT 1;

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'If 5 pens cost ₹60, what is the cost of 8 pens at the same rate?', '₹84', '₹90', '₹96', '₹100', 'C', 'Cost of one pen = 60/5 = ₹12. Cost of 8 pens = 8 × 12 = ₹96.', 'Easy', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'If 5 pens cost ₹60, what is the cost of 8 pens at the same rate?')
LIMIT 1;

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'A train travels 150 km in 3 hours. What is its average speed?', '40 km/h', '45 km/h', '50 km/h', '60 km/h', 'C', 'Average speed = Distance / Time = 150/3 = 50 km/h.', 'Easy', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'A train travels 150 km in 3 hours. What is its average speed?')
LIMIT 1;

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Find the simple interest on Rs. 5000 at 8% per annum for 2 years.', 'Rs. 600', 'Rs. 700', 'Rs. 800', 'Rs. 900', 'C', 'SI = (P x R x T) / 100 = 800.', 'Easy', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Find the simple interest on Rs. 5000 at 8% per annum for 2 years.')
LIMIT 1;

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'The ratio of two numbers is 3:5 and their sum is 64. Find the larger number.', '24', '32', '40', '48', 'C', 'Total parts = 8. One part = 64/8 = 8. Larger number = 5 x 8 = 40.', 'Easy', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'The ratio of two numbers is 3:5 and their sum is 64. Find the larger number.')
LIMIT 1;

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'If 12 workers complete a job in 10 days, how many days will 15 workers take?', '6 days', '8 days', '10 days', '12 days', 'B', 'Workers x Days = Constant. 12 x 10 / 15 = 8 days.', 'Medium', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'If 12 workers complete a job in 10 days, how many days will 15 workers take?')
LIMIT 1;

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'A car travels 240 km in 4 hours. What is its average speed?', '40 km/h', '50 km/h', '60 km/h', '80 km/h', 'C', 'Speed = Distance / Time = 240 / 4 = 60 km/h.', 'Easy', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'A car travels 240 km in 4 hours. What is its average speed?')
LIMIT 1;

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'An item is purchased for Rs. 800 and sold for Rs. 920. Find the profit percentage.', '10%', '12%', '15%', '20%', 'C', 'Profit = 120. Profit percentage = (120/800) x 100 = 15%.', 'Medium', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'An item is purchased for Rs. 800 and sold for Rs. 920. Find the profit percentage.')
LIMIT 1;

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'A shirt marked at Rs. 1200 is sold at a discount of 25%. Find its selling price.', 'Rs. 800', 'Rs. 850', 'Rs. 900', 'Rs. 950', 'C', 'Selling price = 1200 x 75/100 = Rs. 900.', 'Easy', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'A shirt marked at Rs. 1200 is sold at a discount of 25%. Find its selling price.')
LIMIT 1;

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'What is three-fourths of 240?', '160', '170', '180', '200', 'C', '240 x 3/4 = 180.', 'Easy', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'What is three-fourths of 240?')
LIMIT 1;

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Find the LCM of 12 and 18.', '24', '30', '36', '48', 'C', 'The smallest number divisible by both 12 and 18 is 36.', 'Medium', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Find the LCM of 12 and 18.')
LIMIT 1;

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Find the HCF of 48 and 60.', '6', '8', '12', '16', 'C', 'The highest common factor of 48 and 60 is 12.', 'Medium', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Find the HCF of 48 and 60.')
LIMIT 1;

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Solve the equation: 2x + 7 = 25.', '7', '8', '9', '10', 'C', '2x = 18, therefore x = 9.', 'Easy', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Solve the equation: 2x + 7 = 25.')
LIMIT 1;

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Find the next number in the series: 2, 6, 12, 20, 30, ?', '36', '40', '42', '44', 'C', 'Differences are 4, 6, 8, 10, and 12. Next = 42.', 'Medium', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Find the next number in the series: 2, 6, 12, 20, 30, ?')
LIMIT 1;

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'If 5 machines produce 5 items in 5 minutes, how many items will 100 machines produce in 5 minutes?', '20', '50', '100', '500', 'C', 'Each machine produces one item in 5 minutes. 100 machines produce 100 items.', 'Medium', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'If 5 machines produce 5 items in 5 minutes, how many items will 100 machines produce in 5 minutes?')
LIMIT 1;

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, '40% of a number is 72. Find the number.', '160', '170', '180', '190', 'C', 'Number = 72 x 100 / 40 = 180.', 'Easy', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = '40% of a number is 72. Find the number.')
LIMIT 1;

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'The average of five numbers is 18. The sum of four numbers is 68. Find the fifth number.', '18', '20', '22', '24', 'C', 'Total = 5 x 18 = 90. Fifth number = 90 - 68 = 22.', 'Medium', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'The average of five numbers is 18. The sum of four numbers is 68. Find the fifth number.')
LIMIT 1;

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'A rectangle has a perimeter of 54 cm and length of 16 cm. Find its area.', '160 cm2', '168 cm2', '176 cm2', '184 cm2', 'C', 'Width = 27 - 16 = 11 cm. Area = 16 x 11 = 176 cm2.', 'Medium', NOW(6)
FROM aptitude_tests t
WHERE (t.test_id = 1 OR t.title = 'Quantitative Aptitude Practice Test')
  AND (SELECT COUNT(*) FROM aptitude_questions aq_cnt WHERE aq_cnt.test_id = t.test_id) < 20
  AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'A rectangle has a perimeter of 54 cm and length of 16 cm. Find its area.')
LIMIT 1;

-- ============================================================================
-- 2. New Test #1: Quantitative Aptitude — Intermediate & Advanced (20 questions: 4 Easy, 8 Medium, 8 Hard)
-- ============================================================================
INSERT INTO aptitude_tests (title, description, category, total_questions, duration_minutes, created_at)
SELECT
  'Quantitative Aptitude — Intermediate & Advanced',
  'Focused practice on compound interest, permutations and combinations, probability, mixtures, pipes and cisterns, and boats and streams.',
  'Quantitative Aptitude',
  20,
  25,
  NOW(6)
WHERE NOT EXISTS (
  SELECT 1 FROM aptitude_tests WHERE title = 'Quantitative Aptitude — Intermediate & Advanced'
);

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Find the compound interest on Rs. 10,000 at 10% per annum compounded annually for 2 years.', 'Rs. 2,000', 'Rs. 2,100', 'Rs. 2,200', 'Rs. 2,400', 'B', 'Amount = 10,000 x (1.10)^2 = Rs. 12,100. Compound interest = 12,100 - 10,000 = Rs. 2,100.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Find the compound interest on Rs. 10,000 at 10% per annum compounded annually for 2 years.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'A boat travels downstream at 18 km/h and upstream at 12 km/h. What is the speed of the boat in still water?', '3 km/h', '6 km/h', '14 km/h', '15 km/h', 'D', 'Speed in still water = (Downstream + Upstream) / 2 = (18 + 12) / 2 = 15 km/h.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'A boat travels downstream at 18 km/h and upstream at 12 km/h. What is the speed of the boat in still water?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Pipe A can fill a tank in 12 hours and Pipe B can fill the same tank in 18 hours. How long will both pipes take together?', '7 hours 12 minutes', '7 hours 30 minutes', '6 hours 45 minutes', '8 hours', 'A', 'Combined rate = 1/12 + 1/18 = 5/36 tank per hour. Time = 36/5 = 7.2 hours = 7 hours 12 minutes.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Pipe A can fill a tank in 12 hours and Pipe B can fill the same tank in 18 hours. How long will both pipes take together?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Two fair coins are tossed simultaneously. What is the probability of getting at least one head?', '1/4', '3/4', '1/2', '2/3', 'B', 'Sample space is {HH, HT, TH, TT}. Three outcomes contain at least one head, so the probability is 3/4.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Two fair coins are tossed simultaneously. What is the probability of getting at least one head?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'In how many distinct ways can all the letters of the word APPLE be arranged?', '24', '120', '60', '30', 'C', 'APPLE has 5 letters with P repeated twice. Distinct arrangements = 5! / 2! = 120 / 2 = 60.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'In how many distinct ways can all the letters of the word APPLE be arranged?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'A 60-litre mixture contains milk and water in the ratio 2:1. How many litres of water must be added to reverse the ratio to 1:2?', '30 litres', '40 litres', '50 litres', '60 litres', 'D', 'Initially milk = 40 L and water = 20 L. For a 1:2 ratio, water must be 80 L, so 80 - 20 = 60 litres must be added.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'A 60-litre mixture contains milk and water in the ratio 2:1. How many litres of water must be added to reverse the ratio to 1:2?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'A motorboat moves at 14 km/h in still water and the river flows at 2 km/h. Find the total time for a 48 km trip upstream and 48 km back downstream.', '6.5 hours', '7 hours', '7.5 hours', '8 hours', 'B', 'Upstream speed = 12 km/h (48/12 = 4 hours). Downstream speed = 16 km/h (48/16 = 3 hours). Total = 7 hours.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'A motorboat moves at 14 km/h in still water and the river flows at 2 km/h. Find the total time for a 48 km trip upstream and 48 km back downstream.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'An inlet pipe fills a cistern in 10 hours, while a drain pipe empties the full cistern in 15 hours. If both are opened together, in how many hours will the empty cistern fill?', '20 hours', '25 hours', '30 hours', '35 hours', 'C', 'Net filling rate = 1/10 - 1/15 = (3 - 2)/30 = 1/30 per hour. Hence, it takes 30 hours.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'An inlet pipe fills a cistern in 10 hours, while a drain pipe empties the full cistern in 15 hours. If both are opened together, in how many hours will the empty cistern fill?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'A sum of money doubles itself in 8 years at simple interest. In how many years will it triple itself at the same rate?', '16 years', '12 years', '20 years', '24 years', 'A', 'Doubling in 8 years gives 100% interest in 8 years. Tripling requires 200% interest, which takes 2 x 8 = 16 years.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'A sum of money doubles itself in 8 years at simple interest. In how many years will it triple itself at the same rate?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'A bag holds 4 red balls and 6 blue balls. Two balls are drawn at random without replacement. What is the probability that both are red?', '4/25', '1/5', '1/15', '2/15', 'D', 'Probability = C(4,2) / C(10,2) = 6 / 45 = 2/15.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'A bag holds 4 red balls and 6 blue balls. Two balls are drawn at random without replacement. What is the probability that both are red?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'A trader marks goods 40% above cost price and allows a 20% discount on the marked price. What is the net profit percentage?', '10%', '12%', '15%', '20%', 'B', 'Let cost price = 100. Marked price = 140. Selling price = 140 x 0.80 = 112, yielding a 12% profit.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'A trader marks goods 40% above cost price and allows a 20% discount on the marked price. What is the net profit percentage?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'The average age of 4 team members is 28 years. When a fifth member joins, the average drops to 26 years. What is the fifth member''s age?', '16 years', '17 years', '18 years', '20 years', 'C', 'Original sum = 4 x 28 = 112. New sum = 5 x 26 = 130. Fifth member''s age = 130 - 112 = 18 years.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'The average age of 4 team members is 28 years. When a fifth member joins, the average drops to 26 years. What is the fifth member''s age?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'The difference between compound interest and simple interest on a sum at 10% per annum for 2 years is Rs. 45. Find the principal.', 'Rs. 3,600', 'Rs. 4,000', 'Rs. 4,200', 'Rs. 4,500', 'D', 'For 2 years, CI - SI = P x (R/100)^2. Thus P x (0.10)^2 = 45, giving P = 45 / 0.01 = Rs. 4,500.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'The difference between compound interest and simple interest on a sum at 10% per annum for 2 years is Rs. 45. Find the principal.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'In how many ways can a 4-member committee be formed from 6 men and 4 women if at least 2 women must be included?', '115', '105', '120', '125', 'A', 'Valid cases: (2W,2M) = 6 x 15 = 90, (3W,1M) = 4 x 6 = 24, (4W,0M) = 1 x 1 = 1. Total = 90 + 24 + 1 = 115.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'In how many ways can a 4-member committee be formed from 6 men and 4 women if at least 2 women must be included?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Two standard six-sided dice are rolled together. What is the probability that the sum of the numbers is a prime number?', '1/3', '7/18', '5/12', '1/2', 'C', 'Prime sums are 2(1), 3(2), 5(4), 7(6), and 11(2), giving 15 favorable pairs out of 36. Probability = 15/36 = 5/12.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Two standard six-sided dice are rolled together. What is the probability that the sum of the numbers is a prime number?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'A vendor mixes free water with pure milk and sells the mixture at the cost price of pure milk to gain 25% profit. Find the ratio of water to milk.', '1:3', '1:4', '1:5', '2:5', 'B', 'A 25% profit at cost price means adding 25 units of water per 100 units of milk, giving a ratio of 25:100 = 1:4.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'A vendor mixes free water with pure milk and sells the mixture at the cost price of pure milk to gain 25% profit. Find the ratio of water to milk.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Pipes A and B can fill a reservoir in 15 and 20 minutes respectively, while Pipe C empties it in 30 minutes. If all three work together, how long does filling take?', '12 minutes', '10 minutes', '14 minutes', '15 minutes', 'A', 'Net rate = 1/15 + 1/20 - 1/30 = (4 + 3 - 2)/60 = 5/60 = 1/12 per minute. Total time = 12 minutes.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Pipes A and B can fill a reservoir in 15 and 20 minutes respectively, while Pipe C empties it in 30 minutes. If all three work together, how long does filling take?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'A train running at uniform speed crosses a pole in 12 seconds and a 180-metre platform in 24 seconds. Find the length of the train.', '120 m', '150 m', '160 m', '180 m', 'D', 'Extra 12 seconds covers the 180 m platform, so speed = 180/12 = 15 m/s. Train length = 15 x 12 = 180 m.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'A train running at uniform speed crosses a pole in 12 seconds and a 180-metre platform in 24 seconds. Find the length of the train.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'A and B can complete a project in 12 and 18 days respectively. They work together for 4 days, after which A leaves. How many days will B take to finish?', '6 days', '7 days', '8 days', '9 days', 'C', 'Work done in 4 days = 4 x (1/12 + 1/18) = 4 x 5/36 = 5/9. Remaining 4/9 takes B (4/9) x 18 = 8 days.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'A and B can complete a project in 12 and 18 days respectively. They work together for 4 days, after which A leaves. How many days will B take to finish?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Two grades of rice costing Rs. 40/kg and Rs. 55/kg are blended and sold at Rs. 55.20/kg for a 20% profit. In what ratio were they mixed?', '3:2', '2:3', '4:3', '5:3', 'A', 'Mean cost price = 55.20 / 1.20 = Rs. 46/kg. By alligation, mixing ratio = (55 - 46) : (46 - 40) = 9 : 6 = 3:2.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Quantitative Aptitude — Intermediate & Advanced'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Two grades of rice costing Rs. 40/kg and Rs. 55/kg are blended and sold at Rs. 55.20/kg for a 20% profit. In what ratio were they mixed?');

-- ============================================================================
-- 3. New Test #2: Logical Reasoning Practice Test (20 questions: 7 Easy, 7 Medium, 6 Hard)
-- ============================================================================
INSERT INTO aptitude_tests (title, description, category, total_questions, duration_minutes, created_at)
SELECT
  'Logical Reasoning Practice Test',
  'Covers number and letter series, coding-decoding, blood relations, direction sense, and syllogisms.',
  'Logical Reasoning',
  20,
  25,
  NOW(6)
WHERE NOT EXISTS (
  SELECT 1 FROM aptitude_tests WHERE title = 'Logical Reasoning Practice Test'
);

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Find the missing number in the series: 5, 11, 23, 47, 95, ?', '191', '189', '190', '193', 'A', 'Each term follows (previous x 2) + 1. Thus 95 x 2 + 1 = 191.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Find the missing number in the series: 5, 11, 23, 47, 95, ?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'In a certain code, MIND is written as NJOE. How is TASK written in that code?', 'SBRL', 'UBUL', 'UBTL', 'VCTM', 'C', 'Each letter is shifted forward by 1 position in the alphabet: T->U, A->B, S->T, K->L, giving UBTL.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'In a certain code, MIND is written as NJOE. How is TASK written in that code?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Rahul walks 10 m North, turns right and walks 15 m, then turns right and walks 10 m. How far and in which direction is he from the starting point?', '15 m East', '15 m West', '10 m North', '10 m East', 'A', 'Walking 10 m North and later 10 m South cancels the vertical displacement, leaving him 15 m East of the start.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Rahul walks 10 m North, turns right and walks 15 m, then turns right and walks 10 m. How far and in which direction is he from the starting point?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Pointing to a photograph, Meera says, "He is the son of the only daughter of my father." How is the boy related to Meera?', 'Brother', 'Son', 'Nephew', 'Cousin', 'B', 'The only daughter of Meera''s father is Meera herself, so the boy is Meera''s son.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Pointing to a photograph, Meera says, "He is the son of the only daughter of my father." How is the boy related to Meera?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Choose the word that completes the analogy: Doctor : Hospital :: Teacher : ?', 'School', 'Book', 'Exam', 'Student', 'A', 'A doctor primarily works in a hospital, just as a teacher primarily works in a school.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Choose the word that completes the analogy: Doctor : Hospital :: Teacher : ?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Select the odd one out among the following materials.', 'Copper', 'Iron', 'Aluminium', 'Brass', 'D', 'Copper, Iron, and Aluminium are pure metallic elements, whereas Brass is an alloy of copper and zinc.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Select the odd one out among the following materials.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Find the next letter in the sequence: B, E, H, K, N, ?', 'P', 'Q', 'R', 'S', 'B', 'The alphabetical positions increase by 3 each step (2, 5, 8, 11, 14). The 17th letter is Q.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Find the next letter in the sequence: B, E, H, K, N, ?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'If A=1, B=2, ..., Z=26 and CLOUD is coded as 55, what is the code for STORM?', '80', '82', '88', '85', 'D', 'CLOUD = 3+12+15+21+4 = 55. Similarly, STORM = 19+20+15+18+13 = 85.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'If A=1, B=2, ..., Z=26 and CLOUD is coded as 55, what is the code for STORM?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'A is the brother of B, B is the sister of C, and D is the son of C. How is A related to D?', 'Brother', 'Father', 'Uncle', 'Cousin', 'C', 'A, B, and C are siblings, and D is C''s son. Therefore, A is D''s uncle.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'A is the brother of B, B is the sister of C, and D is the son of C. How is A related to D?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Statements: All laptops are devices. Some devices are portable. Conclusions: I. Some laptops are portable. II. Some portable items are devices.', 'Only conclusion I follows', 'Both I and II follow', 'Neither I nor II follows', 'Only conclusion II follows', 'D', 'Some devices are portable converts directly to some portable items are devices (II). Overlap between laptops and portable items is not guaranteed.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Statements: All laptops are devices. Some devices are portable. Conclusions: I. Some laptops are portable. II. Some portable items are devices.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Priya faces West. She turns 90 degrees clockwise, then 180 degrees, and finally 90 degrees anti-clockwise. Which direction is she facing now?', 'North', 'East', 'South', 'West', 'B', 'Facing West, turning 90 degrees clockwise faces North, 180 degrees turns to South, and 90 degrees anti-clockwise faces East.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Priya faces West. She turns 90 degrees clockwise, then 180 degrees, and finally 90 degrees anti-clockwise. Which direction is she facing now?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'What is the smaller angle between the hour hand and minute hand of an analog clock at 3:30?', '60 degrees', '70 degrees', '75 degrees', '90 degrees', 'C', 'Angle = |30H - 5.5M| = |30(3) - 5.5(30)| = |90 - 165| = 75 degrees.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'What is the smaller angle between the hour hand and minute hand of an analog clock at 3:30?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Find the missing term in the alternating series: 3, 4, 9, 16, 27, 64, ?', '81', '108', '128', '256', 'A', 'Odd positions are powers of 3 (3^1, 3^2, 3^3, 3^4) and even positions are powers of 4 (4^1, 4^2, 4^3). Next term = 3^4 = 81.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Find the missing term in the alternating series: 3, 4, 9, 16, 27, 64, ?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'If January 1 of a non-leap year falls on a Monday, what day of the week is March 1 of that same year?', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'D', 'January has 31 days and February has 28 days (total 59 days). 59 mod 7 = 3 days after Monday, which is Thursday.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'If January 1 of a non-leap year falls on a Monday, what day of the week is March 1 of that same year?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Statements: No pen is a pencil. All pencils are erasers. Conclusions: I. No pen is an eraser. II. Some erasers are not pens.', 'Only conclusion I follows', 'Only conclusion II follows', 'Both I and II follow', 'Neither I nor II follows', 'B', 'Since all pencils are erasers and no pencil is a pen, the erasers that are pencils cannot be pens (II follows). Pens could still overlap other erasers, so I does not follow.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Statements: No pen is a pencil. All pencils are erasers. Conclusions: I. No pen is an eraser. II. Some erasers are not pens.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'In a certain code, PLANT is written as QKBMU. How is BRAIN written in the same code?', 'CQCHO', 'AQBHO', 'CQBHO', 'DQBHN', 'C', 'The pattern alternates +1 and -1 on successive letters: B(+1)C, R(-1)Q, A(+1)B, I(-1)H, N(+1)O, giving CQBHO.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'In a certain code, PLANT is written as QKBMU. How is BRAIN written in the same code?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'A + B means A is the father of B, A - B means A is the sister of B, and A * B means A is the brother of B. In P * Q + R - S, how is P related to S?', 'Grandfather', 'Cousin', 'Brother', 'Uncle', 'D', 'Q is the father of R, and R is the sister of S, making Q the father of S. P is Q''s brother, so P is S''s uncle.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'A + B means A is the father of B, A - B means A is the sister of B, and A * B means A is the brother of B. In P * Q + R - S, how is P related to S?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'If every vowel in PLATFORM is replaced by the next letter in the alphabet and every consonant by the previous letter, how many vowels appear in the resulting string?', '2', '0', '1', '3', 'A', 'PLATFORM transforms letter-by-letter (P->O, L->K, A->B, T->S, F->E, O->P, R->Q, M->L) into OKBSEPQL, which contains 2 vowels (O and E).', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'If every vowel in PLATFORM is replaced by the next letter in the alphabet and every consonant by the previous letter, how many vowels appear in the resulting string?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Find the next number in the series: 1, 2, 6, 21, 88, ?', '440', '445', '450', '356', 'B', 'The rule is T(n) = T(n-1) x n + n starting from 1: 1x1+1=2, 2x2+2=6, 6x3+3=21, 21x4+4=88, 88x5+5=445.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Find the next number in the series: 1, 2, 6, 21, 88, ?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'In a class of 70 students, 42 like Mathematics, 35 like Physics, and 15 like both subjects. How many students like neither subject?', '5', '7', '8', '12', 'C', 'Students liking at least one = 42 + 35 - 15 = 62. Students liking neither = 70 - 62 = 8.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'In a class of 70 students, 42 like Mathematics, 35 like Physics, and 15 like both subjects. How many students like neither subject?');

-- ============================================================================
-- 4. New Test #3: Logical Reasoning — Analytical & Puzzles (20 questions: 5 Easy, 8 Medium, 7 Hard)
-- ============================================================================
INSERT INTO aptitude_tests (title, description, category, total_questions, duration_minutes, created_at)
SELECT
  'Logical Reasoning — Analytical & Puzzles',
  'Covers linear and circular seating arrangements, order and ranking, scheduling puzzles, data sufficiency, and logical deductions.',
  'Logical Reasoning',
  20,
  30,
  NOW(6)
WHERE NOT EXISTS (
  SELECT 1 FROM aptitude_tests WHERE title = 'Logical Reasoning — Analytical & Puzzles'
);

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'In a single row of 30 students, Aman stands 12th from the left end. What is his position from the right end?', '18th', '19th', '20th', '17th', 'B', 'Position from right = Total - Position from left + 1 = 30 - 12 + 1 = 19th.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'In a single row of 30 students, Aman stands 12th from the left end. What is his position from the right end?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Five friends P, Q, R, S, and T sit in a row facing North. Q is to the immediate right of P, T sits directly between Q and S, and R sits at the extreme right end. Who sits in the middle?', 'P', 'Q', 'S', 'T', 'D', 'The unique seating order from left to right is P, Q, T, S, R. Hence T sits in the exact middle (3rd seat).', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Five friends P, Q, R, S, and T sit in a row facing North. Q is to the immediate right of P, T sits directly between Q and S, and R sits at the extreme right end. Who sits in the middle?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Among four friends, A is taller than B, C is shorter than A, and D is taller than A. Who is the tallest?', 'D', 'A', 'B', 'C', 'A', 'Since D > A and both B and C are shorter than A, D is strictly taller than all others.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Among four friends, A is taller than B, C is shorter than A, and D is taller than A. Who is the tallest?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'If the words Practice, Prepare, Present, and Preview are arranged in alphabetical dictionary order, which word appears third?', 'Practice', 'Prepare', 'Present', 'Preview', 'C', 'Alphabetical order is Practice (1st), Prepare (2nd), Present (3rd), Preview (4th).', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'If the words Practice, Prepare, Present, and Preview are arranged in alphabetical dictionary order, which word appears third?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'All managers in Company X must pass an ethics assessment. Kiran is a manager in Company X. Which statement must be true?', 'Everyone who passes the ethics assessment is a manager', 'Kiran passed the ethics assessment', 'No non-manager takes the ethics assessment', 'Kiran manages at least ten employees', 'B', 'Since all managers in Company X pass the assessment and Kiran is one, Kiran necessarily passed it.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'All managers in Company X must pass an ethics assessment. Kiran is a manager in Company X. Which statement must be true?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Six friends A, B, C, D, E, and F sit around a circular table facing the center. A sits opposite D, B sits to the immediate right of A, C sits directly between B and D, and E sits opposite B. Who sits opposite F?', 'A', 'B', 'C', 'D', 'C', 'Order around the table places A opposite D, B opposite E, and C between B and D leaving F opposite C.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Six friends A, B, C, D, E, and F sit around a circular table facing the center. A sits opposite D, B sits to the immediate right of A, C sits directly between B and D, and E sits opposite B. Who sits opposite F?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Data Sufficiency: What is X''s present age? Statement I: X is 6 years older than Y. Statement II: The sum of the ages of X and Y is 40 years.', 'Both statements I and II together are necessary and sufficient', 'Statement I alone is sufficient', 'Statement II alone is sufficient', 'Even both statements together are insufficient', 'A', 'Combining X - Y = 6 and X + Y = 40 gives 2X = 46, or X = 23. Neither equation alone determines X.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Data Sufficiency: What is X''s present age? Statement I: X is 6 years older than Y. Statement II: The sum of the ages of X and Y is 40 years.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'In a queue, Neha is 8th from the front and Priya is 13th from the back. When they swap positions, Neha becomes 15th from the front. How many people are in the queue?', '25', '26', '27', '28', 'C', 'Neha''s new seat is 15th from the front and was 13th from the back. Total people = 15 + 13 - 1 = 27.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'In a queue, Neha is 8th from the front and Priya is 13th from the back. When they swap positions, Neha becomes 15th from the front. How many people are in the queue?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Data Sufficiency: Is integer N even? Statement I: N + 3 is odd. Statement II: 2N is even.', 'Both statements together are needed', 'Each statement alone is sufficient', 'Statement II alone is sufficient', 'Statement I alone is sufficient, while Statement II alone is not', 'D', 'If N + 3 is odd, N must be even (Statement I is sufficient). However, 2N is even for every integer N (Statement II is insufficient).', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Data Sufficiency: Is integer N even? Statement I: N + 3 is odd. Statement II: 2N is even.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Four workshops (AI, Cloud, Data, Security) are held Monday to Thursday, one per day. Cloud is scheduled before Data, Security is on Thursday, and AI is not on Monday. Which workshop is on Monday?', 'AI', 'Cloud', 'Data', 'Security', 'B', 'Security takes Thursday, leaving Mon-Wed for AI, Cloud, and Data. Since AI is not on Monday and Cloud precedes Data, Monday must be Cloud.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Four workshops (AI, Cloud, Data, Security) are held Monday to Thursday, one per day. Cloud is scheduled before Data, Security is on Thursday, and AI is not on Monday. Which workshop is on Monday?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Every candidate shortlisted for Round 2 solved at least two coding problems. Arjun solved fewer than two coding problems. What must be true?', 'Arjun was not shortlisted for Round 2', 'Arjun solved zero coding problems', 'Only candidates solving exactly two problems advance', 'Arjun skipped Round 1', 'A', 'Solving fewer than two problems means Arjun does not meet the minimum condition (at least two), so by contrapositive he was not shortlisted.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Every candidate shortlisted for Round 2 solved at least two coding problems. Arjun solved fewer than two coding problems. What must be true?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'A delivery van drives 8 km South, turns left and travels 6 km, then turns left again and drives 8 km. What is the straight-line distance from its starting depot?', '8 km', '10 km', '6 km', '14 km', 'C', 'Going 8 km South then 6 km East then 8 km North brings the van directly 6 km East of the depot.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'A delivery van drives 8 km South, turns left and travels 6 km, then turns left again and drives 8 km. What is the straight-line distance from its starting depot?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Observe the number triples: (4, 6 -> 20), (5, 7 -> 24), (8, 3 -> ?). What replaces the question mark?', '22', '19', '24', '26', 'A', 'The rule is 2 x (first + second): 2 x (4 + 6) = 20, 2 x (5 + 7) = 24, so 2 x (8 + 3) = 22.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Observe the number triples: (4, 6 -> 20), (5, 7 -> 24), (8, 3 -> ?). What replaces the question mark?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Six people K, L, M, N, O, and P live on floors 1 to 6 (floor 1 at the bottom). P lives on an even floor below 6, two floors separate P and K, L is immediately above K, M is on floor 1, and N lives above O with neither on floor 6. Who lives on floor 4?', 'K', 'L', 'O', 'N', 'D', 'Only P=2 fits (P=4 forces K=1 which is taken by M). Thus K=5, L=6, O=3, and N=4. Therefore N lives on floor 4.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Six people K, L, M, N, O, and P live on floors 1 to 6 (floor 1 at the bottom). P lives on an even floor below 6, two floors separate P and K, L is immediately above K, M is on floor 1, and N lives above O with neither on floor 6. Who lives on floor 4?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Three closed boxes are labeled Apples, Oranges, and Mixed, and every label is wrong. You draw one apple from the box labeled Mixed. What does the box labeled Oranges actually contain?', 'Mixed', 'Apples', 'Oranges', 'Nothing', 'A', 'Since the Mixed label is wrong and yielded an apple, that box contains Apples. The box labeled Oranges cannot hold Oranges or Apples, so it must hold Mixed.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Three closed boxes are labeled Apples, Oranges, and Mixed, and every label is wrong. You draw one apple from the box labeled Mixed. What does the box labeled Oranges actually contain?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Seven people sit in seats 1 to 7 facing North. C is at the center (seat 4). A is immediately right of C, B is at seat 7, E sits directly between A and B, F sits directly between G and C, and D is immediately left of G. Who sits at seat 1?', 'F', 'G', 'B', 'D', 'D', 'Ordering fixes C=4, A=5, B=7, E=6, leaving seats 1-3 for D, G, and F. Since F is between G and C and D is immediately left of G, the order is D(1), G(2), F(3).', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Seven people sit in seats 1 to 7 facing North. C is at the center (seat 4). A is immediately right of C, B is at seat 7, E sits directly between A and B, F sits directly between G and C, and D is immediately left of G. Who sits at seat 1?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Data Sufficiency: Among four friends P, Q, R, and S of distinct weights, who is the heaviest? Statement I: Q is heavier than both P and S. Statement II: R is lighter than P.', 'Statement I alone is sufficient', 'Both statements I and II together are sufficient', 'Statement II alone is sufficient', 'Even together the statements are insufficient', 'B', 'Statement I gives Q > P and Q > S, while Statement II gives P > R. Together Q > P > R and Q > S, proving Q is the heaviest.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Data Sufficiency: Among four friends P, Q, R, and S of distinct weights, who is the heaviest? Statement I: Q is heavier than both P and S. Statement II: R is lighter than P.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'If Project Alpha launches on time, Team 1 gets a bonus or Team 2 gets extra leave. If Team 2 gets extra leave, Client Support stays open Saturday. Client Support did not stay open Saturday, and Project Alpha launched on time. What must follow?', 'Team 2 got extra leave', 'Project Alpha was delayed', 'Client Support worked Saturday', 'Team 1 got a bonus', 'D', 'Because Client Support was closed Saturday, Team 2 did not get extra leave. Since Project Alpha launched on time, Team 1 must have received a bonus.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'If Project Alpha launches on time, Team 1 gets a bonus or Team 2 gets extra leave. If Team 2 gets extra leave, Client Support stays open Saturday. Client Support did not stay open Saturday, and Project Alpha launched on time. What must follow?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'In a survey of 100 developers, everyone knows at least one of Java or Python. 65 know Java and 55 know Python. Half of those who know both also know Go. How many developers know Java, Python, and Go?', '15', '10', '20', '25', 'B', 'Developers knowing both Java and Python = 65 + 55 - 100 = 20. Half of them also know Go, giving 20 / 2 = 10.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'In a survey of 100 developers, everyone knows at least one of Java or Python. 65 know Java and 55 know Python. Half of those who know both also know Go. How many developers know Java, Python, and Go?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Four students Ana, Ben, Cara, and Dev each select a distinct track from AI, Cloud, Security, and Robotics. Ben selects Robotics. Neither Ana nor Cara selects Cloud, Dev selects Cloud or Security, and Ana does not select Security. Which track does Dev select?', 'AI', 'Security', 'Cloud', 'Robotics', 'C', 'Ben takes Robotics. Neither Ana nor Cara can take Cloud, and Ben already took Robotics, so Dev is the only person eligible for Cloud.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Logical Reasoning — Analytical & Puzzles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Four students Ana, Ben, Cara, and Dev each select a distinct track from AI, Cloud, Security, and Robotics. Ben selects Robotics. Neither Ana nor Cara selects Cloud, Dev selects Cloud or Security, and Ana does not select Security. Which track does Dev select?');

-- ============================================================================
-- 5. New Test #4: Verbal Ability Practice Test (20 questions: 7 Easy, 7 Medium, 6 Hard)
-- ============================================================================
INSERT INTO aptitude_tests (title, description, category, total_questions, duration_minutes, created_at)
SELECT
  'Verbal Ability Practice Test',
  'Covers synonyms, antonyms, idioms, grammar error spotting, sentence improvement, and vocabulary usage.',
  'Verbal Ability',
  20,
  20,
  NOW(6)
WHERE NOT EXISTS (
  SELECT 1 FROM aptitude_tests WHERE title = 'Verbal Ability Practice Test'
);

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Choose the word closest in meaning to METICULOUS.', 'Careless', 'Hasty', 'Thorough', 'Vague', 'C', 'Meticulous means showing great attention to detail and being very thorough.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Choose the word closest in meaning to METICULOUS.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Choose the word most opposite in meaning to TRANSPARENT.', 'Opaque', 'Clear', 'Fragile', 'Honest', 'A', 'Transparent describes something clear or easy to see through, whereas opaque means impossible to see through.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Choose the word most opposite in meaning to TRANSPARENT.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Identify the segment containing a grammatical error: "Neither the manager nor the developers was aware of the urgent update."', 'Neither the manager', 'nor the developers', 'was aware of', 'the urgent update', 'C', 'With neither...nor, the verb agrees with the nearer subject (developers, plural), so "were aware of" is required.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Identify the segment containing a grammatical error: "Neither the manager nor the developers was aware of the urgent update."');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'What does the idiom "once in a blue moon" mean?', 'Very rarely', 'Every single day', 'Late at night', 'Without any preparation', 'A', 'The idiom "once in a blue moon" describes an event that occurs very rarely.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'What does the idiom "once in a blue moon" mean?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Select the correct preposition to complete the sentence: "She insisted ___ reviewing the entire report before signing it."', 'for', 'to', 'at', 'on', 'D', 'The verb "insist" takes the preposition "on" when followed by a gerund phrase.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Select the correct preposition to complete the sentence: "She insisted ___ reviewing the entire report before signing it."');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Improve the quoted phrase ("did not went") in the sentence: "He did not went to the office yesterday due to heavy rain."', 'did not go', 'did not gone', 'has not went', 'do not go', 'A', 'After the auxiliary "did not", the base form of the verb ("go") must be used.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Improve the quoted phrase ("did not went") in the sentence: "He did not went to the office yesterday due to heavy rain."');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Choose the one-word substitute for "a person who speaks many languages".', 'Monologue', 'Philanthropist', 'Optimist', 'Polyglot', 'D', 'A polyglot is someone who knows and uses several languages.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Choose the one-word substitute for "a person who speaks many languages".');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Choose the word closest in meaning to PRAGMATIC.', 'Idealistic', 'Practical', 'Emotional', 'Stubborn', 'B', 'Pragmatic means dealing with situations sensibly and realistically in a practical manner.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Choose the word closest in meaning to PRAGMATIC.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Choose the word most opposite in meaning to MITIGATE.', 'Aggravate', 'Soothe', 'Reduce', 'Alleviate', 'A', 'Mitigate means to make less severe, while aggravate means to worsen or intensify a problem.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Choose the word most opposite in meaning to MITIGATE.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'What does the idiom "burn the midnight oil" mean?', 'Celebrate an unexpected promotion', 'Waste valuable resources', 'Start a heated argument', 'Work or study late into the night', 'D', 'To burn the midnight oil refers to working or studying late into the night.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'What does the idiom "burn the midnight oil" mean?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Identify the grammatical error: "Scarcely had the presenter finished her speech than the audience applauded warmly."', 'Scarcely had the presenter', 'finished her speech', 'than the audience', 'applauded warmly', 'C', 'The correlative pair for "Scarcely" is "when", not "than".', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Identify the grammatical error: "Scarcely had the presenter finished her speech than the audience applauded warmly."');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Improve the sentence: "No sooner did the bell ring when the students rushed out."', 'than the students rush', 'than the students rushed', 'when the students rush', 'before the students rushed', 'B', '"No sooner" pairs with "than", and past-tense narrative consistency requires "rushed".', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Improve the sentence: "No sooner did the bell ring when the students rushed out."');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Select the correct verb: "The committee, along with two external advisors, ___ scheduled to meet tomorrow."', 'are', 'were', 'have been', 'is', 'D', 'The singular subject "The committee" governs the verb because "along with two external advisors" is parenthetical.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Select the correct verb: "The committee, along with two external advisors, ___ scheduled to meet tomorrow."');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Choose the word closest in meaning to UBIQUITOUS.', 'Omnipresent', 'Obsolete', 'Scarce', 'Hidden', 'A', 'Ubiquitous means present or found everywhere, matching omnipresent.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Choose the word closest in meaning to UBIQUITOUS.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Choose the word most opposite in meaning to EPHEMERAL.', 'Brief', 'Fleeting', 'Perpetual', 'Fragile', 'C', 'Ephemeral means lasting for a very short time, whereas perpetual means everlasting or continuous.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Choose the word most opposite in meaning to EPHEMERAL.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'What does the idiom "cut the Gordian knot" mean?', 'Complicate a simple situation', 'Solve an intricate problem decisively', 'Refuse to cooperate with allies', 'Postpone an urgent decision', 'B', '"Cut the Gordian knot" means resolving a difficult or seemingly impossible problem through bold action.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'What does the idiom "cut the Gordian knot" mean?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Identify the grammatical error: "Had he informed the coordinator earlier, the schedule could have been adjust without difficulty."', 'Had he informed', 'the coordinator earlier', 'the schedule could have', 'been adjust without difficulty', 'D', 'Passive modal perfect construction requires the past participle: "could have been adjusted".', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Identify the grammatical error: "Had he informed the coordinator earlier, the schedule could have been adjust without difficulty."');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Improve the quoted portion ("to collaborate effectively") for parallelism: "The internship requires strong analytical thinking, clear communication, and to collaborate effectively."', 'collaborating with effectively', 'effective collaboration', 'to have effective collaborate', 'effectively collaborated', 'B', 'Parallel structure pairs noun phrases: "analytical thinking", "clear communication", and "effective collaboration".', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Improve the quoted portion ("to collaborate effectively") for parallelism: "The internship requires strong analytical thinking, clear communication, and to collaborate effectively."');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Choose the word that best fits: "Although the proposal sounded ___ at first glance, closer scrutiny exposed several flawed assumptions."', 'absurd', 'redundant', 'plausible', 'incoherent', 'C', 'The contrast with "Although" and "flawed assumptions" requires a word meaning seemingly reasonable or believable, which is "plausible".', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Choose the word that best fits: "Although the proposal sounded ___ at first glance, closer scrutiny exposed several flawed assumptions."');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Complete the sentence using formal grammar: "The compliance policy mandates that every applicant ___ an official identification document."', 'submits', 'submit', 'submitting', 'was submitted', 'B', 'Mandative clauses introduced by "mandates that" take the bare infinitive subjunctive verb ("submit").', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability Practice Test'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Complete the sentence using formal grammar: "The compliance policy mandates that every applicant ___ an official identification document."');

-- ============================================================================
-- 6. New Test #5: Verbal Ability — Comprehension & Para-Jumbles (20 questions: 5 Easy, 8 Medium, 7 Hard)
-- ============================================================================
INSERT INTO aptitude_tests (title, description, category, total_questions, duration_minutes, created_at)
SELECT
  'Verbal Ability — Comprehension & Para-Jumbles',
  'Covers reading comprehension, sentence rearrangement (para-jumbles), cloze passages, double fillers, and critical reasoning.',
  'Verbal Ability',
  20,
  25,
  NOW(6)
WHERE NOT EXISTS (
  SELECT 1 FROM aptitude_tests WHERE title = 'Verbal Ability — Comprehension & Para-Jumbles'
);

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Complete the sentence: "Because the instructions were remarkably clear, even first-time users completed the setup ___."', 'ambiguously', 'reluctantly', 'effortlessly', 'prematurely', 'C', 'Clear instructions logically enable users to finish setup smoothly and effortlessly.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Complete the sentence: "Because the instructions were remarkably clear, even first-time users completed the setup ___."');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Arrange the sentences logically: P. First, gather all required documents. Q. Finally, click submit and download the receipt. R. Next, fill out the online form carefully. S. Before submitting, review every entry for accuracy.', 'P Q R S', 'R P S Q', 'P S R Q', 'P R S Q', 'D', 'The chronological workflow starts with gathering documents (P), filling out the form (R), reviewing entries (S), and submitting (Q).', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Arrange the sentences logically: P. First, gather all required documents. Q. Finally, click submit and download the receipt. R. Next, fill out the online form carefully. S. Before submitting, review every entry for accuracy.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Passage: "Remote work reduces daily commuting time and lowers office overhead. However, organizations must invest in clear communication tools to prevent team isolation." What is the main idea?', 'Remote work removes any need for team collaboration', 'Remote work brings efficiency gains but requires strong communication practices', 'Traditional offices are permanently obsolete', 'Commuting time is the sole expense for companies', 'B', 'The passage balances two points: cost/time benefits alongside the need for communication tools.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Passage: "Remote work reduces daily commuting time and lowers office overhead. However, organizations must invest in clear communication tools to prevent team isolation." What is the main idea?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Choose the best word for the blank: "A balanced diet, regular exercise, and adequate sleep are ___ for sustaining long-term productivity."', 'detrimental', 'irrelevant', 'essential', 'optional', 'C', 'Context indicates these three habits are necessary and foundational, which means essential.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Choose the best word for the blank: "A balanced diet, regular exercise, and adequate sleep are ___ for sustaining long-term productivity."');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Complete the sentence logically: "Although the software update introduced several helpful features, some users initially struggled with the ___."', 'unfamiliar interface', 'reduced cost', 'faster loading speed', 'higher reliability', 'A', '"Although" signals a drawback after praising the update, making "unfamiliar interface" the only negative consequence.', 'Easy', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Complete the sentence logically: "Although the software update introduced several helpful features, some users initially struggled with the ___."');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Fill both blanks appropriately: "While the speaker''s opening remarks seemed ___, her detailed evidence quickly ___ the skeptics."', 'concise / confused', 'dull / alienated', 'provocative / convinced', 'thorough / disappointed', 'C', 'The contrast introduced by "While" pairs challenging ("provocative") remarks with evidence that ultimately won over ("convinced") skeptics.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Fill both blanks appropriately: "While the speaker''s opening remarks seemed ___, her detailed evidence quickly ___ the skeptics."');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Arrange into a coherent paragraph: P. Early prototypes were expensive and bulky, limiting them to labs. Q. Today, tiny sensors track heart rate and sleep seamlessly on a wristwatch. R. Over the past decade, advances in miniaturization drastically lowered costs. S. Wearable health technology has evolved rapidly from niche lab tools into everyday devices.', 'S P R Q', 'P S R Q', 'S R P Q', 'R P S Q', 'A', 'S introduces the topic, P describes early prototypes, R explains the turning point, and Q illustrates today''s result (S P R Q).', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Arrange into a coherent paragraph: P. Early prototypes were expensive and bulky, limiting them to labs. Q. Today, tiny sensors track heart rate and sleep seamlessly on a wristwatch. R. Over the past decade, advances in miniaturization drastically lowered costs. S. Wearable health technology has evolved rapidly from niche lab tools into everyday devices.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Passage: "Spacing study sessions across several days improves long-term recall more effectively than marathon cramming the night before an exam, because repeated retrieval strengthens memory pathways." What can be inferred?', 'Cramming makes passing an exam impossible', 'Single marathon sessions always yield superior recall', 'Memory pathways weaken with additional rest', 'Distributed practice builds stronger retention than massed cramming', 'D', 'The passage explicitly supports distributed ("spacing") study over massed ("marathon cramming") sessions for retention.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Passage: "Spacing study sessions across several days improves long-term recall more effectively than marathon cramming the night before an exam, because repeated retrieval strengthens memory pathways." What can be inferred?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Critical Reasoning: Employees who attend optional Friday workshops earn higher annual ratings, so management concludes making them mandatory will lift everyone''s performance. Which statement most weakens this conclusion?', 'High-performing employees already volunteer more often for optional learning sessions', 'Workshops typically run for forty-five minutes', 'Annual evaluations take place every December', 'Light refreshments are provided at Friday workshops', 'A', 'Self-selection bias explains the correlation without proving that forcing attendance improves ratings.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Critical Reasoning: Employees who attend optional Friday workshops earn higher annual ratings, so management concludes making them mandatory will lift everyone''s performance. Which statement most weakens this conclusion?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Cloze item: "Writing automated tests initially requires extra development effort. ___, it prevents costly regressions whenever teams refactor complex modules."', 'For instance', 'Similarly', 'Nevertheless', 'Consequently', 'C', '"Nevertheless" properly signals the contrast between upfront effort and long-term regression protection.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Cloze item: "Writing automated tests initially requires extra development effort. ___, it prevents costly regressions whenever teams refactor complex modules."');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Arrange the sentences into a paragraph: P. Consequently, coastal cities are designing elevated parks that absorb floodwaters during storms. Q. Urban planners increasingly see that rigid concrete walls alone cannot defend shorelines. R. These green spaces offer recreation in dry weather and natural drainage during heavy rain. S. Rising sea levels and intense rainfall have strained aging stormwater infrastructure.', 'Q S R P', 'S Q P R', 'S P Q R', 'P R S Q', 'B', 'S states the cause, Q introduces planner response, P states the resulting design choice, and R explains "These green spaces" (S Q P R).', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Arrange the sentences into a paragraph: P. Consequently, coastal cities are designing elevated parks that absorb floodwaters during storms. Q. Urban planners increasingly see that rigid concrete walls alone cannot defend shorelines. R. These green spaces offer recreation in dry weather and natural drainage during heavy rain. S. Rising sea levels and intense rainfall have strained aging stormwater infrastructure.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Complete the sentence: "To foster innovation, leaders should encourage ___ debate while keeping discussions grounded in ___ data."', 'hostile / speculative', 'silent / outdated', 'repetitive / anecdotal', 'constructive / verifiable', 'D', 'Productive decision-making combines healthy ("constructive") debate with trustworthy ("verifiable") evidence.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Complete the sentence: "To foster innovation, leaders should encourage ___ debate while keeping discussions grounded in ___ data."');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Passage: "While renewable solar capacity has expanded rapidly over the past decade, grid storage remains the decisive bottleneck. Without affordable utility-scale batteries, surplus midday power still goes to waste." What is the author''s primary purpose?', 'Highlight energy storage as a critical hurdle despite solar capacity growth', 'Argue that solar generation should be discontinued immediately', 'Claim existing grid infrastructure needs zero upgrades', 'Prove utility-scale batteries already eliminate all energy waste', 'A', 'The author acknowledges solar growth while emphasizing that storage remains the limiting constraint.', 'Medium', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Passage: "While renewable solar capacity has expanded rapidly over the past decade, grid storage remains the decisive bottleneck. Without affordable utility-scale batteries, surplus midday power still goes to waste." What is the author''s primary purpose?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Critical Reasoning: After cutting bus fares by 40%, a city observed a 15% drop in downtown car congestion. Officials credited the fare cut for drivers switching to buses. Which assumption is necessary for their conclusion?', 'Bus operators received pay raises over the same period', 'All city bus routes operated around the clock', 'No external factor such as major road closures or fuel price spikes independently removed cars from downtown', 'Subway fares were simultaneously raised by 40%', 'C', 'To attribute the congestion drop to lower bus fares, alternative causes driving cars off the road must be ruled out.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Critical Reasoning: After cutting bus fares by 40%, a city observed a 15% drop in downtown car congestion. Officials credited the fare cut for drivers switching to buses. Which assumption is necessary for their conclusion?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Arrange the five sentences logically: P. Rather than replacing human judgment, these systems surface subtle anomalies clinicians might overlook. Q. Yet adoption depends heavily on transparent explanations alongside each risk score. R. Predictive analytics tools are increasingly deployed in hospitals to flag patients at risk. S. When doctors understand why an alert triggered, they can validate and act promptly. T. Early warnings allow care teams to intervene before symptoms escalate.', 'R P T S Q', 'T R P Q S', 'R Q S P T', 'R T P Q S', 'D', 'R introduces hospital analytics, T explains early warnings, P clarifies clinician role, Q raises explainability, and S concludes why clarity matters (R T P Q S).', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Arrange the five sentences logically: P. Rather than replacing human judgment, these systems surface subtle anomalies clinicians might overlook. Q. Yet adoption depends heavily on transparent explanations alongside each risk score. R. Predictive analytics tools are increasingly deployed in hospitals to flag patients at risk. S. When doctors understand why an alert triggered, they can validate and act promptly. T. Early warnings allow care teams to intervene before symptoms escalate.');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Passage: "Automated code formatters settle stylistic debates once and for all, freeing review bandwidth for architectural soundness and edge-case correctness. Paradoxically, teams that resist strict formatting rules often spend more time arguing over whitespace than examining logic flaws." Which inference is best supported?', 'Formatting tools eliminate all runtime defects automatically', 'Standardizing code style redirects review attention toward higher-value engineering concerns', 'Automated formatters verify architectural soundness on their own', 'Peer reviews become unnecessary once formatting is enforced', 'B', 'The passage contrasts wasted stylistic debates with freed bandwidth for architectural and logic reviews.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Passage: "Automated code formatters settle stylistic debates once and for all, freeing review bandwidth for architectural soundness and edge-case correctness. Paradoxically, teams that resist strict formatting rules often spend more time arguing over whitespace than examining logic flaws." Which inference is best supported?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Paradox Resolution: After brighter LED streetlights were installed on Highway 9, average nighttime speeds rose by 12%, yet minor rear-end collisions increased. Which option best resolves this discrepancy?', 'Brighter lighting gave drivers false confidence to follow too closely at higher speeds', 'LED fixtures consume noticeably less electricity than older lamps', 'Daytime traffic volume on Highway 9 fell slightly', 'Pedestrian foot traffic along the highway shoulder decreased', 'A', 'Higher speeds combined with closer following distance under perceived safety explain why rear-end collisions rose despite better illumination.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Paradox Resolution: After brighter LED streetlights were installed on Highway 9, average nighttime speeds rose by 12%, yet minor rear-end collisions increased. Which option best resolves this discrepancy?');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Choose the word that fits best: "Unlike ___ promises that collapse under scrutiny, credible career guidance acknowledges trade-offs, preparation time, and iterative setbacks."', 'pragmatic', 'glib', 'empirical', 'sober', 'B', 'Glib describes smooth, superficial statements that lack substance and collapse when examined.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Choose the word that fits best: "Unlike ___ promises that collapse under scrutiny, credible career guidance acknowledges trade-offs, preparation time, and iterative setbacks."');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Select the sentence that best fills blank [2]: "[1] Clear documentation acts as an asynchronous mentor for new engineers. [2] ___ [3] Over time, teams spend far less effort answering repetitive setup questions in chat. [4] Updating a guide for one hour can save dozens of collective engineering hours."', 'Many engineers prefer spontaneous calls over reading written manuals.', 'Legacy repositories rarely merit documentation when deadlines tighten.', 'Chat threads remain the best archive for long-term architecture decisions.', 'When onboarding steps and design rationales are recorded accurately, newcomers resolve blockers independently.', 'D', 'Sentence [2] bridges documentation as a mentor [1] with fewer repetitive chat questions [3] by explaining how newcomers unblock themselves.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Select the sentence that best fills blank [2]: "[1] Clear documentation acts as an asynchronous mentor for new engineers. [2] ___ [3] Over time, teams spend far less effort answering repetitive setup questions in chat. [4] Updating a guide for one hour can save dozens of collective engineering hours."');

INSERT INTO aptitude_questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation, difficulty, created_at)
SELECT t.test_id, 'Passage: "Synthetic micro-benchmarks frequently dominate hardware headlines, yet isolated tests rarely mirror production workloads where network latency, cache misses, and concurrent I/O govern real responsiveness." What is the author''s central point?', 'Micro-benchmarks offer zero value for compiler engineers', 'Isolated benchmarks can misrepresent real application performance under realistic conditions', 'Network latency affects only distributed databases', 'Production systems rarely experience cache misses', 'B', 'The author cautions against treating isolated micro-benchmarks as representative of complex real-world performance.', 'Hard', NOW(6)
FROM aptitude_tests t WHERE t.title = 'Verbal Ability — Comprehension & Para-Jumbles'
AND NOT EXISTS (SELECT 1 FROM aptitude_questions aq WHERE aq.test_id = t.test_id AND aq.question_text = 'Passage: "Synthetic micro-benchmarks frequently dominate hardware headlines, yet isolated tests rarely mirror production workloads where network latency, cache misses, and concurrent I/O govern real responsiveness." What is the author''s central point?');
