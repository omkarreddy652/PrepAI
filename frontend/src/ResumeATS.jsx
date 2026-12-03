import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Download,
  FileCheck2,
  FileText,
  History,
  Info,
  Loader2,
  RefreshCw,
  Target,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";

import {
  analyzeResume,
  deleteResume,
  downloadResume,
  getAnalysisHistory,
  getResumes,
  normalizeApiError,
  uploadResume,
} from "./api/resumeApi.js";
import { useAuth } from "./context/authContext.js";
import {
  MAX_JOB_DESCRIPTION_LENGTH,
  SUPPORTED_RESUME_ROLES,
  formatAtsScore,
  formatFileSize,
  formatResumeTimestamp,
  normalizeAnalysisResult,
  performResumeAnalysis,
  performResumeDelete,
  performResumeUpload,
  triggerBlobDownload,
  validatePdfUploadFile,
} from "./utils/resumeAts.js";
import "./ResumeATS.css";

function ResumeATSWorkspace() {
  const [resumes, setResumes] = useState([]);
  const [resumesLoading, setResumesLoading] = useState(true);
  const [resumesError, setResumesError] = useState("");
  const [selectedResumeId, setSelectedResumeId] = useState(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");

  const [selectedRole, setSelectedRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState("");

  const [analysisHistory, setAnalysisHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [displayedAnalysis, setDisplayedAnalysis] = useState(null);

  const [downloadingResumeId, setDownloadingResumeId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const fileInputRef = useRef(null);
  const uploadingRef = useRef(false);
  const analyzingRef = useRef(false);
  const deletingRef = useRef(false);
  const historyRequestIdRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadHistoryForResume = useCallback(async (resumeId) => {
    if (!resumeId) {
      historyRequestIdRef.current += 1;
      setAnalysisHistory([]);
      setDisplayedAnalysis(null);
      setHistoryError("");
      setHistoryLoading(false);
      return;
    }

    const requestId = historyRequestIdRef.current + 1;
    historyRequestIdRef.current = requestId;
    setHistoryLoading(true);
    setHistoryError("");

    try {
      const history = await getAnalysisHistory(resumeId);
      if (!isMountedRef.current || historyRequestIdRef.current !== requestId) {
        return;
      }
      setAnalysisHistory(history);
      setDisplayedAnalysis(history.length > 0 ? history[0] : null);
    } catch (error) {
      if (!isMountedRef.current || historyRequestIdRef.current !== requestId) {
        return;
      }
      setHistoryError(normalizeApiError(error).message);
      setAnalysisHistory([]);
      setDisplayedAnalysis(null);
    } finally {
      if (isMountedRef.current && historyRequestIdRef.current === requestId) {
        setHistoryLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;

    getResumes()
      .then((list) => {
        if (!active) return;
        setResumes(list);
        setResumesError("");
        if (list.length > 0) {
          const initialId = list[0].resumeId;
          setSelectedResumeId(initialId);
          void loadHistoryForResume(initialId);
        } else {
          setSelectedResumeId(null);
          setAnalysisHistory([]);
          setDisplayedAnalysis(null);
        }
      })
      .catch((error) => {
        if (!active) return;
        setResumesError(normalizeApiError(error).message);
      })
      .finally(() => {
        if (active) {
          setResumesLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [loadHistoryForResume]);

  useEffect(() => {
    if (!deleteTarget || deleting) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setDeleteTarget(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [deleteTarget, deleting]);

  const retryLoadResumes = useCallback(async () => {
    setResumesLoading(true);
    setResumesError("");
    try {
      const list = await getResumes();
      setResumes(list);
      if (list.length > 0) {
        const nextId = list.some((item) => item.resumeId === selectedResumeId)
          ? selectedResumeId
          : list[0].resumeId;
        if (nextId !== selectedResumeId) {
          setDisplayedAnalysis(null);
          setAnalysisHistory([]);
          setHistoryError("");
        }
        setSelectedResumeId(nextId);
        await loadHistoryForResume(nextId);
      } else {
        historyRequestIdRef.current += 1;
        setSelectedResumeId(null);
        setAnalysisHistory([]);
        setDisplayedAnalysis(null);
        setHistoryError("");
      }
    } catch (error) {
      setResumesError(normalizeApiError(error).message);
    } finally {
      setResumesLoading(false);
    }
  }, [loadHistoryForResume, selectedResumeId]);

  const applyPickedFile = (file) => {
    setUploadError("");
    setUploadSuccess("");
    setActionError("");

    if (!file) {
      return;
    }

    const check = validatePdfUploadFile(file);
    if (!check.valid) {
      setUploadError(check.error);
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      return;
    }

    setSelectedFile(file);
  };

  const handleFileChange = (event) => {
    applyPickedFile(event.target.files?.[0]);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    if (uploading) {
      return;
    }
    applyPickedFile(event.dataTransfer?.files?.[0]);
  };

  const removeFile = () => {
    if (uploading) {
      return;
    }
    setSelectedFile(null);
    setUploadError("");
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleUploadSubmit = async () => {
    if (uploadingRef.current || !selectedFile) {
      return;
    }

    uploadingRef.current = true;
    setUploading(true);
    setUploadProgress(0);
    setUploadError("");
    setUploadSuccess("");
    setActionError("");
    setActionSuccess("");

    try {
      const outcome = await performResumeUpload({
        file: selectedFile,
        uploadFn: uploadResume,
        fetchResumesFn: getResumes,
        onProgress: (progressEvent) => {
          if (
            progressEvent?.total &&
            Number.isFinite(progressEvent.loaded) &&
            progressEvent.total > 0
          ) {
            const pct = Math.min(
              100,
              Math.round((progressEvent.loaded / progressEvent.total) * 100)
            );
            if (isMountedRef.current) {
              setUploadProgress(pct);
            }
          }
        },
      });

      if (!isMountedRef.current) {
        return;
      }

      if (!outcome.ok) {
        setUploadError(outcome.error);
        return;
      }

      setResumes(outcome.resumes);
      setResumesError("");
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      const nextSelectedId =
        outcome.uploaded?.resumeId ?? outcome.resumes[0]?.resumeId ?? null;
      setSelectedResumeId(nextSelectedId);
      setDisplayedAnalysis(null);
      setAnalysisHistory([]);
      setHistoryError("");
      setAnalyzeError("");
      setUploadSuccess(
        `Uploaded "${outcome.uploaded?.fileName || "resume.pdf"}". Select a target role or enter a job description below to run ATS analysis.`
      );

      if (nextSelectedId) {
        await loadHistoryForResume(nextSelectedId);
      } else {
        historyRequestIdRef.current += 1;
      }
    } finally {
      uploadingRef.current = false;
      if (isMountedRef.current) {
        setUploading(false);
      }
    }
  };

  const handleSelectResume = (resumeId) => {
    if (resumeId === selectedResumeId || analyzing || uploading || deleting) {
      return;
    }
    setSelectedResumeId(resumeId);
    setDisplayedAnalysis(null);
    setAnalysisHistory([]);
    setHistoryError("");
    setAnalyzeError("");
    setActionError("");
    setActionSuccess("");
    void loadHistoryForResume(resumeId);
  };

  const handleRunAnalysis = async (event) => {
    event.preventDefault();
    if (analyzingRef.current || !selectedResumeId) {
      return;
    }

    analyzingRef.current = true;
    setAnalyzing(true);
    setAnalyzeError("");
    setActionError("");
    setActionSuccess("");

    try {
      const outcome = await performResumeAnalysis({
        resumeId: selectedResumeId,
        role: selectedRole,
        jobDescription,
        analyzeFn: analyzeResume,
        fetchHistoryFn: getAnalysisHistory,
      });

      if (!isMountedRef.current) {
        return;
      }

      if (!outcome.ok) {
        setAnalyzeError(outcome.error);
        return;
      }

      setDisplayedAnalysis(outcome.analysis);
      if (Array.isArray(outcome.history)) {
        setAnalysisHistory(outcome.history);
        setHistoryError("");
      }
    } finally {
      analyzingRef.current = false;
      if (isMountedRef.current) {
        setAnalyzing(false);
      }
    }
  };

  const handleDownloadResume = async (resume) => {
    if (!resume?.resumeId || downloadingResumeId !== null || deletingRef.current) {
      return;
    }

    setDownloadingResumeId(resume.resumeId);
    setActionError("");
    setActionSuccess("");

    try {
      const { blob, filename } = await downloadResume(
        resume.resumeId,
        resume.fileName || "resume.pdf"
      );
      triggerBlobDownload(blob, filename);
    } catch (error) {
      if (isMountedRef.current) {
        setActionError(normalizeApiError(error).message);
      }
    } finally {
      if (isMountedRef.current) {
        setDownloadingResumeId(null);
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?.resumeId || deletingRef.current) {
      return;
    }

    const removedResume = deleteTarget;
    deletingRef.current = true;
    setDeleting(true);
    setActionError("");
    setActionSuccess("");

    try {
      const outcome = await performResumeDelete({
        resumeId: removedResume.resumeId,
        deleteFn: deleteResume,
        fetchResumesFn: getResumes,
      });

      if (!isMountedRef.current) {
        return;
      }

      if (!outcome.ok) {
        setDeleteTarget(null);
        setActionError(outcome.error);
        return;
      }

      setDeleteTarget(null);
      setResumes(outcome.resumes);
      setActionSuccess(
        `Deleted "${removedResume.fileName}" and its saved ATS analyses.`
      );

      if (removedResume.resumeId === selectedResumeId) {
        const nextResumeId = outcome.resumes[0]?.resumeId ?? null;
        setSelectedResumeId(nextResumeId);
        setDisplayedAnalysis(null);
        setAnalysisHistory([]);
        setHistoryError("");
        setAnalyzeError("");
        if (nextResumeId) {
          await loadHistoryForResume(nextResumeId);
        } else {
          historyRequestIdRef.current += 1;
        }
      }
    } finally {
      deletingRef.current = false;
      if (isMountedRef.current) {
        setDeleting(false);
      }
    }
  };

  const selectedResume = useMemo(
    () => resumes.find((item) => item.resumeId === selectedResumeId) ?? null,
    [resumes, selectedResumeId]
  );

  const normalizedDisplay = useMemo(
    () => normalizeAnalysisResult(displayedAnalysis),
    [displayedAnalysis]
  );

  const jobDescriptionCount = jobDescription.length;
  const isJobDescriptionTooLong = jobDescriptionCount > MAX_JOB_DESCRIPTION_LENGTH;

  return (
    <main className="resume-content">
      {/* PAGE HEADER */}
      <div className="resume-page-heading">
        <div>
          <span className="eyebrow">RESUME OPTIMIZATION</span>
          <h1>Resume & ATS Analysis</h1>
          <p>
            Upload a PDF resume, check keyword and section coverage against a target
            role or job description, and manage your saved analyses.
          </p>
        </div>

        <div className="resume-heading-badge">
          <Target size={17} />
          Keyword & Section Heuristic
        </div>
      </div>

      {/* UPLOAD SECTION */}
      <section className="resume-upload-card">
        <div className="resume-section-heading">
          <div>
            <h2>Upload Your Resume</h2>
            <p>Upload a text-based PDF resume (up to 10 MB) to analyze or store.</p>
          </div>

          <div className="upload-icon">
            <UploadCloud size={23} />
          </div>
        </div>

        <label
          htmlFor="resume-file"
          className={`resume-dropzone ${dragActive ? "drag-active" : ""}`}
          onDragOver={(event) => {
            event.preventDefault();
            if (!uploading) {
              setDragActive(true);
            }
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
        >
          <div className="dropzone-icon">
            <UploadCloud size={31} />
          </div>

          <h3>
            {selectedFile
              ? selectedFile.name
              : "Drag and drop your PDF resume here"}
          </h3>

          <p>
            {selectedFile
              ? `${formatFileSize(selectedFile.size)} selected — click Upload PDF below to store it.`
              : "or click below to browse your files"}
          </p>

          <span className="browse-button">Browse PDF</span>

          <small>Supported format: PDF (.pdf) · Maximum 10 MB</small>

          <input
            ref={fileInputRef}
            id="resume-file"
            type="file"
            accept=".pdf,application/pdf"
            disabled={uploading}
            onChange={handleFileChange}
            hidden
          />
        </label>

        {selectedFile && (
          <div className="selected-file">
            <div className="selected-file-icon">
              <FileCheck2 size={21} />
            </div>

            <div className="selected-file-info">
              <strong>{selectedFile.name}</strong>
              <span>{formatFileSize(selectedFile.size)} · Ready to upload</span>
            </div>

            <button
              type="button"
              className="remove-file"
              disabled={uploading}
              onClick={removeFile}
              aria-label="Remove selected file"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {uploading && (
          <div className="resume-upload-progress" role="status">
            <div className="resume-upload-progress-label">
              <span>Uploading PDF resume...</span>
              <strong>{uploadProgress}%</strong>
            </div>
            <div className="metric-progress">
              <div style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        )}

        {uploadError && (
          <div className="resume-alert resume-alert-error" role="alert">
            <AlertCircle size={17} />
            <span>{uploadError}</span>
          </div>
        )}

        {uploadSuccess && (
          <div className="resume-alert resume-alert-success" role="status">
            <CheckCircle2 size={17} />
            <span>{uploadSuccess}</span>
          </div>
        )}

        <div className="upload-actions">
          <span>
            <CheckCircle2 size={15} />
            PDF uploads are stored privately under your account.
          </span>

          <button
            type="button"
            className="analyze-button"
            disabled={!selectedFile || uploading || deleting}
            onClick={handleUploadSubmit}
          >
            {uploading ? (
              <>
                <Loader2 size={16} className="resume-spin" />
                Uploading...
              </>
            ) : (
              <>
                Upload PDF
                <ArrowUpRight size={17} />
              </>
            )}
          </button>
        </div>
      </section>

      {/* RESUME SELECTION + ANALYSIS FORM */}
      <div className="resume-workspace-grid">
        <section className="resume-panel" aria-label="Uploaded resumes">
          <div className="panel-heading">
            <div>
              <h2>Uploaded Resumes</h2>
              <p>Select a PDF resume to analyze, download, or review history.</p>
            </div>

            <button
              type="button"
              className="resume-icon-refresh"
              onClick={retryLoadResumes}
              disabled={resumesLoading}
              aria-label="Refresh resumes"
              title="Refresh resumes"
            >
              <RefreshCw
                size={15}
                className={resumesLoading ? "resume-spin" : ""}
              />
            </button>
          </div>

          {actionError && (
            <div className="resume-alert resume-alert-error" role="alert">
              <AlertCircle size={17} />
              <span>{actionError}</span>
            </div>
          )}

          {actionSuccess && (
            <div className="resume-alert resume-alert-success" role="status">
              <CheckCircle2 size={17} />
              <span>{actionSuccess}</span>
            </div>
          )}

          {resumesLoading && resumes.length === 0 ? (
            <div className="resume-state-box" role="status">
              <Loader2 size={20} className="resume-spin" />
              <span>Loading your uploaded resumes...</span>
            </div>
          ) : resumesError ? (
            <div className="resume-alert resume-alert-error" role="alert">
              <AlertCircle size={17} />
              <div className="resume-alert-text">
                <strong>Failed to load resumes</strong>
                <p>{resumesError}</p>
              </div>
              <button
                type="button"
                className="resume-retry-btn"
                onClick={retryLoadResumes}
              >
                Retry
              </button>
            </div>
          ) : resumes.length === 0 ? (
            <div className="resume-state-box resume-state-empty">
              <FileText size={22} />
              <p>
                No PDF resumes uploaded yet. Upload your resume above to run an ATS
                check.
              </p>
            </div>
          ) : (
            <div className="resume-list">
              {resumes.map((resume) => {
                const isSelected = resume.resumeId === selectedResumeId;
                const isDownloading = downloadingResumeId === resume.resumeId;
                return (
                  <article
                    key={resume.resumeId}
                    className={`resume-list-item ${isSelected ? "selected" : ""}`}
                  >
                    <button
                      type="button"
                      className="resume-select-btn"
                      disabled={analyzing || uploading || deleting}
                      onClick={() => handleSelectResume(resume.resumeId)}
                      aria-pressed={isSelected}
                    >
                      <div className="resume-item-icon">
                        <FileText size={18} />
                      </div>
                      <div className="resume-item-meta">
                        <strong>{resume.fileName}</strong>
                        <span>
                          Uploaded {formatResumeTimestamp(resume.uploadedAt)}
                        </span>
                      </div>
                      {isSelected && (
                        <span className="resume-selected-pill">Selected</span>
                      )}
                    </button>

                    <div className="resume-item-actions">
                      <button
                        type="button"
                        className="history-action"
                        disabled={downloadingResumeId !== null || deleting}
                        onClick={() => void handleDownloadResume(resume)}
                        aria-label={`Download ${resume.fileName}`}
                        title="Download PDF"
                      >
                        {isDownloading ? (
                          <Loader2 size={15} className="resume-spin" />
                        ) : (
                          <Download size={16} />
                        )}
                      </button>

                      <button
                        type="button"
                        className="resume-delete-btn"
                        disabled={deleting || downloadingResumeId !== null}
                        onClick={() => setDeleteTarget(resume)}
                        aria-label={`Delete ${resume.fileName}`}
                        title="Delete resume"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="resume-panel" aria-label="ATS analysis configuration">
          <div className="panel-heading">
            <div>
              <h2>Run ATS Heuristic Check</h2>
              <p>
                {selectedResume
                  ? `Target resume: ${selectedResume.fileName}`
                  : "Select or upload a PDF resume first."}
              </p>
            </div>
          </div>

          <form className="resume-analyze-form" onSubmit={handleRunAnalysis}>
            <div className="resume-form-field">
              <label htmlFor="resume-role-select">Target Job Role</label>
              <select
                id="resume-role-select"
                value={selectedRole}
                disabled={!selectedResume || analyzing}
                onChange={(event) => {
                  setSelectedRole(event.target.value);
                  setAnalyzeError("");
                }}
              >
                <option value="">None (use custom job description)</option>
                {SUPPORTED_RESUME_ROLES.map((roleName) => (
                  <option key={roleName} value={roleName}>
                    {roleName}
                  </option>
                ))}
              </select>
            </div>

            <div className="resume-form-field">
              <div className="resume-field-label-row">
                <label htmlFor="resume-jd-input">
                  Custom Job Description (Optional)
                </label>
                <span
                  className={
                    isJobDescriptionTooLong ? "char-count-error" : "char-count"
                  }
                >
                  {jobDescriptionCount.toLocaleString()} /{" "}
                  {MAX_JOB_DESCRIPTION_LENGTH.toLocaleString()}
                </span>
              </div>
              <textarea
                id="resume-jd-input"
                rows={5}
                value={jobDescription}
                disabled={!selectedResume || analyzing}
                onChange={(event) => {
                  setJobDescription(event.target.value);
                  setAnalyzeError("");
                }}
                placeholder="Paste a target job description here. Skills matching our technical vocabulary will be extracted automatically."
              />
            </div>

            {analyzeError && (
              <div className="resume-alert resume-alert-error" role="alert">
                <AlertCircle size={17} />
                <span>{analyzeError}</span>
              </div>
            )}

            <button
              type="submit"
              className="analyze-button full-width"
              disabled={!selectedResume || analyzing || uploading || deleting}
            >
              {analyzing ? (
                <>
                  <Loader2 size={16} className="resume-spin" />
                  Analyzing Resume...
                </>
              ) : (
                <>
                  Analyze Selected Resume
                  <ArrowUpRight size={17} />
                </>
              )}
            </button>
          </form>
        </section>
      </div>

      {/* ANALYSIS RESULTS */}
      <div className="resume-section-title">
        <div>
          <h2>ATS Analysis Summary</h2>
          <p>
            Indicative keyword and resume-section check for your selected PDF.
          </p>
        </div>

        <span className="heuristic-label">HEURISTIC ASSESSMENT</span>
      </div>

      <div className="resume-disclaimer-banner" role="note">
        <Info size={16} />
        <p>
          {normalizedDisplay?.scoringNote ||
            "Scores are generated using deterministic keyword and resume-section heuristics (70% skill keyword match, 30% standard sections), not an AI evaluation, official ATS score, or hiring guarantee."}
        </p>
      </div>

      {!selectedResume ? (
        <div className="resume-state-box resume-state-empty resume-panel-spacer">
          <p>Upload and select a PDF resume to view or run ATS analysis.</p>
        </div>
      ) : analyzing ? (
        <div className="resume-state-box resume-panel-spacer" role="status">
          <Loader2 size={21} className="resume-spin" />
          <span>Running deterministic PDF text extraction and keyword check...</span>
        </div>
      ) : historyLoading && !normalizedDisplay ? (
        <div className="resume-state-box resume-panel-spacer" role="status">
          <Loader2 size={21} className="resume-spin" />
          <span>Loading saved analyses for {selectedResume.fileName}...</span>
        </div>
      ) : !normalizedDisplay ? (
        <div className="resume-state-box resume-state-empty resume-panel-spacer">
          <ClipboardList size={22} />
          <p>
            No ATS analysis has been run for "{selectedResume.fileName}" yet. Choose a
            target role or paste a job description above and click Analyze Selected
            Resume.
          </p>
        </div>
      ) : (
        <>
          <div className="ats-overview-grid">
            <section className="ats-score-card">
              <div>
                <span className="ats-card-label">Heuristic ATS Score</span>

                <div
                  className="score-circle"
                  style={{
                    background:
                      normalizedDisplay.atsScore !== null
                        ? `conic-gradient(#7658e8 0% ${normalizedDisplay.atsScore}%, #eeeaf9 ${normalizedDisplay.atsScore}% 100%)`
                        : "#eeeaf9",
                  }}
                >
                  <div className="score-circle-inner">
                    <strong>{formatAtsScore(normalizedDisplay.atsScore)}</strong>
                    <span>/100</span>
                  </div>
                </div>

                <div className="score-status">
                  <Target size={15} />
                  {normalizedDisplay.analysisTarget ||
                    normalizedDisplay.selectedRole ||
                    (normalizedDisplay.jobDescription
                      ? "Custom Job Description"
                      : "Target unspecified")}
                </div>

                <p>
                  Evaluated on{" "}
                  {formatResumeTimestamp(normalizedDisplay.analyzedAt)}
                </p>
              </div>
            </section>

            <section className="ats-metric-card">
              <div className="ats-metric-icon purple">
                <CheckCircle2 size={21} />
              </div>
              <span>Matched Skill Keywords</span>
              <h3>{normalizedDisplay.skillsFound.length}</h3>
              <small>
                {normalizedDisplay.skillMatchCount !== null &&
                normalizedDisplay.totalRequiredSkills !== null
                  ? `${normalizedDisplay.skillMatchCount} of ${normalizedDisplay.totalRequiredSkills} required keywords found`
                  : `${normalizedDisplay.missingSkills.length} missing target keywords recorded`}
              </small>
            </section>

            <section className="ats-metric-card">
              <div className="ats-metric-icon blue">
                <FileCheck2 size={21} />
              </div>
              <span>Sections & Target Role</span>
              <h3 className="ats-role-value">
                {normalizedDisplay.selectedRole || "Custom JD"}
              </h3>
              <small>
                {normalizedDisplay.sectionsPresent !== null &&
                normalizedDisplay.totalSectionsChecked !== null
                  ? `${normalizedDisplay.sectionsPresent} of ${normalizedDisplay.totalSectionsChecked} resume sections detected`
                  : "Saved record (section breakdown counts only returned on new analysis)"}
              </small>
            </section>

            <section className="ats-metric-card">
              <div className="ats-metric-icon green">
                <Calendar size={21} />
              </div>
              <span>Analyzed Resume</span>
              <h3 className="ats-filename-value">
                {normalizedDisplay.fileName || selectedResume.fileName}
              </h3>
              <small>
                Analysis #{normalizedDisplay.analysisId ?? "—"} · Saved in history
              </small>
            </section>
          </div>

          {normalizedDisplay.jobDescription && (
            <section className="resume-panel resume-jd-preview">
              <div className="panel-heading">
                <div>
                  <h2>Custom Job Description Used</h2>
                  <p>Exact job description stored with this analysis record.</p>
                </div>
              </div>
              <p className="resume-jd-text">{normalizedDisplay.jobDescription}</p>
            </section>
          )}

          <div className="resume-analysis-grid">
            <section className="resume-panel">
              <div className="panel-heading">
                <div>
                  <h2>Skills Breakdown</h2>
                  <p>Exact keyword matches against the role or job description.</p>
                </div>
              </div>

              <div className="skills-group">
                <h3>
                  <CheckCircle2 size={17} />
                  Skills Found ({normalizedDisplay.skillsFound.length})
                </h3>

                {normalizedDisplay.skillsFound.length > 0 ? (
                  <div className="skill-tags matched">
                    {normalizedDisplay.skillsFound.map((skill) => (
                      <span key={skill}>{skill}</span>
                    ))}
                  </div>
                ) : (
                  <p className="resume-muted-note">
                    No target skill keywords were found in the extracted PDF text.
                  </p>
                )}
              </div>

              <div className="skills-group">
                <h3>
                  <AlertCircle size={17} />
                  Missing Skills ({normalizedDisplay.missingSkills.length})
                </h3>

                {normalizedDisplay.missingSkills.length > 0 ? (
                  <div className="skill-tags missing">
                    {normalizedDisplay.missingSkills.map((skill) => (
                      <span key={skill}>{skill}</span>
                    ))}
                  </div>
                ) : (
                  <p className="resume-muted-note">
                    No missing target skills were flagged for this run.
                  </p>
                )}
              </div>
            </section>

            <section className="resume-panel">
              <div className="panel-heading">
                <div>
                  <h2>Strengths & Weaknesses</h2>
                  <p>Heuristic observations returned by the backend analyzer.</p>
                </div>
              </div>

              <div className="skills-group">
                <h3>
                  <CheckCircle2 size={17} />
                  Strengths ({normalizedDisplay.strengths.length})
                </h3>
                {normalizedDisplay.strengths.length > 0 ? (
                  <ul className="resume-feedback-list good">
                    {normalizedDisplay.strengths.map((item, idx) => (
                      <li key={`${idx}-${item}`}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="resume-muted-note">
                    No strengths recorded for this analysis.
                  </p>
                )}
              </div>

              <div className="skills-group">
                <h3>
                  <AlertTriangle size={17} />
                  Weaknesses ({normalizedDisplay.weaknesses.length})
                </h3>
                {normalizedDisplay.weaknesses.length > 0 ? (
                  <ul className="resume-feedback-list warn">
                    {normalizedDisplay.weaknesses.map((item, idx) => (
                      <li key={`${idx}-${item}`}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="resume-muted-note">
                    No weaknesses recorded for this analysis.
                  </p>
                )}
              </div>
            </section>
          </div>

          <section className="resume-panel suggestions-panel">
            <div className="panel-heading">
              <div>
                <h2>
                  <ClipboardList size={19} />
                  Heuristic Improvement Suggestions
                </h2>
                <p>
                  Actionable keyword and section recommendations based on detected
                  gaps.
                </p>
              </div>

              <span className="suggestion-count">
                {normalizedDisplay.suggestions.length}{" "}
                {normalizedDisplay.suggestions.length === 1
                  ? "Suggestion"
                  : "Suggestions"}
              </span>
            </div>

            {normalizedDisplay.suggestions.length > 0 ? (
              <div className="suggestions-grid">
                {normalizedDisplay.suggestions.map((text, index) => (
                  <div className="suggestion-card" key={`${index}-${text}`}>
                    <div className="suggestion-number">
                      {String(index + 1).padStart(2, "0")}
                    </div>
                    <span>Recommendation</span>
                    <p>{text}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="resume-muted-note">
                No additional suggestions recorded for this analysis.
              </p>
            )}
          </section>
        </>
      )}

      {/* ANALYSIS HISTORY */}
      {selectedResume && (
        <section className="resume-panel history-panel" aria-label="Analysis history">
          <div className="panel-heading">
            <div>
              <h2>Analysis History — {selectedResume.fileName}</h2>
              <p>
                Select any past analysis record to inspect its saved results without
                re-running the analyzer.
              </p>
            </div>

            <span className="suggestion-count">
              {analysisHistory.length}{" "}
              {analysisHistory.length === 1 ? "Run" : "Runs"}
            </span>
          </div>

          {historyLoading && analysisHistory.length === 0 ? (
            <div className="resume-state-box" role="status">
              <Loader2 size={20} className="resume-spin" />
              <span>Loading analysis history...</span>
            </div>
          ) : historyError ? (
            <div className="resume-alert resume-alert-error" role="alert">
              <AlertCircle size={17} />
              <div className="resume-alert-text">
                <strong>Failed to load analysis history</strong>
                <p>{historyError}</p>
              </div>
              <button
                type="button"
                className="resume-retry-btn"
                onClick={() => void loadHistoryForResume(selectedResume.resumeId)}
              >
                Retry
              </button>
            </div>
          ) : analysisHistory.length === 0 ? (
            <div className="resume-state-box resume-state-empty">
              <History size={22} />
              <p>No saved analysis runs for this resume yet.</p>
            </div>
          ) : (
            <div className="history-table-wrapper">
              <table className="resume-history-table">
                <thead>
                  <tr>
                    <th>Target Role / JD</th>
                    <th>Analyzed At</th>
                    <th>ATS Score</th>
                    <th>Skills Found</th>
                    <th>View</th>
                  </tr>
                </thead>
                <tbody>
                  {analysisHistory.map((item) => {
                    const isViewing =
                      normalizedDisplay?.analysisId === item.analysisId;
                    const foundCount = item.skillsFound
                      ? item.skillsFound
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean).length
                      : 0;
                    const targetLabel = item.selectedRole
                      ? item.jobDescription
                        ? `${item.selectedRole} + Custom JD`
                        : item.selectedRole
                      : "Custom Job Description";

                    return (
                      <tr
                        key={item.analysisId}
                        className={isViewing ? "viewing-row" : ""}
                      >
                        <td>
                          <div className="history-file-name">
                            <FileText size={16} />
                            <span>{targetLabel}</span>
                          </div>
                        </td>
                        <td>{formatResumeTimestamp(item.analyzedAt)}</td>
                        <td>
                          <strong className="history-score">
                            {formatAtsScore(item.atsScore)}/100
                          </strong>
                        </td>
                        <td>{foundCount} matched</td>
                        <td>
                          <button
                            type="button"
                            className={`history-view-button ${
                              isViewing ? "active" : ""
                            }`}
                            onClick={() => setDisplayedAnalysis(item)}
                          >
                            {isViewing ? "Viewing" : "Inspect"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {deleteTarget && (
        <div className="resume-modal-backdrop">
          <section
            className="resume-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="resume-delete-title"
          >
            <h2 id="resume-delete-title">Delete uploaded resume?</h2>
            <p>
              This will permanently remove{" "}
              <strong>{deleteTarget.fileName}</strong> and all associated ATS
              analysis history records. This action cannot be undone.
            </p>
            <div className="resume-confirm-actions">
              <button
                type="button"
                className="resume-cancel-btn"
                autoFocus
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="resume-danger-btn"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
              >
                {deleting ? (
                  <>
                    <Loader2 size={14} className="resume-spin" />
                    Deleting...
                  </>
                ) : (
                  "Delete Resume"
                )}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

function ResumeATS() {
  const { user, userLoading } = useAuth();
  const key = user?.userId != null ? String(user.userId) : userLoading ? "loading" : "guest";
  return <ResumeATSWorkspace key={key} />;
}

export default ResumeATS;
