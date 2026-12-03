-- Idempotent additive seed script for PrepAI Coding Practice Question Bank (15 problems: 5 Easy, 5 Medium, 5 Hard)
-- Supports both a clean database and an existing database with question_id = 1.
-- Never updates or overwrites existing question metadata, existing test cases, or existing submissions.

-- 1. Easy #1: Sum of Two Numbers (Basic Programming)
-- Preserves existing question_id = 1 if present; inserts cleanly on an empty database.
INSERT INTO coding_questions (title, description, difficulty, category, input_format, output_format, constraints, sample_input, sample_output)
SELECT
  'Sum of Two Numbers',
  'Write a program to calculate the sum of two integers.',
  'Easy',
  'Basic Programming',
  'Two integers separated by a space.',
  'Print the sum of the two integers.',
  'The input integers are within the valid integer range.',
  '10 20',
  '30'
WHERE NOT EXISTS (
  SELECT 1 FROM coding_questions WHERE question_id = 1 OR title = 'Sum of Two Numbers'
);

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '5 10', '15', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Sum of Two Numbers' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '5 10');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '20 30', '50', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Sum of Two Numbers' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '20 30');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '-5 10', '5', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Sum of Two Numbers' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '-5 10');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '0 0', '0', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Sum of Two Numbers' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '0 0');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '-10 -20', '-30', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Sum of Two Numbers' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '-10 -20');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '1000000000 1000000000', '2000000000', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Sum of Two Numbers' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '1000000000 1000000000');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '-1000000000 999999999', '-1', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Sum of Two Numbers' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '-1000000000 999999999');

-- 2. Easy #2: Reverse a String (Strings)
INSERT INTO coding_questions (title, description, difficulty, category, input_format, output_format, constraints, sample_input, sample_output)
SELECT
  'Reverse a String',
  'Write a standalone program that reads a string S from standard input and prints its characters in reverse order.',
  'Easy',
  'Strings',
  'A single line containing a non-empty string S with no spaces.',
  'Print the reversed string.',
  '1 <= |S| <= 10000; S consists of printable non-whitespace ASCII characters.',
  'hello',
  'olleh'
WHERE NOT EXISTS (SELECT 1 FROM coding_questions WHERE title = 'Reverse a String');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'hello', 'olleh', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Reverse a String' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'hello');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'PrepAI', 'IAperP', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Reverse a String' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'PrepAI');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'a', 'a', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Reverse a String' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'a');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'ab', 'ba', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Reverse a String' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'ab');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'racecar', 'racecar', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Reverse a String' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'racecar');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '1234567890', '0987654321', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Reverse a String' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '1234567890');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'AbCdEfGhIjKlMnOpQrStUvWxYz0123456789', '9876543210zYxWvUtSrQpOnMlKjIhGfEdCbA', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Reverse a String' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'AbCdEfGhIjKlMnOpQrStUvWxYz0123456789');

-- 3. Easy #3: Find the Largest Element in an Array (Arrays)
INSERT INTO coding_questions (title, description, difficulty, category, input_format, output_format, constraints, sample_input, sample_output)
SELECT
  'Find the Largest Element in an Array',
  'Given an integer array of length N, find and print the largest element in the array.',
  'Easy',
  'Arrays',
  'First line contains integer N. Second line contains N space-separated integers.',
  'Print a single integer equal to the maximum element in the array.',
  '1 <= N <= 100000; -10^9 <= A[i] <= 10^9.',
  '5\n3 11 7 2 9',
  '11'
WHERE NOT EXISTS (SELECT 1 FROM coding_questions WHERE title = 'Find the Largest Element in an Array');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '5\n3 11 7 2 9', '11', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Find the Largest Element in an Array' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '5\n3 11 7 2 9');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '4\n-10 -3 -25 -7', '-3', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Find the Largest Element in an Array' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '4\n-10 -3 -25 -7');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '1\n42', '42', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Find the Largest Element in an Array' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '1\n42');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '3\n5 5 5', '5', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Find the Largest Element in an Array' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '3\n5 5 5');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '5\n-1000000000 0 1000000000 -5 999999999', '1000000000', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Find the Largest Element in an Array' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '5\n-1000000000 0 1000000000 -5 999999999');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '6\n100 90 80 70 60 50', '100', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Find the Largest Element in an Array' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '6\n100 90 80 70 60 50');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '6\n1 2 3 4 5 999', '999', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Find the Largest Element in an Array' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '6\n1 2 3 4 5 999');

-- 4. Easy #4: Check Whether a Number Is Prime (Basic Programming)
INSERT INTO coding_questions (title, description, difficulty, category, input_format, output_format, constraints, sample_input, sample_output)
SELECT
  'Check Whether a Number Is Prime',
  'Given a non-negative integer N, determine whether N is a prime number.',
  'Easy',
  'Basic Programming',
  'A single integer N.',
  'Print YES if N is prime, otherwise print NO.',
  '0 <= N <= 10^9.',
  '29',
  'YES'
WHERE NOT EXISTS (SELECT 1 FROM coding_questions WHERE title = 'Check Whether a Number Is Prime');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '29', 'YES', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Check Whether a Number Is Prime' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '29');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '1', 'NO', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Check Whether a Number Is Prime' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '1');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '0', 'NO', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Check Whether a Number Is Prime' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '0');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '2', 'YES', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Check Whether a Number Is Prime' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '2');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '4', 'NO', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Check Whether a Number Is Prime' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '4');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '169', 'NO', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Check Whether a Number Is Prime' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '169');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '999999937', 'YES', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Check Whether a Number Is Prime' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '999999937');

-- 5. Easy #5: Palindrome String (Strings)
INSERT INTO coding_questions (title, description, difficulty, category, input_format, output_format, constraints, sample_input, sample_output)
SELECT
  'Palindrome String',
  'Given a string S, determine whether S reads the same forward and backward.',
  'Easy',
  'Strings',
  'A single line containing a non-empty string S of lowercase English letters and digits.',
  'Print YES if S is a palindrome, otherwise print NO.',
  '1 <= |S| <= 10000.',
  'madam',
  'YES'
WHERE NOT EXISTS (SELECT 1 FROM coding_questions WHERE title = 'Palindrome String');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'madam', 'YES', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Palindrome String' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'madam');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'interview', 'NO', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Palindrome String' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'interview');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'z', 'YES', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Palindrome String' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'z');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'aa', 'YES', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Palindrome String' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'aa');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'ab', 'NO', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Palindrome String' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'ab');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'abccba', 'YES', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Palindrome String' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'abccba');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'abcdda', 'NO', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Palindrome String' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'abcdda');

-- 6. Medium #6: Two Sum (Arrays)
INSERT INTO coding_questions (title, description, difficulty, category, input_format, output_format, constraints, sample_input, sample_output)
SELECT
  'Two Sum',
  'Given an array of N integers and an integer target, find the two distinct 0-based indices i and j (i < j) such that nums[i] + nums[j] equals target. Exactly one valid pair is guaranteed.',
  'Medium',
  'Arrays',
  'First line contains integer N. Second line contains N space-separated integers. Third line contains integer target.',
  'Print two space-separated integers i and j with i < j.',
  '2 <= N <= 100000; -10^9 <= nums[i], target <= 10^9.',
  '4\n2 7 11 15\n9',
  '0 1'
WHERE NOT EXISTS (SELECT 1 FROM coding_questions WHERE title = 'Two Sum');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '4\n2 7 11 15\n9', '0 1', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Two Sum' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '4\n2 7 11 15\n9');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '3\n3 2 4\n6', '1 2', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Two Sum' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '3\n3 2 4\n6');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '2\n3 3\n6', '0 1', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Two Sum' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '2\n3 3\n6');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '5\n-10 -4 0 5 12\n2', '0 4', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Two Sum' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '5\n-10 -4 0 5 12\n2');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '5\n0 4 3 0 9\n0', '0 3', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Two Sum' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '5\n0 4 3 0 9\n0');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '6\n1 5 9 12 15 20\n35', '4 5', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Two Sum' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '6\n1 5 9 12 15 20\n35');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '4\n-1000000000 500000000 1000000000 7\n0', '0 2', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Two Sum' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '4\n-1000000000 500000000 1000000000 7\n0');

-- 7. Medium #7: Maximum Subarray Sum (Arrays)
INSERT INTO coding_questions (title, description, difficulty, category, input_format, output_format, constraints, sample_input, sample_output)
SELECT
  'Maximum Subarray Sum',
  'Given an integer array of length N, find the largest possible sum of a non-empty contiguous subarray.',
  'Medium',
  'Arrays',
  'First line contains integer N. Second line contains N space-separated integers.',
  'Print a single integer representing the maximum contiguous subarray sum (use 64-bit integers).',
  '1 <= N <= 100000; -10^9 <= A[i] <= 10^9.',
  '9\n-2 1 -3 4 -1 2 1 -5 4',
  '6'
WHERE NOT EXISTS (SELECT 1 FROM coding_questions WHERE title = 'Maximum Subarray Sum');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '9\n-2 1 -3 4 -1 2 1 -5 4', '6', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Maximum Subarray Sum' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '9\n-2 1 -3 4 -1 2 1 -5 4');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '5\n-5 -2 -9 -1 -4', '-1', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Maximum Subarray Sum' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '5\n-5 -2 -9 -1 -4');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '1\n-7', '-7', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Maximum Subarray Sum' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '1\n-7');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '1\n1000000000', '1000000000', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Maximum Subarray Sum' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '1\n1000000000');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '4\n1000000000 1000000000 1000000000 1000000000', '4000000000', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Maximum Subarray Sum' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '4\n1000000000 1000000000 1000000000 1000000000');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '6\n5 -2 3 4 -1 2', '11', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Maximum Subarray Sum' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '6\n5 -2 3 4 -1 2');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '7\n-1 2 3 -10 4 5 -1', '9', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Maximum Subarray Sum' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '7\n-1 2 3 -10 4 5 -1');

-- 8. Medium #8: First Non-Repeating Character (Strings)
INSERT INTO coding_questions (title, description, difficulty, category, input_format, output_format, constraints, sample_input, sample_output)
SELECT
  'First Non-Repeating Character',
  'Given a string S consisting of lowercase English letters, find the first character in S that appears only once. Print -1 if every character repeats.',
  'Medium',
  'Strings',
  'A single line containing a non-empty lowercase string S.',
  'Print the first non-repeating character, or -1 if none exists.',
  '1 <= |S| <= 100000; S consists of lowercase English letters a-z.',
  'leetcode',
  'l'
WHERE NOT EXISTS (SELECT 1 FROM coding_questions WHERE title = 'First Non-Repeating Character');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'leetcode', 'l', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'First Non-Repeating Character' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'leetcode');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'aabbcc', '-1', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'First Non-Repeating Character' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'aabbcc');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'z', 'z', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'First Non-Repeating Character' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'z');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'loveleetcode', 'v', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'First Non-Repeating Character' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'loveleetcode');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'aabbccd', 'd', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'First Non-Repeating Character' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'aabbccd');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'abcabc', '-1', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'First Non-Repeating Character' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'abcabc');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'swiss', 'w', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'First Non-Repeating Character' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'swiss');

-- 9. Medium #9: Merge Two Sorted Arrays (Arrays)
INSERT INTO coding_questions (title, description, difficulty, category, input_format, output_format, constraints, sample_input, sample_output)
SELECT
  'Merge Two Sorted Arrays',
  'Given two sorted integer arrays A of size N and B of size M in non-decreasing order, merge them into a single sorted array in non-decreasing order.',
  'Medium',
  'Arrays',
  'First line contains N and M. Second line contains N sorted integers. Third line contains M sorted integers.',
  'Print N + M space-separated sorted integers on one line.',
  '1 <= N, M <= 50000; -10^9 <= A[i], B[j] <= 10^9.',
  '3 3\n1 3 5\n2 4 6',
  '1 2 3 4 5 6'
WHERE NOT EXISTS (SELECT 1 FROM coding_questions WHERE title = 'Merge Two Sorted Arrays');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '3 3\n1 3 5\n2 4 6', '1 2 3 4 5 6', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Merge Two Sorted Arrays' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '3 3\n1 3 5\n2 4 6');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '1 1\n5\n2', '2 5', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Merge Two Sorted Arrays' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '1 1\n5\n2');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '3 2\n1 2 3\n4 5', '1 2 3 4 5', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Merge Two Sorted Arrays' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '3 2\n1 2 3\n4 5');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '2 3\n10 20\n1 2 3', '1 2 3 10 20', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Merge Two Sorted Arrays' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '2 3\n10 20\n1 2 3');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '4 4\n-5 -1 0 3\n-5 0 2 3', '-5 -5 -1 0 0 2 3 3', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Merge Two Sorted Arrays' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '4 4\n-5 -1 0 3\n-5 0 2 3');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '1 4\n7\n7 7 7 7', '7 7 7 7 7', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Merge Two Sorted Arrays' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '1 4\n7\n7 7 7 7');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '3 3\n-1000000000 0 1000000000\n-999999999 5 999999999', '-1000000000 -999999999 0 5 999999999 1000000000', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Merge Two Sorted Arrays' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '3 3\n-1000000000 0 1000000000\n-999999999 5 999999999');

-- 10. Medium #10: Valid Parentheses (Stack)
INSERT INTO coding_questions (title, description, difficulty, category, input_format, output_format, constraints, sample_input, sample_output)
SELECT
  'Valid Parentheses',
  'Given a string S containing only the bracket characters (, ), {, }, [, and ], determine whether every opening bracket is closed by the same type of bracket in the correct order.',
  'Medium',
  'Stack',
  'A single line containing bracket string S.',
  'Print YES if S is valid, otherwise print NO.',
  '1 <= |S| <= 100000.',
  '()[]{}',
  'YES'
WHERE NOT EXISTS (SELECT 1 FROM coding_questions WHERE title = 'Valid Parentheses');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '()[]{}', 'YES', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Valid Parentheses' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '()[]{}');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '(]', 'NO', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Valid Parentheses' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '(]');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '([{}])', 'YES', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Valid Parentheses' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '([{}])');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '([)]', 'NO', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Valid Parentheses' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '([)]');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '(', 'NO', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Valid Parentheses' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '(');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, ')', 'NO', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Valid Parentheses' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = ')');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '(((())))[]{{[()]}}', 'YES', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Valid Parentheses' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '(((())))[]{{[()]}}');

-- 11. Hard #11: Longest Substring Without Repeating Characters (Strings)
INSERT INTO coding_questions (title, description, difficulty, category, input_format, output_format, constraints, sample_input, sample_output)
SELECT
  'Longest Substring Without Repeating Characters',
  'Given a string S, find the length of the longest contiguous substring that contains no duplicate characters.',
  'Hard',
  'Strings',
  'A single line containing a non-empty string S with no whitespace characters.',
  'Print a single integer representing the maximum substring length.',
  '1 <= |S| <= 100000; S consists of printable non-whitespace ASCII characters.',
  'abcabcbb',
  '3'
WHERE NOT EXISTS (SELECT 1 FROM coding_questions WHERE title = 'Longest Substring Without Repeating Characters');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'abcabcbb', '3', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Longest Substring Without Repeating Characters' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'abcabcbb');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'bbbbb', '1', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Longest Substring Without Repeating Characters' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'bbbbb');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'pwwkew', '3', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Longest Substring Without Repeating Characters' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'pwwkew');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'a', '1', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Longest Substring Without Repeating Characters' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'a');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'abcdefg', '7', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Longest Substring Without Repeating Characters' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'abcdefg');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'abba', '2', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Longest Substring Without Repeating Characters' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'abba');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, 'dvdf', '3', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Longest Substring Without Repeating Characters' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = 'dvdf');

-- 12. Hard #12: Trapping Rain Water (Arrays)
INSERT INTO coding_questions (title, description, difficulty, category, input_format, output_format, constraints, sample_input, sample_output)
SELECT
  'Trapping Rain Water',
  'Given N non-negative integers representing an elevation map where the width of each bar is 1, compute how much water can be trapped after raining.',
  'Hard',
  'Arrays',
  'First line contains integer N. Second line contains N space-separated non-negative integers.',
  'Print a single integer equal to the total water trapped (use 64-bit integers).',
  '1 <= N <= 100000; 0 <= H[i] <= 10^9.',
  '12\n0 1 0 2 1 0 1 3 2 1 2 1',
  '6'
WHERE NOT EXISTS (SELECT 1 FROM coding_questions WHERE title = 'Trapping Rain Water');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '12\n0 1 0 2 1 0 1 3 2 1 2 1', '6', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Trapping Rain Water' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '12\n0 1 0 2 1 0 1 3 2 1 2 1');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '6\n4 2 0 3 2 5', '9', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Trapping Rain Water' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '6\n4 2 0 3 2 5');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '1\n5', '0', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Trapping Rain Water' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '1\n5');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '2\n5 10', '0', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Trapping Rain Water' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '2\n5 10');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '5\n1 2 3 4 5', '0', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Trapping Rain Water' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '5\n1 2 3 4 5');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '5\n5 4 3 2 1', '0', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Trapping Rain Water' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '5\n5 4 3 2 1');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '5\n1000000000 0 0 0 1000000000', '3000000000', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Trapping Rain Water' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '5\n1000000000 0 0 0 1000000000');

-- 13. Hard #13: Minimum Coin Change (Dynamic Programming)
INSERT INTO coding_questions (title, description, difficulty, category, input_format, output_format, constraints, sample_input, sample_output)
SELECT
  'Minimum Coin Change',
  'Given N coin denominations with unlimited supply of each coin and a target integer amount, compute the fewest number of coins needed to form that amount. Print -1 if the target cannot be formed.',
  'Hard',
  'Dynamic Programming',
  'First line contains N and amount. Second line contains N space-separated coin denominations.',
  'Print the minimum number of coins, or -1 if impossible.',
  '1 <= N <= 100; 0 <= amount <= 100000; 1 <= coins[i] <= 100000.',
  '3 11\n1 2 5',
  '3'
WHERE NOT EXISTS (SELECT 1 FROM coding_questions WHERE title = 'Minimum Coin Change');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '3 11\n1 2 5', '3', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Minimum Coin Change' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '3 11\n1 2 5');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '1 3\n2', '-1', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Minimum Coin Change' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '1 3\n2');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '3 0\n1 2 5', '0', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Minimum Coin Change' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '3 0\n1 2 5');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '3 6\n1 3 4', '2', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Minimum Coin Change' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '3 6\n1 3 4');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '2 7\n2 4', '-1', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Minimum Coin Change' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '2 7\n2 4');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '4 100\n1 5 10 25', '4', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Minimum Coin Change' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '4 100\n1 5 10 25');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '4 6249\n186 419 83 408', '20', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Minimum Coin Change' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '4 6249\n186 419 83 408');

-- 14. Hard #14: Longest Increasing Subsequence (Dynamic Programming)
INSERT INTO coding_questions (title, description, difficulty, category, input_format, output_format, constraints, sample_input, sample_output)
SELECT
  'Longest Increasing Subsequence',
  'Given an integer array of length N, find the length of the longest strictly increasing subsequence.',
  'Hard',
  'Dynamic Programming',
  'First line contains integer N. Second line contains N space-separated integers.',
  'Print a single integer equal to the length of the longest strictly increasing subsequence.',
  '1 <= N <= 5000; -10^9 <= A[i] <= 10^9.',
  '8\n10 9 2 5 3 7 101 18',
  '4'
WHERE NOT EXISTS (SELECT 1 FROM coding_questions WHERE title = 'Longest Increasing Subsequence');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '8\n10 9 2 5 3 7 101 18', '4', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Longest Increasing Subsequence' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '8\n10 9 2 5 3 7 101 18');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '6\n0 1 0 3 2 3', '4', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Longest Increasing Subsequence' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '6\n0 1 0 3 2 3');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '7\n7 7 7 7 7 7 7', '1', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Longest Increasing Subsequence' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '7\n7 7 7 7 7 7 7');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '1\n-100', '1', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Longest Increasing Subsequence' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '1\n-100');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '5\n5 4 3 2 1', '1', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Longest Increasing Subsequence' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '5\n5 4 3 2 1');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '6\n1 2 3 4 5 6', '6', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Longest Increasing Subsequence' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '6\n1 2 3 4 5 6');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '7\n-10 -5 -8 -3 -2 -7 0', '5', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Longest Increasing Subsequence' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '7\n-10 -5 -8 -3 -2 -7 0');

-- 15. Hard #15: Shortest Path in an Unweighted Graph (Graphs)
INSERT INTO coding_questions (title, description, difficulty, category, input_format, output_format, constraints, sample_input, sample_output)
SELECT
  'Shortest Path in an Unweighted Graph',
  'Given an undirected unweighted graph with V vertices (numbered 1 to V) and E edges, find the minimum number of edges on a shortest path from vertex start to vertex target. Print -1 if target is unreachable.',
  'Hard',
  'Graphs',
  'First line contains V and E. Next E lines each contain u and v representing an undirected edge. Last line contains start and target.',
  'Print a single integer equal to the shortest path length in edges, or -1 if unreachable.',
  '1 <= V <= 10000; 0 <= E <= 50000; 1 <= u, v, start, target <= V.',
  '5 5\n1 2\n1 3\n2 4\n3 4\n4 5\n1 5',
  '3'
WHERE NOT EXISTS (SELECT 1 FROM coding_questions WHERE title = 'Shortest Path in an Unweighted Graph');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '5 5\n1 2\n1 3\n2 4\n3 4\n4 5\n1 5', '3', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Shortest Path in an Unweighted Graph' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '5 5\n1 2\n1 3\n2 4\n3 4\n4 5\n1 5');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '4 2\n1 2\n3 4\n1 4', '-1', b'0', NOW(6) FROM coding_questions q
WHERE q.title = 'Shortest Path in an Unweighted Graph' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '4 2\n1 2\n3 4\n1 4');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '1 0\n1 1', '0', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Shortest Path in an Unweighted Graph' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '1 0\n1 1');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '3 0\n1 3', '-1', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Shortest Path in an Unweighted Graph' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '3 0\n1 3');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '4 4\n1 2\n2 3\n3 4\n1 4\n1 4', '1', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Shortest Path in an Unweighted Graph' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '4 4\n1 2\n2 3\n3 4\n1 4\n1 4');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '6 6\n1 2\n2 3\n3 6\n1 4\n4 5\n5 6\n1 6', '3', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Shortest Path in an Unweighted Graph' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '6 6\n1 2\n2 3\n3 6\n1 4\n4 5\n5 6\n1 6');

INSERT INTO coding_test_cases (question_id, input, expected_output, is_hidden, created_at)
SELECT q.question_id, '5 6\n1 1\n1 2\n2 2\n2 3\n3 4\n4 5\n1 5', '4', b'1', NOW(6) FROM coding_questions q
WHERE q.title = 'Shortest Path in an Unweighted Graph' AND NOT EXISTS (SELECT 1 FROM coding_test_cases tc WHERE tc.question_id = q.question_id AND tc.input = '5 6\n1 1\n1 2\n2 2\n2 3\n3 4\n4 5\n1 5');
