const JAVA_KEYWORDS = new Set([
  'package',
  'import',
  'public',
  'private',
  'class',
  'enum',
  'implements',
  'void',
  'int',
  'boolean',
  'final',
  'static',
  'volatile',
  'synchronized',
  'throws',
  'throw',
  'new',
  'while',
  'for',
  'if',
  'try',
  'catch',
  'return',
  'switch',
  'case',
  'this',
  'null',
  'true',
  'false',
  'var',
]);

const JAVA_TYPES = new Set([
  'SignalColor',
  'SubGreen',
  'Lane',
  'Route',
  'PhasePattern',
  'Direction',
  'SignalPhase',
  'JunctionLock',
  'SignalController',
  'TrafficWebServer',
  'Thread',
  'Runnable',
  'String',
  'Map',
  'Set',
  'EnumMap',
  'EnumSet',
  'List',
  'CopyOnWriteArrayList',
  'HttpServer',
  'OutputStream',
  'InetSocketAddress',
  'StandardCharsets',
  'IOException',
  'InterruptedException',
  'IllegalStateException',
  'Override',
]);

export function highlightJavaLine(line: string) {
  const commentIndex = line.indexOf('//');
  const codePart = commentIndex >= 0 ? line.slice(0, commentIndex) : line;
  const commentPart = commentIndex >= 0 ? line.slice(commentIndex) : '';

  const tokens = codePart.split(/(\s+|[(){}[\].,;:=<>!&|+-]+|"[^"]*")/g).filter(Boolean);

  return (
    <>
      {tokens.map((token, idx) => {
        if (token.startsWith('"') && token.endsWith('"')) {
          return (
            <span key={idx} className="text-emerald-300">
              {token}
            </span>
          );
        }
        if (JAVA_KEYWORDS.has(token)) {
          return (
            <span key={idx} className="text-sky-300 font-medium">
              {token}
            </span>
          );
        }
        if (JAVA_TYPES.has(token)) {
          return (
            <span key={idx} className="text-amber-300">
              {token}
            </span>
          );
        }
        if (/^\d+L?$/.test(token)) {
          return (
            <span key={idx} className="text-rose-300">
              {token}
            </span>
          );
        }
        if (token.startsWith('@')) {
          return (
            <span key={idx} className="text-amber-200">
              {token}
            </span>
          );
        }
        return (
          <span key={idx} className="text-slate-100">
            {token}
          </span>
        );
      })}
      {commentPart && <span className="text-slate-400 italic">{commentPart}</span>}
    </>
  );
}
