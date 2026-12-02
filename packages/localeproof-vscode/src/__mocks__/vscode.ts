// Minimal vscode API stub for unit tests (no real VS Code runtime).
export class ThemeIcon { constructor(public id: string) {} }
export class TreeItem {
  label?: string;
  description?: string;
  tooltip?: string;
  iconPath?: unknown;
  contextValue?: string;
  command?: unknown;
  constructor(label?: string, collapsibleState?: unknown) { this.label = label; }
}
export enum TreeItemCollapsibleState { None = 0, Collapsed = 1, Expanded = 2 }
export class MarkdownString {
  value = '';
  constructor(value?: string) { if (value) this.value = value; }
  appendMarkdown(s: string) { this.value += s; return this; }
  appendCodeblock(s: string, _lang?: string) { this.value += '```\n' + s + '\n```'; return this; }
}
export class Position { constructor(public line: number, public character: number) {} }
export class Range { constructor(public start: Position, public end: Position) {} }
export enum DiagnosticSeverity { Error = 0, Warning = 1, Information = 2, Hint = 3 }
export class Diagnostic {
  range: Range;
  message: string;
  severity: DiagnosticSeverity;
  source?: string;
  constructor(range: Range, message: string, severity?: DiagnosticSeverity) {
    this.range = range; this.message = message; this.severity = severity ?? DiagnosticSeverity.Warning;
  }
}
export class CodeAction {
  title: string;
  kind?: unknown;
  command?: unknown;
  constructor(title: string, kind?: unknown) { this.title = title; this.kind = kind; }
}
export enum CodeActionKind { QuickFix = 'quickfix', Refactor = 'refactor', Source = 'source' }
export class Uri {
  static file(p: string) { return new Uri(p); }
  constructor(public fsPath: string) {}
  static parse(s: string) { return new Uri(s); }
}
export class EventEmitter<T = unknown> {
  private listeners: ((e: T) => void)[] = [];
  event = (listener: (e: T) => void) => { this.listeners.push(listener); return { dispose: () => {} }; };
  fire(e: T) { for (const l of this.listeners) l(e); }
  dispose() {}
}
const disposables: { dispose(): void }[] = [];
export const window = {
  createOutputChannel: (_name: string) => ({ appendLine: (_l: string) => {}, dispose: () => {} }),
  createTreeView: (_id: string, _opts: unknown) => ({ dispose: () => {} }),
  showInformationMessage: async (_msg: string) => undefined,
  showWarningMessage: async (_msg: string) => undefined,
  showErrorMessage: async (_msg: string) => undefined,
  showInputBox: async (_opts: unknown) => undefined,
  activeTextEditor: undefined as unknown,
  showTextDocument: async () => undefined,
};
export const workspace = {
  workspaceFolders: undefined as { uri: Uri; name: string; index: number }[] | undefined,
  getConfiguration: () => ({ get: (_k: string, d?: unknown) => d }),
  onDidChangeWorkspaceFolders: () => ({ dispose: () => {} }),
  onDidSaveTextDocument: () => ({ dispose: () => {} }),
  onDidChangeTextDocument: () => ({ dispose: () => {} }),
};
export const languages = {
  registerHoverProvider: (_sel: unknown, _provider: unknown) => ({ dispose: () => {} }),
  registerCodeActionsProvider: (_sel: unknown, _provider: unknown, _meta?: unknown) => ({ dispose: () => {} }),
  createDiagnosticCollection: (_name: string) => ({
    set: (_uri: unknown, _diags: unknown[]) => {},
    clear: () => {},
    dispose: () => {},
  }),
};
export const commands = {
  registerCommand: (_id: string, _cb: (...a: unknown[]) => unknown) => ({ dispose: () => {} }),
};
export const env = {
  clipboard: { writeText: async (_t: string) => {} },
};
export const extensions = {
  getExtension: (_id: string) => undefined,
};
export class Disposable { constructor(private fn?: () => void) {} dispose() { this.fn?.(); } }
export const Uri_ = Uri;
