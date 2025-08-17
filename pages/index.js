// pages/index.js
import { useState } from "react";

export default function Home() {
  const [jd, setJd] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e && e.preventDefault();
    setError("");
    setResult(null);

    if (!jd || jd.trim().length < 10) {
      setError("Paste a job description (at least 10 chars).");
      return;
    }

    setLoading(true);
    try {
      const r = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobDescription: jd })
      });
      const data = await r.json();
      if (!r.ok) {
        setError(data.error || "Server error");
      } else {
        setResult(data);
      }
    } catch (err) {
      setError("Network error: " + String(err.message || err));
    } finally {
      setLoading(false);
    }
  }

  function copyText(text) {
    navigator.clipboard.writeText(text).then(() => {
      alert("Copied to clipboard");
    });
  }

  return (
    <div style={{ fontFamily: "Inter, sans-serif", maxWidth: 900, margin: "40px auto", padding: 20 }}>
      <h1 style={{ marginBottom: 6 }}>Smart Interview Question Recommender</h1>
      <p style={{ color: "#666" }}>
        Paste a job description and get back the top skills and curated practice questions.
      </p>

      <form onSubmit={handleSubmit} style={{ marginTop: 18 }}>
        <textarea
          value={jd}
          onChange={(e) => setJd(e.target.value)}
          rows={10}
          placeholder="Paste the full job description here..."
          style={{ width: "100%", padding: 12, fontSize: 14, borderRadius: 6, border: "1px solid #ddd" }}
        />
        <div style={{ marginTop: 10, display: "flex", gap: 10 }}>
          <button type="submit" disabled={loading} style={{ padding: "10px 16px", borderRadius: 6 }}>
            {loading ? "Analyzing…" : "Get Recommendations"}
          </button>
          <button
            type="button"
            onClick={() => { setJd(""); setResult(null); setError(""); }}
            style={{ padding: "10px 12px", borderRadius: 6 }}
          >
            Reset
          </button>
        </div>
      </form>

      {error && <div style={{ marginTop: 12, color: "crimson" }}>{error}</div>}

      {result && (
        <div style={{ marginTop: 24 }}>
          <h3>Detected skills</h3>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {result.skills && result.skills.length ? result.skills.map((s,i) => (
              <span key={i} style={{ background: "#eef", padding: "6px 10px", borderRadius: 999 }}>{s}</span>
            )) : <em>No skills detected</em>}
          </div>

          <h3 style={{ marginTop: 16 }}>Suggested practice questions</h3>
          {result.suggestions && result.suggestions.length ? (
            result.suggestions.map((grp, idx) => (
              <div key={idx} style={{ border: "1px solid #eee", padding: 12, borderRadius: 8, marginTop: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>{grp.skill}</strong>
                  {grp.questions && grp.questions.length ? (
                    <small style={{ color: "#666" }}>{grp.questions.length} question(s)</small>
                  ) : <small style={{ color: "#999" }}>No canned questions for this skill</small>}
                </div>

                <div style={{ marginTop: 8 }}>
                  {grp.questions && grp.questions.length ? grp.questions.map((q, i) => (
                    <div key={i} style={{ marginTop: 8, padding: 8, background: "#fafafa", borderRadius: 6 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                        <div>{q.question}</div>
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontSize: 12, color: "#666" }}>{q.difficulty}</div>
                          <button onClick={() => copyText(q.question)} style={{ marginTop: 6, fontSize: 12 }}>
                            Copy
                          </button>
                        </div>
                      </div>
                    </div>
                  )) : <div style={{ color: "#666", marginTop: 8 }}>No questions found for this skill. You can add more in data/questions.json</div>}
                </div>
              </div>
            ))
          ) : <div style={{ color: "#666" }}>No suggestions</div>}
        </div>
      )}

      <footer style={{ marginTop: 32, color: "#777", fontSize: 13 }}>
        Tip: For best results paste the full job description including responsibilities & skills sections.
      </footer>
    </div>
  );
}
