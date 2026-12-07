window.PokiSDK = {
  init: function () { return Promise.resolve(); },
  gameLoadingStart: function () {},
  gameLoadingProgress: function () {},
  gameLoadingFinished: function () {},
  gameplayStart: function () {},
  gameplayStop: function () {},
  commercialBreak: function () { return Promise.resolve(); },
  rewardedBreak: function () { return Promise.resolve(true); },
  displayAd: function () {},
  destroyAd: function () {},
  happyTime: function () {},
  setDebug: function () {},
  measure: function () {},
  captureError: function () {},
  sendHighscore: function () {},
  enableAutoAdTimer: function () {}
};

function poki_init_raw() { return 0; }
function poki_is_blocked() { return 0; }
function poki_commercial_break(cb) {
  if (typeof cb === 'function') setTimeout(function () { try { cb(); } catch (e) {} }, 10);
}
function poki_rewarded_break(cb) {
  if (typeof cb === 'function') setTimeout(function () { try { cb(true); } catch (e) {} }, 10);
}
function poki_commercial_break_raw(cb) {
  if (typeof cb === 'function') setTimeout(function () { try { cb(true); } catch (e) {} }, 10);
  return 0;
}
function poki_rewarded_break_raw(cb) {
  if (typeof cb === 'function') setTimeout(function () { try { cb(true); } catch (e) {} }, 10);
  return 1;
}
function poki_script_closure_raw(self, other, script, custom) {
  return function (result) {
    if (typeof window.gml_Script_gmcallback_poki_closure === 'function') {
      try {
        window.gml_Script_gmcallback_poki_closure(self, other, script, result, custom);
      } catch (e) {}
    }
  };
}
function poki_get_team_raw() { return ''; }
function poki_set_team_raw(t) { return 0; }
function poki_gameplay(state) {}
function poki_gameplay_start() {}
function poki_gameplay_stop() {}
function poki_happy_time(intensity) {}
function poki_is_mobile() { return 0; }
function poki_loadbar(ctx, width, height, total, current, image) {
  if (!ctx) return;
  try {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
    if (image && image.width > 0) {
      ctx.drawImage(image, (width - image.width) >> 1, Math.max(0, ((height - image.height) >> 1) - 20));
    }
    var bw = Math.round(width * 0.5);
    var bh = 14;
    var bx = (width - bw) >> 1;
    var by = (height >> 1) + 40;
    ctx.fillStyle = '#1a2639';
    ctx.fillRect(bx, by, bw, bh);
    var pct = total > 0 ? Math.min(1, Math.max(0, current / total)) : 1;
    ctx.fillStyle = '#ffdd00';
    ctx.fillRect(bx + 2, by + 2, Math.round((bw - 4) * pct), bh - 4);
  } catch (e) {}
}
function poki_scaling() {}
