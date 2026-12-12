import * as vscode from 'vscode';

export function getActiveFile(): { path: string; languageId: string } | null {
  const editor = vscode.window.activeTextEditor;
  if (!editor) return null;
  return { path: editor.document.uri.fsPath, languageId: editor.document.languageId };
}

export function getSelection(): { path: string; text: string; startLine: number; endLine: number } | null {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.selection.isEmpty) return null;
  return {
    path: editor.document.uri.fsPath,
    text: editor.document.getText(editor.selection),
    startLine: editor.selection.start.line + 1,
    endLine: editor.selection.end.line + 1,
  };
}
