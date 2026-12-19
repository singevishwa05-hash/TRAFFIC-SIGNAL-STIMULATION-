import { useEffect, useRef, useState } from 'react';
import { Copy, Check, Eye, FolderOpen, FileCode2 } from 'lucide-react';
import type { JavaFileName, JavaSourceFile, SimulationState } from '../types/simulation';
import { CONCEPT_DESCRIPTIONS, TRACKED_FOLDER_NAME } from './conceptRegistry';
import { highlightJavaLine } from './javaSyntax';

interface CodeTrackerPanelProps {
  state: SimulationState;
  files: JavaSourceFile[];
  selectedFile: JavaFileName;
  onSelectFile: (file: JavaFileName) => void;
}

export function CodeTrackerPanel({
  state,
  files,
  selectedFile,
  onSelectFile,
}: CodeTrackerPanelProps) {
  const [followExecution, setFollowExecution] = useState(true);
  const [copied, setCopied] = useState(false);
  const activeLineRef = useRef<HTMLDivElement | null>(null);

  const { activeFrame } = state;

  useEffect(() => {
    if (followExecution && activeFrame.file !== selectedFile) {
      onSelectFile(activeFrame.file);
    }
  }, [followExecution, activeFrame.file, selectedFile, onSelectFile]);

  useEffect(() => {
    if (followExecution && activeLineRef.current) {
      activeLineRef.current.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      });
    }
  }, [followExecution, activeFrame.file, activeFrame.line]);

  const currentFile = files.find((f) => f.name === selectedFile) ?? files[0];
  const lines = currentFile ? currentFile.code.split('\n') : [];

  const handleCopy = async () => {
    if (!currentFile) return;
    try {
      await navigator.clipboard.writeText(currentFile.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div id="java-code" className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
      {/* Header & Execution Frame Inspector */}
      <div className="p-4 sm:p-5 border-b border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Live Java Backend Code Tracker
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tracks active execution across the <span className="font-mono">{TRACKED_FOLDER_NAME}/</span> folder.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFollowExecution((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                followExecution
                  ? 'bg-sky-50 text-sky-800 border-sky-200'
                  : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              {followExecution ? 'Following Execution' : 'Manual Browse'}
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Class'}
            </button>
          </div>
        </div>

        {/* Execution Frame Summary */}
        <div className="mt-4 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-semibold text-sky-700">
                {activeFrame.concept}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono text-slate-900 font-medium">
                {activeFrame.threadName}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono text-slate-600">
                {TRACKED_FOLDER_NAME}/{activeFrame.file}:{activeFrame.line}
              </span>
            </div>
            <span className="text-slate-500 hidden sm:inline">
              {CONCEPT_DESCRIPTIONS[activeFrame.concept]}
            </span>
          </div>

          <p className="text-xs text-slate-700 mt-2 leading-relaxed">
            {activeFrame.explanation}
          </p>

          <div className="mt-2.5 pt-2.5 border-t border-slate-200/80 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs font-mono">
            {Object.entries(activeFrame.variables).map(([key, val]) => (
              <div key={key} className="flex items-center gap-1.5">
                <span className="text-slate-500">{key}=</span>
                <span className="text-slate-900 font-semibold">{String(val)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile / Narrow File Tabs */}
      <div
        role="tablist"
        aria-label="Java Source Files"
        className="flex md:hidden items-center gap-1 px-3 py-2 bg-slate-100 border-b border-slate-200 overflow-x-auto"
      >
        {files.map((file) => {
          const isSelected = file.name === selectedFile;
          const isExecutingHere = activeFrame.file === file.name;
          return (
            <button
              key={file.name}
              role="tab"
              aria-selected={isSelected}
              type="button"
              onClick={() => {
                setFollowExecution(false);
                onSelectFile(file.name);
              }}
              className={`px-3 py-1.5 text-xs font-mono rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                isSelected
                  ? 'bg-white text-slate-900 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{file.name}</span>
              {isExecutingHere && (
                <span className="text-[10px] font-sans font-semibold text-sky-700">
                  active
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Desktop Folder Tree + Source Viewer Split */}
      <div className="flex flex-1 min-h-[460px]">
        {/* Folder Explorer Sidebar */}
        <aside
          aria-label="Java Backend Folder"
          className="hidden md:flex flex-col w-52 shrink-0 bg-slate-50 border-r border-slate-200 p-3"
        >
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-slate-700 px-2 py-1.5">
            <FolderOpen className="w-4 h-4 text-sky-700 shrink-0" />
            <span>{TRACKED_FOLDER_NAME}/</span>
          </div>

          <div className="mt-1 flex flex-col gap-1 pl-2">
            {files.map((file) => {
              const isSelected = file.name === selectedFile;
              const isExecutingHere = activeFrame.file === file.name;
              return (
                <button
                  key={file.name}
                  type="button"
                  onClick={() => {
                    setFollowExecution(false);
                    onSelectFile(file.name);
                  }}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-left text-xs font-mono transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white text-slate-900 font-semibold border border-slate-200 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <FileCode2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{file.name}</span>
                  </span>
                  {isExecutingHere && (
                    <span className="text-[10px] font-sans font-semibold text-sky-700 shrink-0">
                      →
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Dark Monospace Source Viewer */}
        <div className="bg-slate-950 text-slate-100 font-mono text-xs leading-6 overflow-auto max-h-[540px] py-3 flex-1 min-w-0">
          {lines.length === 0 ? (
            <div className="px-5 py-8 text-slate-400">Loading Java source file...</div>
          ) : (
            lines.map((line, index) => {
              const lineNumber = index + 1;
              const isCurrentLine =
                activeFrame.file === selectedFile && activeFrame.line === lineNumber;

              return (
                <div
                  key={lineNumber}
                  ref={isCurrentLine ? activeLineRef : undefined}
                  className={`flex items-start px-3 sm:px-4 transition-colors ${
                    isCurrentLine ? 'bg-sky-500/20' : 'hover:bg-slate-900/80'
                  }`}
                >
                  <span
                    className={`w-6 shrink-0 select-none text-center font-semibold ${
                      isCurrentLine ? 'text-sky-400' : 'text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    →
                  </span>
                  <span
                    className={`w-8 shrink-0 select-none text-right pr-3 tabular-nums ${
                      isCurrentLine ? 'text-sky-300 font-semibold' : 'text-slate-500'
                    }`}
                  >
                    {lineNumber}
                  </span>
                  <pre className="whitespace-pre overflow-x-visible flex-1 font-mono">
                    {line.length > 0 ? highlightJavaLine(line) : ' '}
                  </pre>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
