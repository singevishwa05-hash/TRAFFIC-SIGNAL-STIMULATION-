import { useState } from 'react';
import { X, Download, Terminal, Copy, Check, FolderArchive, Share2, FileText } from 'lucide-react';
import type { JavaSourceFile } from '../types/simulation';

interface BackendApiModalProps {
  open: boolean;
  onClose: () => void;
  files: JavaSourceFile[];
}

function downloadJavaFile(file: JavaSourceFile) {
  const blob = new Blob([file.code], { type: 'text/x-java-source;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function BackendApiModal({ open, onClose, files }: BackendApiModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloadingScope, setDownloadingScope] = useState<'full' | 'folder' | 'pdf' | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [students, setStudents] = useState([
    { usn: '1CEXXXXXXX', name: 'Student A' },
    { usn: '1CEXXXXXXX', name: 'Student B' },
    { usn: '1CEXXXXXXX', name: 'Student C' },
  ]);

  if (!open) return null;

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const handleCopyAppLink = async () => {
    if (!appUrl) return;
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleDownloadZip = async (scope: 'full' | 'folder') => {
    setDownloadingScope(scope);
    setDownloadError(null);
    try {
      const res = await fetch(`/api/download-folder?scope=${scope}`);
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = scope === 'folder' ? 'traffic-signal-system.zip' : 'traffic-signal-system-full.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      setDownloadError('Download blocked in preview frame — open the Shared App URL in a new browser tab to download.');
    } finally {
      setDownloadingScope(null);
    }
  };

  const handleDownloadReportPdf = async () => {
    setDownloadingScope('pdf');
    setDownloadError(null);
    try {
      const params = new URLSearchParams({
        s1usn: students[0].usn,
        s1name: students[0].name,
        s2usn: students[1].usn,
        s2name: students[1].name,
        s3usn: students[2].usn,
        s3name: students[2].name,
      });
      const res = await fetch(`/api/download-report-pdf?${params.toString()}`);
      if (!res.ok) throw new Error('PDF generation failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'SignalThread_Micro_Project_Report.pdf';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      setDownloadError('PDF download blocked in preview frame — open the Shared App URL in a new browser tab to download.');
    } finally {
      setDownloadingScope(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="java-export-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 id="java-export-title" className="text-lg font-semibold text-slate-900">
              Share App, Download Folder &amp; API Reference
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Share the live web app link or download the complete{' '}
              <span className="font-mono text-slate-700">traffic-signal-system/</span> folder (frontend + Java backend).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Share App & Download Complete Folder */}
        <div className="mt-5 grid grid-cols-1 gap-3">
          <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 mb-2">
              <Share2 className="w-3.5 h-3.5 text-sky-700" />
              <span>Share Live App URL</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={appUrl}
                aria-label="Live application URL"
                className="flex-1 min-w-0 bg-white border border-slate-200 rounded-md px-2.5 py-1.5 font-mono text-xs text-slate-700"
              />
              <button
                type="button"
                onClick={handleCopyAppLink}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy Link
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 mb-1">
              <FolderArchive className="w-3.5 h-3.5 text-sky-700" />
              <span>Share &amp; Download Project Folder (.zip)</span>
            </div>
            <p className="text-[11px] text-slate-500 mb-3">
              Includes <span className="font-mono text-slate-700">frontend/</span>,{' '}
              <span className="font-mono text-slate-700">backend/</span>, and all 4 Java classes so anyone can run or inspect the full codebase.
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={downloadingScope !== null}
                onClick={() => handleDownloadZip('full')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-sky-700 rounded-md hover:bg-sky-800 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {downloadingScope === 'full' ? 'Preparing ZIP...' : 'Download Full Runnable Project (.zip)'}
              </button>
              <button
                type="button"
                disabled={downloadingScope !== null}
                onClick={() => handleDownloadZip('folder')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-md hover:bg-slate-100 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {downloadingScope === 'folder' ? 'Preparing ZIP...' : 'Download traffic-signal-system/ Only (.zip)'}
              </button>
            </div>
            {downloadError && (
              <p className="text-[11px] text-rose-700 mt-2">{downloadError}</p>
            )}
          </div>

          <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 mb-1">
              <FileText className="w-3.5 h-3.5 text-sky-700" />
              <span>Combined VTU Micro Project Report (.pdf)</span>
            </div>
            <p className="text-[11px] text-slate-500 mb-2.5">
              Combines Cover Page, Certificate, Abstract, TOC, List of Figures, and Chapters 1–9 (1-inch margins, UML class diagram, flowchart, Java concepts table, 6 test cases, source code, and junction output) into one print-ready PDF.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
              {students.map((student, idx) => (
                <div key={idx} className="bg-white border border-slate-200 rounded-md p-2 flex flex-col gap-1.5">
                  <input
                    type="text"
                    value={student.usn}
                    aria-label={`Student ${idx + 1} USN`}
                    onChange={(e) => {
                      const next = [...students];
                      next[idx] = { ...next[idx], usn: e.target.value };
                      setStudents(next);
                    }}
                    className="w-full font-mono text-[11px] text-slate-800 border border-slate-200 rounded px-2 py-1"
                    placeholder="1CEXXXXXXX"
                  />
                  <input
                    type="text"
                    value={student.name}
                    aria-label={`Student ${idx + 1} Name`}
                    onChange={(e) => {
                      const next = [...students];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setStudents(next);
                    }}
                    className="w-full text-[11px] text-slate-800 border border-slate-200 rounded px-2 py-1"
                    placeholder={`Student ${String.fromCharCode(65 + idx)}`}
                  />
                </div>
              ))}
            </div>
            <button
              type="button"
              disabled={downloadingScope !== null}
              onClick={handleDownloadReportPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {downloadingScope === 'pdf'
                ? 'Generating PDF Report...'
                : 'Download Combined Report (.pdf)'}
            </button>
          </div>
        </div>

        {/* Download Individual Java Files */}
        <div className="mt-5">
          <h3 className="text-xs font-semibold text-slate-700 mb-3">
            Individual Java Backend Classes (backend/java/)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {files.map((file) => (
              <div
                key={file.name}
                className="flex items-center justify-between gap-3 border border-slate-200 rounded-lg px-3.5 py-2.5 bg-slate-50"
              >
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-slate-900 truncate">
                    {file.name}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {file.conceptFocus}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => downloadJavaFile(file)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Compile & Run Instructions */}
        <div className="mt-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-2">
            <Terminal className="w-3.5 h-3.5 text-slate-500" />
            <span>Run Pure Java Backend Locally (JDK 17+)</span>
          </div>
          <pre className="bg-slate-950 text-slate-100 font-mono text-xs p-3.5 rounded-lg overflow-x-auto leading-6">
{`mkdir -p out
javac -d out traffic-signal-system/backend/java/*.java
java -cp out com.signalthread.traffic.TrafficWebServer`}
          </pre>
        </div>

        {/* API Contract */}
        <div className="mt-5">
          <h3 className="text-xs font-semibold text-slate-700 mb-2">
            Live Backend Endpoints (Mirrored in Current Preview)
          </h3>
          <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
            <div className="flex items-center justify-between gap-4 px-3.5 py-2">
              <span className="font-mono font-semibold text-sky-700">GET /api/state</span>
              <span className="text-slate-600">Current signal enums, thread states, and lock owner</span>
            </div>
            <div className="flex items-center justify-between gap-4 px-3.5 py-2">
              <span className="font-mono font-semibold text-sky-700">GET /api/stream</span>
              <span className="text-slate-600">Server-Sent Events pushing real-time countdown ticks</span>
            </div>
            <div className="flex items-center justify-between gap-4 px-3.5 py-2">
              <span className="font-mono font-semibold text-sky-700">POST /api/control</span>
              <span className="text-slate-600">Start, pause, single-step, reset, or inject conflict test</span>
            </div>
            <div className="flex items-center justify-between gap-4 px-3.5 py-2">
              <span className="font-mono font-semibold text-sky-700">GET /api/java-files</span>
              <span className="text-slate-600">Returns raw Java source files from disk</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
