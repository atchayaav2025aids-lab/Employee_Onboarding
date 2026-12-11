import React, { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';

export default function LearningHubPage() {
  const [data, setData] = useState({ profile: null, recommendations: [] });

  useEffect(() => {
    axiosClient.get('/ai/recommendations').then((res) => setData(res.data));
  }, []);

  return (
    <div className="container">
      <div className="card">
        <h2>AI Learning Recommendations</h2>
        {data.profile && (
          <p style={{ color: 'var(--muted)' }}>
            Tailored for <strong>{data.profile.jobRole}</strong> in <strong>{data.profile.department}</strong>
          </p>
        )}
      </div>

      <div className="grid-2">
        {(data.recommendations || []).map((rec, idx) => (
          <div key={idx} className="card">
            <h3>{rec.title}</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--primary)', margin: '4px 0' }}>
              {rec.platform} • {rec.duration}
            </p>
            <p style={{ fontSize: '0.92rem', color: 'var(--muted)' }}>{rec.reason}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
