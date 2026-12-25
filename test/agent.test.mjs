import assert from 'node:assert/strict';
import test from 'node:test';
import { courses } from '../scripts/load.mjs';
import { shortlist } from '../src/agent.mjs';

const ids = (goal, options = {}) => shortlist(courses, {
  goal, audience: 'faculty', lang: 'en', weeks: 4, ...options
}).map(c => c.id);

test('English, Chinese and mixed-language goals find the intended syllabus', () => {
  for (const [goal, id] of [
    ['Help first-year students check AI-generated citations.', 11],
    ['Design a campus service with AI', 26],
    ['帮助大学老师重新设计考核。', 92],
    ['用 AI 做数据图表', 61],
    ['构建一个知识库智能体', 73],
    ['Build a no-code workflow', 72],
    ['提高专注力，探索内在成长', 41],
    ['Learn prompt engineering', 2],
    ['Design thinking workshop', 21],
    ['AI创业', 31],
    ['Who gets hurt by algorithmic bias?', 82],
    ['Teamwork with AI', 51]
  ]) {
    assert.equal(ids(goal)[0], id, goal);
  }
});

test('all English and Chinese title queries return their original course object', () => {
  for (const course of courses) {
    for (const goal of [course.title, course.titleZh]) {
      assert.equal(shortlist(courses, {goal})[0], course, goal);
    }
  }
});

test('a pinned course coexists with other matches and does not reorder the catalogue', () => {
  const catalogue = Object.freeze([...courses]);
  const results = shortlist(catalogue, {
    courseId: '62', goal: 'Teaching students about ethical AI', audience: 'graduate', weeks: 12
  });
  assert.equal(results[0].id, 62);
  assert.equal(results[1].id, 81);
  assert.equal(results.length, 8);
  assert.equal(new Set(results).size, 8);
  assert.deepEqual(shortlist([], {goal: 'AI', courseId: 71}), []);
  assert.deepEqual(shortlist([courses[3]], {courseId: 999}), [courses[3]]);
});

test('broad goals use audience-specific introductions', () => {
  for (const [audience, first] of Object.entries({faculty: 91, graduate: 12, undergraduate: 1, professional: 47})) {
    assert.equal(ids('AI', {audience})[0], first);
  }
});
