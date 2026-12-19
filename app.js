/* Encuesta anónima · Cuyes de autor · @caja_de_ideas */
(function () {
  "use strict";

  // ── Diseños (editar aquí nombres, ubicación o color) ──────────
  const DISENOS = [
    { id: "01_A2",  archivo: "01_A2_set_bolsillo_espalda_piramide_NEGRA.jpg",            nombre: "Oficina en Llamas (Pirámide · Pecho + Espalda)", ubicacion: "Pecho + Espalda", color: "Negra" },
    { id: "02_A8",  archivo: "02_A8_set_bolsillo_espalda_circulo_COMPUTADOR_NEGRA.jpg",  nombre: "Oficina en Llamas (Círculo · Pecho + Espalda)",  ubicacion: "Pecho + Espalda", color: "Negra" },
    { id: "04_C1",  archivo: "04_C1_creacion_adan_durero_NEGRA.jpg",                     nombre: "La Creación del Cuy (Grabado Clásico)",          ubicacion: "Frente",          color: "Negra" },
    { id: "06_C7",  archivo: "06_C7_creacion_adan_querubines_ESPALDA_NEGRA.jpg",         nombre: "La Creación del Cuy (Querubines · Espalda)",     ubicacion: "Espalda",         color: "Negra" },
    { id: "07_D7",  archivo: "07_D7_this_is_fine_acuarela_HUESO.jpg",                    nombre: "Todo Está Bien (Acuarela)",                      ubicacion: "Frente",          color: "Hueso" },
    { id: "08_D9",  archivo: "08_D9_this_is_fine_NEGRA.jpg",                             nombre: "Todo Está Bien (Oscura)",                        ubicacion: "Frente",          color: "Negra" },
    { id: "09_126", archivo: "09_126_el_grito_NEGRA.jpg",                                nombre: "El Grito del Galeras (Espalda)",                 ubicacion: "Espalda",         color: "Negra" },
    { id: "10_86B", archivo: "10_86B_ah_chichay_NEGRA.jpg",                              nombre: "¡Ah chichay!",                                   ubicacion: "Frente",          color: "Negra" },
    { id: "11_91",  archivo: "11_91_galeras_cafe_NEGRA.jpg",                             nombre: "Café frente al Galeras",                         ubicacion: "Frente",          color: "Negra" },
    { id: "12_136", archivo: "12_136_paramo_frailejones_HUESO.jpg",                      nombre: "Páramo de Frailejones",                          ubicacion: "Frente",          color: "Hueso" },
    { id: "13_82",  archivo: "13_82_arbustos_frailejon_HUESO.jpg",                       nombre: "Cuy entre Arbustos",                             ubicacion: "Frente",          color: "Hueso" },
    { id: "14_97B", archivo: "14_97B_stencil_2x3_6_cuyes_ESPALDA_NEGRA.jpg",             nombre: "6 Modos del Cuy (Espalda)",                      ubicacion: "Espalda",         color: "Negra" },
    { id: "15_95B", archivo: "15_95B_psicodelico_juepuchica_ESPALDA_NEGRA.jpg",          nombre: "¡Juepúchica! Galeras (Espalda)",                 ubicacion: "Espalda",         color: "Negra" },
  ];
  // Versiones parecidas: después de la última tarjeta de cada grupo aparece «¿Cuál prefieres?»
  const GRUPOS = [
    { id: "oficina_llamas", nombre: "Oficina en Llamas",    opciones: [["01_A2", "Pirámide"], ["02_A8", "Círculo"]] },
    { id: "creacion_cuy",   nombre: "La Creación del Cuy",  opciones: [["04_C1", "Grabado"], ["06_C7", "Querubines"]] },
    { id: "todo_esta_bien", nombre: "Todo Está Bien",       opciones: [["07_D7", "Acuarela"], ["08_D9", "Oscura"]] },
  ];
  const RUTA = "assets/mockups/";
  const TEXTOS_ESTRELLAS = ["", "No convence", "Regular", "Está bien", "Me gusta", "Me encanta"];

  // ── Almacenamiento local ──────────────────────────────────────
  const K_SESION = "cuyes_sesion_v1";
  const K_BORRADOR = "cuyes_borrador_v1";
  const K_ENVIADO = "cuyes_enviado_v1";
  const K_PRUEBA = "cuyes_envios_prueba";

  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
  };

  function nuevaSesion() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "s-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
  }
  let sesion = ls.get(K_SESION, null);
  if (!sesion) { sesion = nuevaSesion(); ls.set(K_SESION, sesion); }

  const estado = Object.assign({ votos: {}, preferencias: {}, talla: "", comentario_general: "", contacto: "" }, ls.get(K_BORRADOR, {}));
  estado.preferencias = estado.preferencias || {};
  const guardar = () => ls.set(K_BORRADOR, estado);
  const voto = (id) => (estado.votos[id] = estado.votos[id] || { estrellas: 0, compraria: false, comentario: "" });

  const MODO_PRUEBA =
    typeof APPS_SCRIPT_URL === "undefined" ||
    !/^https:\/\/script\.google(usercontent)?\.com\//.test(APPS_SCRIPT_URL) ||
    /[?&]prueba=1/.test(location.search);
  const MINIMO = typeof MIN_CALIFICADOS === "number" ? MIN_CALIFICADOS : 1;

  // ── Utilidades ────────────────────────────────────────────────
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function partes(nombre) {
    const m = nombre.match(/^(.*?)\s*\((.*)\)$/);
    return m ? { titulo: m[1], sub: m[2] } : { titulo: nombre, sub: "" };
  }
  const ICONO_ESTRELLA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" stroke-linejoin="round"/></svg>';
  const ICONO_CORAZON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" stroke-linejoin="round"/></svg>';

  // ── Render de tarjetas ────────────────────────────────────────
  const cont = $("#disenos");
  $("#total").textContent = DISENOS.length;

  DISENOS.forEach((d, i) => {
    const { titulo, sub } = partes(d.nombre);
    const v = estado.votos[d.id] || {};
    const art = document.createElement("article");
    art.className = "tarjeta";
    art.dataset.id = d.id;
    art.innerHTML = `
      <button class="foto" type="button" aria-label="Ampliar ${esc(d.nombre)}">
        <img src="${RUTA + d.archivo}" alt="Camiseta ${esc(d.color.toLowerCase())}: ${esc(d.nombre)}" width="900" height="900" ${i > 1 ? 'loading="lazy"' : ""} decoding="async">
        <span class="chips"><span class="chip">${esc(d.ubicacion)}</span></span>
        <span class="lupa" aria-hidden="true">⤢</span>
      </button>
      <div class="cuerpo">
        <span class="num">${String(i + 1).padStart(2, "0")} / ${DISENOS.length}</span>
        <h3 class="titulo">${esc(titulo)}</h3>
        <p class="sub"><span class="color"><span class="punto ${d.color.toLowerCase()}"></span>${esc(d.color)}</span>${sub ? " · " + esc(sub) : ""}</p>
        <div class="fila">
          <div class="estrellas" role="radiogroup" aria-label="Califica del 1 al 5">
            ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="estrella" role="radio" data-n="${n}" aria-label="${n} de 5">${ICONO_ESTRELLA}</button>`).join("")}
          </div>
        </div>
        <div class="fila fila2">
          <span class="texto-estrellas"></span>
          <button type="button" class="compraria" aria-pressed="false">${ICONO_CORAZON}<span>Me la compraría</span></button>
        </div>
        <textarea class="comentario" rows="1" maxlength="300" placeholder="¿Qué te gustó o qué le cambiarías?">${esc(v.comentario || "")}</textarea>
      </div>`;
    cont.appendChild(art);
    pintarTarjeta(art);
    const g = GRUPOS.find((g) => g.opciones[g.opciones.length - 1][0] === d.id);
    if (g) cont.appendChild(crearDuelo(g));
  });

  function crearDuelo(g) {
    const sec = document.createElement("section");
    sec.className = "duelo";
    sec.dataset.grupo = g.id;
    sec.innerHTML = `
      <p class="kicker">Versiones parecidas</p>
      <h3>${esc(g.nombre)}: ¿cuál prefieres?</h3>
      <div class="opciones" style="grid-template-columns: repeat(${g.opciones.length}, 1fr)">
        ${g.opciones.map(([id, etq], k) => {
          const d = DISENOS.find((x) => x.id === id);
          return `<button type="button" class="opcion" data-id="${id}" aria-pressed="false">
            <img src="${RUTA + d.archivo}" alt="" loading="lazy" width="300" height="300">
            <span><b>${k + 1}</b> · ${esc(etq)}</span>
          </button>`;
        }).join("")}
      </div>
      <button type="button" class="opcion-igual" data-id="igual" aria-pressed="false">Me da igual</button>`;
    pintarDuelo(sec);
    return sec;
  }
  function pintarDuelo(sec) {
    const elegido = estado.preferencias[sec.dataset.grupo] || "";
    sec.querySelectorAll("[data-id]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === elegido)));
  }

  function pintarTarjeta(art) {
    const v = estado.votos[art.dataset.id] || { estrellas: 0, compraria: false };
    art.querySelectorAll(".estrella").forEach((b) => {
      const n = +b.dataset.n;
      b.classList.toggle("on", n <= v.estrellas);
      b.setAttribute("aria-checked", String(n === v.estrellas));
    });
    $(".texto-estrellas", art).textContent = TEXTOS_ESTRELLAS[v.estrellas] || "";
    $(".compraria", art).setAttribute("aria-pressed", String(!!v.compraria));
    art.classList.toggle("calificada", v.estrellas > 0);
  }

  cont.addEventListener("click", (e) => {
    const op = e.target.closest(".duelo [data-id]");
    if (op) {
      const sec = op.closest(".duelo"), g = sec.dataset.grupo;
      estado.preferencias[g] = estado.preferencias[g] === op.dataset.id ? "" : op.dataset.id;
      pintarDuelo(sec);
      guardar();
      return;
    }
    const art = e.target.closest(".tarjeta");
    if (!art) return;
    const id = art.dataset.id;
    const est = e.target.closest(".estrella");
    if (est) {
      const n = +est.dataset.n;
      const v = voto(id);
      v.estrellas = v.estrellas === n ? 0 : n; // tocar la misma estrella la borra
      if (navigator.vibrate) navigator.vibrate(8);
    } else if (e.target.closest(".compraria")) {
      const v = voto(id);
      v.compraria = !v.compraria;
    } else if (e.target.closest(".foto")) {
      abrirVisor(DISENOS.find((d) => d.id === id));
      return;
    } else return;
    pintarTarjeta(art);
    guardar();
    actualizarContador();
  });

  cont.addEventListener("input", (e) => {
    if (!e.target.classList.contains("comentario")) return;
    voto(e.target.closest(".tarjeta").dataset.id).comentario = e.target.value;
    guardar();
  });

  // ── Cierre ────────────────────────────────────────────────────
  const radios = document.querySelectorAll('input[name="talla"]');
  radios.forEach((r) => {
    r.checked = r.value === estado.talla;
    r.addEventListener("change", () => { estado.talla = r.value; guardar(); });
  });
  const cg = $("#comentario-general"), ct = $("#contacto");
  cg.value = estado.comentario_general || "";
  ct.value = estado.contacto || "";
  cg.addEventListener("input", () => { estado.comentario_general = cg.value; guardar(); });
  ct.addEventListener("input", () => { estado.contacto = ct.value; guardar(); });

  const calificados = () => DISENOS.filter((d) => (estado.votos[d.id] || {}).estrellas > 0);

  function actualizarContador() {
    const n = calificados().length;
    $("#cuenta").textContent = n;
    $("#progreso-relleno").style.width = (n / DISENOS.length) * 100 + "%";
    const ok = n >= MINIMO;
    $("#enviar").disabled = !ok;
    $("#aviso-minimo").textContent = ok
      ? `${n} ${n === 1 ? "diseño calificado" : "diseños calificados"}`
      : MINIMO === 1 ? "Califica al menos un diseño para enviar." : `Califica al menos ${MINIMO} diseños para enviar.`;
    actualizarFlotante();
  }

  // Botón flotante "Ir a enviar" (aparece al calificar y se oculta al llegar al cierre)
  let cierreVisible = false;
  function actualizarFlotante() {
    $("#flotante").hidden = cierreVisible || calificados().length < MINIMO || !$("#gracias").hidden;
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((ent) => { cierreVisible = ent[0].isIntersecting; actualizarFlotante(); }, { rootMargin: "0px 0px -20% 0px" }).observe($("#cierre"));
  }

  // ── Envío ─────────────────────────────────────────────────────
  function armarPayload() {
    const disenos = DISENOS.filter((d) => {
      const v = estado.votos[d.id];
      return v && (v.estrellas > 0 || v.compraria || (v.comentario || "").trim());
    }).map((d) => {
      const v = estado.votos[d.id];
      return { id: d.id, nombre: d.nombre, color: d.color, estrellas: v.estrellas || "", compraria: !!v.compraria, comentario: (v.comentario || "").trim() };
    });
    const valida = (g) => { const el = estado.preferencias[g.id]; return el === "igual" || g.opciones.some((o) => o[0] === el); };
    const preferencias = GRUPOS.filter(valida).map((g) => {
      const el = estado.preferencias[g.id];
      const d = DISENOS.find((x) => x.id === el);
      return { grupo: g.id, grupo_nombre: g.nombre, elegido_id: el, elegido_nombre: d ? d.nombre : "Me da igual" };
    });
    return {
      session_id: sesion,
      preferencias,
      talla: estado.talla || "",
      comentario_general: (estado.comentario_general || "").trim(),
      contacto: (estado.contacto || "").trim(),
      disenos,
    };
  }

  async function enviar(payload) {
    if (MODO_PRUEBA) {
      const lista = ls.get(K_PRUEBA, []);
      lista.push(Object.assign({ fecha: new Date().toISOString() }, payload));
      ls.set(K_PRUEBA, lista);
      console.info("[Modo prueba] Voto guardado localmente:", payload);
      console.table(payload.disenos);
      await new Promise((r) => setTimeout(r, 500));
      return;
    }
    // text/plain + no-cors: sin preflight, funciona en Safari iOS y Chrome Android.
    // La respuesta es opaca; si la red falla, fetch lanza error y se muestra el aviso.
    await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  }

  const btn = $("#enviar");
  btn.addEventListener("click", async () => {
    if (calificados().length < MINIMO) return;
    const err = $("#error");
    err.hidden = true;
    btn.disabled = true;
    btn.textContent = "Enviando…";
    try {
      await enviar(armarPayload());
      ls.set(K_ENVIADO, { fecha: new Date().toISOString() });
      mostrarGracias();
    } catch (e) {
      err.textContent = "No se pudo enviar. Revisa tu conexión e inténtalo otra vez.";
      err.hidden = false;
    } finally {
      btn.textContent = "Enviar mi voto";
      btn.disabled = calificados().length < MINIMO;
    }
  });

  // ── Gracias ───────────────────────────────────────────────────
  function mostrarGracias() {
    const orden = DISENOS.map((d, i) => ({ d, i, v: estado.votos[d.id] || {} }))
      .filter((x) => x.v.estrellas > 0 || x.v.compraria)
      .sort((a, b) => (b.v.estrellas || 0) - (a.v.estrellas || 0) || (b.v.compraria ? 1 : 0) - (a.v.compraria ? 1 : 0) || a.i - b.i)
      .slice(0, 3);
    $("#top").innerHTML = orden.map((x, k) => `
      <li>
        <img src="${RUTA + x.d.archivo}" alt="" width="76" height="76">
        <div>
          <div class="puesto">Favorita #${k + 1}</div>
          <div class="nombre">${esc(x.d.nombre)}</div>
          <div class="detalle">${x.v.estrellas ? "★".repeat(x.v.estrellas) + "☆".repeat(5 - x.v.estrellas) : ""}${x.v.compraria ? " · La comprarías" : ""}</div>
        </div>
      </li>`).join("");
    $("#encuesta").hidden = true;
    $("#barra").hidden = true;
    $("#gracias").hidden = false;
    actualizarFlotante();
    window.scrollTo(0, 0);
  }

  $("#cambiar").addEventListener("click", () => {
    $("#gracias").hidden = true;
    $("#encuesta").hidden = false;
    $("#barra").hidden = false;
    actualizarContador();
    $("#disenos").scrollIntoView();
  });

  $("#compartir").addEventListener("click", async () => {
    const url = location.origin + location.pathname;
    const datos = { title: "Mundo Cuyero · ¿Cuál sale primero?", text: "Ayuda a elegir las camisetas de Mundo Cuyero que salen primero 👇", url };
    try {
      if (navigator.share) { await navigator.share(datos); return; }
      await navigator.clipboard.writeText(url);
      const c = $("#copiado"); c.hidden = false; setTimeout(() => (c.hidden = true), 2500);
    } catch (_) {}
  });

  // ── Visor con zoom ────────────────────────────────────────────
  const visor = $("#visor"), lienzo = $("#visor-lienzo"), vimg = $("#visor-img");
  function abrirVisor(d) {
    vimg.src = RUTA + d.archivo;
    vimg.alt = d.nombre;
    $("#visor-pie").textContent = `${d.nombre} · ${d.ubicacion} · ${d.color} — toca para acercar`;
    lienzo.classList.remove("zoom");
    visor.hidden = false;
    document.body.style.overflow = "hidden";
    history.pushState({ visor: 1 }, "");
  }
  function cerrarVisor(desdeHistorial) {
    if (visor.hidden) return;
    visor.hidden = true;
    document.body.style.overflow = "";
    if (!desdeHistorial && history.state && history.state.visor) history.back();
  }
  vimg.addEventListener("click", (e) => {
    const zoom = !lienzo.classList.contains("zoom");
    const r = vimg.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    lienzo.classList.toggle("zoom", zoom);
    if (zoom) requestAnimationFrame(() => {
      lienzo.scrollLeft = fx * lienzo.scrollWidth - lienzo.clientWidth / 2;
      lienzo.scrollTop = fy * lienzo.scrollHeight - lienzo.clientHeight / 2;
    });
  });
  lienzo.addEventListener("click", (e) => { if (e.target === lienzo) cerrarVisor(); });
  $("#visor-cerrar").addEventListener("click", () => cerrarVisor());
  window.addEventListener("popstate", () => cerrarVisor(true));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") cerrarVisor(); });

  // ── Inicio ────────────────────────────────────────────────────
  if (MODO_PRUEBA) $("#banner-prueba").hidden = false;
  actualizarContador();
  if (ls.get(K_ENVIADO, null) && calificados().length) mostrarGracias();
})();
