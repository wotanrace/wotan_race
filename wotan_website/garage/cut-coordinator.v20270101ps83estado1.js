/* ps83 shared cut coordinator: doors / hood / trunk all cut triangles
   out of the same fused meshes (body_paint, glass, ...). Each module
   used to swap/collapse geometry on its own, so opening two at once
   restored the other one's cut (or corrupted its saved indices).
   This coordinator is the single owner of geometry swapping:
   - register(owner, mesh, triIndices, active): owner declares the
     triangle indices (in the mesh's ORIGINAL geometry) it removes.
   - setActive(owner, bool): doors are active from install (the literal
     door replaces the fused skin even closed); hood/trunk activate on
     open and deactivate after the close animation finishes.
   - unregister(owner): car swap / detach.
   The visible geometry is always orig-minus-union(active owners),
   rebuilt with material groups preserved; when no owner is active the
   original geometry object is restored untouched. Modules that find
   no window.__wotanCut keep their legacy solo behaviour.
   Load order: this file BEFORE doors/hood/trunk modules. */
(function () {
  'use strict';
  if (window.__wotanCut) return;
  var entries = []; /* {mesh, orig, cut, owners:{owner:{tris:Set,active}}} */

  function entryFor(mesh) {
    for (var i = 0; i < entries.length; i++)
      if (entries[i].mesh === mesh) return entries[i];
    var e = { mesh: mesh, orig: mesh.geometry, cut: null, owners: {} };
    entries.push(e);
    return e;
  }

  function triCount(geo) {
    if (geo.index) return geo.index.count / 3;
    return geo.attributes.position.count / 3;
  }

  function buildCut(e, removed) {
    var geo = e.orig;
    var idx = geo.index ? geo.index.array : null;
    var total = triCount(geo);
    var groups = (geo.groups && geo.groups.length)
      ? geo.groups : [{ start: 0, count: total * 3, materialIndex: 0 }];
    var keep = [], newGroups = [];
    groups.forEach(function (g) {
      var start = keep.length;
      var end = Math.min(total, (g.start + g.count) / 3);
      for (var t = Math.floor(g.start / 3); t < end; t++) {
        if (removed.has(t)) continue;
        for (var k = 0; k < 3; k++) keep.push(idx ? idx[t * 3 + k] : t * 3 + k);
      }
      if (keep.length > start)
        newGroups.push({ start: start, count: keep.length - start,
                         materialIndex: g.materialIndex });
    });
    var cut = geo.clone();
    cut.setIndex(keep);
    cut.groups = newGroups;
    cut.userData = cut.userData || {};
    cut.userData.wotanCutRemoved = removed.size;
    cut.userData.wotanCutOwners = Object.keys(e.owners).filter(function (o) {
      return e.owners[o].active;
    });
    return cut;
  }

  function recompute(e) {
    /* external geometry swap (car change): adopt as new original and
       drop stale owners; modules re-register on their next attach */
    if (e.mesh.geometry !== e.orig && e.mesh.geometry !== e.cut) {
      e.orig = e.mesh.geometry;
      e.owners = {};
      if (e.cut) { e.cut.dispose && e.cut.dispose(); e.cut = null; }
      return;
    }
    var removed = new Set();
    Object.keys(e.owners).forEach(function (o) {
      var ow = e.owners[o];
      if (ow.active) ow.tris.forEach(function (t) { removed.add(t); });
    });
    if (!removed.size) {
      if (e.mesh.geometry === e.cut) e.mesh.geometry = e.orig;
      if (e.cut) { e.cut.dispose && e.cut.dispose(); e.cut = null; }
      return;
    }
    var cut = buildCut(e, removed);
    if (e.cut) e.cut.dispose && e.cut.dispose();
    e.cut = cut;
    e.mesh.geometry = cut;
  }

  function register(owner, mesh, tris, active) {
    if (!mesh || !mesh.geometry || !tris || !tris.length) return 0;
    var e = entryFor(mesh);
    if (e.mesh.geometry !== e.orig && e.mesh.geometry !== e.cut) {
      /* stale entry from a previous car on a reused mesh object */
      e.orig = e.mesh.geometry; e.owners = {}; e.cut = null;
    }
    e.owners[owner] = { tris: new Set(tris), active: !!active };
    recompute(e);
    return e.owners[owner].tris.size;
  }

  function setActive(owner, active) {
    entries.forEach(function (e) {
      if (e.owners[owner] && e.owners[owner].active !== !!active) {
        e.owners[owner].active = !!active;
        recompute(e);
      }
    });
  }

  function unregister(owner) {
    entries.forEach(function (e) {
      if (e.owners[owner]) { delete e.owners[owner]; recompute(e); }
    });
    entries = entries.filter(function (e) {
      return Object.keys(e.owners).length > 0;
    });
  }

  function state() {
    return entries.map(function (e) {
      var removed = new Set();
      var owners = {};
      Object.keys(e.owners).forEach(function (o) {
        owners[o] = { tris: e.owners[o].tris.size, active: e.owners[o].active };
        if (e.owners[o].active)
          e.owners[o].tris.forEach(function (t) { removed.add(t); });
      });
      return { mesh: e.mesh.name || '', origTris: triCount(e.orig),
               visibleTris: triCount(e.mesh.geometry),
               removedUnion: removed.size,
               cutApplied: e.mesh.geometry === e.cut && !!e.cut,
               owners: owners };
    });
  }

  /* ps83-corte-modulo addition: modules installing AFTER another owner
     already cut the mesh must match/register triangle indices against
     the ORIGINAL geometry, not the visible cut clone. */
  function origGeometry(mesh) {
    for (var i = 0; i < entries.length; i++)
      if (entries[i].mesh === mesh) return entries[i].orig;
    return mesh ? mesh.geometry : null;
  }

  /* ps83-estado-aberto: isManaged existia no coordenador portas-ext e
     foi substituido por origGeometry nesta copia; sem ele o scan das
     portas le o rebuild da uniao (capo/malas) como troca de carro,
     desmonta e perde o estado aberto. Os dois coexistem. */
  function isManaged(mesh) {
    for (var i = 0; i < entries.length; i++)
      if (entries[i].mesh === mesh)
        return mesh.geometry === entries[i].orig ||
               mesh.geometry === entries[i].cut;
    return false;
  }

  window.__wotanCut = { register: register, setActive: setActive,
                        unregister: unregister, state: state,
                        origGeometry: origGeometry, isManaged: isManaged };
})();
