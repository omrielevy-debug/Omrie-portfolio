/*
 * A small runtime that renders the Claude Design board templates with React.
 * Templates use {{ name }} holes, <sc-if value>, <sc-for list as>, and a logic
 * class with renderVals() that supplies the values and handlers.
 */
import { createElement, useEffect, useLayoutEffect, useReducer, useRef } from 'react';

export class DCLogic {
  constructor(props) {
    this.props = props || {};
    this.state = {};
    this._update = null;
    this._queued = false;
  }
  setState(u) {
    const next = typeof u === 'function' ? u(this.state) : u;
    if (!next) return;
    this.state = Object.assign({}, this.state, next);
    if (this._update && !this._queued) {
      this._queued = true;
      queueMicrotask(() => {
        this._queued = false;
        if (this._update) this._update();
      });
    }
  }
}

const EXACT = /^\{\{\s*([\w.$]+)\s*\}\}$/;
const HOLE = /\{\{\s*([\w.$]+)\s*\}\}/g;

function get(ctx, path) {
  if (path === 'true') return true;
  if (path === 'false') return false;
  let o = ctx;
  for (const k of path.split('.')) {
    if (o == null) return undefined;
    o = o[k];
  }
  return o;
}

function evalStr(v, ctx) {
  if (typeof v !== 'string') return v;
  const m = v.match(EXACT);
  if (m) return get(ctx, m[1]);
  if (v.indexOf('{{') < 0) return v;
  return v.replace(HOLE, (_, p) => {
    const x = get(ctx, p);
    return x == null || typeof x === 'function' ? '' : String(x);
  });
}

const styleCache = new Map();
function parseStyle(str) {
  if (typeof str !== 'string') return undefined;
  const hit = styleCache.get(str);
  if (hit) return hit;
  const out = {};
  const parts = [];
  let depth = 0, q = null, cur = '';
  for (const ch of str) {
    if (q) { if (ch === q) q = null; }
    else if (ch === '"' || ch === "'") q = ch;
    else if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (ch === ';' && depth === 0) { parts.push(cur); cur = ''; continue; }
    cur += ch;
  }
  parts.push(cur);
  for (const p of parts) {
    const i = p.indexOf(':');
    if (i < 0) continue;
    let k = p.slice(0, i).trim();
    const val = p.slice(i + 1).trim();
    if (!k) continue;
    if (!k.startsWith('--')) {
      k = k.replace(/^-(webkit|moz|ms)-/, (_, v) => v[0].toUpperCase() + v.slice(1) + '-');
      k = k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    }
    out[k] = val;
  }
  if (styleCache.size > 20000) styleCache.clear();
  styleCache.set(str, out);
  return out;
}

const ATTR = {
  class: 'className', for: 'htmlFor', tabindex: 'tabIndex',
  'stroke-width': 'strokeWidth', 'stop-color': 'stopColor', 'stop-opacity': 'stopOpacity',
  'stroke-linecap': 'strokeLinecap', 'stroke-linejoin': 'strokeLinejoin', 'fill-opacity': 'fillOpacity',
  'stroke-dasharray': 'strokeDasharray', 'stroke-dashoffset': 'strokeDashoffset', 'clip-path': 'clipPath',
  'font-family': 'fontFamily', 'font-size': 'fontSize', 'text-anchor': 'textAnchor',
};

// Mark subtrees without any {{ }} hole as static so their React elements can be reused.
function annotate(nodes) {
  let dyn = false;
  for (const n of nodes) {
    if (typeof n === 'string') { if (n.indexOf('{{') >= 0) dyn = true; continue; }
    let d = n.n === 'sc-if' || n.n === 'sc-for';
    for (const k in n.a) { const v = n.a[k]; if (typeof v === 'string' && v.indexOf('{{') >= 0) d = true; }
    if (annotate(n.c)) d = true;
    n.d = d;
    if (d) dyn = true;
  }
  return dyn;
}

function renderNodes(nodes, ctx, key, out) {
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    const k = key + '.' + i;
    if (typeof n === 'string') { out.push(evalStr(n, ctx)); continue; }
    if (n.n === 'sc-if') {
      if (evalStr(n.a.value, ctx)) renderNodes(n.c, ctx, k, out);
      continue;
    }
    if (n.n === 'sc-for') {
      const list = evalStr(n.a.list, ctx) || [];
      const as = n.a.as;
      for (let j = 0; j < list.length; j++) {
        renderNodes(n.c, Object.assign({}, ctx, { [as]: list[j] }), k + ':' + j, out);
      }
      continue;
    }
    if (n.n === 'helmet') continue;
    if (!n.d) {
      if (!n.cache) n.cache = new Map();
      let el = n.cache.get(k);
      if (!el) { el = build(n, ctx, k); n.cache.set(k, el); }
      out.push(el);
      continue;
    }
    out.push(build(n, ctx, k));
  }
  return out;
}

function build(n, ctx, k) {
  const props = { key: k };
  for (const name in n.a) {
    if (name.startsWith('hint-')) continue;
    const raw = n.a[name];
    if (name === 'style') { props.style = parseStyle(evalStr(raw, ctx)); continue; }
    const v = raw === true ? true : evalStr(raw, ctx);
    if (v === undefined || v === null || v === false) continue;
    props[ATTR[name] || name] = v;
  }
  const kids = renderNodes(n.c, ctx, k, []);
  return createElement(n.n, props, kids.length ? kids : undefined);
}

export function Board({ board, make, content }) {
  const ref = useRef(null);
  const [, force] = useReducer((x) => x + 1, 0);
  if (!ref.current) {
    if (!board.annotated) { annotate(board.tree); board.annotated = true; }
    const Cls = make(DCLogic, content);
    ref.current = new Cls({});
  }
  const inst = ref.current;
  inst._update = force;
  useLayoutEffect(() => {
    const st = document.createElement('style');
    st.textContent = board.css;
    document.head.appendChild(st);
    return () => st.remove();
  }, [board]);
  useEffect(() => {
    if (inst.componentDidMount) inst.componentDidMount();
    return () => {
      inst._update = null;
      if (inst.componentWillUnmount) inst.componentWillUnmount();
    };
  }, [inst]);
  const vals = inst.renderVals();
  return renderNodes(board.tree, vals, 'r', []);
}
