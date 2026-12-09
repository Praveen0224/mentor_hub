"use client";

import { useState } from "react";
import { Camera, CheckCircle2, AlertCircle, Save } from "lucide-react";
import StatusBadge from "@/components/dashboard/StatusBadge";

/**
 * Student self-service profile editor.
 * Allows editing only permitted personal fields and uploading own profile photo.
 */
export default function StudentProfileForm({ initialProfile }) {
  const [profile, setProfile] = useState(initialProfile);
  const [form, setForm] = useState({
    full_name: initialProfile.full_name || "",
    phone_number: initialProfile.phone_number || "",
    qualification: initialProfile.qualification || "",
    college_name: initialProfile.college_name || "",
    department: initialProfile.department || "",
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: "", text: "" });

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "danger", text: data.error || "Update failed." });
        return;
      }

      setProfile(data.profile);
      setFeedback({ type: "success", text: "Profile updated successfully." });
    } catch (err) {
      setFeedback({ type: "danger", text: err.message || "Network error while updating profile." });
    } finally {
      setSaving(false);
    }
  }

  async function handlePhotoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setFeedback({ type: "", text: "" });

    try {
      const fd = new FormData();
      fd.append("file", file);

      const res = await fetch("/api/upload/student-photo", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "danger", text: data.error || "Photo upload failed." });
        return;
      }

      setProfile((prev) => ({
        ...prev,
        photo_path: data.photoPath,
        photoUrl: data.photoUrl,
      }));
      setFeedback({ type: "success", text: "Profile photo updated." });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="d-flex flex-column gap-4">
      <div>
        <h1 className="h4 fw-bold mb-1">My Profile</h1>
        <p className="text-secondary small mb-0">
          View your account details and update permitted personal information.
        </p>
      </div>

      {feedback.text && (
        <div
          className={`alert alert-${feedback.type} d-flex align-items-center gap-2 py-2 small mb-0`}
          role="alert"
        >
          {feedback.type === "success" ? (
            <CheckCircle2 size={16} />
          ) : (
            <AlertCircle size={16} />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="mh-card p-4 text-center">
            {profile.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.photoUrl}
                alt={profile.full_name}
                className="rounded-circle object-fit-cover border mb-3"
                style={{ width: "96px", height: "96px" }}
              />
            ) : (
              <div
                className="rounded-circle d-inline-flex align-items-center justify-content-center fw-bold fs-3 mb-3"
                style={{
                  width: "96px",
                  height: "96px",
                  backgroundColor: "var(--mh-primary-soft)",
                  color: "var(--mh-primary)",
                }}
              >
                {profile.full_name?.slice(0, 2).toUpperCase()}
              </div>
            )}

            <h2 className="h6 fw-bold mb-1">{profile.full_name}</h2>
            <p className="text-muted small mb-2">{profile.email}</p>
            <div className="mb-3">
              <StatusBadge status={profile.status} />
            </div>

            <label className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-2">
              <Camera size={15} />
              <span>{uploading ? "Uploading..." : "Change Photo"}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="d-none"
                disabled={uploading}
                onChange={handlePhotoUpload}
              />
            </label>

            <div className="border-top mt-4 pt-3 text-start small text-secondary">
              <div className="d-flex justify-content-between py-1">
                <span>Student ID</span>
                <span className="fw-medium text-dark">
                  {profile.student_code || "—"}
                </span>
              </div>
              <div className="d-flex justify-content-between py-1">
                <span>Joining Date</span>
                <span className="fw-medium text-dark">{profile.joining_date}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="mh-card p-4">
            <h2 className="h6 fw-bold mb-3">Personal Information</h2>
            <form onSubmit={handleSave}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label small fw-medium">Full Name *</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    required
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-medium">Phone Number</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={form.phone_number}
                    onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-medium">Qualification</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={form.qualification}
                    onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-medium">College Name</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={form.college_name}
                    onChange={(e) => setForm({ ...form, college_name: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-medium">Department</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                  />
                </div>
              </div>

              <div className="mt-4">
                <button
                  type="submit"
                  className="btn btn-sm btn-mh-primary d-inline-flex align-items-center gap-2 px-3 py-2"
                  disabled={saving}
                >
                  <Save size={15} />
                  <span>{saving ? "Saving..." : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
