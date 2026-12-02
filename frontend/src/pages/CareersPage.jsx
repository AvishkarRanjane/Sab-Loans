import React, { useEffect, useState } from 'react';
import { Award, Briefcase, CheckCircle2, MapPin, Search, Upload, Users, X } from 'lucide-react';
import { apiRequest } from '../services/api';
import { Modal } from '../components/Modal';

export function CareersPage() {
  const [data, setData] = useState({ jobs: [], team: [], awards: [] });
  const [search, setSearch] = useState('');
  const [selectedJob, setSelectedJob] = useState(null);
  const [activeTab, setActiveTab] = useState('all');

  const [applyForm, setApplyForm] = useState({
    jobTitle: '',
    jobId: '',
    fullName: '',
    email: '',
    phone: '',
    linkedinUrl: '',
    coverLetter: '',
    resume: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    apiRequest(`/api/public/careers${qs}`)
      .then((res) => setData(res.data))
      .catch(() => {});
  }, [search]);

  const handleSelectJobForApply = (job) => {
    setApplyForm((prev) => ({
      ...prev,
      jobId: job.id,
      jobTitle: job.title,
    }));
    setSelectedJob(null);
    document.getElementById('career-apply-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: '', message: '' });

    try {
      const fd = new FormData();
      fd.append('fullName', applyForm.fullName);
      fd.append('email', applyForm.email);
      fd.append('phone', applyForm.phone);
      fd.append('jobTitle', applyForm.jobTitle || 'General Talent Application');
      if (applyForm.jobId) fd.append('jobId', String(applyForm.jobId));
      fd.append('linkedinUrl', applyForm.linkedinUrl);
      fd.append('coverLetter', applyForm.coverLetter);
      if (applyForm.resume) fd.append('resume', applyForm.resume);

      const res = await apiRequest('/api/public/careers/apply', {
        method: 'POST',
        body: fd,
        isFormData: true,
      });

      setFeedback({ type: 'success', message: res.message });
      setApplyForm({
        jobTitle: '',
        jobId: '',
        fullName: '',
        email: '',
        phone: '',
        linkedinUrl: '',
        coverLetter: '',
        resume: null,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredJobs =
    activeTab === 'all'
      ? data.jobs
      : data.jobs.filter((j) => j.department.toLowerCase().includes(activeTab.toLowerCase()));

  return (
    <div>
      {/* About Us Header */}
      <section className="page-band-subtle">
        <div className="container">
          <div className="hero-grid">
            <div>
              <h1 className="hero-title" style={{ fontSize: 'clamp(26px, 3.1vw, 40px)' }}>
                About SAB Loanss &amp; Careers
              </h1>
              <p className="hero-subtitle" style={{ marginBottom: 0 }}>
                Headquartered at Vinita Corporate, Gokhale Road, Thane West, Genius Softtech Pvt Ltd (GS &amp; AS Solutions)
                connects borrowers and certified DSAs with 35+ regulated banks and NBFCs.
              </p>
            </div>
            <div className="card-panel" style={{ background: 'var(--bg-surface)', padding: 18 }}>
              <img
                src="/images/advisory-office.jpg"
                alt="SAB Loanss advisory and underwriting office"
                className="auth-cover-img"
                style={{ height: 175, marginBottom: 14 }}
              />
              <div style={{ display: 'grid', gap: 10, fontSize: 13.5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, paddingBottom: 10, borderBottom: '1px solid var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Operating Entity</span>
                  <strong>Genius Softtech Pvt Ltd</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, paddingBottom: 10, borderBottom: '1px solid var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Lending Network</span>
                  <strong>35+ Banks &amp; NBFCs</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <span style={{ color: 'var(--text-muted)' }}>Headquarters</span>
                  <strong>Thane West, MH 400602</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container" style={{ paddingTop: 36, paddingBottom: 64 }}>
        {/* Leadership Team & Awards */}
        <section style={{ marginBottom: 44 }}>
          <div className="section-header">
            <div>
              <h2 className="section-title">Leadership &amp; Recognition</h2>
              <p className="section-subtitle">Credit underwriting veterans, engineers, and distribution leaders.</p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 20 }}>
            {data.team.map((member) => (
              <div key={member.name} className="card-panel">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                  <div className="loan-icon-inline">
                    <Users size={18} />
                  </div>
                  <div>
                    <strong style={{ display: 'block', fontSize: 15.5 }}>{member.name}</strong>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--cobalt-700)' }}>{member.role}</span>
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-muted)' }}>{member.bio}</p>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
            {data.awards.map((award) => (
              <div key={award.title} className="card-panel" style={{ background: 'var(--bg-subtle)', display: 'flex', alignItems: 'center', gap: 12 }}>
                <Award size={24} color="#b45309" />
                <div>
                  <strong style={{ display: 'block', fontSize: 14.5 }}>{award.title}</strong>
                  <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{award.org}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

      {/* Open Roles */}
      <section style={{ marginBottom: 48 }}>
        <div className="section-header">
          <div>
            <h2 className="section-title">Open Positions</h2>
            <p className="section-subtitle">Join our Thane West studio or remote engineering &amp; growth teams.</p>
          </div>

          <div style={{ position: 'relative', width: 'min(100%, 340px)' }}>
            <Search size={16} style={{ position: 'absolute', top: '50%', insetInlineStart: 12, transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="search"
              className="form-control"
              style={{ paddingInlineStart: 36 }}
              placeholder="Search roles, city, department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          {['all', 'Credit', 'Engineering', 'Partnerships', 'Growth'].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`btn btn-sm ${activeTab === tab ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab === 'all' ? 'All Departments' : tab}
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gap: 14 }}>
          {filteredJobs.length === 0 ? (
            <div className="card-panel">No open roles matched your search. Submit a general application below!</div>
          ) : (
            filteredJobs.map((job) => (
              <div key={job.id} className="card-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                <div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                    <span className="tag-badge blue">{job.department}</span>
                    <span className="tag-badge">{job.employment_type}</span>
                    <span className="tag-badge amber">{job.salary_range}</span>
                  </div>
                  <h3 style={{ margin: '0 0 6px', fontSize: 19 }}>{job.title}</h3>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <MapPin size={14} /> {job.location}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Briefcase size={14} /> {job.experience_range}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn-outline" onClick={() => setSelectedJob(job)}>
                    Details
                  </button>
                  <button type="button" className="btn btn-primary" onClick={() => handleSelectJobForApply(job)}>
                    Apply Now
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Application Form with Resume Upload */}
      <section id="career-apply-form">
        <div className="card-panel" style={{ maxWidth: 820, marginInline: 'auto' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, margin: '0 0 6px' }}>Apply to SAB Loanss</h2>
          <p style={{ margin: '0 0 20px', color: 'var(--text-muted)', fontSize: 14 }}>
            Upload your PDF, DOC, or DOCX resume (max 5 MB). Applications are stored directly in our recruitment pipeline.
          </p>

          {feedback.message && (
            <div className={`alert-box ${feedback.type === 'success' ? 'success' : 'error'}`} style={{ marginBottom: 18 }}>
              <span>{feedback.message}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-grid">
            <div className="form-group">
              <label htmlFor="career-role" className="form-label">Role Applying For</label>
              <input
                id="career-role"
                type="text"
                className="form-control"
                placeholder="e.g. Full-Stack Node.js & React Engineer"
                value={applyForm.jobTitle}
                onChange={(e) => setApplyForm((p) => ({ ...p, jobTitle: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="career-fullname" className="form-label">Full Name *</label>
              <input
                id="career-fullname"
                type="text"
                className="form-control"
                required
                value={applyForm.fullName}
                onChange={(e) => setApplyForm((p) => ({ ...p, fullName: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="career-email" className="form-label">Email Address *</label>
              <input
                id="career-email"
                type="email"
                className="form-control"
                required
                value={applyForm.email}
                onChange={(e) => setApplyForm((p) => ({ ...p, email: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="career-phone" className="form-label">Phone Number *</label>
              <input
                id="career-phone"
                type="tel"
                className="form-control"
                required
                value={applyForm.phone}
                onChange={(e) => setApplyForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="career-linkedin" className="form-label">LinkedIn / Portfolio URL</label>
              <input
                id="career-linkedin"
                type="url"
                className="form-control"
                placeholder="https://linkedin.com/in/..."
                value={applyForm.linkedinUrl}
                onChange={(e) => setApplyForm((p) => ({ ...p, linkedinUrl: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="career-resume" className="form-label">Resume (PDF / DOC / DOCX, max 5 MB)</label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <label htmlFor="career-resume" className="form-control" style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', flex: 1 }}>
                  <Upload size={16} color="var(--cobalt-700)" />
                  <span style={{ fontSize: 13.5, color: applyForm.resume ? 'var(--text-primary)' : 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {applyForm.resume ? `${applyForm.resume.name} (${Math.max(1, Math.round(applyForm.resume.size / 1024))} KB)` : 'Choose resume file...'}
                  </span>
                  <input
                    id="career-resume"
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      if (!file) return;
                      if (file.size > 5 * 1024 * 1024) {
                        setFeedback({ type: 'error', message: 'Resume file exceeds the 5 MB limit. Please upload a smaller PDF/DOCX.' });
                        e.target.value = '';
                        return;
                      }
                      if (!/\.(pdf|doc|docx)$/i.test(file.name)) {
                        setFeedback({ type: 'error', message: 'Only PDF, DOC, and DOCX files are accepted.' });
                        e.target.value = '';
                        return;
                      }
                      setFeedback({ type: '', message: '' });
                      setApplyForm((p) => ({ ...p, resume: file }));
                    }}
                  />
                </label>
                {applyForm.resume && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    aria-label="Clear selected resume"
                    onClick={() => setApplyForm((p) => ({ ...p, resume: null }))}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>

            <div className="form-group full">
              <label htmlFor="career-cover" className="form-label">Cover Note</label>
              <textarea
                id="career-cover"
                rows={3}
                className="form-control"
                placeholder="Tell us about your lending, engineering, or growth impact..."
                value={applyForm.coverLetter}
                onChange={(e) => setApplyForm((p) => ({ ...p, coverLetter: e.target.value }))}
              />
            </div>

            <div className="form-group full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Career Application'}
              </button>
            </div>
          </form>
        </div>
      </section>

      <Modal
        open={Boolean(selectedJob)}
        onClose={() => setSelectedJob(null)}
        ariaLabel={selectedJob?.title || 'Job Details'}
      >
        {selectedJob && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 22 }}>{selectedJob.title}</h3>
              <button type="button" className="btn btn-ghost" aria-label="Close modal" onClick={() => setSelectedJob(null)}>
                <X size={20} />
              </button>
            </div>
            <p style={{ color: 'var(--text-secondary)' }}>{selectedJob.description}</p>
            <strong style={{ display: 'block', marginBottom: 8 }}>Key Requirements</strong>
            <ul style={{ margin: '0 0 20px', padding: 0, listStyle: 'none', display: 'grid', gap: 6 }}>
              {(selectedJob.requirements || []).map((req) => (
                <li key={req} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                  <CheckCircle2 size={15} color="#059669" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-outline" onClick={() => setSelectedJob(null)}>Close</button>
              <button type="button" className="btn btn-primary" onClick={() => handleSelectJobForApply(selectedJob)}>
                Apply For This Role
              </button>
            </div>
          </>
        )}
      </Modal>
      </div>
    </div>
  );
}
