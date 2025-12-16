"use client";
import { useEffect, useState } from "react";
import { Briefcase, CheckCircle, XCircle, Clock, AlertCircle } from "lucide-react";

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // form fields as dropdowns
  const [experience, setExperience] = useState("1-2 years");
  const [availability, setAvailability] = useState("Immediate");
  const [reason, setReason] = useState("");

  // Check if user already has a pending or approved application
  const hasPendingApplication = applications.some((app) => app.status === "PENDING");
  const hasApprovedApplication = applications.some((app) => app.status === "APPROVED");
  const canSubmit = !hasPendingApplication && !hasApprovedApplication;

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
    setError(null);
    setSuccess(null);
    
    if (!canSubmit) {
      setError("You already have an existing application.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = { responses: { experience, availability, reason } };
      const res = await fetch('/api/applications', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      
      if (res.ok) {
        const data = await res.json();
        setApplications((a) => [data.application, ...a]);
        setReason("");
        setSuccess("Application submitted successfully! We'll review it shortly.");
      } else if (res.status === 401) {
        window.location.href = '/auth/login';
      } else if (res.status === 400) {
        const data = await res.json();
        setError(data.error || "You have already submitted an application.");
      } else {
        setError("Failed to submit application. Please try again.");
      }
    } catch (err) {
      console.error('Failed to submit application', err);
      setError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function getStatusBadge(status: string) {
    switch (status) {
      case "PENDING":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <Clock size={12} /> Pending Review
          </span>
        );
      case "APPROVED":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <CheckCircle size={12} /> Approved
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <XCircle size={12} /> Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
            {status}
          </span>
        );
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-8">
      <h1 className="text-3xl font-bold mb-6">Become a Landlord</h1>

      <div className="grid md:grid-cols-2 gap-6">
        <form onSubmit={submitApplication} className="bg-white rounded-xl p-6 shadow">
          <h3 className="text-lg font-semibold mb-4">Application Form</h3>

          {/* Success message */}
          {success && (
            <div className="mb-4 p-3 rounded-lg bg-green-50 border border-green-200 text-green-700 flex items-center gap-2">
              <CheckCircle size={18} />
              {success}
            </div>
          )}

          {/* Error message */}
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-center gap-2">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          {/* Show notice if user already has an application */}
          {hasPendingApplication && (
            <div className="mb-4 p-3 rounded-lg bg-yellow-50 border border-yellow-200 text-yellow-700 flex items-center gap-2">
              <Clock size={18} />
              You have a pending application under review.
            </div>
          )}

          {hasApprovedApplication && (
            <div className="mb-4 p-3 rounded-lg bg-green-50 border border-green-200 text-green-700 flex items-center gap-2">
              <CheckCircle size={18} />
              Congratulations! Your application has been approved. You are now a landlord.
            </div>
          )}

          <label className="block mb-2 text-sm font-medium">Years of experience</label>
          <select 
            value={experience} 
            onChange={(e) => setExperience(e.target.value)} 
            className="w-full mb-4 p-2 border rounded disabled:bg-gray-100 disabled:cursor-not-allowed"
            disabled={!canSubmit}
          >
            <option>Less than 1 year</option>
            <option>1-2 years</option>
            <option>3-5 years</option>
            <option>5+ years</option>
          </select>

          <label className="block mb-2 text-sm font-medium">Availability to manage listings</label>
          <select 
            value={availability} 
            onChange={(e) => setAvailability(e.target.value)} 
            className="w-full mb-4 p-2 border rounded disabled:bg-gray-100 disabled:cursor-not-allowed"
            disabled={!canSubmit}
          >
            <option>Immediate</option>
            <option>1-2 weeks</option>
            <option>1 month</option>
          </select>

          <label className="block mb-2 text-sm font-medium">Why do you want to be a landlord?</label>
          <textarea 
            value={reason} 
            onChange={(e) => setReason(e.target.value)} 
            className="w-full mb-4 p-2 border rounded disabled:bg-gray-100 disabled:cursor-not-allowed" 
            rows={4}
            disabled={!canSubmit}
            placeholder={canSubmit ? "Tell us why you'd like to become a landlord..." : ""}
          />

          <button 
            disabled={submitting || !canSubmit} 
            type="submit" 
            className={`px-4 py-2 rounded font-medium transition-colors ${
              canSubmit 
                ? 'bg-indigo-600 text-white hover:bg-indigo-700' 
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            {submitting ? 'Submitting...' : canSubmit ? 'Apply' : 'Application Submitted'}
          </button>
        </form>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Your Applications</h3>
          {loading && <div>Loading...</div>}
          {!loading && applications.length === 0 && (
            <div className="text-gray-500">You have no applications yet.</div>
          )}

          {!loading && applications.map((app, idx) => {
            const key = app?.id ?? `application-${idx}`;
            const status = app?.status ?? 'UNKNOWN';
            const created = app?.createdAt ? new Date(app.createdAt).toLocaleDateString() : '';
            const responses = app?.responses || {};

            return (
              <div key={key} className="bg-white rounded-xl p-4 shadow">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="font-medium">Application</div>
                    <div className="mt-1">{getStatusBadge(status)}</div>
                  </div>
                  <div className="text-sm text-gray-400">{created}</div>
                </div>
                <div className="mt-3 text-sm text-gray-600 space-y-1">
                  <div><strong>Experience:</strong> {responses.experience || 'N/A'}</div>
                  <div><strong>Availability:</strong> {responses.availability || 'N/A'}</div>
                  {responses.reason && (
                    <div><strong>Reason:</strong> {responses.reason}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
