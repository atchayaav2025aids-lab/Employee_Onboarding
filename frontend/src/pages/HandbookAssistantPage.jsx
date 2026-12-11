import React, { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

export default function HandbookAssistantPage() {
  const { user } = useAuth();
  const isHR = user?.role === 'HR' || user?.role === 'ADMIN';

  const [handbooks, setHandbooks] = useState([]);
  const [question, setQuestion] = useState('');
  const [answerData, setAnswerData] = useState(null);
  const [uploadTitle, setUploadTitle] = useState('Company Policies & Leave Guide');
  const [uploadText, setUploadText] = useState('');
  const [file, setFile] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');

  const loadHandbooks = async () => {
    const res = await axiosClient.get('/ai/handbooks');
    setHandbooks(res.data.handbooks || []);
  };

  useEffect(() => {
    loadHandbooks();
  }, []);

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    const res = await axiosClient.post('/ai/ask', { question });
    setAnswerData(res.data);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    const formData = new FormData();
    formData.append('title', uploadTitle);
    if (file) {
      formData.append('file', file);
    } else {
      formData.append('text', uploadText);
    }
    const res = await axiosClient.post('/ai/handbooks', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    setStatusMsg(`Indexed "${res.data.sourceTitle}" (${res.data.chunksCreated} chunks).`);
    setUploadText('');
    setFile(null);
    await loadHandbooks();
  };

  return (
    <div className="container">
      <h2>AI Handbook Assistant (RAG)</h2>
      <p style={{ color: 'var(--muted)', marginBottom: 16 }}>
        Ask questions about company policies. Every answer cites its handbook source.
      </p>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginBottom: 10 }}>Ask a Question</h3>
          <form onSubmit={handleAsk}>
            <div className="form-group">
              <label>Your Question</label>
              <input
                placeholder="e.g., How many annual leave days do I get?"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Ask Assistant
            </button>
          </form>

          {answerData && (
            <div style={{ marginTop: 16 }}>
              <div className="alert-banner alert-success">
                <strong>Answer:</strong>
                <p style={{ marginTop: 4 }}>{answerData.answer}</p>
              </div>
              {answerData.sources?.length > 0 && (
                <div>
                  <strong style={{ fontSize: '0.88rem' }}>Sources:</strong>
                  {answerData.sources.map((src, idx) => (
                    <div
                      key={idx}
                      style={{
                        border: '1px solid var(--border)',
                        borderRadius: 6,
                        padding: 8,
                        marginTop: 6,
                        fontSize: '0.84rem',
                      }}
                    >
                      <strong>
                        {src.sourceTitle} — Chunk #{src.chunkIndex}
                      </strong>
                      <p style={{ color: 'var(--muted)', marginTop: 2 }}>{src.excerpt}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          <div className="card">
            <h3 style={{ marginBottom: 10 }}>Available Handbooks</h3>
            {handbooks.length === 0 ? (
              <p style={{ color: 'var(--muted)' }}>No handbooks uploaded yet.</p>
            ) : (
              handbooks.map((hb) => (
                <div key={hb.title} style={{ padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                  <strong>{hb.title}</strong> — <span style={{ color: 'var(--muted)' }}>{hb.chunks} chunks</span>
                </div>
              ))
            )}
          </div>

          {isHR && (
            <div className="card">
              <h3 style={{ marginBottom: 10 }}>HR: Upload Company Handbook</h3>
              {statusMsg && <div className="alert-banner alert-success">{statusMsg}</div>}
              <form onSubmit={handleUpload}>
                <div className="form-group">
                  <label>Document Title</label>
                  <input value={uploadTitle} onChange={(e) => setUploadTitle(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Upload PDF / TXT File</label>
                  <input type="file" accept=".pdf,.txt,.md" onChange={(e) => setFile(e.target.files[0] || null)} />
                </div>
                <div className="form-group">
                  <label>Or Paste Policy Text</label>
                  <textarea
                    rows={4}
                    value={uploadText}
                    onChange={(e) => setUploadText(e.target.value)}
                    placeholder="Paste company policy text here if not uploading a file..."
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  Upload & Index Handbook
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
