import * as vscode from 'vscode';
import * as path from 'node:path';
import {
  analyzeProject,
  suggestForKey,
  updateLocaleValue,
  findLocaleFile,
  CORE_VERSION,
  type CoverageReport,
  type KeyCoverage,
} from 'localeproof-core';

export { CORE_VERSION };

const OUTPUT_CHANNEL = 'LocaleProof';

// ---------- Tree data provider ----------

export type TreeNodeKind = 'root' | 'locale' | 'key' | 'issue';

export interface TreeNode {
  id: string;
  label: string;
  kind: TreeNodeKind;
  description?: string;
  tooltip?: string;
  icon?: string;
  children?: TreeNode[];
  data?: unknown;
}

export function buildTree(report: CoverageReport): TreeNode {
  const root: TreeNode = { id: 'root', label: 'LocaleProof', kind: 'root' as const, children: [] };

  const localesNode: TreeNode = {
    id: 'node:locales',
    label: 'Locales',
    kind: 'root' as const,
    icon: '$(globe)',
    children: report.localeCoverage.map((lc) => ({
      id: `locale:${lc.locale}`,
      label: lc.locale,
      kind: 'locale' as const,
      description: lc.coverage === null ? 'no data' : `${Math.round(lc.coverage * 100)}%`,
      tooltip: `${lc.coveredKeys}/${lc.usedKeys} used keys covered (${lc.missing.length} missing, ${lc.unused.length} unused)`,
      icon: '$(symbol-namespace)',
      children: [
        ...lc.missing.map((k) => ({
          id: `issue:missing:${lc.locale}:${k}`,
          label: k,
          kind: 'issue' as const,
          description: 'missing',
          tooltip: `${lc.locale} is missing this key`,
          icon: '$(error)',
        })),
        ...lc.unused.map((k) => ({
          id: `issue:unused:${lc.locale}:${k}`,
          label: k,
          kind: 'issue' as const,
          description: 'unused',
          tooltip: `${lc.locale} has an unused key`,
          icon: '$(warning)',
        })),
      ],
    })),
  };
  root.children!.push(localesNode);

  const keysNode: TreeNode = {
    id: 'node:keys',
    label: 'Keys',
    kind: 'root' as const,
    icon: '$(symbol-key)',
    children: report.keys.map((k) => ({
      id: `key:${k.key}`,
      label: k.key,
      kind: 'key' as const,
      description: k.missingLocales.length ? `missing: ${k.missingLocales.join(',')}` : undefined,
      tooltip: k.placeholderMismatch ? 'placeholder mismatch across locales' : undefined,
      icon: k.missingLocales.length ? '$(warning)' : '$(symbol-key)',
      children: k.usages.map((u) => ({
        id: `usage:${k.key}:${u.file}:${u.line}`,
        label: `${path.basename(u.file)}:${u.line}`,
        kind: 'issue' as const,
        tooltip: u.file,
        icon: '$(file-code)',
      })),
    })),
  };
  root.children!.push(keysNode);

  const issuesNode: TreeNode = {
    id: 'node:issues',
    label: 'Issues',
    kind: 'root' as const,
    icon: '$(alert)',
    children: [
      ...report.missing.map((m) => ({
        id: `issue:missing:${m.key}`,
        label: m.key,
        kind: 'issue' as const,
        description: `missing in ${m.locales.join(',')}`,
        tooltip: `Used in code but missing in: ${m.locales.join(', ')}`,
        icon: '$(error)',
      })),
      ...report.unused.map((u) => ({
        id: `issue:unused:${u.key}`,
        label: u.key,
        kind: 'issue' as const,
        description: 'unused',
        tooltip: `Never referenced in code (${u.locales.join(', ')})`,
        icon: '$(warning)',
      })),
      ...report.mismatched.map((m) => ({
        id: `issue:mismatch:${m.key}`,
        label: m.key,
        kind: 'issue' as const,
        description: 'placeholder mismatch',
        tooltip: m.detail,
        icon: '$(warning)',
      })),
    ],
  };
  root.children!.push(issuesNode);

  return root;
}

class LocaleProofTreeProvider implements vscode.TreeDataProvider<TreeNode> {
  private _onDidChangeTreeData = new vscode.EventEmitter<TreeNode | undefined>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;
  constructor(private getReport: () => CoverageReport | undefined) {}
  refresh(): void { this._onDidChangeTreeData.fire(undefined); }
  getTreeItem(node: TreeNode): vscode.TreeItem {
    const item = new vscode.TreeItem(node.label, node.children?.length ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None);
    if (node.description) item.description = node.description;
    if (node.tooltip) item.tooltip = node.tooltip;
    if (node.icon) item.iconPath = new vscode.ThemeIcon(node.icon.replace(/^\$\(|\)$/g, ''));
    item.contextValue = node.kind;
    if (node.kind === 'key') {
      item.command = { command: 'localeproof.copyKey', title: 'Copy key', arguments: [node.data ?? node.label] };
    }
    return item;
  }
  getChildren(node?: TreeNode): TreeNode[] {
    if (node) return node.children ?? [];
    const report = this.getReport();
    if (!report) return [];
    return buildTree(report).children ?? [];
  }
}

// ---------- Hover ----------

export function buildHover(report: CoverageReport, key: string): vscode.MarkdownString {
  const entry = report.keys.find((k) => k.key === key);
  const md = new vscode.MarkdownString();
  md.appendMarkdown(`**${key}**\n\n`);
  if (!entry) {
    md.appendMarkdown('_No locale entry found._');
    return md;
  }
  for (const locale of report.locales) {
    const v = entry.values[locale];
    if (v === undefined) {
      md.appendMarkdown(`- **${locale}**: _missing_\n`);
    } else {
      md.appendMarkdown(`- **${locale}**: \`${v}\`\n`);
    }
  }
  if (entry.usages.length) {
    md.appendMarkdown(`\n_Used in ${entry.usages.length} place(s):_\n`);
    for (const u of entry.usages.slice(0, 5)) {
      md.appendMarkdown(`- \`${path.basename(u.file)}:${u.line}\`\n`);
    }
  }
  return md;
}

class LocaleProofHoverProvider implements vscode.HoverProvider {
  constructor(private getReport: () => CoverageReport | undefined) {}
  provideHover(document: vscode.TextDocument, position: vscode.Position): vscode.ProviderResult<vscode.Hover> {
    const report = this.getReport();
    if (!report) return undefined;
    const line = document.lineAt(position.line).text;
    const m = line.match(/(?:(?:i18n|intl)\.t|\$t|\bt)\s*\(\s*['"`]([^'"`]+)['"`]/);
    if (!m) return undefined;
    const key = m[1];
    return new vscode.Hover(buildHover(report, key));
  }
}

// ---------- Diagnostics ----------

export function buildDiagnostics(report: CoverageReport): Map<string, vscode.Diagnostic[]> {
  const byFile = new Map<string, vscode.Diagnostic[]>();
  const push = (file: string, diag: vscode.Diagnostic) => {
    const arr = byFile.get(file) ?? [];
    arr.push(diag);
    byFile.set(file, arr);
  };
  for (const k of report.keys) {
    if (k.missingLocales.length) {
      for (const u of k.usages) {
        const range = new vscode.Range(new vscode.Position(u.line - 1, Math.max(0, u.column - 1)), new vscode.Position(u.line - 1, Math.max(0, u.column - 1) + 1));
        push(u.file, new vscode.Diagnostic(range, `Missing in: ${k.missingLocales.join(', ')}`, vscode.DiagnosticSeverity.Warning));
      }
    }
    if (k.placeholderMismatch) {
      for (const u of k.usages) {
        const range = new vscode.Range(new vscode.Position(u.line - 1, Math.max(0, u.column - 1)), new vscode.Position(u.line - 1, Math.max(0, u.column - 1) + 1));
        push(u.file, new vscode.Diagnostic(range, 'Placeholder mismatch across locales', vscode.DiagnosticSeverity.Information));
      }
    }
  }
  for (const lc of report.localeCoverage) {
    for (const key of lc.unused) {
      const range = new vscode.Range(new vscode.Position(0, 0), new vscode.Position(0, 1));
      push(lc.file, new vscode.Diagnostic(range, `Unused key: ${key}`, vscode.DiagnosticSeverity.Hint));
    }
  }
  return byFile;
}

// ---------- Code actions ----------

export function buildCodeActions(report: CoverageReport, key: string): vscode.CodeAction[] {
  const actions: vscode.CodeAction[] = [];
  const entry = report.keys.find((k) => k.key === key);
  if (!entry) return actions;
  const copy = new vscode.CodeAction(`Copy ${key}`, vscode.CodeActionKind.QuickFix);
  copy.command = { command: 'localeproof.copyKey', title: 'Copy key', arguments: [key] };
  actions.push(copy);
  const edit = new vscode.CodeAction(`Edit ${key}`, vscode.CodeActionKind.QuickFix);
  edit.command = { command: 'localeproof.editKey', title: 'Edit key', arguments: [key] };
  actions.push(edit);
  const suggestions = suggestForKey(report, key);
  for (const s of suggestions) {
    const a = new vscode.CodeAction(`Suggest: ${s.message}`, vscode.CodeActionKind.QuickFix);
    a.command = { command: 'localeproof.suggestKey', title: 'Suggest edit', arguments: [key, s.type, s.suggestedValue] };
    actions.push(a);
  }
  return actions;
}

class LocaleProofCodeActionProvider implements vscode.CodeActionProvider {
  constructor(private getReport: () => CoverageReport | undefined) {}
  provideCodeActions(document: vscode.TextDocument, range: vscode.Range): vscode.ProviderResult<vscode.CodeAction[]> {
    const report = this.getReport();
    if (!report) return [];
    const line = document.lineAt(range.start.line).text;
    const m = line.match(/(?:(?:i18n|intl)\.t|\$t|\bt)\s*\(\s*['"`]([^'"`]+)['"`]/);
    if (!m) return [];
    return buildCodeActions(report, m[1]);
  }
}

// ---------- Activation ----------

export function activate(context: vscode.ExtensionContext): void {
  const output = vscode.window.createOutputChannel(OUTPUT_CHANNEL);
  output.appendLine(`LocaleProof activated (core ${CORE_VERSION})`);

  const getRoot = (): string | undefined => vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  let report: CoverageReport | undefined;
  const refresh = () => {
    const root = getRoot();
    if (!root) return;
    try {
      report = analyzeProject(root);
    } catch (err) {
      output.appendLine(`analyze failed: ${err instanceof Error ? err.message : String(err)}`);
      report = undefined;
    }
  };
  refresh();

  const treeProvider = new LocaleProofTreeProvider(() => report);
  const tree = vscode.window.createTreeView('localeproof.tree', { treeDataProvider: treeProvider });

  const diagnostics = vscode.languages.createDiagnosticCollection('localeproof');
  const applyDiagnostics = () => {
    diagnostics.clear();
    if (!report) return;
    for (const [file, diags] of buildDiagnostics(report)) {
      diagnostics.set(vscode.Uri.file(file), diags);
    }
  };
  applyDiagnostics();

  const hover = vscode.languages.registerHoverProvider(['typescript', 'javascript', 'typescriptreact', 'javascriptreact', 'vue', 'svelte'], new LocaleProofHoverProvider(() => report));
  const codeActions = vscode.languages.registerCodeActionsProvider(['typescript', 'javascript', 'typescriptreact', 'javascriptreact', 'vue', 'svelte'], new LocaleProofCodeActionProvider(() => report), { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] });

  const copyKey = vscode.commands.registerCommand('localeproof.copyKey', async (key: string) => {
    if (!report) return;
    const entry = report.keys.find((k) => k.key === key);
    if (!entry) return;
    const lines = report.locales.map((l) => `${l}: ${entry.values[l] ?? '(missing)'}`);
    await vscode.env.clipboard.writeText(lines.join('\n'));
    vscode.window.showInformationMessage(`Copied ${key}`);
  });

  const editKey = vscode.commands.registerCommand('localeproof.editKey', async (key: string) => {
    const root = getRoot();
    if (!root || !report) return;
    const locale = await vscode.window.showInputBox({ prompt: `Edit ${key} in which locale?`, placeHolder: report.locales.join(', ') });
    if (!locale) return;
    const file = findLocaleFile(root, locale);
    if (!file) {
      vscode.window.showErrorMessage(`Locale file not found for ${locale}`);
      return;
    }
    const current = report.keys.find((k) => k.key === key)?.values[locale] ?? '';
    const value = await vscode.window.showInputBox({ prompt: `New value for ${key}`, value: current });
    if (value === undefined) return;
    updateLocaleValue(file.file, key, value);
    refresh();
    applyDiagnostics();
    treeProvider.refresh();
  });

  const suggestKey = vscode.commands.registerCommand('localeproof.suggestKey', async (key: string, _type?: string, suggestedValue?: string) => {
    const root = getRoot();
    if (!root || !report) return;
    const entry = report.keys.find((k) => k.key === key);
    if (!entry) return;
    const missing = entry.missingLocales[0];
    if (!missing) return;
    const file = findLocaleFile(root, missing);
    if (!file) return;
    const value = suggestedValue ?? entry.values[report.sourceLocale ?? report.locales[0]] ?? '';
    if (!value) return;
    updateLocaleValue(file.file, key, value);
    refresh();
    applyDiagnostics();
    treeProvider.refresh();
  });

  const refreshCmd = vscode.commands.registerCommand('localeproof.refresh', () => {
    refresh();
    applyDiagnostics();
    treeProvider.refresh();
  });

  const saveListener = vscode.workspace.onDidSaveTextDocument(() => {
    refresh();
    applyDiagnostics();
    treeProvider.refresh();
  });

  context.subscriptions.push(
    output,
    tree,
    diagnostics,
    hover,
    codeActions,
    copyKey,
    editKey,
    suggestKey,
    refreshCmd,
    saveListener,
  );
}

export function deactivate(): void {}
