/* white1 (2027-01-02, owner order): car enters the garage WHITE on the
   light stage (black car on black hid shell leaks). Sets the merged
   body_paint material color to white once per loaded car mesh; doors
   share that material. Repainting in PAINTS after load still works
   (same mesh is never forced twice). No geometry touched. */
(function () {
  'use strict';
  if (window.__wotanWhitePaint) return;
  window.__wotanWhitePaint = true;
  var THREE = null, scenes = [], done = {};
  function capture() {
    if (!THREE || THREE.Object3D.prototype.__wotanWhiteHook) return;
    var orig = THREE.Object3D.prototype.add;
    THREE.Object3D.prototype.add = function () {
      var r = orig.apply(this, arguments);
      try {
        var reg = function (x) {
          var root = x;
          while (root && root.parent) root = root.parent;
          if (root && root.isScene && scenes.indexOf(root) < 0) scenes.push(root);
        };
        reg(this);
        for (var i = 0; i < arguments.length; i++) reg(arguments[i]);
      } catch (e) {}
      return r;
    };
    THREE.Object3D.prototype.__wotanWhiteHook = true;
  }
  function scan() {
    scenes.forEach(function (sc) {
      sc.traverse(function (o) {
        if (!o.isMesh || o.name !== 'body_paint' || done[o.uuid]) return;
        done[o.uuid] = true;
        var mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(function (m) {
          if (m && m.color && m.color.setHex) m.color.setHex(0xf4f4f6);
        });
      });
    });
  }
  import('three').then(function (m) {
    THREE = m; capture(); scan();
    setInterval(scan, 500);
  }).catch(function () {});
})();
