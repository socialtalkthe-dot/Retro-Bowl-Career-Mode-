/*
 * Performance fix for everyone: the engine asks the graphics chip for its
 * depth and colour write masks every time it clears the screen. That question
 * makes the browser wait for the GPU, which stalls phones and older laptops.
 * The answers only change through depthMask and colorMask, so remember them.
 * Nothing looks different.
 */
(function () {
  'use strict';
  var DEPTH = 0x0B72, COLOR = 0x0C23;
  [window.WebGLRenderingContext, window.WebGL2RenderingContext].forEach(function (Type) {
    if (!Type) return;
    var proto = Type.prototype, states = new WeakMap();
    var get = proto.getParameter, depth = proto.depthMask, color = proto.colorMask;
    function state(gl) {
      var s = states.get(gl);
      if (!s) {
        states.set(gl, s = {});
        if (gl.canvas && gl.canvas.addEventListener)
          gl.canvas.addEventListener('webglcontextlost', function () { states.delete(gl); });
      }
      return s;
    }
    proto.depthMask = function (flag) { state(this).d = !!flag; return depth.apply(this, arguments); };
    proto.colorMask = function (r, g, b, a) { state(this).c = [!!r, !!g, !!b, !!a]; return color.apply(this, arguments); };
    proto.getParameter = function (name) {
      if (name !== DEPTH && name !== COLOR) return get.apply(this, arguments);
      var s = state(this);
      if (name === DEPTH) { if (s.d === undefined) s.d = get.call(this, DEPTH); return s.d; }
      if (!s.c) s.c = Array.prototype.slice.call(get.call(this, COLOR) || [true, true, true, true]);
      return s.c.slice();
    };
  });
})();
