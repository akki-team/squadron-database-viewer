import { basicSetup } from 'codemirror'
import { EditorView, keymap, placeholder } from '@codemirror/view'
import { Compartment, EditorState, Prec } from '@codemirror/state'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { autocompletion, closeBrackets, completionKeymap, completionStatus } from '@codemirror/autocomplete'
import { setDiagnostics } from '@codemirror/lint'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { MSSQL, MySQL, PLSQL, PostgreSQL, SQLite, sql } from '@codemirror/lang-sql'
import { tags as t } from '@lezer/highlight'
import { formatDialect, mysql, plsql, postgresql, sqlite, transactsql } from 'sql-formatter'
import { bind, params, split, statementAt } from './split.js'

const DIALECTS = { postgresql: PostgreSQL, mysql: MySQL, sqlite: SQLite, sqlserver: MSSQL, oracle: PLSQL }
const FORMATS = { postgresql, mysql, sqlite, sqlserver: transactsql, oracle: plsql }

const theme = EditorView.theme({
  '&': { color: 'var(--text)', backgroundColor: 'var(--bg-main)', fontSize: '13px', height: '100%' },
  '.cm-scroller': { fontFamily: 'var(--mono)', lineHeight: '1.5' },
  '.cm-content': { caretColor: 'var(--text-strong)' },
  '.cm-cursor': { borderLeftColor: 'var(--text-strong)' },
  '.cm-gutters': { backgroundColor: 'var(--surface-1)', color: 'var(--text-dim)', border: 'none' },
  '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--surface-2) 45%, transparent)' },
  '.cm-activeLineGutter': { backgroundColor: 'var(--surface-2)' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': { backgroundColor: 'color-mix(in srgb, var(--text) 22%, transparent) !important' },
  '.cm-tooltip': { backgroundColor: 'var(--surface-2)', color: 'var(--text)', border: '1px solid var(--border)' },
  '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: 'var(--surface-3)', color: 'var(--text-strong)' },
  '.cm-panels': { backgroundColor: 'var(--surface-1)', color: 'var(--text)' },
  '.cm-searchMatch': { backgroundColor: 'color-mix(in srgb, var(--text) 16%, transparent)' },
  '.cm-matchingBracket': { backgroundColor: 'color-mix(in srgb, var(--text) 20%, transparent)', outline: 'none' },
})

const colors = HighlightStyle.define([
  { tag: [t.keyword, t.operatorKeyword, t.modifier], color: 'var(--text-strong)', fontWeight: '700' },
  { tag: [t.string, t.special(t.string)], color: 'var(--ok-text)' },
  { tag: [t.number, t.bool, t.null], color: 'var(--accent-link)' },
  { tag: [t.comment, t.lineComment, t.blockComment], color: 'var(--text-dim)', fontStyle: 'italic' },
  { tag: [t.typeName, t.standard(t.name)], color: 'var(--text-muted)' },
  { tag: t.special(t.name), color: 'var(--text-strong)' },
  { tag: [t.operator, t.punctuation, t.bracket], color: 'var(--text-muted)' },
])

function format(text, dialect) {
  return formatDialect(text, { dialect: FORMATS[dialect] || postgresql, keywordCase: 'upper', tabWidth: 2 })
}

function create(parent, { doc = '', dialect = 'postgresql', readOnly = false, on = {} } = {}) {
  const language = new Compartment()
  const lang = (schema, defaultSchema) => sql({ dialect: DIALECTS[dialect] || PostgreSQL, upperCaseKeywords: true, schema, defaultSchema })
  const keys = Prec.highest(keymap.of([
    { key: 'Mod-Enter', run: () => (on.run?.(), true) },
    { key: 'Mod-Shift-Enter', run: () => (on.runAll?.(), true) },
    { key: 'Mod-Alt-l', run: () => (api.format(), true) },
    { key: 'Shift-Alt-f', run: () => (api.format(), true) },
  ]))
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc,
      extensions: [
        keys,
        basicSetup,
        keymap.of([indentWithTab]),
        language.of(lang()),
        syntaxHighlighting(colors),
        theme,
        EditorView.lineWrapping,
        readOnly ? [EditorState.readOnly.of(true), EditorView.editable.of(false)] : [],
        EditorView.updateListener.of((u) => u.docChanged && on.change?.(u.state.doc.toString())),
      ],
    }),
  })
  const api = {
    view,
    get doc() {
      return view.state.doc.toString()
    },
    setDoc(text) {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } })
    },
    append(text) {
      const d = view.state.doc.toString()
      const sep = d.length === 0 || d.endsWith('\n\n') ? '' : d.endsWith('\n') ? '\n' : '\n\n'
      const at = d.length + sep.length
      view.dispatch({ changes: { from: d.length, insert: sep + text }, selection: { anchor: at, head: at + text.length }, scrollIntoView: true })
      view.focus()
    },
    setSchema(schema, defaultSchema) {
      view.dispatch({ effects: language.reconfigure(lang(schema, defaultSchema)) })
    },
    statements() {
      const d = api.doc
      return split(d, dialect).map((x) => ({ ...x, from: x.from + Math.max(0, d.slice(x.from, x.to).search(/\S/)) }))
    },
    mark(list) {
      view.dispatch(setDiagnostics(view.state, list.map((x) => ({ ...x, from: Math.min(x.from, view.state.doc.length), to: Math.min(Math.max(x.to, x.from), view.state.doc.length) }))))
    },
    current() {
      const s = view.state.selection.main
      if (!s.empty) {
        const text = view.state.sliceDoc(s.from, s.to)
        if (text.trim()) return split(text, dialect).map((x) => x.text)
      }
      const here = statementAt(split(api.doc, dialect), s.head)
      return here ? [here.text] : []
    },
    all() {
      return split(api.doc, dialect).map((x) => x.text)
    },
    format() {
      const s = view.state.selection.main
      try {
        if (!s.empty) view.dispatch({ changes: { from: s.from, to: s.to, insert: format(view.state.sliceDoc(s.from, s.to), dialect) } })
        else api.setDoc(format(api.doc, dialect))
      } catch {
        // SQL the formatter cannot parse stays as typed.
      }
    },
    focus() {
      view.focus()
    },
  }
  return api
}

// One line, Enter applies: the WHERE and ORDER BY of a table, with its columns completed.
function line(parent, { doc = '', dialect = 'postgresql', hint = '', on = {} } = {}) {
  const language = new Compartment()
  const lang = (table, columns) => sql({ dialect: DIALECTS[dialect] || PostgreSQL, upperCaseKeywords: true, schema: table ? { [table]: columns } : {}, defaultTable: table })
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc,
      extensions: [
        Prec.highest(keymap.of([{ key: 'Enter', run: (v) => (completionStatus(v.state) === 'active' ? false : (on.enter?.(), true)) }])),
        history(),
        closeBrackets(),
        autocompletion(),
        keymap.of([...completionKeymap, ...defaultKeymap, ...historyKeymap]),
        language.of(lang()),
        syntaxHighlighting(colors),
        theme,
        placeholder(hint),
        EditorView.contentAttributes.of({ 'aria-label': hint }),
        EditorState.transactionFilter.of((tr) => {
          if (tr.newDoc.lines < 2) return tr
          const changes = []
          for (let i = 1; i < tr.newDoc.lines; i++) changes.push({ from: tr.newDoc.line(i).to, to: tr.newDoc.line(i).to + 1, insert: ' ' })
          return [tr, { changes, sequential: true }]
        }),
      ],
    }),
  })
  return {
    view,
    get doc() {
      return view.state.doc.toString()
    },
    setDoc(text) {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } })
    },
    setColumns(table, columns) {
      view.dispatch({ effects: language.reconfigure(lang(table, columns)) })
    },
    get focused() {
      return view.hasFocus
    },
  }
}

window.SqlEditor = { create, line, split, statementAt, format, params, bind }
