"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Eye,
  Edit3,
  UserCheck,
  UserX,
  Users,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import StatusBadge from "@/components/dashboard/StatusBadge";
import EmptyState from "@/components/dashboard/EmptyState";

const EMPTY_CREATE_FORM = {
  full_name: "",
  email: "",
  password: "",
  student_code: "",
  phone_number: "",
  qualification: "",
  college_name: "",
  department: "",
  joining_date: new Date().toISOString().slice(0, 10),
};

export default function StudentsManager({ initialData }) {
  const [students, setStudents] = useState(initialData.students || []);
  const [total, setTotal] = useState(initialData.total || 0);
  const [page, setPage] = useState(initialData.page || 1);
  const [totalPages, setTotalPages] = useState(initialData.totalPages || 1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loadingList, setLoadingList] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState(EMPTY_CREATE_FORM);
  const [editingStudent, setEditingStudent] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  async function fetchStudents({
    nextSearch = search,
    nextStatus = statusFilter,
    nextPage = 1,
  } = {}) {
    setLoadingList(true);
    try {
      const params = new URLSearchParams({
        search: nextSearch,
        status: nextStatus,
        page: String(nextPage),
        pageSize: "10",
      });
      const res = await fetch(`/api/students?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setStudents(data.students || []);
        setTotal(data.total || 0);
        setPage(data.page || 1);
        setTotalPages(data.totalPages || 1);
      }
    } finally {
      setLoadingList(false);
    }
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    fetchStudents({ nextSearch: search, nextStatus: statusFilter, nextPage: 1 });
  }

  async function handleCreateStudent(e) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: "", text: "" });

    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "danger", text: data.error || "Failed to add student." });
        return;
      }

      setShowCreateModal(false);
      setCreateForm(EMPTY_CREATE_FORM);
      setFeedback({ type: "success", text: `Student "${data.student.full_name}" added.` });
      await fetchStudents({ nextPage: 1 });
    } catch (err) {
      setFeedback({ type: "danger", text: err.message || "Network error while adding student." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEditStudent(e) {
    e.preventDefault();
    if (!editingStudent) return;
    setSubmitting(true);
    setFeedback({ type: "", text: "" });

    try {
      const res = await fetch(`/api/students/${editingStudent.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: editingStudent.full_name,
          student_code: editingStudent.student_code || "",
          phone_number: editingStudent.phone_number || "",
          qualification: editingStudent.qualification || "",
          college_name: editingStudent.college_name || "",
          department: editingStudent.department || "",
          joining_date: editingStudent.joining_date || "",
          status: editingStudent.status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "danger", text: data.error || "Failed to update student." });
        return;
      }

      setEditingStudent(null);
      setFeedback({ type: "success", text: `Updated "${data.student.full_name}".` });
      await fetchStudents({ nextPage: page });
    } catch (err) {
      setFeedback({ type: "danger", text: err.message || "Network error while updating student." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleStatus(student) {
    const nextStatus = student.status === "active" ? "inactive" : "active";
    const res = await fetch(`/api/students/${student.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = await res.json();
    if (res.ok) {
      setFeedback({
        type: "success",
        text: `${student.full_name} is now ${nextStatus}.`,
      });
      await fetchStudents({ nextPage: page });
    } else {
      setFeedback({ type: "danger", text: data.error || "Status update failed." });
    }
  }

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h1 className="h4 fw-bold mb-1">Students</h1>
          <p className="text-secondary small mb-0">
            Manage student accounts, profiles, and platform access ({total} total).
          </p>
        </div>
        <button
          type="button"
          className="btn btn-mh-primary btn-sm d-inline-flex align-items-center gap-2 px-3 py-2"
          onClick={() => {
            setFeedback({ type: "", text: "" });
            setShowCreateModal(true);
          }}
        >
          <Plus size={16} />
          <span>Add Student</span>
        </button>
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

      {/* Search and Filter Bar */}
      <div className="mh-card p-3">
        <form onSubmit={handleSearchSubmit} className="row g-2 align-items-center">
          <div className="col-md-6">
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-light text-secondary">
                <Search size={15} />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Search by name, email, student ID, or college..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-sm-6 col-md-3">
            <select
              className="form-select form-select-sm"
              value={statusFilter}
              onChange={(e) => {
                const next = e.target.value;
                setStatusFilter(next);
                fetchStudents({ nextSearch: search, nextStatus: next, nextPage: 1 });
              }}
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>
          <div className="col-sm-6 col-md-3 d-flex gap-2">
            <button type="submit" className="btn btn-sm btn-mh-primary flex-grow-1">
              Search
            </button>
            {search && (
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => {
                  setSearch("");
                  fetchStudents({ nextSearch: "", nextStatus: statusFilter, nextPage: 1 });
                }}
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Students Table */}
      <div className="mh-card">
        <div className="mh-card-body p-0">
          {loadingList ? (
            <div className="p-4 text-center text-muted small">Loading students...</div>
          ) : students.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No students found"
              description="Add your first student or adjust your search and filter criteria."
            />
          ) : (
            <div className="table-responsive">
              <table className="table mh-table mb-0">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Student ID</th>
                    <th>College / Dept</th>
                    <th>Joining Date</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <div className="fw-semibold small">{student.full_name}</div>
                        <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                          {student.email}
                        </div>
                      </td>
                      <td className="small text-secondary">
                        {student.student_code || "—"}
                      </td>
                      <td className="small text-secondary">
                        <div>{student.college_name || "—"}</div>
                        {student.department && (
                          <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                            {student.department}
                          </div>
                        )}
                      </td>
                      <td className="small text-secondary">{student.joining_date}</td>
                      <td>
                        <StatusBadge status={student.status} />
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          <Link
                            href={`/mentor/students/${student.id}`}
                            className="btn btn-sm btn-outline-secondary"
                            title="View Profile"
                          >
                            <Eye size={14} />
                          </Link>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            title="Edit Student"
                            onClick={() => setEditingStudent({ ...student })}
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm ${
                              student.status === "active"
                                ? "btn-outline-danger"
                                : "btn-outline-success"
                            }`}
                            title={
                              student.status === "active" ? "Deactivate" : "Activate"
                            }
                            onClick={() => handleToggleStatus(student)}
                          >
                            {student.status === "active" ? (
                              <UserX size={14} />
                            ) : (
                              <UserCheck size={14} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="p-3 border-top d-flex justify-content-between align-items-center small">
            <span className="text-muted">
              Page {page} of {totalPages}
            </span>
            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                disabled={page <= 1}
                onClick={() => fetchStudents({ nextPage: page - 1 })}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                disabled={page >= totalPages}
                onClick={() => fetchStudents({ nextPage: page + 1 })}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Student Modal */}
      {showCreateModal && (
        <div
          className="modal d-block"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.45)" }}
          tabIndex={-1}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <form onSubmit={handleCreateStudent} className="modal-content border-0 shadow">
              <div className="modal-header">
                <h5 className="modal-title h6 fw-bold">Add New Student</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowCreateModal(false)}
                />
              </div>
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-medium">Full Name *</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      required
                      value={createForm.full_name}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, full_name: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-medium">Email *</label>
                    <input
                      type="email"
                      className="form-control form-control-sm"
                      required
                      value={createForm.email}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, email: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-medium">
                      Initial Password * (min 8 chars)
                    </label>
                    <input
                      type="password"
                      className="form-control form-control-sm"
                      required
                      minLength={8}
                      value={createForm.password}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, password: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-medium">Student ID / Code</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g. MH-2026-001"
                      value={createForm.student_code}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, student_code: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-medium">Phone Number</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={createForm.phone_number}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, phone_number: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-medium">Qualification</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g. B.Tech CSE"
                      value={createForm.qualification}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, qualification: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-medium">College Name</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={createForm.college_name}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, college_name: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small fw-medium">Department</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={createForm.department}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, department: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small fw-medium">Joining Date</label>
                    <input
                      type="date"
                      className="form-control form-control-sm"
                      value={createForm.joining_date}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, joining_date: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => setShowCreateModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-sm btn-mh-primary"
                  disabled={submitting}
                >
                  {submitting ? "Creating..." : "Create Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Student Modal */}
      {editingStudent && (
        <div
          className="modal d-block"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.45)" }}
          tabIndex={-1}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <form onSubmit={handleEditStudent} className="modal-content border-0 shadow">
              <div className="modal-header">
                <h5 className="modal-title h6 fw-bold">
                  Edit Student: {editingStudent.full_name}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setEditingStudent(null)}
                />
              </div>
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-medium">Full Name *</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      required
                      value={editingStudent.full_name || ""}
                      onChange={(e) =>
                        setEditingStudent({ ...editingStudent, full_name: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-medium">Student ID / Code</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={editingStudent.student_code || ""}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          student_code: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-medium">Phone Number</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={editingStudent.phone_number || ""}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          phone_number: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-medium">Qualification</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={editingStudent.qualification || ""}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          qualification: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-medium">College Name</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={editingStudent.college_name || ""}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          college_name: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-medium">Department</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={editingStudent.department || ""}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          department: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-medium">Joining Date</label>
                    <input
                      type="date"
                      className="form-control form-control-sm"
                      value={editingStudent.joining_date || ""}
                      onChange={(e) =>
                        setEditingStudent({
                          ...editingStudent,
                          joining_date: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-medium">Account Status</label>
                    <select
                      className="form-select form-select-sm"
                      value={editingStudent.status}
                      onChange={(e) =>
                        setEditingStudent({ ...editingStudent, status: e.target.value })
                      }
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => setEditingStudent(null)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-sm btn-mh-primary"
                  disabled={submitting}
                >
                  {submitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
