import React, { useState } from 'react';
import axiosClient from '../api/axiosClient';

export default function QuizPage() {
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    setResult(null);
    setAnswers({});
    try {
      const res = await axiosClient.post('/ai/quiz/generate', { numQuestions: 3 });
      setQuestions(res.data.questions || []);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payloadQuestions = questions.map((q, idx) => ({
      ...q,
      userAnswer: answers[idx] || '',
    }));
    const res = await axiosClient.post('/ai/quiz/submit', { questions: payloadQuestions });
    setResult(res.data.attempt);
  };

  return (
    <div className="container">
      <div className="card">
        <h2>Handbook-to-Quiz Generator</h2>
        <p style={{ color: 'var(--muted)', marginBottom: 12 }}>
          Test your understanding of company policies with auto-generated questions.
        </p>
        <button className="btn btn-primary" onClick={handleGenerate} disabled={loading}>
          {loading ? 'Generating Quiz...' : 'Generate Quiz from Handbook'}
        </button>
      </div>

      {questions.length > 0 && (
        <form onSubmit={handleSubmit} className="card">
          {questions.map((q, idx) => (
            <div key={idx} style={{ marginBottom: 18, paddingBottom: 14, borderBottom: '1px solid var(--border)' }}>
              <p style={{ fontWeight: 600 }}>
                {idx + 1}. {q.question}
              </p>
              <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginBottom: 8 }}>
                Source: {q.sourceCitation}
              </div>
              {(q.options || []).map((opt) => (
                <label key={opt} style={{ fontWeight: 400, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <input
                    type="radio"
                    name={`q-${idx}`}
                    value={opt}
                    checked={answers[idx] === opt}
                    onChange={() => setAnswers({ ...answers, [idx]: opt })}
                    style={{ width: 'auto' }}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          ))}
          <button type="submit" className="btn btn-primary">
            Submit Quiz
          </button>
        </form>
      )}

      {result && (
        <div className="card">
          <h3>
            Quiz Score: {result.score} / {result.total}
          </h3>
        </div>
      )}
    </div>
  );
}
