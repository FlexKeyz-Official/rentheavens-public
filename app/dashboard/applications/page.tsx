"use client";
import { useEffect, useState } from "react";
import { Briefcase } from "lucide-react";

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // form fields as dropdowns
  const [experience, setExperience] = useState("1-2 years");
  const [availability, setAvailability] = useState("Immediate");
  const [reason, setReason] = useState("");

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const res = await fetch('/api/applications');
        if (!res.ok) return;
        const data = await res.json();
        if (!mounted) return;
        setApplications(data.applications || []);
      } catch (err) {
        console.error('Failed to load applications', err);
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => { mounted = false };
  }, []);

  async function submitApplication(e: any) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = { responses: { experience, availability, reason } };
      const res = await fetch('/api/applications', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.ok) {
        const data = await res.json();
        setApplications((a) => [data.application, ...a]);
        setReason("");
      } else if (res.status === 401) {
        window.location.href = '/auth/login';
      }
    } catch (err) {
      console.error('Failed to submit application', err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-8">
      <h1 className="text-3xl font-bold mb-6">Become a Landlord</h1>

      <div className="grid md:grid-cols-2 gap-6">
        <form onSubmit={submitApplication} className="bg-white rounded-xl p-6 shadow">
          <h3 className="text-lg font-semibold mb-4">Application Form</h3>

          <label className="block mb-2 text-sm font-medium">Years of experience</label>
          <select value={experience} onChange={(e) => setExperience(e.target.value)} className="w-full mb-4 p-2 border rounded">
            <option>Less than 1 year</option>
            <option>1-2 years</option>
            <option>3-5 years</option>
            <option>5+ years</option>
          </select>

          <label className="block mb-2 text-sm font-medium">Availability to manage listings</label>
          <select value={availability} onChange={(e) => setAvailability(e.target.value)} className="w-full mb-4 p-2 border rounded">
            <option>Immediate</option>
            <option>1-2 weeks</option>
            <option>1 month</option>
          </select>

          <label className="block mb-2 text-sm font-medium">Why do you want to be a landlord?</label>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} className="w-full mb-4 p-2 border rounded" rows={4} />

          <button disabled={submitting} type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded">{submitting ? 'Submitting...' : 'Apply'}</button>
        </form>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Your Applications</h3>
          {loading && <div>Loading...</div>}
          {!loading && applications.length === 0 && (
            <div className="text-gray-500">You have no applications yet.</div>
          )}

          {!loading && applications.map((app) => (
            <div key={app.id} className="bg-white rounded-xl p-4 shadow">
              <div className="flex justify-between items-center">
                <div>
                  <div className="font-medium">Application</div>
                  <div className="text-sm text-gray-500">Status: {app.status}</div>
                </div>
                <div className="text-sm text-gray-400">{new Date(app.createdAt).toLocaleDateString()}</div>
              </div>
              <pre className="mt-3 text-xs text-gray-700">{JSON.stringify(app.responses, null, 2)}</pre>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
