SELECT status,plan,COUNT(*) AS inquiries FROM inquiries GROUP BY status,plan ORDER BY status,plan;
SELECT event,SUM(n) AS total FROM counts WHERE day >= date('now','-6 days') GROUP BY event;
SELECT course AS course_id, SUM(CASE WHEN event IN ('outline','adapted') THEN n ELSE 0 END) AS plans,
  SUM(CASE WHEN event='lab' THEN n ELSE 0 END) AS lab_runs,
  SUM(CASE WHEN event='positive' THEN n ELSE 0 END) AS teach,
  SUM(CASE WHEN event='revise' THEN n ELSE 0 END) AS revise
FROM counts WHERE day >= date('now','-6 days') AND course>0
GROUP BY course ORDER BY revise DESC,lab_runs DESC,plans DESC,teach DESC LIMIT 10;
SELECT day,plans,adapted,new_inquiries,positive,revise,review_course,priority,checked_at FROM daily ORDER BY day DESC LIMIT 7;
