'use strict';
const ETAPAS = ['Esqueleto', 'Suspensión', 'Espumado', 'Tapizado', 'Terminado'];
const $ = (i) => document.getElementById(i);
const el = (t, p, ...h) => { const e = document.createElement(t); for (const k in p || {}) { const v = p[k]; if (k.startsWith('on')) e[k] = v; else if (k === 'value' || k === 'checked' || k === 'disabled') e[k] = v; else if (v != null && v !== false) e.setAttribute(k, v === true ? '' : v); } e.append(...h.flat().filter((x) => x != null && x !== false)); return e; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const hoy = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 19).replace('T', ' '); };
let toastT; const toast = (t) => { $('toast').textContent = t; $('toast').className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => $('toast').className = '', 4500); };
const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

/* ───────── Conexión ───────── */
const prueba = /[?&]demo\b/.test(location.search), PROPIA = prueba ? '' : window.APPS_SCRIPT_URL || '';
const conUrl = (c) => ({ ...c, url: prueba ? '' : (c && c.url) || PROPIA });
let cfg = conUrl(ls.get('taller_cfg')), D = null;
const demo = () => !cfg.url;
const buenaUrl = (u) => /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u || '');
{ // enlace para conectar otro celular: #c=...
  const m = location.hash.match(/^#c=(.+)$/);
  if (m) { try { const [url, token] = JSON.parse(atob(decodeURIComponent(m[1]))); if (buenaUrl(url)) { cfg = { ...cfg, url, token: String(token || '') }; ls.set('taller_cfg', cfg); } } catch {} history.replaceState(null, '', location.pathname + '#/'); }
}
async function api(action, p = {}) {
  if (demo()) return demoApi(action, p);
  // text/plain evita la verificación previa que Apps Script no responde
  const r = await fetch(cfg.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...p, action, token: cfg.token, usuario: cfg.nombre || '' }) });
  let j; try { j = await r.json(); } catch { throw Object.assign(new Error('El Apps Script no respondió bien. Revisa que esté implementado con acceso para cualquier usuario.'), { fijo: true }); }
  if (!j.ok) throw Object.assign(new Error(j.error || 'Error del servidor'), { fijo: true, codigo: j.codigo });
  return j.data;
}
const motivo = (e) => e.codigo === 'clave' ? 'El Apps Script todavía pide clave. Pega la versión nueva de Code.gs y publícala.' : e.fijo ? e.message : 'Sin conexión. Inténtalo de nuevo.';
function recibe(d) { D = d; aviso(); if (!demo()) ls.set('taller_datos', d); }

/* Modo de prueba: vive en memoria, no guarda nada */
const DEMO = { esqueletos: [{ ID: 'e-demo1', Nombre: 'Ejemplo: silla huevo', Tipo: 'Silla huevo', Estructura: 'Espaldar fijo', Estado: 'Activo', Actualizado: '2' }, { ID: 'e-demo2', Nombre: 'Ejemplo: sofá de 3 puestos', Tipo: 'Sofá', Estructura: 'Espaldar fijo', Brazo: 'Curvo', Puestos: 3, Ancho: 215, Alto: 86, Fondo: 92, Estado: 'Activo', Actualizado: '1' }],
  productos: [{ ID: 'p-demo1', Nombre: 'Ejemplo: sofá chocolatina', IDEsqueleto: 'e-demo2', Etapa: 'Espumado', Asiento: 'Colchoneta entera', Espaldar: 'Chocolatina', Color: '#5b6f94', Estado: 'Activo', Actualizado: '1' }], fotos: [], enlaces: {},
  opciones: [['Tipo', 'Sofá', 'plantilla=sala'], ['Tipo', 'Sala esquinera', 'plantilla=sala;esquina=derecha'], ['Tipo', 'Silla huevo', 'plantilla=huevo'], ['Tipo', 'Otro', ''], ['Estructura', 'Espaldar fijo', 'espaldar=fijo'], ['Estructura', 'Espaldar reclinable', 'espaldar=reclinable'], ['Brazo', 'Recto', 'brazo=recto'], ['Brazo', 'Curvo', 'brazo=curvo'], ['Brazo', 'Sin brazo', 'brazo=ninguno'], ['Asiento', 'Colchoneta entera', 'entera=si'], ['Asiento', 'Cojín por puesto', 'entera=no'], ['Espaldar', 'Chocolatina', 'textura=cuadros'], ['Espaldar', 'Capitoné', 'textura=capitone'], ['Espaldar', 'Canales', 'textura=canales'], ['Espaldar', 'Liso', 'textura=liso;cojines=no'], ['Espaldar', 'Cojines sueltos', 'textura=liso;cojines=si']].map(([Grupo, Nombre, Modelo3D]) => ({ Grupo, Nombre, Modelo3D })) };
let dm = structuredClone(DEMO); const dimg = {};
async function demoApi(a, p) {
  const t = p.ficha === 'E' ? dm.esqueletos : dm.productos;
  if (a === 'guardar') { const r = t.find((x) => x.ID === p.id); r ? Object.assign(r, p.campos, { Actualizado: hoy() }) : t.push({ ID: p.id, Estado: 'Activo', ...(p.ficha === 'P' ? { Etapa: ETAPAS[0] } : {}), ...p.campos, Actualizado: hoy() }); }
  if (a === 'opcion') dm.opciones.push({ Grupo: p.grupo, Nombre: p.nombre, Modelo3D: '' });
  if (a === 'subirFoto') { dimg[p.id] = [p.mini, p.imagen]; dm.fotos.push({ ID: p.id, Ficha: p.ficha, IDFicha: p.idFicha, Etapa: p.etapa, Fecha: p.fecha }); const r = p.ficha === 'P' && dm.productos.find((x) => x.ID === p.idFicha); if (r && ETAPAS.indexOf(p.etapa) > ETAPAS.indexOf(r.Etapa)) r.Etapa = p.etapa; }
  if (a === 'cambiarFoto') dm.fotos.find((x) => x.ID === p.id).Etapa = p.etapa;
  if (a === 'borrarFoto') dm.fotos = dm.fotos.filter((x) => x.ID !== p.id);
  if (a === 'minis') return Object.fromEntries(p.ids.filter((i) => dimg[i]).map((i) => [i, dimg[i][0]]));
  if (a === 'foto') return dimg[p.id][1];
  return structuredClone(dm);
}

/* ───────── Memoria del aparato: cola de fotos y miniaturas ───────── */
const idb = new Promise((ok) => { let r; try { r = indexedDB.open('osu-taller', 1); } catch { return ok(null); } r.onupgradeneeded = () => { r.result.createObjectStore('cola', { keyPath: 'id' }); r.result.createObjectStore('img'); }; r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); });
const tx = async (s, m, f) => { const d = await idb; if (!d) throw new Error('sin memoria'); return new Promise((ok, no) => { const t = d.transaction(s, m), q = f(t.objectStore(s)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); };
let cola = [], subiendo = false;
async function lee() { try { cola = (await tx('cola', 'readonly', (s) => s.getAll())).filter((x) => x.para === (cfg.url || 'demo')); } catch {} pintaCola(); }
function pintaCola() { const b = $('cola'), n = cola.length; b.hidden = !n; b.textContent = subiendo ? `Subiendo ${n}…` : `${n} sin subir`; }
async function sube() {
  if (subiendo || !cola.length) return; subiendo = true; pintaCola();
  for (const x of [...cola]) {
    const url = cfg.url;
    try { const d = await api('subirFoto', { id: x.id, ficha: x.ficha, idFicha: x.idFicha, etapa: x.etapa, fecha: x.fecha, imagen: x.imagen, mini: x.mini }); if (url !== cfg.url) break; minis.set(x.id, x.mini); recibe(d); cola = cola.filter((c) => c !== x); tx('cola', 'readwrite', (s) => s.delete(x.id)).catch(() => {}); if (!demo()) tx('img', 'readwrite', (s) => s.put(x.mini, x.id)).catch(() => {}); pintaCola(); refresca(); }
    catch (e) { toast(e.fijo ? 'No se subió la foto. ' + motivo(e) : 'Sin conexión. Las fotos quedan guardadas en este aparato y se suben solas al volver la señal.'); if (!e.fijo || e.codigo === 'clave') break; }
  }
  subiendo = false; pintaCola(); if (cola.some((x) => !vistos.has(x.id))) { cola.forEach((x) => vistos.add(x.id)); sube(); }
}
const vistos = new Set();
addEventListener('online', sube); $('cola').onclick = sube; setInterval(() => navigator.onLine && sube(), 60000);
addEventListener('beforeunload', (e) => { if (cola.length && (demo() || enMemoria)) e.preventDefault(); });
let enMemoria = false;

const minis = new Map(); let pide = new Set(), pideT;
function foto(id, alt) { const im = el('img', { alt: alt || '' }); im.hidden = true; const pon = (b) => { im.src = 'data:image/jpeg;base64,' + b; im.hidden = false; }; const q = cola.find((x) => x.id === id), m = q ? q.mini : minis.get(id); if (m) pon(m); else { im.dataset.f = id; pide.add(id); clearTimeout(pideT); pideT = setTimeout(traeMinis, 30); } im._pon = pon; return im; }
async function traeMinis() {
  let ids = [...pide]; pide = new Set(); const listo = (id, b) => { minis.set(id, b); document.querySelectorAll(`img[data-f="${CSS.escape(id)}"]`).forEach((i) => { i._pon(b); delete i.dataset.f; }); };
  if (!demo()) for (const id of ids) { const b = await tx('img', 'readonly', (s) => s.get(id)).catch(() => null); if (b) listo(id, b); }
  ids = ids.filter((i) => !minis.has(i));
  for (let k = 0; k < ids.length; k += 40) { try { const r = await api('minis', { ids: ids.slice(k, k + 40) }); for (const id in r) { listo(id, r[id]); if (!demo()) tx('img', 'readwrite', (s) => s.put(r[id], id)).catch(() => {}); } } catch { return; } }
}
async function jpg(b, max, q) { const k = Math.min(1, max / Math.max(b.width, b.height)), c = el('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q).split(',')[1]; }
async function agrega(files, ficha, idFicha, etapa) {
  let mal = 0;
  for (const f of files) {
    try {
      const b = await createImageBitmap(f), imagen = await jpg(b, 1800, .85); let mini; for (const [m, q] of [[480, .7], [360, .6], [240, .5]]) { mini = await jpg(b, m, q); if (mini.length < 48000) break; }
      const x = { id: 'f' + uid(), para: cfg.url || 'demo', ficha, idFicha, etapa, fecha: hoy(), imagen, mini };
      if (!demo()) await tx('cola', 'readwrite', (s) => s.put(x)).catch(() => { enMemoria = true; }); cola.push(x);
    } catch { mal++; }
  }
  if (mal) toast(mal > 1 ? `${mal} fotos no se pudieron abrir.` : 'Una foto no se pudo abrir. Prueba con JPG.');
  pintaCola(); refresca(); sube();
}

/* ───────── Pantallas ───────── */
const listaDe = (t) => t === 'E' ? D.esqueletos : D.productos;
const busca = (t, id) => listaDe(t).find((x) => x.ID === id);
const fotosDe = (t, id) => [...D.fotos.filter((f) => f.Ficha === t && f.IDFicha === id), ...cola.filter((x) => x.ficha === t && x.idFicha === id && !D.fotos.some((f) => f.ID === x.id)).map((x) => ({ ID: x.id, Etapa: x.etapa, Fecha: x.fecha, espera: true }))];
const portada = (t, x) => { const f = fotosDe(t, x.ID).sort((a, b) => ETAPAS.indexOf(b.Etapa) - ETAPAS.indexOf(a.Etapa) || String(b.Fecha).localeCompare(a.Fecha))[0]; return f || (t === 'P' && x.IDEsqueleto && busca('E', x.IDEsqueleto) ? portada('E', busca('E', x.IDEsqueleto)) : null); };
const opc = (g) => D.opciones.filter((o) => o.Grupo === g);
let filtro = { E: '', P: '' }, texto = '', etapaFoto = {};
async function guarda(t, id, campos) { if (t === 'N') { Object.assign(nuevoD, campos); guardaN(); if (vista && vista.m3) tresD(vista.m3, 'N', nuevoD); refresca(); return true; } const antes = structuredClone(D), x = busca(t, id); if (x) Object.assign(x, campos); try { recibe(await api('guardar', { ficha: t, id, campos })); toast(demo() ? 'Modo de prueba: no se guarda' : 'Guardado'); return true; } catch (e) { D = antes; toast('No se guardó. ' + motivo(e)); return false; } finally { refresca(); } }

/* Salas por partes: "Sala Londres · Parte A · Sofá cama" y "Sala Ferrari · Completa" se enlazan por el nombre de la sala */
const parteDe = (n) => { const m = /^(.+?)\s*·\s*(?:parte\s+([a-z])|(completa))(?![a-záéíóúñ])\s*(?:·\s*(.*))?$/i.exec(String(n || '')); return m && { sala: m[1].trim(), letra: m[3] ? '' : m[2].toUpperCase(), que: (m[4] || '').trim() }; };
const clave = (n) => n.toLowerCase();
const partes = (sala) => D.esqueletos.filter((y) => y.Estado !== 'Archivado').map((y) => ({ y, ...parteDe(y.Nombre) })).filter((q) => q.sala && clave(q.sala) === clave(sala)).sort((a, b) => a.letra.localeCompare(b.letra));
const salaDe = (t, x) => { const e = t === 'P' ? busca('E', x.IDEsqueleto) : x, q = e && parteDe(e.Nombre); return q ? q.sala : ''; };
function cajaSala(t, x, dir) {
  const sala = salaDe(t, x); if (!sala) return null;
  const l = partes(sala), ids = new Set(l.map((q) => q.y.ID)), pr = D.productos.filter((p) => p.Estado !== 'Archivado' && ids.has(p.IDEsqueleto)), b = (k, y, a, c) => el('a', { class: 'btn', href: dir + k + '/' + y.ID, 'aria-current': k === t && y.ID === x.ID && 'true' }, el('b', null, a), c && el('span', null, c));
  const mas = () => { const n = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find((c) => !l.some((q) => q.letra === c)); if (!n) return; nuevoD.Nombre = `${sala} · Parte ${n}`; guardaN(); location.hash = '#/despiece/N/nuevo'; toast(`Arma la Parte ${n} y guárdala en Esqueletos: queda enlazada a ${sala}.`); };
  return el('nav', { class: 'sala', 'aria-label': 'Partes de ' + sala }, el('b', null, sala), el('div', { class: 'partes' }, l.map((q) => b('E', q.y, q.letra ? 'Parte ' + q.letra : 'Completa', q.que)), pr.map((p) => b('P', p, 'Producto', p.Nombre === sala ? '' : p.Nombre)), el('button', { onclick: mas }, 'Agregar parte')));
}
function tarjetaSala(sala, l) { const n = l.filter((q) => q.letra).length, c = l.find((q) => portada('E', q.y)), f = c && portada('E', c.y); return el('a', { class: 'card', href: '#/E/' + l[0].y.ID }, el('div', { class: 'im' }, 'Sin foto', f && foto(f.ID)), el('b', null, sala), el('span', { class: 's' }, (n === 1 ? '1 parte' : n + ' partes') + (l.some((q) => !q.letra) ? ' y completa' : ''))); }
/* Línea del producto, tomada de cómo empieza su nombre */
const LINEAS = [['Salas', /^(m[óo]dulo )?sala/i], ['Sofá camas', /^sof[áa] cama/i], ['Sofás', /^sof[áa]/i], ['Sillas', /^(silla|poltrona)/i], ['Puffs', /^puff/i], ['Cojines', /^coj[íi]n/i], ['Base camas', /^base/i], ['Cabeceros', /^(cabecero|espaldar|piecero)/i], ['Colchones', /^(colch[óo]n|topper)/i]];
const lineaDe = (x) => (LINEAS.find(([, r]) => r.test(x.Nombre)) || ['Otros'])[0];
function tarjeta(t, x) { const f = portada(t, x), n = fotosDe(t, x.ID).length, e = t === 'P' && busca('E', x.IDEsqueleto);
  return el('a', { class: 'card', href: `#/${t}/${x.ID}` }, el('div', { class: 'im' }, 'Sin foto', f && foto(f.ID), t === 'P' && (f || x.Etapa !== 'Esqueleto') && el('i', null, x.Etapa)), el('b', null, x.Nombre), el('span', { class: 's' }, (t === 'E' ? [x.Tipo, x.Estructura === 'Espaldar reclinable' && 'Reclinable'] : [x.Asiento, x.Espaldar, e && !x.Asiento && !x.Espaldar && e.Nombre]).filter(Boolean).join(' · ') || (n === 1 ? '1 foto' : n + ' fotos'))); }
function lista(t) {
  const caja = el('div', { class: 'grid' }), chips = t === 'E' ? opc('Tipo').map((o) => o.Nombre).filter((n) => D.esqueletos.some((x) => x.Tipo === n)) : ['Sin foto', 'En proceso', 'Terminado', ...[...LINEAS.map(([n]) => n), 'Otros'].filter((n) => D.productos.some((x) => x.Estado !== 'Archivado' && lineaDe(x) === n))];
  const pinta = () => { const q = texto.toLowerCase(), l = listaDe(t).filter((x) => x.Estado !== 'Archivado' && (!filtro[t] || (t === 'E' ? x.Tipo === filtro[t] : filtro[t] === 'Sin foto' ? !portada('P', x) : filtro[t] === 'En proceso' ? x.Etapa !== 'Terminado' && !!portada('P', x) : filtro[t] === 'Terminado' ? x.Etapa === 'Terminado' : lineaDe(x) === filtro[t])) && (!q || Object.values(x).join(' ').toLowerCase().includes(q))).sort((a, b) => (t === 'P' ? !!portada('P', b) - !!portada('P', a) : 0) || String(b.Actualizado).localeCompare(String(a.Actualizado)));
    const ya = new Set(); caja.replaceChildren(...l.map((x) => { const q = t === 'E' && !texto && !filtro[t] && parteDe(x.Nombre); if (!q) return tarjeta(t, x); if (ya.has(clave(q.sala))) return null; ya.add(clave(q.sala)); return tarjetaSala(q.sala, partes(q.sala)); }).filter(Boolean)); caja.hidden = !l.length; vacio.hidden = !!l.length; vacio.replaceChildren(el('p', null, q || filtro[t] ? 'Nada coincide con esa búsqueda.' : t === 'E' ? 'Todavía no hay esqueletos. Haz un despiece y guárdalo aquí.' : 'Todavía no hay productos. Haz un despiece y guárdalo aquí.')); };
  const vacio = el('div', { class: 'empty' });
  $('main').replaceChildren(...[el('div', { class: 'row sp' }, el('h1', null, t === 'E' ? 'Esqueletos' : 'Productos'), el('div', { class: 'row' }, el('a', { class: 'btn main', href: '#/despiece/N/nuevo' }, 'Hacer despiece'), el('button', { onclick: () => nuevo(t) }, 'Solo guardar fotos'))),
    el('input', { type: 'search', placeholder: 'Buscar', 'aria-label': 'Buscar', value: texto, oninput: (e) => { texto = e.target.value; pinta(); } }),
    chips.length > 1 && el('div', { class: 'chips' + (t === 'P' ? ' corre' : '') }, ['', ...chips].map((c) => el('button', { 'aria-pressed': String(filtro[t] === c), onclick: () => { filtro[t] = c; lista(t); } }, c || 'Todos'))), caja, vacio].filter(Boolean));
  pinta();
}
function sel(g, v, on, vacio = 'Sin definir') { const l = opc(g).map((o) => o.Nombre); if (v && !l.includes(v)) l.push(v); return el('select', { onchange: (e) => on(e.target.value) }, el('option', { value: '' }, vacio), l.map((n) => { const o = el('option', { value: n }, n); o.selected = n === v; return o; })); }
function elegir(g, titulo, v, on) {
  const l = opc(g).map((o) => o.Nombre); if (v && !l.includes(v)) l.push(v);
  return el('div', { class: 'sec', style: 'gap:8px' }, el('b', null, titulo), el('div', { class: 'chips' }, l.map((n) => el('button', { 'aria-pressed': String(n === v), onclick: () => on(n === v ? '' : n) }, n)),
    el('button', { class: 's', onclick: () => pregunta('Agregar estilo', `${titulo}: nombre del estilo nuevo`, async (n) => { try { recibe(await api('opcion', { grupo: g, nombre: n })); on(n); } catch (e) { toast('No se agregó. ' + motivo(e)); return false; } }) }, 'Agregar otro')));
}
function pregunta(titulo, et, ok) { const i = el('input', { required: true, maxlength: 60 }); dialogo(titulo, [el('label', null, et, i)], 'Agregar', () => ok(i.value.trim())); }
function dialogo(titulo, cuerpo, boton, ok) {
  const d = $('dlg'), b = el('button', { class: 'main' }, boton);
  d.replaceChildren(el('form', { onsubmit: async (e) => { e.preventDefault(); b.disabled = true; const r = await ok(); b.disabled = false; if (r !== false) d.close(); } }, el('h2', null, titulo), cuerpo, el('div', { class: 'row' }, b, el('button', { type: 'button', onclick: () => d.close() }, 'Cancelar')))); d.showModal();
}
function nuevo(t, idE = '') {
  const n = el('input', { required: true, maxlength: 100, placeholder: t === 'E' ? 'Ej.: Sofá Kioto' : 'Ej.: Kioto gris chocolatina' }); let tipo = '', esq = idE;
  const s = t === 'E' ? sel('Tipo', '', (v) => tipo = v) : el('select', { onchange: (e) => esq = e.target.value }, el('option', { value: '' }, 'Sin esqueleto registrado'), D.esqueletos.filter((x) => x.Estado !== 'Archivado').map((x) => { const o = el('option', { value: x.ID }, x.Nombre); o.selected = x.ID === idE; return o; }));
  dialogo(t === 'E' ? 'Nuevo esqueleto' : 'Nuevo producto', [el('label', null, 'Nombre', n), el('label', null, t === 'E' ? 'Tipo de mueble' : 'Esqueleto que usa', s)], 'Crear', async () => {
    const id = t.toLowerCase() + uid(), c = { Nombre: n.value.trim() }; if (!c.Nombre) return false; if (t === 'E') c.Tipo = tipo; else c.IDEsqueleto = esq;
    try { recibe(await api('guardar', { ficha: t, id, campos: c })); location.hash = `#/${t}/${id}`; } catch (e) { toast('No se creó. ' + motivo(e)); return false; } });
}

/* ───────── Despiece ───────── */
const EJEMPLOS = ['Silla huevo', 'Sofá fijo de 3 puestos', 'Sofá reclinable', 'Sofá cama sin brazos', 'Sala esquinera', 'Base cama con cabecero', 'Colchón de resortes'];
// Correcciones que aún no llegan al Sheet: quedan en este aparato hasta que se guarden
let borr = demo() ? {} : ls.get('taller_borr') || {}, guardando = false, borrT;
const lista_ = (s) => { try { const a = JSON.parse(s || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
const todo = (t, x) => lista_(borr[t + x.ID] ?? x.Despiece);
const cambios = (t, x) => todo(t, x).filter((m) => m && m.id !== 'modelo');
/* Un despiece traído de Claude va como primer elemento de la misma columna */
const conModelo = (m, mods) => JSON.stringify(m ? [{ id: 'modelo', texto: 'Despiece hecho desde la foto', modelo: m }, ...mods] : mods);
const propio = (t, x) => { const m = t === 'N' ? { modelo: x.modelo } : todo(t, x).find((y) => y && y.id === 'modelo'); return m && buenModelo(m.modelo) ? m.modelo : null; };
const buenModelo = (m) => !!m && typeof m === 'object' && (Array.isArray(m.piezas) ? m.piezas.length > 0 : ['sala', 'huevo'].includes(m.plantilla) && !!m.parametros && typeof m.parametros === 'object');
const claves = (o) => Object.fromEntries(String(o.Modelo3D || '').split(';').map((s) => s.split('=').map((z) => z.trim())).filter(([a, b]) => a && b));
/* Traduce un despiece traído a las opciones del taller */
function camposDe(m) {
  const op = (g, ...fs) => { for (const f of fs) { const o = opc(g).find((x) => f(claves(x))); if (o) return o.Nombre; } return ''; }, q = m.parametros || {}, c = {};
  if (m.piezas) { const n = String(m.nombre || ''), t = [[/cama/i, 'Base cama'], [/cabecer/i, 'Cabecero'], [/puf/i, 'Puff'], [/./, 'Otro']].find(([e, v]) => e.test(n) && opc('Tipo').some((o) => o.Nombre === v)); c.Tipo = t ? t[1] : ''; [c.Ancho, c.Alto, c.Fondo] = (Array.isArray(m.medidas) ? m.medidas : []).map((v) => Math.round(+v) || ''); }
  else {
    const e = q.esquina === 'izquierda' ? 'derecha' : q.esquina || 'no';
    c.Tipo = m.plantilla === 'huevo' ? op('Tipo', (k) => k.plantilla === 'huevo') : op('Tipo', (k) => k.plantilla === 'sala' && (k.esquina || 'no') === e && (e !== 'no' || (+q.puestos === 1 ? k.puestos === '1' && !k.ancho === (+q.ancho > 125) : !k.puestos)), (k) => k.plantilla === 'sala' && (k.esquina || 'no') === e, (k) => k.plantilla === 'sala');
    c.Estructura = op('Estructura', (k) => k.espaldar === q.espaldar); c.Brazo = op('Brazo', (k) => k.brazo === q.brazo);
    c.Espaldar = op('Espaldar', (k) => k.textura === q.textura && (q.textura !== 'liso' || q.cojinesSueltos == null || k.cojines === (q.cojinesSueltos ? 'si' : 'no')), (k) => k.textura === q.textura);
    c.Ancho = q.ancho; c.Alto = q.alto; c.Fondo = q.fondo; c.Puestos = q.puestos; c.Color = q.color;
  }
  return Object.fromEntries(Object.entries(c).filter(([k, v]) => v != null && v !== '' && (!['Ancho', 'Alto', 'Fondo', 'Puestos'].includes(k) || (+v > 0 && +v <= 1000))));
}
/* Traduce las opciones elegidas al modelo 3D */
function modelo(e, p, N) {
  const MP = p && !N ? propio('P', p) : null, ME = MP ? null : N ? propio('N', p) : e && propio('E', e), M = MP || ME, x = p || e;
  const base = { clave: N ? 'N' : (p ? 'P' : 'E') + x.ID, nombre: x.Nombre, heredados: p && !N && !MP && e ? cambios('E', e) : [], mods: N ? x.mods : p ? cambios('P', p) : cambios('E', e), fase: p ? 3 : 0 };
  if (M && M.piezas) return { ...base, modelo: M, fase: 3 };
  const k = {}, lee = (g, n) => { const o = n && D.opciones.find((y) => y.Grupo === g && y.Nombre === n); if (o) Object.assign(k, claves(o)); };
  if (MP) k.plantilla = M.plantilla; else if (e) { lee('Tipo', e.Tipo); lee('Estructura', e.Estructura); lee('Brazo', e.Brazo); } if (!k.plantilla) return null;
  if (p) { lee('Asiento', p.Asiento); lee('Espaldar', p.Espaldar); }
  const suyo = M && M.plantilla === k.plantilla ? M.parametros : {}, q = { ...suyo, ...k }; delete q.plantilla; delete q.entera; delete q.cojines; if (k.cojines) q.cojinesSueltos = k.cojines === 'si';
  if (!MP && k.plantilla === 'sala') { q.esquina = k.esquina || 'no'; if (k.esquina === 'derecha' && suyo.esquina === 'izquierda') q.esquina = 'izquierda'; }
  if (!MP) for (const [a, b] of [['Ancho', 'ancho'], ['Alto', 'alto'], ['Fondo', 'fondo'], ['Puestos', 'puestos']]) if (+e[a] > 0) q[b] = +e[a];
  if (p && /^#[0-9a-f]{6}$/i.test(p.Color)) q.color = p.Color;
  return { ...base, plantilla: k.plantilla, parametros: q, entera: k.entera === 'si' };
}
let marco = null, vista = null, actual = null, masAbierto = false;
/* Despiece nuevo: se arma aquí y al final se guarda en Esqueletos o en Productos */
const VACIO = () => ({ ID: 'nuevo', Nombre: 'Despiece nuevo', Tipo: 'Sofá', Estructura: 'Espaldar fijo', Brazo: 'Recto', Asiento: 'Cojín por puesto', Espaldar: 'Liso', mods: [] });
let nuevoD = { ...VACIO(), ...(demo() ? {} : ls.get('taller_nuevo')) };
// Fotos con las que se hizo el despiece: se guardan con la ficha
let fotosN = [];
const ponFotos = (l) => { fotosN = l; if (!demo()) tx('img', 'readwrite', (s) => l.length ? s.put(l, 'nuevo') : s.delete('nuevo')).catch(() => {}); };
const limpiaN = () => { nuevoD = VACIO(); guardaN(); ponFotos([]); };
if (!demo()) tx('img', 'readonly', (s) => s.get('nuevo')).then((l) => { if (Array.isArray(l) && l.length && !fotosN.length) { fotosN = l; if (D) refresca(); } }).catch(() => {});
const CLAUDE = 'https://claude.ai/artifact/RfgnzdE3qfFQoWViJgidDo';
async function traeArchivo(f) {
  if (!f) return; if (/^image\//.test(f.type)) { toast('Eso es una foto. Súbela primero en la página de Claude y trae aquí el archivo que descargues.'); return; }
  try { usaDespiece(JSON.parse(await f.text())); } catch { toast('Ese archivo no es un despiece. Usa el que descargas con "Descargar para el taller".'); }
}
function usaDespiece(a) {
  if (!a || a.formato !== 'esencial-despiece' || !buenModelo(a.modelo)) { toast('Ese archivo no es un despiece. Usa el que descargas con "Descargar para el taller".'); return; }
  const mods = Array.isArray(a.mods) ? a.mods : [];
  if (conModelo(a.modelo, mods).length > 44000) { toast('Este despiece tiene demasiado detalle para guardarlo en el Sheet. En la página de Claude, pídele que lo simplifique y descárgalo otra vez.'); return; }
  const pon = async () => {
    const l = [];
    for (const b of (Array.isArray(a.fotos) ? a.fotos : []).slice(0, 3)) try { const im = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + b)).blob()); let mini; for (const [m, q] of [[480, .7], [360, .6], [240, .5]]) { mini = await jpg(im, m, q); if (mini.length < 48000) break; } l.push({ id: 'f' + uid(), fecha: hoy(), imagen: await jpg(im, 1800, .88), mini }); } catch {}
    nuevoD = { ...VACIO(), Tipo: '', Estructura: '', Brazo: '', Asiento: '', Espaldar: '', ...camposDe(a.modelo), Nombre: parteDe(nuevoD.Nombre) ? nuevoD.Nombre : String(a.modelo.nombre || 'Mueble').slice(0, 100), modelo: a.modelo, mods }; guardaN(); ponFotos(l);
    if (location.hash === '#/despiece/N/nuevo') refresca(); else location.hash = '#/despiece/N/nuevo';
    toast('Despiece cargado. Revísalo y guárdalo abajo.');
    setTimeout(() => { if (vista && vista.k === 'D') vista.m3.scrollIntoView({ block: 'start' }); }, 80);
  };
  if (nuevoD.mods.length || nuevoD.modelo) dialogo('¿Reemplazar el despiece nuevo?', [el('p', null, 'El que tienes abierto no se ha guardado y se va a borrar.')], 'Sí, reemplazar', () => { pon(); }); else pon();
}
function cajaFoto() {
  const grande = (f) => { const d = $('ver'); d.replaceChildren(el('div', { class: 'sec' }, el('img', { alt: 'Foto usada para el despiece', src: 'data:image/jpeg;base64,' + f.imagen }), el('div', { class: 'row' }, el('button', { class: 'main', onclick: () => d.close() }, 'Cerrar')))); d.showModal(); };
  return el('div', { class: 'shoot' }, el('b', null, 'Despiece desde una foto'), el('p', { class: 's' }, 'Sube la foto en la página de Claude, descarga el archivo y tráelo aquí.'),
    el('div', { class: 'row' }, el('a', { class: 'btn', href: CLAUDE, target: '_blank', rel: 'noopener' }, '1. Abrir Claude'), el('label', { style: 'position:relative' }, el('input', { type: 'file', class: 'hid', onchange: (e) => { const f = e.target.files[0]; e.target.value = ''; traeArchivo(f); } }), el('span', { class: 'btn cam', style: 'width:100%' }, '2. Subir archivo'))),
    fotosN.length > 0 && el('div', { class: 'tira' }, fotosN.map((f, i) => el('button', { class: 'im', 'aria-label': `Ver foto ${i + 1}`, onclick: () => grande(f) }, el('img', { alt: '', src: 'data:image/jpeg;base64,' + f.mini })))));
}
const guardaN = () => { if (!demo()) ls.set('taller_nuevo', nuevoD); };
const direccion = (t, x) => { const m = t === 'X' ? { clave: 'X' + x, ejemplo: x, fase: 3 } : t === 'N' ? modelo(nuevoD, nuevoD, true) : t === 'E' ? modelo(x) : modelo(busca('E', x.IDEsqueleto), x); return m && 'despiece.html?v=13#m=' + encodeURIComponent(JSON.stringify(m)); };
/* El visor vive en su propia caja: si se volviera a insertar en la página, se recargaría */
function tresD(caja, t, x) {
  const src = direccion(t, x); actual = t === 'X' ? null : { t, id: x.ID };
  if (!src) { marco = null; caja.replaceChildren(el('div', { class: 'empty' }, el('p', null, t === 'P' && !busca('E', x.IDEsqueleto) ? 'Este producto no tiene esqueleto. Abre su ficha y elige cuál usa para ver el despiece.' : t !== 'P' && !x.Tipo ? 'Elige arriba el tipo de mueble para ver el despiece.' : 'Este tipo de mueble todavía no tiene despiece en 3D. Hazlo con su foto en la página de Claude y tráelo aquí, o elige sofá, sala, poltrona o silla huevo.'), t !== 'N' && el('a', { class: 'btn', href: `#/${t}/${x.ID}` }, 'Abrir la ficha'))); return; }
  if (marco && caja.contains(marco)) { if (marco.dataset.s !== src) marco.contentWindow.location.replace(new URL(src, location.href).href); }
  else { marco = el('iframe', { title: 'Despiece en 3D', src }); caja.replaceChildren(marco); }
  marco.dataset.s = src;
}
addEventListener('message', (ev) => {
  if (!marco || ev.source !== marco.contentWindow || ev.origin !== location.origin || !ev.data) return;
  if (ev.data.tipo === 'alto') marco.style.height = Math.min(9000, Math.max(300, +ev.data.alto || 0)) + 'px';
  if (ev.data.tipo === 'archivo') { try { usaDespiece(JSON.parse(ev.data.archivo)); } catch {} return; }
  const nuevoM = ev.data.modelo ? JSON.parse(String(ev.data.modelo)) : null;
  if (ev.data.tipo === 'despiece' && actual && actual.t === 'N') { nuevoD.mods = lista_(String(ev.data.mods)); if (nuevoM) nuevoD.modelo = nuevoM; guardaN(); marco.dataset.s = direccion('N', nuevoD); }
  else if (ev.data.tipo === 'despiece' && actual) { const x = busca(actual.t, actual.id); if (!x) return; borr[actual.t + x.ID] = conModelo(nuevoM || propio(actual.t, x), lista_(String(ev.data.mods))); guardaBorr(); marco.dataset.s = direccion(actual.t, x); clearTimeout(borrT); borrT = setTimeout(subeBorr, 900); }
});
const guardaBorr = () => { if (!demo()) ls.set('taller_borr', borr); };
async function subeBorr() {
  if (guardando) return; guardando = true;
  for (const k of Object.keys(borr)) {
    const v = borr[k], t = k[0], id = k.slice(1); if (!busca(t, id)) continue;
    try {
      const d = await api('guardar', { ficha: t, id, campos: { Despiece: v } }), x = (t === 'E' ? d.esqueletos : d.productos).find((y) => y.ID === id);
      if (!x || String(x.Despiece ?? '') !== v) { toast('El despiece quedó solo en este aparato. Falta publicar la versión nueva de Code.gs.'); break; }
      if (borr[k] === v) delete borr[k]; guardaBorr(); recibe(d); toast(demo() ? 'Modo de prueba: no se guarda' : 'Despiece guardado');
    } catch (e) { toast('El despiece quedó en este aparato y se guardará después. ' + motivo(e)); break; }
  }
  guardando = false; if (Object.keys(borr).some((k) => busca(k[0], k.slice(1))) && !borrE) { borrE = setTimeout(() => { borrE = 0; subeBorr(); }, 30000); }
}
let borrE = 0;
function despiece(t = 'N', id = 'nuevo') {
  const x = t === 'N' ? nuevoD : t === 'X' ? +id : busca(t, id); if (t === 'X' ? !EJEMPLOS[x] : !x) return despiece();
  const vivos = (l) => l.filter((y) => y.Estado !== 'Archivado' || y.ID === id), g = (c) => (v) => guarda(t, id, { [c]: v }), N = t === 'N';
  if (!vista || vista.k !== 'D' || !$('main').contains(vista.cab)) { const d = () => el('div', { class: 'sec' }); vista = { k: 'D', cab: d(), m3: d(), pie: el('div', { class: 'pie' }) }; $('main').replaceChildren(vista.cab, vista.m3, vista.pie); }
  const op = (v, n) => { const o = el('option', { value: v }, n); o.selected = v === t + '/' + id; return o; }, gr = (n, l) => l.length > 0 && el('optgroup', { label: n }, l), fs = N || t === 'X' ? [] : [...fotosDe(t, id), ...(t === 'P' && x.IDEsqueleto ? fotosDe('E', x.IDEsqueleto) : [])];
  const MP = t === 'P' && propio('P', x), M3 = t === 'X' ? null : N || t === 'E' ? propio(t, x) : MP || (busca('E', x.IDEsqueleto) && propio('E', busca('E', x.IDEsqueleto))), libre = !!(M3 && M3.piezas);
  const casillas = libre ? (t === 'P' ? [] : [['Tipo', 'Tipo', 'Tipo']]) : [...(N || t === 'E' ? [['Tipo', 'Tipo', 'Tipo'], ['Estructura', 'Espaldar', 'Estructura'], ['Brazo', 'Brazo', 'Brazo']] : []), ...(N || t === 'P' ? [['Asiento', 'Asiento', 'Asiento'], ['Espaldar', 'Estilo', 'Espaldar']] : [])];
  vista.cab.replaceChildren(...[el('div', { class: 'row sp solo-pc' }, el('h1', null, 'Despiece')), N && cajaFoto(),
    el('label', null, 'Trabajar en', el('select', { onchange: (e) => location.hash = '#/despiece/' + e.target.value }, op('N/nuevo', 'Un despiece nuevo'), gr('Esqueletos guardados', vivos(D.esqueletos).sort((a, b) => a.Nombre.localeCompare(b.Nombre)).map((y) => op('E/' + y.ID, y.Nombre))), gr('Productos guardados', vivos(D.productos).map((y) => op('P/' + y.ID, y.Nombre))), gr('Ejemplos', EJEMPLOS.map((n, i) => op('X/' + i, n)).slice(5)))),
    !N && t !== 'X' && cajaSala(t, x, '#/despiece/'),
    casillas.length > 0 && el('div', { class: 'casillas fila' }, casillas.map(([k, et, gu]) => el('label', null, et, sel(gu, x[k], g(k))))),
    t !== 'X' && el('details', { open: masAbierto, ontoggle: (e) => masAbierto = e.target.open }, el('summary', null, N ? 'Medidas y tela' : t === 'E' ? 'Medidas' : 'Tela'), el('div', { class: 'casillas' }, (N || t === 'E') && !libre && [['Ancho', 'Ancho cm'], ['Alto', 'Alto cm'], ['Fondo', 'Fondo cm'], ['Puestos', 'Puestos']].map(([k, et]) => campo(t, x, k, et, { num: 1 })), (N || t === 'P') && [campo(t, x, 'Tela', 'Tela'), !libre && el('label', null, 'Color', el('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(x.Color) ? x.Color : '#a9a49b', onchange: (e) => g('Color')(e.target.value) }))], N && el('button', { onclick: (e) => { const b = e.target; if (!b.dataset.y) { b.dataset.y = 1; b.textContent = '¿Borrar todo?'; return; } limpiaN(); refresca(); } }, 'Empezar de nuevo'))),
    fs.length > 0 && el('div', { class: 'tira' }, fs.map((f, i) => el('button', { class: 'im', 'aria-label': `Ver foto ${i + 1}, ${f.Etapa}`, onclick: () => abre(f) }, foto(f.ID), el('i', null, f.Etapa)))),
    el('p', { class: 's solo-pc' }, N ? 'Elige cómo es el mueble, separa las piezas y toca la que quieras corregir. Cuando esté listo, guárdalo abajo.' : t === 'X' ? 'Este es un ejemplo. Para cambiarlo y guardarlo, toca Usar este ejemplo.' : 'Toca la pieza que quieras corregir. Los cambios se guardan solos en esta ficha' + (t === 'E' ? ' y pasan a los productos que usan este esqueleto.' : '.'))].filter(Boolean));
  vista.pie.replaceChildren(...(N ? [el('button', { class: 'main', onclick: () => guardarComo('E') }, 'Guardar en Esqueletos'), el('button', { class: 'main', onclick: () => guardarComo('P') }, 'Guardar en Productos')]
    : t === 'X' ? [el('button', { class: 'main', onclick: () => marco && marco.contentWindow.postMessage({ tipo: 'pide' }, location.origin) }, 'Usar este ejemplo')] : [el('a', { class: 'btn', href: `#/${t}/${id}` }, 'Abrir su ficha'), el('button', { onclick: () => { const e = t === 'P' ? busca('E', x.IDEsqueleto) || {} : x, toma = (o, l) => Object.fromEntries(l.filter((k) => o[k] != null && o[k] !== '').map((k) => [k, o[k]])); nuevoD = { ...VACIO(), ...toma(e, ['Tipo', 'Estructura', 'Brazo', 'Puestos', 'Ancho', 'Alto', 'Fondo']), ...(MP ? camposDe(MP) : {}), ...(t === 'P' ? toma(x, ['Asiento', 'Espaldar', 'Tela', 'Color']) : {}), modelo: M3 || undefined, mods: [...(e.ID && !MP ? cambios('E', e) : []), ...(t === 'P' ? cambios('P', x) : [])] }; guardaN(); location.hash = '#/despiece/N/nuevo'; ponFotos([]); toast('Copia lista. Cámbiala y guárdala como uno nuevo.'); } }, 'Copiar para hacer otro')]));
  tresD(vista.m3, t, x);
}
function guardarComo(t) {
  const n = el('input', { required: true, maxlength: 100, value: nuevoD.Nombre === VACIO().Nombre ? '' : nuevoD.Nombre, placeholder: t === 'E' ? 'Ej.: Sofá Bogotá' : 'Ej.: Bogotá gris chocolatina' }); let esq = '';
  const s = el('select', { onchange: (e) => esq = e.target.value }, el('option', { value: '' }, 'Guardar también este esqueleto'), D.esqueletos.filter((x) => x.Estado !== 'Archivado').map((x) => el('option', { value: x.ID }, x.Nombre)));
  dialogo(t === 'E' ? 'Guardar en Esqueletos' : 'Guardar en Productos', [el('label', null, 'Nombre', n), t === 'P' && el('label', null, 'Esqueleto', s), el('p', { class: 's' }, t === 'E' ? 'Se guardan la estructura, las medidas y tus correcciones. El asiento, el estilo y la tela se guardan con cada producto.' : propio('N', nuevoD) ? 'Si eliges un esqueleto ya guardado, el producto conserva este despiece completo.' : 'Si eliges un esqueleto ya guardado, el producto toma el tipo, el brazo y las medidas de ese.')].filter(Boolean), 'Guardar', async () => {
    const nom = n.value.trim(), d = nuevoD, de = (l) => Object.fromEntries(l.filter((k) => d[k] != null && d[k] !== '').map((k) => [k, d[k]])); if (!nom) return false;
    // ids fijos: si se corta la señal y se repite, no se duplica
    d.idE = d.idE || 'e' + uid(); d.idP = d.idP || 'p' + uid(); guardaN();
    const delEsq = (m) => m.capa === 'esqueleto' || m.capa === 'suspension', E = { Nombre: nom, ...de(['Tipo', 'Estructura', 'Brazo', 'Puestos', 'Ancho', 'Alto', 'Fondo']) }, M = propio('N', d), libre = !!(M && M.piezas);
    try {
      if (t === 'E') recibe(await api('guardar', { ficha: 'E', id: d.idE, campos: { ...E, Despiece: conModelo(M, d.mods) } }));
      else {
        if (!esq) recibe(await api('guardar', { ficha: 'E', id: d.idE, campos: { ...E, Despiece: conModelo(M, libre ? d.mods : d.mods.filter(delEsq)) } }));
        recibe(await api('guardar', { ficha: 'P', id: d.idP, campos: { Nombre: nom, IDEsqueleto: esq || d.idE, ...de(['Asiento', 'Espaldar', 'Tela', 'Color']), Despiece: esq ? conModelo(M, d.mods) : JSON.stringify(libre ? [] : d.mods.filter((m) => !delEsq(m))) } }));
      }
    } catch (e) { toast('No se guardó. ' + motivo(e)); return false; }
    const id = t === 'E' ? d.idE : d.idP, hayFotos = fotosN.length > 0;
    for (const f of fotosN) { const x = { ...f, etapa: t === 'E' ? 'Esqueleto' : 'Terminado', para: cfg.url || 'demo', ficha: t, idFicha: id }; if (!demo()) await tx('cola', 'readwrite', (s) => s.put(x)).catch(() => { enMemoria = true; }); cola.push(x); }
    limpiaN(); pintaCola(); sube(); location.hash = `#/${t}/${id}`; if (hayFotos) toast('Guardado con su foto.'); else toast(t === 'E' ? 'Guardado en Esqueletos. Ahora puedes tomarle fotos.' : esq ? 'Guardado en Productos. Ahora puedes tomarle fotos.' : 'Guardado en Productos y en Esqueletos. Ahora puedes tomarle fotos.');
  });
}
function fotos(t, x) {
  const l = fotosDe(t, x.ID), k = t + x.ID, et = etapaFoto[k] = etapaFoto[k] || (t === 'E' ? 'Esqueleto' : x.Etapa || 'Esqueleto');
  const inp = (c, txt, cls) => { const i = el('input', { type: 'file', accept: 'image/*', class: 'hid', capture: c && 'environment', multiple: !c, onchange: (e) => { const f = [...e.target.files]; e.target.value = ''; agrega(f, t, x.ID, etapaFoto[k]); } }); return el('label', { style: 'position:relative' }, i, el('span', { class: 'btn ' + cls, style: 'width:100%' }, txt)); };
  return el('div', { class: 'sec' }, el('div', { class: 'shoot' }, el('b', null, '¿En qué etapa está?'), el('div', { class: 'chips' }, ETAPAS.map((e) => el('button', { 'aria-pressed': String(e === et), onclick: () => { etapaFoto[k] = e; refresca(); } }, e))), el('div', { class: 'row' }, inp(true, 'Tomar foto', 'cam'), inp(false, 'Elegir de la galería', ''))),
    ETAPAS.filter((e) => l.some((f) => f.Etapa === e)).map((e) => el('div', { class: 'sec', style: 'gap:8px' }, el('h2', null, e), el('div', { class: 'shots' }, l.filter((f) => f.Etapa === e).map((f, i) => el('button', { class: 'im', 'aria-label': `Ver foto ${i + 1} de ${e}`, onclick: () => abre(f) }, foto(f.ID), f.espera && el('i', null, 'Por subir')))))));
}
const campo = (t, x, k, et, p = {}) => el('label', null, et, el(p.area ? 'textarea' : 'input', { value: x[k] ?? '', inputmode: p.num && 'decimal', type: p.type, maxlength: p.area ? 3000 : 100, onchange: (e) => { const v = e.target.value.trim(); if (k === 'Nombre' && !v) { e.target.value = x[k]; return; } if (p.num && v && !(+v.replace(',', '.') >= 0)) { toast(`${et} debe ser un número.`); e.target.value = x[k] ?? ''; return; } guarda(t, x.ID, { [k]: p.num && v ? +v.replace(',', '.') : v }); } }));
function ficha(t, id) {
  const x = busca(t, id); if (!x) { $('main').replaceChildren(el('div', { class: 'empty' }, el('p', null, 'Esta ficha no existe o fue borrada del Sheet.'), el('a', { class: 'btn', href: t === 'E' ? '#/esqueletos' : '#/productos' }, 'Volver'))); return; }
  const g = (k) => (v) => guarda(t, id, { [k]: v }), arch = x.Estado === 'Archivado'; let izq, der;
  const fin = [campo(t, x, 'Notas', t === 'P' ? 'Descripción y notas' : 'Notas', { area: true }), el('button', { class: arch ? '' : 'bad', onclick: () => guarda(t, id, { Estado: arch ? 'Activo' : 'Archivado' }) }, arch ? 'Volver a activar' : 'Archivar')];
  if (t === 'E') {
    const pr = D.productos.filter((p) => p.IDEsqueleto === id && p.Estado !== 'Archivado');
    izq = [cajaSala(t, x, '#/'), fotos(t, x), el('div', { class: 'sec' }, el('div', { class: 'row sp' }, el('h2', null, 'Productos con este esqueleto'), el('button', { class: 'main', onclick: () => nuevo('P', id) }, 'Armar producto')), pr.length ? el('div', { class: 'grid' }, pr.map((p) => tarjeta('P', p))) : el('p', { class: 's' }, 'Ninguno todavía. Un mismo esqueleto puede tener varios, con distinta colchoneta o estilo.'))];
    der = [campo(t, x, 'Nombre', 'Nombre'), el('label', null, 'Tipo de mueble', sel('Tipo', x.Tipo, g('Tipo'))), el('div', { class: 'f3', style: 'grid-template-columns:repeat(2,minmax(0,1fr))' }, el('label', null, 'Espaldar', sel('Estructura', x.Estructura, g('Estructura'))), el('label', null, 'Brazo', sel('Brazo', x.Brazo, g('Brazo')))), el('div', { class: 'f3', style: 'grid-template-columns:repeat(4,minmax(0,1fr))' }, campo(t, x, 'Ancho', 'Ancho', { num: 1 }), campo(t, x, 'Alto', 'Alto', { num: 1 }), campo(t, x, 'Fondo', 'Fondo', { num: 1 }), campo(t, x, 'Puestos', 'Puestos', { num: 1 })), el('p', { class: 's' }, 'Medidas en centímetros.'), ...fin];
  } else {
    const e = busca('E', x.IDEsqueleto), fe = e ? fotosDe('E', e.ID) : [];
    izq = [cajaSala(t, x, '#/'), fotos(t, x), e && el('div', { class: 'sec' }, el('div', { class: 'row sp' }, el('h2', null, 'Su esqueleto'), el('a', { href: '#/E/' + e.ID }, e.Nombre)), fe.length ? el('div', { class: 'shots' }, fe.map((f, i) => el('button', { class: 'im', 'aria-label': `Ver foto ${i + 1} del esqueleto`, onclick: () => abre(f) }, foto(f.ID)))) : el('p', { class: 's' }, 'Este esqueleto no tiene fotos.'))];
    der = [campo(t, x, 'Nombre', 'Nombre'), el('label', null, 'Esqueleto que usa', el('select', { onchange: (ev) => guarda(t, id, { IDEsqueleto: ev.target.value }) }, el('option', { value: '' }, 'Sin esqueleto registrado'), D.esqueletos.filter((q) => q.Estado !== 'Archivado' || q.ID === x.IDEsqueleto).map((q) => { const o = el('option', { value: q.ID }, q.Nombre); o.selected = q.ID === x.IDEsqueleto; return o; }))),
      elegir('Asiento', 'Asiento', x.Asiento, g('Asiento')), elegir('Espaldar', 'Estilo del espaldar', x.Espaldar, g('Espaldar')), el('div', { class: 'f3' }, campo(t, x, 'Tela', 'Tela'), el('label', null, 'Color', el('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(x.Color) ? x.Color : '#a9a49b', onchange: (ev) => guarda(t, id, { Color: ev.target.value }) })), campo(t, x, 'Pedido', 'N.º de pedido')), el('label', null, 'Etapa actual', el('select', { onchange: (ev) => { delete etapaFoto[t + id]; guarda(t, id, { Etapa: ev.target.value }); } }, ETAPAS.map((n) => { const o = el('option', { value: n }, n); o.selected = n === x.Etapa; return o; }))), ...fin];
  }
  const k = t + id; if (!vista || vista.k !== k || !$('main').contains(vista.izq)) { const d = () => el('div', { class: 'sec' }); vista = { k, cab: el('div', { class: 'row sp' }), izq: d(), a: d() }; $('main').replaceChildren(vista.cab, el('div', { class: 'two' }, vista.izq, vista.a)); }
  const y = scrollY; vista.cab.replaceChildren(el('h1', null, x.Nombre), el('a', { class: 'btn main', href: `#/despiece/${t}/${id}` }, 'Ver despiece'), el('a', { href: t === 'E' ? '#/esqueletos' : '#/productos' }, t === 'E' ? 'Todos los esqueletos' : 'Todos los productos')); vista.izq.replaceChildren(...izq.filter(Boolean)); vista.a.replaceChildren(...der.filter(Boolean)); if (scrollY !== y) scrollTo(0, y);
}
async function abre(f) {
  const d = $('ver'), im = el('img', { alt: `Foto de ${f.Etapa}`, src: 'data:image/jpeg;base64,' + ((cola.find((x) => x.id === f.ID) || {}).imagen || minis.get(f.ID) || '') }), baja = el('a', { class: 'btn', download: (f.Archivo || 'foto') }, 'Descargar'); baja.hidden = true;
  d.replaceChildren(el('div', { class: 'sec' }, im, el('div', { class: 'row' }, el('button', { class: 'main', onclick: () => d.close() }, 'Cerrar'), baja, /^https:\/\/(drive|docs)\.google\.com\//.test(f.Enlace || '') && el('a', { class: 'btn', href: f.Enlace, target: '_blank', rel: 'noopener' }, 'Abrir en Drive'),
    !f.espera && el('select', { 'aria-label': 'Etapa de la foto', style: 'width:auto', onchange: async (e) => { try { recibe(await api('cambiarFoto', { id: f.ID, etapa: e.target.value })); toast('Etapa cambiada'); refresca(); } catch (er) { toast('No se cambió. ' + motivo(er)); } } }, ETAPAS.map((n) => { const o = el('option', { value: n }, n); o.selected = n === f.Etapa; return o; })),
    f.espera && el('button', { class: 'bad', onclick: () => { cola = cola.filter((x) => x.id !== f.ID); tx('cola', 'readwrite', (s) => s.delete(f.ID)).catch(() => {}); d.close(); pintaCola(); refresca(); } }, 'Descartar'),
    !f.espera && el('button', { class: 'bad', onclick: async (e) => { const b = e.target; if (!b.dataset.y) { b.dataset.y = 1; b.textContent = '¿Seguro? Borrar'; return; } b.disabled = true; try { recibe(await api('borrarFoto', { id: f.ID })); d.close(); toast('Foto enviada a la papelera de Drive'); refresca(); } catch (er) { b.disabled = false; toast('No se borró. ' + motivo(er)); } } }, 'Borrar')), el('p', { class: 's' }, [f.Fecha, f.Usuario].filter(Boolean).join(' · ')))); d.showModal();
  if (!f.espera) try { const b = await api('foto', { id: f.ID }); im.src = baja.href = 'data:image/jpeg;base64,' + b; baja.hidden = false; } catch (e) { toast('No se cargó la foto completa. ' + motivo(e)); }
}

/* ───────── Conexión: formulario ───────── */
$('cfg').onclick = () => {
  const u = el('input', { value: cfg.url || '', placeholder: 'https://script.google.com/macros/s/…/exec' }), k = el('input', { value: cfg.token || '', autocomplete: 'off' }), n = el('input', { value: cfg.nombre || '', maxlength: 60 });
  dialogo('Conexión', [el('label', null, 'Tu nombre', n), el('details', null, el('summary', { style: 'cursor:pointer;padding:10px 0' }, 'Opciones avanzadas'), el('div', { class: 'sec' }, el('label', null, 'Dirección del Apps Script', u), el('label', null, 'Clave (por ahora no se usa)', k))), D && !demo() && el('div', { class: 'row' }, el('button', { type: 'button', onclick: async () => { const l = location.origin + location.pathname + (cfg.token || cfg.url !== PROPIA ? '#c=' + encodeURIComponent(btoa(JSON.stringify([cfg.url, cfg.token || '']))) : ''); try { await navigator.clipboard.writeText(l); toast('Enlace copiado. Quien lo tenga puede ver y cambiar todo.'); } catch { prompt('Copia este enlace', l); } } }, 'Copiar enlace para otro celular'), D.enlaces.sheet && el('a', { href: D.enlaces.sheet, target: '_blank', rel: 'noopener' }, 'Abrir el Sheet'), D.enlaces.carpeta && el('a', { href: D.enlaces.carpeta, target: '_blank', rel: 'noopener' }, 'Abrir las fotos'))], 'Guardar', async () => {
    const c = conUrl({ url: u.value.trim(), token: k.value.trim(), nombre: n.value.trim() }); if (c.url && !buenaUrl(c.url)) { toast('La dirección debe empezar por https://script.google.com/macros/s/ y terminar en /exec.'); return false; }
    const v = cfg; cfg = c; try { const d = await api('datos'); recibe(d); ls.set('taller_cfg', { ...cfg, url: cfg.url === PROPIA ? '' : cfg.url }); minis.clear(); await lee(); aviso(); refresca(); sube(); toast(demo() ? 'Modo de prueba' : 'Conectado'); } catch (e) { cfg = v; toast(motivo(e)); return false; } });
};
function aviso(t) { $('aviso').textContent = t || 'Modo de prueba: nada se guarda. Quita ?demo de la dirección para usar los datos reales.'; $('aviso').hidden = !t && !demo(); }

/* ───────── Navegación ───────── */
let ultima = '', tocando = false, pendiente = false; const luego = () => setTimeout(() => pendiente && refresca(), 60);
addEventListener('pointerdown', () => tocando = true, true); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { tocando = false; luego(); }, true); addEventListener('focusout', luego);
function refresca() {
  if (!D) return; const m = location.hash.match(/^#\/([EP])\/([\w-]+)$/), z = location.hash.match(/^(?:#\/?|#\/despiece(?:\/([NEPX])\/([\w-]+))?)?$/), t = m ? m[1] : z ? 'D' : location.hash === '#/productos' ? 'P' : 'E';
  document.querySelectorAll('nav a').forEach((a) => a.dataset.t === t ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (ultima !== location.hash) { const sigue = !!z && !!vista && vista.k === 'D' && $('main').contains(vista.cab); ultima = location.hash; texto = ''; if (!sigue) { marco = null; actual = null; scrollTo(0, 0); } }
  else { // no borrar lo que alguien está escribiendo ni quitar un botón que se está tocando
    const a = document.activeElement; if (tocando) { pendiente = true; return; }
    if (a && $('main').contains(a) && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT' && !/file|color/.test(a.type))) { pendiente = true; return; }
  }
  pendiente = false;
  z ? despiece(z[1], z[2]) : m ? ficha(t, m[2]) : lista(t);
}
addEventListener('hashchange', refresca);
(async () => {
  D = demo() ? null : ls.get('taller_datos'); aviso(); await lee(); if (D) refresca(); else $('main').replaceChildren(el('p', { class: 's' }, 'Cargando…'));
  try { recibe(await api('datos')); aviso(); refresca(); sube(); if (Object.keys(borr).length) subeBorr(); } catch (e) { aviso(D ? 'Mostrando lo último que se cargó. ' + motivo(e) : motivo(e)); if (!D) $('main').replaceChildren(el('div', { class: 'empty' }, el('p', null, 'No se pudieron cargar los datos.'), el('button', { onclick: () => location.reload() }, 'Reintentar'))); }
})();
