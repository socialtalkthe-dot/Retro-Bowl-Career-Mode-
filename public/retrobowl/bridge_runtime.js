(function () {
  if (window.__RB_BRIDGE_INSTALLED__) return;
  window.__RB_BRIDGE_INSTALLED__ = true;

  var BRIDGE_CONFIG_KEY = 'rb_retro_bridge_config_v1';

  var bridgeState = (window.__RB_BRIDGE_STATE = {
    coverageIdx: 0,
    coverageLabel: 'COVER 0',
    disguised: false,
    disguiseShell: 'BASE',
    leverage: 'OFF',
    callForBall: false,
    audibleTriggered: false,
    activePlayerId: -4,
    activePlayerX: 0,
    activePlayerY: 0,
    activePlayerPosLabel: '',
    switchPlayerRequested: false,
    userRosterLastName: '',
    userGmPos: 1,
    lastPlayKey: '',
    aiPlayType: 'PASS',
    aiDecisionTime: 0,
    aiMinReadAt: 0,
    aiPocketDeadlineAt: 0,
    aiPlayInitAt: 0,
    aiSnapCadenceMs: 1200,
    aiHandoffDone: false,
    aiQbMode: 'DROP',
    qbScramble: false,
    lastScrambleRollAt: 0,
    aiThrowAwayDone: false,
    lastCommAutoAt: 0,
    lastLivePush: 0,
    postedFinish: false,
    uniformsSynced: false,
    sidelineWatch: false,
    lastPossession: -1,
    lastOppScore: 0,
    wasAutoSimmingPhase: false,
    simBufferUntil: 0,
    simBufferLabel: '',
    lastBufferKey: '',
    snapOccurredAt: 0,
    lastBallState: -1,
    customPuntActive: false,
    customKickoffActive: false,
    customKickStartX: 1300,
    customKickDriveDir: 1,
    customKickCompletedAt: 0,
    livePunts: 0,
    livePuntYds: 0,
    livePuntIn20: 0,
    liveBlocks: 0,
    liveRetYds: 0,
    awaitingConversionChoice: false,
    enginePaused: false,
    fourthDownPending: false,
    fourthDownHandledKey: '',
    thirdDownPending: false,
    thirdDownHandledKey: '',
    snapSafetyUntil: 0,
    badgeCooldowns: {},
    practiceActiveDrill: 0,
    practiceCompletedPosted: false,
    twoMinDrill: false,
    twoMinInitialized: false,
    twoMinSnapSeen: false,
    suppressBufferOnce: false,
    midfieldLogoCache: {},
    midfieldLogoImgCache: {},
    midfieldLogoLoading: {},
    gmGraphicsReady: false,
    _preReadyCachesCleared: false,
    confSheetStatus: 'IDLE',
    confSheetImg: null,
    confSheetCache: {},
    replayRing: [],
    replayClip: null,
    replayPlaying: false,
    replayIndex: 0,
    replayLabel: '',
    replayAvailable: false,
    replayFrameTick: 0,
    playTargetReceiverId: -4,
    playBallWasThrown: false,
    playLastYardGain: 0,
    offenseSetReady: false,
    playClockExpiredSnap: false,
    lastClockQuarter: 0,
    activeOffensivePlay: null,
    activeDefensivePlay: null,
    playSpamCounts: {},
    lastCalledOffPlayId: '',
    defenseAdaptedLevel: 0,
    penaltyCooldownPlays: 2,
    penaltiesThisGame: 0,
    pendingPenalty: null,
    preSnapViolationChecked: false,
    holdGrappleTicks: {},
    dpiCollisionTriggered: false,
    dpiEvaluatedThisPlay: false,
    facemaskTriggered: false,
    sidelineWatch: false,
    blowoutRotationApplied: false,
    performanceBenchApplied: false,
    garbageTimeSubbedIn: false,
    justScoredTdAt: 0,
    inTwoPtAttempt: false,
    twoPtSnapSeen: false,
    lastCpuTimeoutAt: 0,
    lastCpuTimeoutClock: 0,
    lastCpuTimeoutQuarter: 0,
    crowdCheerUntil: 0,
    snowPatches: null,
    lastPlayCalledWasRedPrimary: false,
    matchFieldReadyPosted: false,
    motionActiveUntil: 0,
    motionSetRequiredUntil: 0,
    motionUsedThisPlay: false,
    motionPlayerId: -4,
    motionStartX: 0,
    motionStartY: 0,
    motionTargetX: 0,
    motionTargetY: 0,
    motionStartedAt: 0,
    trickPhase: 0,
    trickDefBiteUntil: 0,
    trickCarrierId: -4,
    trickQbId: -4,
    trickLateraled: false,
    matchTelemetry: {
      passComp: 0,
      passAtt: 0,
      passYds: 0,
      passTd: 0,
      ints: 0,
      receptions: 0,
      targets: 0,
      recYds: 0,
      recTd: 0,
      rushAtt: 0,
      rushYds: 0,
      rushTd: 0,
      tackles: 0,
      sacks: 0,
      defInts: 0,
      blocks: 0,
      fgMade: 0,
      fgAtt: 0,
      fgLong: 0,
      xpMade: 0,
      xpAtt: 0,
      punts: 0,
      puntYds: 0,
      puntIn20: 0,
      retYds: 0,
      longestPlay: 0,
      redRouteCompletions: 0,
      redRouteInts: 0,
    },
    simDrive: {
      poss: -1,
      down: 1,
      toGo: 10,
    },
    simDriveClockUsed: 0,
    remoteP2PlayerId: -4,
    remoteP2Input: {
      dx: 0,
      dy: 0,
      action: false,
      switchBtn: false,
      seq: 0,
      lastSwitchSeq: 0,
      updatedAt: 0,
    },
    keys: {
      up: false,
      down: false,
      left: false,
      right: false,
      upPressed: false,
      downPressed: false,
      leftPressed: false,
      rightPressed: false,
      action: false,
      actionPressed: false,
      switchPressed: false,
    },
  });

  function resetBridgeInputs(safetyMs) {
    bridgeState.keys.up = false;
    bridgeState.keys.down = false;
    bridgeState.keys.left = false;
    bridgeState.keys.right = false;
    bridgeState.keys.upPressed = false;
    bridgeState.keys.downPressed = false;
    bridgeState.keys.leftPressed = false;
    bridgeState.keys.rightPressed = false;
    bridgeState.keys.action = false;
    bridgeState.keys.actionPressed = false;
    bridgeState.keys.switchPressed = false;
    bridgeState.callForBall = false;
    bridgeState.switchPlayerRequested = false;
    if (safetyMs > 0) {
      bridgeState.snapSafetyUntil = Date.now() + safetyMs;
    }
    try {
      if (typeof mouse_clear === 'function') mouse_clear(1);
      if (typeof io_clear === 'function') io_clear();
    } catch (e) {}
  }

  function hexToNormalizedRgb(hex, fallbackHex) {
    var clean = String(hex || fallbackHex || '#f5d0b5').trim().replace(/^#/, '').replace(/^\$/, '');
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) clean = 'f5d0b5';
    return {
      r: parseInt(clean.slice(0, 2), 16) / 255,
      g: parseInt(clean.slice(2, 4), 16) / 255,
      b: parseInt(clean.slice(4, 6), 16) / 255,
    };
  }

  var VARIED_SKIN_PALETTES = [
    { r: 245 / 255, g: 208 / 255, b: 181 / 255 },
    { r: 224 / 255, g: 172 / 255, b: 130 / 255 },
    { r: 198 / 255, g: 134 / 255, b: 66 / 255 },
    { r: 141 / 255, g: 85 / 255, b: 36 / 255 },
    { r: 92 / 255, g: 56 / 255, b: 24 / 255 },
  ];

  function pickVariedSkinRgb(seed) {
    var n = Math.abs(Math.round(Number(seed) || 0));
    return VARIED_SKIN_PALETTES[n % VARIED_SKIN_PALETTES.length];
  }

  function emitBadgeTrigger(cfg, badgeId, label, detail) {
    if (!cfg || !Array.isArray(cfg.activeBadges) || cfg.activeBadges.indexOf(badgeId) === -1) return;
    var now = Date.now();
    var lastAt = bridgeState.badgeCooldowns[badgeId] || 0;
    if (now - lastAt < 8000) return;
    bridgeState.badgeCooldowns[badgeId] = now;
    postToParent({
      type: 'RB_BADGE_TRIGGERED',
      badgeId: badgeId,
      label: label,
      detail: detail,
      ts: now,
    });
  }

  function isUserCurrentlySitting(cfgObj) {
    var c = cfgObj || readBridgeConfig();
    if (!c || c.careerMode === 'COACH' || c.controlMode === 'CPU_VS_CPU') return false;
    if (c.isUserStarter === false && !bridgeState.garbageTimeSubbedIn) return true;
    if (bridgeState.performanceBenchApplied) return true;
    if (bridgeState.blowoutRotationApplied && c.isUserStarter !== false) return true;
    if (bridgeState.sidelineWatch) return true;
    return false;
  }

  var _bridgeCfgRaw = null;
  var _bridgeCfgParsed = null;

  function invalidateBridgeConfigCache() {
    _bridgeCfgRaw = null;
    _bridgeCfgParsed = null;
  }

  try {
    window.addEventListener('storage', function (ev) {
      if (!ev || ev.key === BRIDGE_CONFIG_KEY || ev.key === null) {
        invalidateBridgeConfigCache();
      }
    });
  } catch (eStLst) {}

  function readBridgeConfig() {
    try {
      var raw = window.localStorage.getItem(BRIDGE_CONFIG_KEY);
      if (!raw) {
        _bridgeCfgRaw = null;
        _bridgeCfgParsed = null;
        return null;
      }
      if (raw === _bridgeCfgRaw && _bridgeCfgParsed) {
        return _bridgeCfgParsed;
      }
      var parsed = JSON.parse(raw);
      _bridgeCfgRaw = raw;
      _bridgeCfgParsed = parsed;
      return parsed;
    } catch (e) {
      return _bridgeCfgParsed || null;
    }
  }

  function postToParent(payload) {
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(payload, '*');
      }
    } catch (e) {}
  }

  function setKeyFlag(code, isDown) {
    var k = bridgeState.keys;
    var cfgK = readBridgeConfig();
    var inPracK = Boolean((cfgK && cfgK.practiceMode > 0) || bridgeState.practiceActiveDrill > 0);
    if (code === 'KeyW' || code === 'ArrowUp') {
      if (isDown && !k.up) k.upPressed = true;
      k.up = isDown;
    } else if (code === 'KeyS' || code === 'ArrowDown') {
      if (isDown && !k.down) k.downPressed = true;
      k.down = isDown;
    } else if (code === 'KeyA' || code === 'ArrowLeft') {
      if (isDown && !k.left) k.leftPressed = true;
      k.left = isDown;
    } else if (code === 'KeyD' || code === 'ArrowRight') {
      if (isDown && !k.right) k.rightPressed = true;
      k.right = isDown;
    } else if (code === 'Space') {
      if (isDown && !k.action) {
        k.actionPressed = true;
        if (!inPracK) {
          k.switchPressed = true;
          bridgeState.switchPlayerRequested = true;
        }
      }
      k.action = isDown;
    } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
      if (isDown && !k.action) k.actionPressed = true;
      k.action = isDown;
    }
  }

  window.addEventListener('keydown', function (e) {
    if (e.code === 'Space' && e.target === document.body) {
      try { e.preventDefault(); } catch (err) {}
    }
    setKeyFlag(e.code, true);
  });
  window.addEventListener('keyup', function (e) {
    setKeyFlag(e.code, false);
  });
  window.addEventListener('blur', function () {
    bridgeState.keys.up = false;
    bridgeState.keys.down = false;
    bridgeState.keys.left = false;
    bridgeState.keys.right = false;
    bridgeState.keys.upPressed = false;
    bridgeState.keys.downPressed = false;
    bridgeState.keys.leftPressed = false;
    bridgeState.keys.rightPressed = false;
    bridgeState.keys.action = false;
    bridgeState.keys.actionPressed = false;
    bridgeState.keys.switchPressed = false;
  });

  // Intercept Teams.txt & uniforms_default.txt before GameMaker loads them
  var origOpen = XMLHttpRequest.prototype.open;
  var origSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url, async) {
    this._rbMethod = typeof method === 'string' ? method.toUpperCase() : 'GET';
    this._rbUrl = typeof url === 'string' ? url : String(url || '');
    this._rbAsync = async !== false;
    return origOpen.apply(this, arguments);
  };

  function applySyncOverride(xhr, text) {
    var bodyText = xhr._rbMethod === 'HEAD' ? '' : text;
    try {
      Object.defineProperty(xhr, 'readyState', { configurable: true, get: function () { return 4; } });
      Object.defineProperty(xhr, 'status', { configurable: true, get: function () { return 200; } });
      Object.defineProperty(xhr, 'statusText', { configurable: true, get: function () { return 'OK'; } });
      Object.defineProperty(xhr, 'responseText', { configurable: true, get: function () { return bodyText; } });
      Object.defineProperty(xhr, 'response', {
        configurable: true,
        get: function () {
          if (xhr.responseType === 'arraybuffer') {
            return new TextEncoder().encode(bodyText).buffer;
          }
          return bodyText;
        },
      });
    } catch (e) {}
  }

  function fireXhrEvents(xhr) {
    if (typeof xhr.onreadystatechange === 'function') {
      try { xhr.onreadystatechange(); } catch (e) {}
    }
    if (typeof xhr.onload === 'function') {
      try { xhr.onload(); } catch (e) {}
    }
    try {
      xhr.dispatchEvent(new Event('readystatechange'));
      xhr.dispatchEvent(new Event('load'));
      xhr.dispatchEvent(new Event('loadend'));
    } catch (e) {}
  }

  XMLHttpRequest.prototype.send = function () {
    var url = this._rbUrl || '';
    var cleanUrl = url.split('?')[0].toLowerCase();
    var cfg = readBridgeConfig();

    var overrideText = null;
    if (cfg && (this._rbMethod === 'GET' || this._rbMethod === 'HEAD')) {
      if (cleanUrl.endsWith('teams.txt') && typeof cfg.teamsTxt === 'string' && cfg.teamsTxt.length > 0) {
        overrideText = cfg.teamsTxt;
      } else if (
        cleanUrl.endsWith('uniforms_default.txt') &&
        typeof cfg.uniformsDefaultTxt === 'string' &&
        cfg.uniformsDefaultTxt.length > 0
      ) {
        overrideText = cfg.uniformsDefaultTxt;
      }
    }

    if (overrideText !== null) {
      var xhr = this;
      applySyncOverride(xhr, overrideText);
      if (!xhr._rbAsync) {
        fireXhrEvents(xhr);
        return;
      }
      setTimeout(function () {
        fireXhrEvents(xhr);
      }, 0);
      return;
    }

    return origSend.apply(this, arguments);
  };

  var origSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    origSetItem.apply(this, arguments);
    if (
      this === window.localStorage &&
      typeof key === 'string' &&
      (key.indexOf('RetroBowl.0.savedata') === 0 || key === 'RetroBowl.0.uniforms_custom_1.txt')
    ) {
      postToParent({
        type: 'RB_SAVEDATA_UPDATED',
        key: key,
        value: String(value || ''),
        ts: Date.now(),
      });
    }
  };

  function seedGmStorageOverrides(cfg) {
    if (!cfg) return;
    try {
      if (typeof cfg.teamsTxt === 'string' && cfg.teamsTxt.length > 0) {
        origSetItem.call(window.localStorage, 'RetroBowl.0.Teams.txt', cfg.teamsTxt);
      }
      if (typeof cfg.uniformsDefaultTxt === 'string' && cfg.uniformsDefaultTxt.length > 0) {
        origSetItem.call(window.localStorage, 'RetroBowl.0.uniforms_default.txt', cfg.uniformsDefaultTxt);
        origSetItem.call(window.localStorage, 'RetroBowl.0.uniforms_custom_1.txt', cfg.uniformsDefaultTxt);
      }
    } catch (e) {}
  }

  // Seed immediately on script load so GameMaker's file_text_open_read sees overrides on first call
  seedGmStorageOverrides(readBridgeConfig());

  // Parent <-> Engine RPC commands
  window.addEventListener('message', function (ev) {
    var msg = ev && ev.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'RB_PING') {
      postToParent({ type: 'RB_ENGINE_READY', ts: Date.now() });
    } else if (msg.type === 'RB_KEY_INPUT' && typeof msg.code === 'string') {
      setKeyFlag(msg.code, Boolean(msg.isDown));
    } else if (msg.type === 'RB_REQUEST_STATE') {
      postToParent({
        type: 'RB_SAVEDATA_UPDATED',
        key: 'RetroBowl.0.savedata.ini',
        value: window.localStorage.getItem('RetroBowl.0.savedata.ini') || '',
        ts: Date.now(),
      });
    } else if (msg.type === 'RB_SET_COVERAGE') {
      var covIdx = Number(msg.coverageIdx);
      if (isFinite(covIdx)) {
        bridgeState.coverageIdx = Math.max(0, Math.min(5, Math.round(covIdx)));
      }
      if (typeof msg.coverageLabel === 'string') {
        bridgeState.coverageLabel = msg.coverageLabel;
      }
      try {
        var OBJ_CONTROLLER = typeof YYASSET_REF === 'function' ? YYASSET_REF(0x0000002B) : null;
        if (OBJ_CONTROLLER && typeof GetWithArray === 'function') {
          var arr = GetWithArray(OBJ_CONTROLLER);
          for (var k in arr) {
            if (Object.prototype.hasOwnProperty.call(arr, k) && arr[k]) {
              arr[k].gmldefensive_cover = mapCovIdxToGm(bridgeState.coverageIdx);
              if (typeof applyDefensePreSnapShell === 'function') {
                applyDefensePreSnapShell(arr[k]);
              }
            }
          }
        }
        bridgeState.audibleTriggered = true;
      } catch (e) {}
    } else if (msg.type === 'RB_SET_DISGUISE') {
      bridgeState.disguised = Boolean(msg.disguised);
      bridgeState.disguiseShell = bridgeState.disguised ? 'SHOW BLITZ' : 'BASE';
      bridgeState.audibleTriggered = true;
      try {
        var OBJ_CTRL_D = typeof YYASSET_REF === 'function' ? YYASSET_REF(0x0000002B) : null;
        if (OBJ_CTRL_D && typeof GetWithArray === 'function') {
          var dArr = GetWithArray(OBJ_CTRL_D);
          for (var dk in dArr) {
            if (Object.prototype.hasOwnProperty.call(dArr, dk) && dArr[dk] && typeof applyDefensePreSnapShell === 'function') {
              applyDefensePreSnapShell(dArr[dk]);
            }
          }
        }
      } catch (e) {}
    } else if (msg.type === 'RB_SET_DISGUISE_SHELL') {
      if (typeof msg.shell === 'string') {
        bridgeState.disguiseShell = msg.shell;
        bridgeState.disguised = msg.shell !== 'BASE';
      }
      if (msg.leverage === 'PRESS' || msg.leverage === 'OFF') {
        bridgeState.leverage = msg.leverage;
      }
      bridgeState.audibleTriggered = true;
      try {
        var OBJ_CTRL_S2 = typeof YYASSET_REF === 'function' ? YYASSET_REF(0x0000002B) : null;
        if (OBJ_CTRL_S2 && typeof GetWithArray === 'function') {
          var sArr2 = GetWithArray(OBJ_CTRL_S2);
          for (var sk2 in sArr2) {
            if (Object.prototype.hasOwnProperty.call(sArr2, sk2) && sArr2[sk2] && typeof applyDefensePreSnapShell === 'function') {
              applyDefensePreSnapShell(sArr2[sk2]);
            }
          }
        }
      } catch (e) {}
    } else if (msg.type === 'RB_CALL_TIMEOUT') {
      try {
        var OBJ_CTRL_T = YYASSET_REF(0x0000002B);
        if (typeof GetWithArray === 'function') {
          var cArr = GetWithArray(OBJ_CTRL_T);
          for (var tk in cArr) {
            if (Object.prototype.hasOwnProperty.call(cArr, tk) && cArr[tk]) {
              var cTo = cArr[tk];
              var beforeTo = typeof gml_Script_s_count_timeouts === 'function'
                ? Math.max(0, Math.round(Number(gml_Script_s_count_timeouts(cTo, cTo)) || 0))
                : Math.max(0, Math.round(Number(cTo.gmltimeouts) || 0));
              if (typeof gml_Script_s_do_timeout === 'function') {
                gml_Script_s_do_timeout(cTo, cTo);
              }
              var afterTo = typeof gml_Script_s_count_timeouts === 'function'
                ? Math.max(0, Math.round(Number(gml_Script_s_count_timeouts(cTo, cTo)) || 0))
                : Math.max(0, Math.round(Number(cTo.gmltimeouts) || 0));
              if (afterTo < beforeTo) {
                var tInfoNow = typeof bridgeState.getTeamTimeouts === 'function' ? bridgeState.getTeamTimeouts(cTo) : null;
                postToParent({
                  type: 'RB_LIVE_STATE',
                  awayScore: cTo.gmlteam_score ? Math.round(Number(cTo.gmlteam_score[0]) || 0) : 0,
                  homeScore: cTo.gmlteam_score ? Math.round(Number(cTo.gmlteam_score[1]) || 0) : 0,
                  quarter: Number(cTo.gmlquarter) || 1,
                  clockSeconds: Math.max(0, Math.round((Number(cTo.gmlminutes) || 0) * 60 + (Number(cTo.gmlseconds) || 0))),
                  down: Number(cTo.gmldown) || 1,
                  yardsToGo: Math.max(1, Math.round(Number(cTo.gmlyards) || 10)),
                  scrimmage: Math.round(Number(cTo.gmlscrimmage) || 0),
                  possession: Number(cTo.gmlpossession) === 1 ? 'home' : 'away',
                  humanTeam: Number(cTo.gmlhuman_team) === 1 ? 'home' : 'away',
                  driveDir: Number(cTo.gmldrivedir) === -1 ? -1 : 1,
                  timeoutsLeft: afterTo,
                  awayTimeouts: tInfoNow ? tInfoNow.away : undefined,
                  homeTimeouts: tInfoNow ? tInfoNow.home : undefined,
                  ts: Date.now(),
                });
              }
              break;
            }
          }
        }
      } catch (e) {}
    } else if (msg.type === 'RB_AUDIBLE') {
      try {
        var OBJ_CTRL_A = YYASSET_REF(0x0000002B);
        if (typeof GetWithArray === 'function' && typeof gml_Script_s_do_audible === 'function') {
          var aArr = GetWithArray(OBJ_CTRL_A);
          for (var ak in aArr) {
            if (Object.prototype.hasOwnProperty.call(aArr, ak) && aArr[ak]) {
              gml_Script_s_do_audible(aArr[ak], aArr[ak]);
              break;
            }
          }
        }
      } catch (e) {}
    } else if (msg.type === 'RB_SET_SIDELINE_WATCH') {
      var cfgSw = readBridgeConfig();
      var lockedOutNonStarter = Boolean(
        cfgSw &&
          cfgSw.careerMode !== 'COACH' &&
          cfgSw.isUserStarter === false &&
          !bridgeState.garbageTimeSubbedIn
      );
      if (bridgeState.performanceBenchApplied || bridgeState.blowoutRotationApplied && cfgSw && cfgSw.isUserStarter !== false) {
        bridgeState.sidelineWatch = true;
      } else {
        bridgeState.sidelineWatch = lockedOutNonStarter ? true : Boolean(msg.enabled);
      }
    } else if (msg.type === 'RB_SWITCH_PLAYER') {
      bridgeState.switchPlayerRequested = true;
    } else if (msg.type === 'RB_REMOTE_P2_INPUT') {
      var rSeq = Number(msg.seq) || 0;
      bridgeState.remoteP2Input.dx = Math.max(-1, Math.min(1, Number(msg.dx) || 0));
      bridgeState.remoteP2Input.dy = Math.max(-1, Math.min(1, Number(msg.dy) || 0));
      bridgeState.remoteP2Input.action = Boolean(msg.action);
      bridgeState.remoteP2Input.switchBtn = Boolean(msg.switchBtn);
      bridgeState.remoteP2Input.seq = rSeq;
      bridgeState.remoteP2Input.updatedAt = Date.now();
    } else if (msg.type === 'RB_PLAY_REPLAY') {
      if (Array.isArray(bridgeState.replayClip) && bridgeState.replayClip.length > 8) {
        bridgeState.replayPlaying = true;
        bridgeState.replayIndex = 0;
        postToParent({
          type: 'RB_REPLAY_STATUS',
          playing: true,
          label: bridgeState.replayLabel || 'INSTANT REPLAY',
          ts: Date.now(),
        });
      }
    } else if (msg.type === 'RB_STOP_REPLAY') {
      bridgeState.replayPlaying = false;
      postToParent({ type: 'RB_REPLAY_STATUS', playing: false, label: '', ts: Date.now() });
    } else if (msg.type === 'RB_SET_PAUSED') {
      var nextPaused = Boolean(msg.paused);
      if (nextPaused) {
        bridgeState.enginePaused = true;
      } else if (!bridgeState.fourthDownPending && !bridgeState.thirdDownPending && !bridgeState.awaitingConversionChoice) {
        bridgeState.enginePaused = false;
      }
      resetBridgeInputs(bridgeState.enginePaused ? 0 : 450);
    } else if (msg.type === 'RB_CHOOSE_4TH_DOWN') {
      try {
        var fChoice = msg.choice === 'PUNT' ? 'PUNT' : msg.choice === 'FG' ? 'FG' : 'GO';
        var wasThirdPrompt = Boolean(bridgeState.thirdDownPending && !bridgeState.fourthDownPending);
        var cfg4 = readBridgeConfig();
        var pos4 = (cfg4 && cfg4.position) || 'QB';
        var OBJ_CTRL_4 = YYASSET_REF(0x0000002B);
        var OBJ_MAST_4 = YYASSET_REF(0x00000056);
        bridgeState.fourthDownPending = false;
        bridgeState.thirdDownPending = false;
        bridgeState.enginePaused = false;
        resetBridgeInputs(500);
        if (typeof GetWithArray === 'function') {
          var arr4 = GetWithArray(OBJ_CTRL_4);
          for (var i4 in arr4) {
            if (Object.prototype.hasOwnProperty.call(arr4, i4) && arr4[i4]) {
              var c4 = arr4[i4];
              var m4 = yyInst(c4, c4, OBJ_MAST_4);
              var curScrim4 = Math.max(-49, Math.min(49, Number(c4.gmlscrimmage) || 0));
              var promptKey4 = [c4.gmlquarter, c4.gmldrives, c4.gmlsnaps, curScrim4].join('|');
              if (wasThirdPrompt) {
                bridgeState.thirdDownHandledKey = promptKey4;
              } else {
                bridgeState.fourthDownHandledKey = promptKey4;
              }
              if (fChoice === 'GO') {
                bridgeState.suppressBufferOnce = true;
                c4.gmlstate = 2;
                if (typeof gml_Script_s_set_up_play === 'function') {
                  gml_Script_s_set_up_play(c4, c4, true);
                }
                resetBridgeInputs(500);
              } else if (fChoice === 'PUNT') {
                if (cfg4 && cfg4.controlMode !== 'CPU_VS_CPU' && !cfg4.playBothSides && pos4 === 'P' && typeof gml_Script_s_set_up_fieldgoal === 'function') {
                  bridgeState.suppressBufferOnce = true;
                  bridgeState.customPuntActive = true;
                  bridgeState.customKickDriveDir = Number(c4.gmldrivedir) || 1;
                  bridgeState.customKickStartX = 1300 + curScrim4 * 20 * bridgeState.customKickDriveDir;
                  if (m4) m4.gmlqb_mode = 0;
                  gml_Script_s_set_up_fieldgoal(c4, c4, 1);
                  c4.gmltap_msg = 'PUNT · HOLD & RELEASE';
                  c4.gmlstate = 2;
                } else {
                  // Auto-simulate punt for non-Punters
                  var puntNet = 38 + Math.floor(Math.random() * 14);
                  var oppSpotP = -(curScrim4 + puntNet);
                  if (oppSpotP <= -50) oppSpotP = -30;
                  oppSpotP = Math.max(-46, Math.min(40, Math.round(oppSpotP)));
                  if (typeof gml_Script_s_subtract_time === 'function') {
                    gml_Script_s_subtract_time(c4, c4, 4, 6, 'PUNT');
                  }
                  if (typeof gml_Script_s_change_possession === 'function') {
                    gml_Script_s_change_possession(c4, c4);
                  }
                  c4.gmldown = 1;
                  c4.gmlyards = 10;
                  c4.gmlscrimmage = oppSpotP;
                  c4.gmlx_scrim = 1300 + oppSpotP * 20 * (Number(c4.gmldrivedir) || 1);
                  c4.gmlx_yards = c4.gmlx_scrim + 10 * 20 * (Number(c4.gmldrivedir) || 1);
                  c4.gmllast_play = 5;
                  c4.gmlcomm_stage = 2;
                  c4.gmlstate = 1;
                  c4.gmlcomm_proceed = true;
                  postToParent({
                    type: 'RB_PHASE_SUMMARY',
                    summary: 'PUNT ' + puntNet + ' YDS · OPP AT ' + formatScrimSpot(oppSpotP),
                    ts: Date.now(),
                  });
                }
              } else {
                // FG Choice: manual kick ONLY for K or Exhibition/Full-Team playBothSides (never in CPU_VS_CPU); auto-simulate otherwise
                if (cfg4 && cfg4.controlMode !== 'CPU_VS_CPU' && (pos4 === 'K' || cfg4.playBothSides) && typeof gml_Script_s_set_up_fieldgoal === 'function') {
                  bridgeState.suppressBufferOnce = true;
                  if (m4) m4.gmlqb_mode = 0;
                  c4.gmlscrimmage = curScrim4;
                  gml_Script_s_set_up_fieldgoal(c4, c4, 1);
                  c4.gmlkick_dist = computeFgDistanceYards(curScrim4);
                  c4.gmlstate = 2;
                } else {
                  var possFg = Number(c4.gmlpossession) === 1 ? 1 : 0;
                  var fgDist = computeFgDistanceYards(curScrim4);
                  var kSkillFg = 6;
                  var kMapFg = null;
                  try {
                    if (c4.gmlteam_roster && c4.gmlteam_roster[possFg] && typeof gml_Script_s_get_player_by_position_from_roster === 'function') {
                      kMapFg = gml_Script_s_get_player_by_position_from_roster(c4, c4, 10, 1, c4.gmlteam_roster[possFg]);
                      if (kMapFg && kMapFg !== -4) {
                        kSkillFg = Number(ds_map_find_value(kMapFg, 'skill') || 6) || 6;
                        if (typeof gml_Script_s_sim_stat_increment === 'function') {
                          gml_Script_s_sim_stat_increment(c4, c4, kMapFg, 'stat_attempts', 1);
                        }
                      }
                    }
                  } catch (eFgK) {}
                  var fgWind4 = getFieldWindSpeed(c4, c4);
                  var fgPct = computeRealisticFgMakeProb(fgDist, kSkillFg, fgWind4);
                  var fgGood = Math.random() < fgPct;
                  if (typeof gml_Script_s_subtract_time === 'function') {
                    gml_Script_s_subtract_time(c4, c4, 4, 5, 'FG');
                  }
                  if (fgGood) {
                    c4.gmlteam_score[possFg] = (Number(c4.gmlteam_score[possFg]) || 0) + 3;
                    try {
                      if (kMapFg && kMapFg !== -4 && typeof gml_Script_s_sim_stat_increment === 'function') {
                        gml_Script_s_sim_stat_increment(c4, c4, kMapFg, 'stat_complete', 1);
                        gml_Script_s_sim_stat_increment(c4, c4, kMapFg, 'stat_yards', fgDist);
                        var prevLong4 = Number(ds_map_find_value(kMapFg, 'stat_longest') || 0) || 0;
                        if (fgDist > prevLong4 && typeof gml_Script_s_sim_stat_update === 'function') {
                          gml_Script_s_sim_stat_update(c4, c4, kMapFg, 'stat_longest', fgDist);
                        }
                      }
                    } catch (eFgK2) {}
                    if (typeof gml_Script_s_sound_audience_fg === 'function') gml_Script_s_sound_audience_fg(c4, c4);
                    if (typeof gml_Script_s_change_possession === 'function') gml_Script_s_change_possession(c4, c4);
                    c4.gmlscrimmage = -25;
                    postToParent({
                      type: 'RB_PHASE_SUMMARY',
                      summary: fgDist + '-YD FIELD GOAL GOOD (+3)',
                      ts: Date.now(),
                    });
                  } else {
                    if (typeof gml_Script_s_sound_audience_dis === 'function') gml_Script_s_sound_audience_dis(c4, c4);
                    var missSpot = Math.max(-45, Math.min(40, -Math.min(30, curScrim4 - 7)));
                    if (typeof gml_Script_s_change_possession === 'function') gml_Script_s_change_possession(c4, c4);
                    c4.gmlscrimmage = missSpot;
                    postToParent({
                      type: 'RB_PHASE_SUMMARY',
                      summary: fgDist + '-YD FIELD GOAL NO GOOD',
                      ts: Date.now(),
                    });
                  }
                  c4.gmldown = 1;
                  c4.gmlyards = 10;
                  c4.gmlx_scrim = 1300 + Number(c4.gmlscrimmage) * 20 * (Number(c4.gmldrivedir) || 1);
                  c4.gmlx_yards = c4.gmlx_scrim + 10 * 20 * (Number(c4.gmldrivedir) || 1);
                  c4.gmlstate = 1;
                  c4.gmlcomm_stage = 2;
                  c4.gmlcomm_proceed = true;
                }
              }
              break;
            }
          }
        }
      } catch (e4) {}
    } else if (msg.type === 'RB_CHOOSE_CONVERSION') {
      try {
        var convChoice = Number(msg.points) === 2 ? 2 : 1;
        bridgeState.awaitingConversionChoice = false;
        bridgeState.enginePaused = false;
        var cfgConv = readBridgeConfig();
        var isCpuConv = Boolean(cfgConv && cfgConv.controlMode === 'CPU_VS_CPU');
        var convPos = (cfgConv && cfgConv.position) || 'QB';
        var OBJ_CTRL_C = YYASSET_REF(0x0000002B);
        var OBJ_MAST_C = YYASSET_REF(0x00000056);
        if (typeof GetWithArray === 'function') {
          var convArr = GetWithArray(OBJ_CTRL_C);
          for (var ck in convArr) {
            if (Object.prototype.hasOwnProperty.call(convArr, ck) && convArr[ck]) {
              var cCtrl = convArr[ck];
              var mast = yyInst(cCtrl, cCtrl, OBJ_MAST_C);
              if (convChoice === 2) {
                if ((isCpuConv || ((isOffensivePosition(convPos) || cfgConv.playBothSides || cfgConv.careerMode === 'COACH') && !bridgeState.sidelineWatch)) && typeof gml_Script_s_set_up_play === 'function') {
                  bridgeState.suppressBufferOnce = true;
                  bridgeState.inTwoPtAttempt = true;
                  bridgeState.twoPtSnapSeen = false;
                  cCtrl.gmlkicking = 0;
                  cCtrl.gmldown = 6;
                  cCtrl.gmlyards = 2;
                  cCtrl.gmlscrimmage = 48;
                  gml_Script_s_set_up_play(cCtrl, cCtrl, true);
                  cCtrl.gmlcomm_stage = 3;
                  cCtrl.gmlstate = 2;
                  resetBridgeInputs(450);
                } else {
                  var poss2 = Number(cCtrl.gmlpossession) === 1 ? 1 : 0;
                  var def2 = poss2 === 1 ? 0 : 1;
                  var off2 = cCtrl.gmlteam_offense ? Number(cCtrl.gmlteam_offense[poss2]) || 6 : 6;
                  var d2 = cCtrl.gmlteam_defense ? Number(cCtrl.gmlteam_defense[def2]) || 6 : 6;
                  var convProb = Math.max(0.32, Math.min(0.68, 0.48 + (off2 - d2) * 0.03));
                  var convGood = Math.random() < convProb;
                  if (convGood) {
                    cCtrl.gmlteam_score[poss2] = (Number(cCtrl.gmlteam_score[poss2]) || 0) + 2;
                    if (typeof gml_Script_s_sound_audience_fg === 'function') gml_Script_s_sound_audience_fg(cCtrl, cCtrl);
                  } else if (typeof gml_Script_s_sound_audience_dis === 'function') {
                    gml_Script_s_sound_audience_dis(cCtrl, cCtrl);
                  }
                  cCtrl.gmldown = 1;
                  cCtrl.gmlcomm_stage = 1;
                  cCtrl.gmlstate = 1;
                  cCtrl.gmlcomm_proceed = true;
                  postToParent({
                    type: 'RB_PHASE_SUMMARY',
                    summary: convGood ? '2-PT CONVERSION GOOD (+2)' : '2-PT CONVERSION FAILED',
                    ts: Date.now(),
                  });
                }
              } else {
                // 1-PT PAT Choice
                if (!isCpuConv && convPos === 'K' && !bridgeState.sidelineWatch && typeof gml_Script_s_set_up_fieldgoal === 'function') {
                  bridgeState.suppressBufferOnce = true;
                  if (mast) mast.gmlqb_mode = 0;
                  cCtrl.gmldown = 6;
                  gml_Script_s_set_up_fieldgoal(cCtrl, cCtrl, 2);
                  cCtrl.gmlstate = 2;
                } else {
                  var poss1 = Number(cCtrl.gmlpossession) === 1 ? 1 : 0;
                  var patPct = 0.94;
                  try {
                    if (cCtrl.gmlteam_roster && cCtrl.gmlteam_roster[poss1] && typeof gml_Script_s_get_player_by_position_from_roster === 'function') {
                      var kMap = gml_Script_s_get_player_by_position_from_roster(cCtrl, cCtrl, 10, 1, cCtrl.gmlteam_roster[poss1]);
                      if (kMap && kMap !== -4) {
                        var kSkill = Number(ds_map_find_value(kMap, 'skill') || 6);
                        patPct = Math.max(0.84, Math.min(0.99, 0.87 + kSkill * 0.012));
                        if (typeof gml_Script_s_sim_stat_increment === 'function') {
                          gml_Script_s_sim_stat_increment(cCtrl, cCtrl, kMap, 'stat_attempts_XP', 1);
                        }
                        if (Math.random() < patPct) {
                          if (typeof gml_Script_s_sim_stat_increment === 'function') {
                            gml_Script_s_sim_stat_increment(cCtrl, cCtrl, kMap, 'stat_complete_XP', 1);
                          }
                          cCtrl.gmlteam_score[poss1] = (Number(cCtrl.gmlteam_score[poss1]) || 0) + 1;
                          if (typeof gml_Script_s_sound_audience_fg === 'function') gml_Script_s_sound_audience_fg(cCtrl, cCtrl);
                          postToParent({ type: 'RB_PHASE_SUMMARY', summary: 'PAT KICK GOOD (+1)', ts: Date.now() });
                        } else {
                          if (typeof gml_Script_s_sound_audience_dis === 'function') gml_Script_s_sound_audience_dis(cCtrl, cCtrl);
                          postToParent({ type: 'RB_PHASE_SUMMARY', summary: 'PAT KICK NO GOOD', ts: Date.now() });
                        }
                      } else {
                        var patOkNoK = Math.random() < patPct;
                        if (patOkNoK) cCtrl.gmlteam_score[poss1] = (Number(cCtrl.gmlteam_score[poss1]) || 0) + 1;
                        postToParent({ type: 'RB_PHASE_SUMMARY', summary: patOkNoK ? 'PAT KICK GOOD (+1)' : 'PAT KICK NO GOOD', ts: Date.now() });
                      }
                    }
                  } catch (pe) {
                    if (Math.random() < patPct) {
                      cCtrl.gmlteam_score[poss1] = (Number(cCtrl.gmlteam_score[poss1]) || 0) + 1;
                    }
                  }
                  cCtrl.gmldown = 1;
                  cCtrl.gmlcomm_stage = 1;
                  cCtrl.gmlstate = 1;
                  cCtrl.gmlcomm_proceed = true;
                }
              }
              break;
            }
          }
        }
      } catch (e) {}
    } else if (msg.type === 'RB_SIM_REMAINING') {
      try {
        var OBJ_CTRL_S = YYASSET_REF(0x0000002B);
        if (typeof GetWithArray === 'function') {
          var sArr = GetWithArray(OBJ_CTRL_S);
          for (var sk in sArr) {
            if (Object.prototype.hasOwnProperty.call(sArr, sk) && sArr[sk]) {
              var c = sArr[sk];
              var awayS = c.gmlteam_score ? Number(c.gmlteam_score[0]) || 0 : 0;
              var homeS = c.gmlteam_score ? Number(c.gmlteam_score[1]) || 0 : 0;
              var humanIdx = Number(c.gmlhuman_team) || 0;
              var curQ = Math.max(1, Math.min(4, Number(c.gmlquarter) || 1));
              var minsRem = Number(c.gmlminutes) || 0;
              var secsRem = Number(c.gmlseconds) || 0;
              var curFrac = Math.min(1, Math.max(0.1, (minsRem * 60 + secsRem) / 150));
              var qLeft = (4 - curQ) + curFrac;

              var awayOff = c.gmlteam_offense ? Number(c.gmlteam_offense[0]) || 6 : 6;
              var awayDef = c.gmlteam_defense ? Number(c.gmlteam_defense[0]) || 6 : 6;
              var homeOff = c.gmlteam_offense ? Number(c.gmlteam_offense[1]) || 6 : 6;
              var homeDef = c.gmlteam_defense ? Number(c.gmlteam_defense[1]) || 6 : 6;

              // Simulate realistic remaining possessions (~2.6 drives per team per quarter)
              var drivesEach = Math.max(1, Math.round(qLeft * 2.6));
              for (var di = 0; di < drivesEach; di++) {
                var aTdChance = Math.max(0.12, Math.min(0.42, 0.24 + (awayOff - homeDef) * 0.025));
                var aFgChance = Math.max(0.10, Math.min(0.28, 0.19 + (awayOff - homeDef) * 0.01));
                var aRoll = Math.random();
                if (aRoll < aTdChance) awayS += Math.random() < 0.93 ? 7 : 6;
                else if (aRoll < aTdChance + aFgChance) awayS += 3;

                var hTdChance = Math.max(0.12, Math.min(0.42, 0.24 + (homeOff - awayDef) * 0.025));
                var hFgChance = Math.max(0.10, Math.min(0.28, 0.19 + (homeOff - awayDef) * 0.01));
                var hRoll = Math.random();
                if (hRoll < hTdChance) homeS += Math.random() < 0.93 ? 7 : 6;
                else if (hRoll < hTdChance + hFgChance) homeS += 3;
              }
              if (awayS === homeS) {
                if (Math.random() < 0.5) homeS += 3;
                else awayS += 3;
              }
              var myScore = humanIdx === 1 ? homeS : awayS;
              var oppScore = humanIdx === 1 ? awayS : homeS;
              if (!bridgeState.postedFinish) {
                bridgeState.postedFinish = true;
                var cfgFinSim = readBridgeConfig();
                var sitSimNow = isUserCurrentlySitting(cfgFinSim);
                var wasBenchedSim = Boolean(
                  bridgeState.performanceBenchApplied ||
                  (bridgeState.blowoutRotationApplied && cfgFinSim && cfgFinSim.isUserStarter !== false) ||
                  sitSimNow
                );
                var didNotPlaySim = Boolean(
                  cfgFinSim &&
                  cfgFinSim.careerMode !== 'COACH' &&
                  cfgFinSim.isUserStarter === false &&
                  !bridgeState.garbageTimeSubbedIn
                );
                var simRemFrac = wasBenchedSim || didNotPlaySim ? 0 : Math.max(0, Math.min(1, qLeft / 4));
                postToParent({
                  type: 'RB_MATCH_FINISHED',
                  myScore: Math.round(myScore),
                  oppScore: Math.round(oppScore),
                  rosterEntries: [],
                  telemetry: Object.assign({}, bridgeState.matchTelemetry, {
                    simRemainingFraction: simRemFrac,
                    userWasSitting: sitSimNow,
                    userDidNotPlay: didNotPlaySim,
                    blockSimProjection: wasBenchedSim || didNotPlaySim,
                  }),
                  ts: Date.now(),
                });
              }
              break;
            }
          }
        }
      } catch (e) {}
    } else if (msg.type === 'RB_SELECT_OFFENSIVE_PLAY') {
      bridgeState.activeOffensivePlay = msg.play || null;
      try {
        var cfgOP = readBridgeConfig();
        if (cfgOP && msg.play) {
          cfgOP.activeOffensivePlay = msg.play;
          var opRaw = JSON.stringify(cfgOP);
          origSetItem.call(window.localStorage, BRIDGE_CONFIG_KEY, opRaw);
          _bridgeCfgRaw = opRaw;
          _bridgeCfgParsed = cfgOP;
        }
        var OBJ_CTRL_OP = YYASSET_REF(0x0000002B);
        if (typeof GetWithArray === 'function') {
          var opArr = GetWithArray(OBJ_CTRL_OP);
          for (var opk in opArr) {
            if (Object.prototype.hasOwnProperty.call(opArr, opk) && opArr[opk]) {
              applyCustomOffensivePlay(opArr[opk]);
              break;
            }
          }
        }
      } catch (eOp) {}
    } else if (msg.type === 'RB_SELECT_DEFENSIVE_PLAY') {
      bridgeState.activeDefensivePlay = msg.play || null;
      try {
        var cfgDP = readBridgeConfig();
        if (cfgDP && msg.play) {
          cfgDP.activeDefensivePlay = msg.play;
          var dpRaw = JSON.stringify(cfgDP);
          origSetItem.call(window.localStorage, BRIDGE_CONFIG_KEY, dpRaw);
          _bridgeCfgRaw = dpRaw;
          _bridgeCfgParsed = cfgDP;
        }
        if (msg.play && typeof msg.play.shell === 'string') {
          var sMap = {
            COVER_0: 0,
            ZERO_BLITZ: 0,
            COVER_1_MAN: 1,
            COVER_2_ZONE: 2,
            COVER_3_SKY: 3,
            ZONE_BLITZ: 3,
            COVER_4_QUARTERS: 4,
          };
          var mappedIdx = typeof sMap[msg.play.shell] === 'number' ? sMap[msg.play.shell] : 2;
          bridgeState.coverageIdx = mappedIdx;
          bridgeState.coverageLabel = msg.play.name || msg.play.shell;
          if (msg.play.pressCoverage) bridgeState.leverage = 'PRESS';
          else bridgeState.leverage = 'OFF';
        }
        var OBJ_CTRL_DP = YYASSET_REF(0x0000002B);
        if (typeof GetWithArray === 'function') {
          var dpArr = GetWithArray(OBJ_CTRL_DP);
          for (var dpk in dpArr) {
            if (Object.prototype.hasOwnProperty.call(dpArr, dpk) && dpArr[dpk]) {
              dpArr[dpk].gmldefensive_cover = mapCovIdxToGm(bridgeState.coverageIdx);
              if (typeof applyDefensePreSnapShell === 'function') {
                applyDefensePreSnapShell(dpArr[dpk]);
              }
              break;
            }
          }
        }
      } catch (eDp) {}
    } else if (msg.type === 'RB_SET_USE_PLAYBOOK') {
      bridgeState.useCustomPlaybook = msg.enabled !== false;
      try {
        var cfgPb = readBridgeConfig();
        if (cfgPb) {
          cfgPb.useCustomPlaybook = bridgeState.useCustomPlaybook;
          var pbRaw = JSON.stringify(cfgPb);
          origSetItem.call(window.localStorage, BRIDGE_CONFIG_KEY, pbRaw);
          _bridgeCfgRaw = pbRaw;
          _bridgeCfgParsed = cfgPb;
        }
      } catch (ePbCfg) {}
    } else if (msg.type === 'RB_SET_PLAYBOOK_OPEN') {
      bridgeState.playbookOpen = Boolean(msg.open);
    } else if (msg.type === 'RB_SET_DRIVE_DIRECTION') {
      try {
        var dirVal = String(msg.driveDirection || 'BOTH').toUpperCase();
        var nextDd = dirVal === 'RIGHT' ? 'RIGHT' : dirVal === 'LEFT' ? 'LEFT' : 'BOTH';
        var ddRaw = localStorage.getItem(BRIDGE_CFG_KEY);
        if (ddRaw) {
          var cfgDd = JSON.parse(ddRaw);
          cfgDd.driveDirection = nextDd;
          localStorage.setItem(BRIDGE_CFG_KEY, JSON.stringify(cfgDd));
          _bridgeCfgRaw = JSON.stringify(cfgDd);
          _bridgeCfgParsed = cfgDd;
        }
        if (typeof bridgeState.applyDriveDirectionOption === 'function' && typeof GetWithArray === 'function') {
          var OBJ_CTRL_DD = YYASSET_REF(0x0000002B);
          var ddArr = GetWithArray(OBJ_CTRL_DD);
          for (var ddk in ddArr) {
            if (Object.prototype.hasOwnProperty.call(ddArr, ddk) && ddArr[ddk]) {
              bridgeState.applyDriveDirectionOption(ddArr[ddk], { driveDirection: nextDd });
            }
          }
        }
      } catch (eDd) {}
    } else if (msg.type === 'RB_OFFENSE_SET_READY') {
      bridgeState.offenseSetReady = true;
    } else if (msg.type === 'RB_TRIGGER_MOTION') {
      try {
        var OBJ_CTRL_M = YYASSET_REF(0x0000002B);
        if (typeof GetWithArray === 'function') {
          var mArr = GetWithArray(OBJ_CTRL_M);
          for (var mk in mArr) {
            if (Object.prototype.hasOwnProperty.call(mArr, mk) && mArr[mk]) {
              if (typeof triggerPreSnapMotion === 'function') {
                triggerPreSnapMotion(mArr[mk]);
              }
              break;
            }
          }
        }
      } catch (eMot) {}
    } else if (msg.type === 'RB_PLAY_CLOCK_EXPIRED') {
      try {
        var cfgPc = readBridgeConfig();
        var OBJ_CTRL_PC = YYASSET_REF(0x0000002B);
        if (typeof GetWithArray === 'function') {
          var pcArr = GetWithArray(OBJ_CTRL_PC);
          for (var pck in pcArr) {
            if (Object.prototype.hasOwnProperty.call(pcArr, pck) && pcArr[pck]) {
              var cPc = pcArr[pck];
              var ballPc = global.gmlmaster_ball;
              var bInstPc = ballPc && typeof instance_exists === 'function' && yyGetBool(instance_exists(ballPc))
                ? yyInst(cPc, cPc, ballPc)
                : null;
              var isNonStarterPc = Boolean(cfgPc && cfgPc.careerMode !== 'COACH' && cfgPc.isUserStarter === false);
              var canUserOffenseClock = Boolean(
                cfgPc &&
                cfgPc.controlMode !== 'CPU_VS_CPU' &&
                !bridgeState.sidelineWatch &&
                !isNonStarterPc &&
                (cfgPc.playBothSides || cfgPc.careerMode === 'COACH' || isOffensivePosition(cfgPc.position))
              );
              if (
                canUserOffenseClock &&
                Number(cPc.gmlpossession) === Number(cPc.gmlhuman_team) &&
                isFieldPreSnap(cPc, bInstPc) &&
                !bridgeState.pendingPenalty
              ) {
                triggerStrictPenalty(cPc, {
                  penaltyName: 'DELAY OF GAME',
                  foulSide: 'OFFENSE',
                  yards: 5,
                  automaticFirstDown: false,
                  description: 'PLAY CLOCK HIT :00 BEFORE SNAP (-5 YDS · REPLAY DOWN)',
                  isPreSnap: true,
                  isClockFoul: true,
                });
              }
              break;
            }
          }
        }
      } catch (ePc) {}
    } else if (msg.type === 'RB_RESOLVE_PENALTY') {
      try {
        var pen = bridgeState.pendingPenalty;
        bridgeState.pendingPenalty = null;
        bridgeState.enginePaused = false;
        resetBridgeInputs(450);
        var acceptPen = Boolean(msg.accept);
        var OBJ_CTRL_PN = YYASSET_REF(0x0000002B);
        if (typeof GetWithArray === 'function') {
          var pnArr = GetWithArray(OBJ_CTRL_PN);
          for (var pnk in pnArr) {
            if (Object.prototype.hasOwnProperty.call(pnArr, pnk) && pnArr[pnk]) {
              var cPen = pnArr[pnk];
              if (pen && acceptPen) {
                var curScP = Number(cPen.gmlscrimmage) || 0;
                var deltaSc = pen.foulSide === 'DEFENSE' ? pen.yards : -pen.yards;
                var nextScP = Math.max(-49, Math.min(49, Math.round(curScP + deltaSc)));
                if (pen.foulSide === 'DEFENSE') {
                  var goalCap = Math.max(nextScP, curScP + Math.floor((50 - curScP) / 2));
                  if (curScP + deltaSc >= 50) nextScP = Math.min(49, goalCap);
                } else {
                  if (curScP + deltaSc <= -50) {
                    nextScP = Math.max(-49, Math.round(curScP - Math.max(1, Math.floor((50 + curScP) / 2))));
                  }
                }
                cPen.gmlscrimmage = nextScP;
                cPen.gmlx_scrim = 1300 + nextScP * 20 * (Number(cPen.gmldrivedir) || 1);
                if (pen.automaticFirstDown) {
                  cPen.gmldown = 1;
                  cPen.gmlyards = Math.min(10, Math.max(1, 50 - nextScP));
                } else if (pen.foulSide === 'DEFENSE') {
                  var remYdsD = Math.max(0, (Number(cPen.gmlyards) || 10) - (nextScP - curScP));
                  if (remYdsD <= 0) {
                    cPen.gmldown = 1;
                    cPen.gmlyards = Math.min(10, Math.max(1, 50 - nextScP));
                  } else {
                    cPen.gmlyards = remYdsD;
                  }
                } else {
                  cPen.gmlyards = Math.min(35, (Number(cPen.gmlyards) || 10) + (curScP - nextScP));
                }
                cPen.gmlx_yards = cPen.gmlx_scrim + cPen.gmlyards * 20 * (Number(cPen.gmldrivedir) || 1);
                cPen.gmlcomm_txt = pen.penaltyName + ' (' + (deltaSc >= 0 ? '+' : '') + (nextScP - curScP) + ' YDS)';
                cPen.gmlstate = 2;
                if (typeof gml_Script_s_set_up_play === 'function') {
                  gml_Script_s_set_up_play(cPen, cPen, true);
                }
              } else {
                cPen.gmlstate = 2;
                if (pen && pen.isPreSnap && typeof gml_Script_s_set_up_play === 'function') {
                  gml_Script_s_set_up_play(cPen, cPen, true);
                }
              }
              break;
            }
          }
        }
      } catch (ePen) {}
    }
  });

  function clampAttr(v, fallback) {
    var n = Math.round(Number(v));
    if (!isFinite(n) || n <= 0) return fallback;
    return Math.max(1, Math.min(10, n));
  }

  function hexToGmColor(hex, fallback) {
    var clean = String(hex || fallback || '#ffffff').trim().replace(/^#/, '').replace(/^\$/, '');
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) clean = 'ffffff';
    var r = parseInt(clean.slice(0, 2), 16);
    var g = parseInt(clean.slice(2, 4), 16);
    var b = parseInt(clean.slice(4, 6), 16);
    if (typeof make_color_rgb === 'function') return make_color_rgb(r, g, b);
    return (b << 16) + (g << 8) + r;
  }

  // Retro Bowl shader stores uniform color array as [b/div, g/div, r/div]
  function hexToShaderVec(hex, divisor) {
    var d = divisor || 256;
    var clean = String(hex || '#ffffff').trim().replace(/^#/, '').replace(/^\$/, '');
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) clean = 'ffffff';
    var r = parseInt(clean.slice(0, 2), 16);
    var g = parseInt(clean.slice(2, 4), 16);
    var b = parseInt(clean.slice(4, 6), 16);
    return [b / d, g / d, r / d];
  }

  function prewarmFieldVisualAssets(cfg) {
    if (!cfg) return;
    try {
      var eraUpper = String(cfg.homeEra || cfg.era || '').toUpperCase();
      var isCoField = eraUpper === 'COLLEGE';
      startTurfAtlasLoad(isCoField);
      if (isCoField) startConfSheetLoad();
      var preMfUrl = cfg.eventLogoUrl || cfg.homeLogoUrl || cfg.homePixelCrestUrl || '';
      if (preMfUrl) startMidfieldLogoLoad(preMfUrl);
      if (cfg.homePixelCrestUrl && cfg.homePixelCrestUrl !== preMfUrl) {
        startMidfieldLogoLoad(cfg.homePixelCrestUrl);
      }
    } catch (ePre) {}
  }

  function applyKitToMasterAndControllers(cfg, master, ctrl) {
    if (!cfg || !master) return;
    prewarmFieldVisualAssets(cfg);
    var awayKit = cfg.awayKit;
    var homeKit = cfg.homeKit;
    if (!awayKit || !homeKit) return;

    master.gmlcol_helmet_home = hexToShaderVec(homeKit.helmet, 256);
    master.gmlcol_logo_home = hexToShaderVec(homeKit.logo, 256);
    master.gmlcol_shirt_home = hexToShaderVec(homeKit.shirt, 256);
    master.gmlcol_sleeve_home = hexToShaderVec(homeKit.sleeve, 256);
    master.gmlcol_pants_home = hexToShaderVec(homeKit.pants, 256);
    master.gmlcol_pants_home_b = hexToShaderVec(homeKit.pants, 300);
    master.gmlcol_stripe_home = hexToShaderVec(homeKit.stripe, 256);
    master.gmlcol_socks1_home = hexToShaderVec(homeKit.socks1, 256);
    master.gmlcol_socks2_home = hexToShaderVec(homeKit.socks2, 256);
    master.gmlcol_endzone_home = hexToShaderVec(cfg.homeEndzoneHex || homeKit.shirt, 256);

    master.gmlcol_helmet_away = hexToShaderVec(awayKit.helmet, 256);
    master.gmlcol_logo_away = hexToShaderVec(awayKit.logo, 256);
    master.gmlcol_shirt_away = hexToShaderVec(awayKit.shirt, 256);
    master.gmlcol_sleeve_away = hexToShaderVec(awayKit.sleeve, 256);
    master.gmlcol_pants_away = hexToShaderVec(awayKit.pants, 256);
    master.gmlcol_pants_away_b = hexToShaderVec(awayKit.pants, 300);
    master.gmlcol_stripe_away = hexToShaderVec(awayKit.stripe, 256);
    master.gmlcol_socks1_away = hexToShaderVec(awayKit.socks1, 256);
    master.gmlcol_socks2_away = hexToShaderVec(awayKit.socks2, 256);
    master.gmlcol_endzone_away = hexToShaderVec(cfg.awayEndzoneHex || awayKit.shirt, 256);

    if (typeof gml_Script_s_blackwhite_colour_hack === 'function') {
      try {
        gml_Script_s_blackwhite_colour_hack(master, master, master.gmlcol_shirt_home);
        gml_Script_s_blackwhite_colour_hack(master, master, master.gmlcol_pants_home);
        gml_Script_s_blackwhite_colour_hack(master, master, master.gmlcol_stripe_home);
        gml_Script_s_blackwhite_colour_hack(master, master, master.gmlcol_shirt_away);
        gml_Script_s_blackwhite_colour_hack(master, master, master.gmlcol_pants_away);
        gml_Script_s_blackwhite_colour_hack(master, master, master.gmlcol_stripe_away);
      } catch (e) {}
    }

    if (ctrl) {
      ctrl.gmlshd_helmet = master.gmlcol_helmet_home;
      ctrl.gmlshd_shirt = master.gmlcol_shirt_home;
      ctrl.gmlshd_pants = master.gmlcol_pants_home;
      var ezCol = hexToGmColor((cfg.customField && cfg.customField.endzoneBg) || cfg.homeEndzoneHex || homeKit.shirt);
      ctrl.gmlc_endzone = ezCol;
      ctrl.gmlcomm_col_h = hexToGmColor(homeKit.shirt);
      ctrl.gmlcomm_col_a = hexToGmColor(awayKit.shirt);
    }

    // Also stamp active player instances on the field so they never render generic shader kits
    try {
      var isKick = typeof gml_Script_s_is_kickoff === 'function' && ctrl && yyGetBool(gml_Script_s_is_kickoff(ctrl, ctrl, 0));
      var poss = ctrl ? (Number(ctrl.gmlpossession) === 1 ? 1 : 0) : 1;
      var ofIsHome = isKick ? (poss === 0) : (poss === 1);
      var ofKit = ofIsHome ? homeKit : awayKit;
      var dfKit = ofIsHome ? awayKit : homeKit;

      var ofList = collectPlayers(YYASSET_REF(0x00000074));
      for (var i = 0; i < ofList.length; i++) {
        var op = ofList[i];
        op.gmlhelmet = hexToShaderVec(ofKit.helmet, 256);
        op.gmllogo = hexToShaderVec(ofKit.logo, 256);
        op.gmlshirt = hexToShaderVec(ofKit.shirt, 256);
        op.gmlsleeve = hexToShaderVec(ofKit.sleeve, 256);
        op.gmlpants = hexToShaderVec(ofKit.pants, 256);
        op.gmlpants_b = hexToShaderVec(ofKit.pants, 300);
        op.gmlstripe = hexToShaderVec(ofKit.stripe, 256);
        op.gmlsocks1 = hexToShaderVec(ofKit.socks1, 256);
        op.gmlsocks2 = hexToShaderVec(ofKit.socks2, 256);
        op.__rbAppliedKitHex = ofKit.shirt + '|' + ofKit.sleeve;
      }
      var dfList = collectPlayers(YYASSET_REF(0x00000073));
      for (var j = 0; j < dfList.length; j++) {
        var dp = dfList[j];
        dp.gmlhelmet = hexToShaderVec(dfKit.helmet, 256);
        dp.gmllogo = hexToShaderVec(dfKit.logo, 256);
        dp.gmlshirt = hexToShaderVec(dfKit.shirt, 256);
        dp.gmlsleeve = hexToShaderVec(dfKit.sleeve, 256);
        dp.gmlpants = hexToShaderVec(dfKit.pants, 256);
        dp.gmlpants_b = hexToShaderVec(dfKit.pants, 300);
        dp.gmlstripe = hexToShaderVec(dfKit.stripe, 256);
        dp.gmlsocks1 = hexToShaderVec(dfKit.socks1, 256);
        dp.gmlsocks2 = hexToShaderVec(dfKit.socks2, 256);
        dp.__rbAppliedKitHex = dfKit.shirt + '|' + dfKit.sleeve;
      }
    } catch (e) {}
  }

  function isDefensivePosition(pos) {
    return pos === 'DL' || pos === 'LB' || pos === 'DB' || pos === 'CB' || pos === 'S';
  }

  function isSpecialTeamsPosition(pos) {
    return pos === 'K' || pos === 'P' || pos === 'KR' || pos === 'PR';
  }

  function isOffensivePosition(pos) {
    return pos === 'QB' || pos === 'RB' || pos === 'WR' || pos === 'TE' || pos === 'OL';
  }

  function isOffenseOffBallPosition(pos) {
    return pos === 'RB' || pos === 'WR' || pos === 'TE' || pos === 'OL';
  }

  function getPlayerPosLabel(gmPos) {
    if (gmPos === 1) return 'QB';
    if (gmPos === 2) return 'RB';
    if (gmPos === 3) return 'TE';
    if (gmPos === 4) return 'WR';
    if (gmPos === 5) return 'OL';
    if (gmPos === 6) return 'DL';
    if (gmPos === 7) return 'LB';
    if (gmPos === 8) return 'CB';
    if (gmPos === 9) return 'S';
    if (gmPos === 10) return 'K';
    if (gmPos === 14) return 'KR';
    return 'DEF';
  }

  function isDefenseLiveMode(cfg, ctrl) {
    if (!cfg || !ctrl || cfg.controlMode === 'CPU_VS_CPU') return false;
    var humanOffense = Number(ctrl.gmlpossession) === Number(ctrl.gmlhuman_team);
    if (humanOffense) return false;
    return Boolean(isDefensivePosition(cfg.position) || cfg.playBothSides);
  }

  function stripUniformBorderBackdrop(ctx, w, h, tolerance) {
    try {
      var imgData = ctx.getImageData(0, 0, w, h);
      var d = imgData.data;
      var corners = [
        0,
        (w - 1) * 4,
        ((h - 1) * w) * 4,
        ((h - 1) * w + (w - 1)) * 4,
      ];
      // Only strip if ALL 4 corners are opaque and share essentially the same backdrop color
      var r0 = d[0], g0 = d[1], b0 = d[2], a0 = d[3];
      if (a0 < 230) return;
      for (var ci = 1; ci < corners.length; ci++) {
        var cIdx = corners[ci];
        if (d[cIdx + 3] < 230) return;
        if (Math.abs(d[cIdx] - r0) + Math.abs(d[cIdx + 1] - g0) + Math.abs(d[cIdx + 2] - b0) > 28) return;
      }
      var visited = new Uint8Array(w * h);
      var queue = new Int32Array(w * h);
      var head = 0, tail = 0;
      var tol = tolerance || 34;
      var tryPush = function (x, y) {
        if (x < 0 || y < 0 || x >= w || y >= h) return;
        var p = y * w + x;
        if (visited[p]) return;
        var idx = p * 4;
        if (d[idx + 3] < 20) {
          visited[p] = 1;
          queue[tail++] = p;
          return;
        }
        var dist = Math.abs(d[idx] - r0) + Math.abs(d[idx + 1] - g0) + Math.abs(d[idx + 2] - b0);
        if (dist <= tol) {
          visited[p] = 1;
          d[idx + 3] = 0;
          queue[tail++] = p;
        }
      };
      for (var bx = 0; bx < w; bx++) { tryPush(bx, 0); tryPush(bx, h - 1); }
      for (var by = 0; by < h; by++) { tryPush(0, by); tryPush(w - 1, by); }
      while (head < tail) {
        var cur = queue[head++];
        var cx = cur % w;
        var cy = (cur - cx) / w;
        tryPush(cx + 1, cy);
        tryPush(cx - 1, cy);
        tryPush(cx, cy + 1);
        tryPush(cx, cy - 1);
      }
      ctx.putImageData(imgData, 0, 0);
    } catch (eStrip) {}
  }

  function isGmlGraphicsReady() {
    if (!bridgeState.gmGraphicsReady) return false;
    if (typeof _53 === 'undefined' || !Array.isArray(_53)) return false;
    if (typeof _34 === 'undefined' || typeof _34._44 !== 'function') return false;
    if (typeof draw_sprite_ext !== 'function') return false;
    if (typeof _I6 !== 'undefined' && _I6) return true;
    if (typeof _v8 !== 'undefined' && _v8) return true;
    return false;
  }

  function isCachedSpriteValid(sprId) {
    if (!isGmlGraphicsReady() || typeof sprId !== 'number' || sprId < 0) return false;
    try {
      var sprObj = _34._44(sprId);
      if (!sprObj || !Array.isArray(sprObj._23) || !sprObj._23[0]) return false;
      var tpe = sprObj._23[0];
      if (!tpe.texture || _53[tpe.tp] !== tpe.texture || tpe.texture.complete !== true) return false;
      if (typeof _I6 !== 'undefined' && _I6 && !tpe.texture._g7 && typeof _f7 === 'function') {
        try {
          if (tpe.texture._DP1 === undefined) tpe.texture._DP1 = 0;
          _f7(tpe);
        } catch (eUp) {}
      }
      if (typeof _I6 !== 'undefined' && _I6 && !tpe.texture._g7) return false;
      return true;
    } catch (eVal) {
      return false;
    }
  }

  function markGmlGraphicsReady() {
    if (
      typeof _53 === 'undefined' ||
      !Array.isArray(_53) ||
      typeof _34 === 'undefined' ||
      typeof _34._44 !== 'function' ||
      typeof draw_sprite_ext !== 'function'
    ) {
      return false;
    }
    var hasContext = (typeof _I6 !== 'undefined' && Boolean(_I6)) || (typeof _v8 !== 'undefined' && Boolean(_v8));
    if (!hasContext) return false;
    bridgeState.gmGraphicsReady = true;
    if (!bridgeState._preReadyCachesCleared) {
      bridgeState._preReadyCachesCleared = true;
      var kPF;
      if (bridgeState.pixelFieldCache) {
        for (kPF in bridgeState.pixelFieldCache) {
          if (Object.prototype.hasOwnProperty.call(bridgeState.pixelFieldCache, kPF)) {
            if (!isCachedSpriteValid(bridgeState.pixelFieldCache[kPF] && bridgeState.pixelFieldCache[kPF].spr)) {
              delete bridgeState.pixelFieldCache[kPF];
            }
          }
        }
      }
      if (bridgeState.confSheetCache) {
        for (kPF in bridgeState.confSheetCache) {
          if (Object.prototype.hasOwnProperty.call(bridgeState.confSheetCache, kPF)) {
            if (!isCachedSpriteValid(bridgeState.confSheetCache[kPF] && bridgeState.confSheetCache[kPF].spr)) {
              delete bridgeState.confSheetCache[kPF];
            }
          }
        }
      }
      if (bridgeState.midfieldLogoCache) {
        for (kPF in bridgeState.midfieldLogoCache) {
          if (Object.prototype.hasOwnProperty.call(bridgeState.midfieldLogoCache, kPF)) {
            if (!isCachedSpriteValid(bridgeState.midfieldLogoCache[kPF] && bridgeState.midfieldLogoCache[kPF].spr)) {
              delete bridgeState.midfieldLogoCache[kPF];
            }
          }
        }
      }
    }
    return true;
  }

  function buildMidfieldLogoSpriteFromImg(homeLogoUrl, img) {
    if (!homeLogoUrl || !img || !img.complete || !img.naturalWidth || !img.naturalHeight) return null;
    if (!isGmlGraphicsReady()) return null;
    try {
      var size = 128;
      var cvs = document.createElement('canvas');
      cvs.width = size;
      cvs.height = size;
      var ctx = cvs.getContext('2d');
      if (!ctx) return null;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      var scale = (size - 8) / Math.max(img.naturalWidth, img.naturalHeight);
      var dw = Math.max(1, Math.round(img.naturalWidth * scale));
      var dh = Math.max(1, Math.round(img.naturalHeight * scale));
      ctx.drawImage(img, Math.round((size - dw) * 0.5), Math.round((size - dh) * 0.5), dw, dh);
      // Only strip opaque uniform backdrop on JPEG/solid-background logos so transparent crests/block letters stay crisp
      var cData = ctx.getImageData(0, 0, size, size).data;
      var cornerTransparent =
        cData[3] < 24 &&
        cData[(size - 1) * 4 + 3] < 24 &&
        cData[((size - 1) * size) * 4 + 3] < 24 &&
        cData[((size - 1) * size + (size - 1)) * 4 + 3] < 24;
      if (!cornerTransparent) {
        stripUniformBorderBackdrop(ctx, size, size, 32);
      }
      var spr = createSpriteFromCanvas(cvs, 0, 0);
      if (spr < 0 || !isCachedSpriteValid(spr)) return null;
      var entry = { spr: spr, w: size, h: size, ready: true };
      bridgeState.midfieldLogoCache[homeLogoUrl] = entry;
      return entry;
    } catch (eBuildMf) {
      return null;
    }
  }

  function ensureMidfieldLogoSprite(homeLogoUrl) {
    if (!homeLogoUrl) return null;
    var cached = bridgeState.midfieldLogoCache[homeLogoUrl];
    if (cached && cached.ready && isCachedSpriteValid(cached.spr)) {
      return cached;
    }
    if (cached && cached.ready && !isCachedSpriteValid(cached.spr)) {
      delete bridgeState.midfieldLogoCache[homeLogoUrl];
    }
    var loadedImg = bridgeState.midfieldLogoImgCache && bridgeState.midfieldLogoImgCache[homeLogoUrl];
    if (loadedImg && isGmlGraphicsReady()) {
      return buildMidfieldLogoSpriteFromImg(homeLogoUrl, loadedImg);
    }
    startMidfieldLogoLoad(homeLogoUrl);
    return null;
  }

  function startMidfieldLogoLoad(homeLogoUrl) {
    if (!homeLogoUrl) return;
    if (!bridgeState.midfieldLogoImgCache) bridgeState.midfieldLogoImgCache = {};
    if (bridgeState.midfieldLogoImgCache[homeLogoUrl]) {
      if (isGmlGraphicsReady()) {
        buildMidfieldLogoSpriteFromImg(homeLogoUrl, bridgeState.midfieldLogoImgCache[homeLogoUrl]);
      }
      return;
    }
    if (bridgeState.midfieldLogoLoading[homeLogoUrl]) return;
    bridgeState.midfieldLogoLoading[homeLogoUrl] = true;
    try {
      var resolvedUrl = homeLogoUrl;
      if (resolvedUrl.indexOf('http') !== 0 && resolvedUrl.indexOf('data:') !== 0) {
        resolvedUrl = window.location.origin + (resolvedUrl.charAt(0) === '/' ? resolvedUrl : '/' + resolvedUrl);
      }
      var img = new Image();
      if (resolvedUrl.indexOf('http') === 0 && resolvedUrl.indexOf(window.location.origin) !== 0) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = function () {
        bridgeState.midfieldLogoLoading[homeLogoUrl] = false;
        if (img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
          bridgeState.midfieldLogoImgCache[homeLogoUrl] = img;
          if (isGmlGraphicsReady()) {
            buildMidfieldLogoSpriteFromImg(homeLogoUrl, img);
          }
        }
      };
      img.onerror = function () {
        bridgeState.midfieldLogoLoading[homeLogoUrl] = false;
      };
      img.src = resolvedUrl;
    } catch (e) {
      bridgeState.midfieldLogoLoading[homeLogoUrl] = false;
    }
  }

  var PIXEL_FONT_5X7 = {
    '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
    '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
    'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    'B': ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
    'C': ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
    'D': ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
    'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    'F': ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
    'G': ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
    'H': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    'I': ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
    'J': ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
    'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
    'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
    'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
    'Q': ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
    'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
    'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    'U': ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
    'V': ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
    'W': ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
    'X': ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
    'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
    'Z': ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
    '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
    '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
    '<': ['00010', '00110', '01110', '11110', '01110', '00110', '00010'],
    '>': ['01000', '01100', '01110', '01111', '01110', '01100', '01000'],
    ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  };

  function drawPixelGlyphText(ctx, text, cx, cy, pxScale, color, shadowColor) {
    var s = String(text || '').toUpperCase();
    if (!s) return;
    var charW = 5 * pxScale;
    var gap = Math.max(1, pxScale);
    var totalW = s.length * charW + Math.max(0, s.length - 1) * gap;
    var startX = Math.round(cx - totalW * 0.5);
    var startY = Math.round(cy - 3.5 * pxScale);
    for (var ci = 0; ci < s.length; ci++) {
      var glyph = PIXEL_FONT_5X7[s.charAt(ci)] || PIXEL_FONT_5X7[' '];
      var gx = startX + ci * (charW + gap);
      for (var r = 0; r < 7; r++) {
        var row = glyph[r];
        for (var c = 0; c < 5; c++) {
          if (row.charAt(c) === '1') {
            if (shadowColor) {
              ctx.fillStyle = shadowColor;
              ctx.fillRect(gx + c * pxScale + Math.max(1, Math.floor(pxScale * 0.5)), startY + r * pxScale + Math.max(1, Math.floor(pxScale * 0.5)), pxScale, pxScale);
            }
            ctx.fillStyle = color;
            ctx.fillRect(gx + c * pxScale, startY + r * pxScale, pxScale, pxScale);
          }
        }
      }
    }
  }

  function createSpriteFromCanvas(cvs, xOrig, yOrig) {
    if (!cvs || !cvs.width || !cvs.height) return -1;
    if (!isGmlGraphicsReady()) return -1;
    try {
      cvs.complete = true;
      cvs._DP1 = 0;
      if (
        typeof _34 !== 'undefined' &&
        typeof _j71 === 'function' &&
        typeof __j === 'function' &&
        typeof _Ku === 'function' &&
        typeof _m71 !== 'undefined' &&
        typeof _ik === 'function' &&
        typeof _53 !== 'undefined'
      ) {
        var sprObj = new _j71();
        var sprId = _34._k71(sprObj);
        sprObj.pName = 'custom_field_' + sprId;
        sprObj.width = cvs.width;
        sprObj.height = cvs.height;
        sprObj._7F = new _Ku();
        sprObj._7F.right = sprObj.width;
        sprObj._7F.bottom = sprObj.height;
        sprObj.transparent = true;
        sprObj.smooth = false;
        sprObj.preload = true;
        sprObj._371 = 0;
        sprObj._l71 = _m71._n71;
        sprObj.xOrigin = xOrig || 0;
        sprObj.yOrigin = yOrig || 0;
        sprObj._hk = true;
        sprObj._45 = 1;
        sprObj._s71 = 0;
        sprObj._o71 = false;
        sprObj._p71 = false;
        sprObj._55 = [];
        sprObj._23 = [];
        sprObj.Masks = [];
        sprObj._471();
        sprObj._s71 = Math.max(sprObj._s71 || 0, Math.ceil(Math.hypot(cvs.width, cvs.height)) + 24);
        var tpe = new __j();
        sprObj._23[0] = tpe;
        tpe.x = 0;
        tpe.y = 0;
        tpe.w = sprObj.width;
        tpe.h = sprObj.height;
        tpe.XOffset = 0;
        tpe.YOffset = 0;
        tpe.CropWidth = tpe.w;
        tpe.CropHeight = tpe.h;
        tpe.ow = tpe.w;
        tpe.oh = tpe.h;
        tpe.tp = _ik(cvs);
        tpe.texture = _53[tpe.tp];
        if (tpe.texture) {
          // NOTE: tpe.texture IS the HTMLCanvasElement (cvs); assigning .width/.height resets & blanks canvas contents!
          tpe.texture.complete = true;
          tpe.texture._DP1 = 0;
          tpe.texture.texture = tpe.texture;
          tpe.texture.x = 0;
          tpe.texture.y = 0;
          tpe.texture.w = sprObj.width;
          tpe.texture.h = sprObj.height;
          tpe.texture.CropWidth = sprObj.width;
          tpe.texture.CropHeight = sprObj.height;
          tpe.texture.XOffset = 0;
          tpe.texture.YOffset = 0;
          tpe.texture.ow = sprObj.width;
          tpe.texture.oh = sprObj.height;
          tpe.texture._b71 = cvs;
        }
        tpe._T6 = [];
        tpe._U6 = 0;
        tpe._V6 = 4;
        tpe._K91 = 0;
        tpe._Uk = null;
        tpe._b71 = cvs;
        if (typeof _q71 === 'function') {
          try { _q71(tpe); } catch (eq) {}
        }
        if (tpe.texture) {
          tpe.texture.texture = tpe.texture;
          tpe.texture._b71 = cvs;
          tpe.texture.complete = true;
          tpe.texture._DP1 = 0;
        }
        tpe._b71 = cvs;
        if (typeof _I6 !== 'undefined' && _I6 && typeof _f7 === 'function') {
          try { _f7(tpe); } catch (ef) {}
        }
        return sprId;
      }
      if (typeof sprite_add === 'function') {
        return sprite_add(cvs.toDataURL('image/png'), 1, false, false, xOrig || 0, yOrig || 0);
      }
    } catch (e) {}
    return -1;
  }

  function getOrCreatePixelFieldSprite(cacheKey, w, h, drawFn) {
    if (!isGmlGraphicsReady()) return null;
    if (!bridgeState.pixelFieldCache) bridgeState.pixelFieldCache = {};
    var hit = bridgeState.pixelFieldCache[cacheKey];
    if (hit && hit.spr >= 0 && isCachedSpriteValid(hit.spr)) return hit;
    if (hit) delete bridgeState.pixelFieldCache[cacheKey];
    try {
      var cvs = document.createElement('canvas');
      cvs.width = w;
      cvs.height = h;
      var ctx = cvs.getContext('2d');
      if (!ctx) return null;
      ctx.imageSmoothingEnabled = false;
      drawFn(ctx, w, h);
      var spr = createSpriteFromCanvas(cvs, 0, 0);
      if (spr < 0 || !isCachedSpriteValid(spr)) return null;
      var entry = { spr: spr, w: w, h: h };
      bridgeState.pixelFieldCache[cacheKey] = entry;
      return entry;
    } catch (e) {
      return null;
    }
  }

  function drawCachedPixelSprite(inst, entry, x, y, alpha) {
    if (!entry || entry.spr < 0 || typeof draw_sprite_ext !== 'function') return;
    if (typeof sprite_exists === 'function' && !yyGetBool(sprite_exists(entry.spr))) return;
    if (typeof sprite_get_width === 'function' && sprite_get_width(entry.spr) <= 0) return;
    draw_sprite_ext(inst, entry.spr, 0, x, y, 1, 1, 0, 16777215, typeof alpha === 'number' ? alpha : 1);
  }

  function startTurfAtlasLoad(isCoMode) {
    var key = isCoMode ? 'co' : 'pro';
    if (!bridgeState.turfAtlasCache) bridgeState.turfAtlasCache = {};
    if (!bridgeState.turfAtlasLoading) bridgeState.turfAtlasLoading = {};
    if (bridgeState.turfAtlasCache[key] || bridgeState.turfAtlasLoading[key]) return;
    bridgeState.turfAtlasLoading[key] = true;
    try {
      var img = new Image();
      img.onload = function () {
        try {
          // Exact 1x field playing surface inside spr_field (tex1 at 2,787) & spr_field_co (tex2 at 2,243)
          var srcX = 2 + 150;
          var srcY = (isCoMode ? 243 : 787) + 33;
          var w = 1000;
          var h = 168;
          var cvs = document.createElement('canvas');
          cvs.width = w;
          cvs.height = h;
          var ctx = cvs.getContext('2d');
          if (
            ctx &&
            img.complete &&
            img.naturalWidth >= srcX + w &&
            img.naturalHeight >= srcY + h
          ) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(img, srcX, srcY, w, h, 0, 0, w, h);
            bridgeState.turfAtlasCache[key] = ctx.getImageData(0, 0, w, h);
          } else {
            bridgeState.turfAtlasLoading[key] = false;
          }
        } catch (err) {
          bridgeState.turfAtlasLoading[key] = false;
        }
      };
      img.onerror = function () {
        bridgeState.turfAtlasLoading[key] = false;
      };
      img.src = isCoMode ? 'html5game/RetroBowl_texture_2.png' : 'html5game/RetroBowl_texture_1.png';
    } catch (e) {
      bridgeState.turfAtlasLoading[key] = false;
    }
  }

  function parseHexBytes(hex, fb) {
    var clean = String(hex || fb || '#2f8236').trim().replace(/^#/, '').replace(/^\$/, '');
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) clean = '2f8236';
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }

  function isLightColorHex(hex) {
    var clean = String(hex || '#1e3a8a').trim().replace('#', '').replace('$', '');
    if (clean.length !== 6) return false;
    var r = parseInt(clean.slice(0, 2), 16) || 0;
    var g = parseInt(clean.slice(2, 4), 16) || 0;
    var b = parseInt(clean.slice(4, 6), 16) || 0;
    return 0.299 * r + 0.587 * g + 0.114 * b > 165;
  }

  function normalizeConfBadgeLabel(conf, era, subdiv) {
    var c = String(conf || '').toUpperCase().trim();
    if (c.indexOf('SEC') >= 0) return { tag: 'SEC', bg: '#0c2340', fg: '#ffd046', border: '#ffffff' };
    if (c.indexOf('B1G') >= 0 || c.indexOf('BIG TEN') >= 0 || c.indexOf('BIG10') >= 0) return { tag: 'B1G', bg: '#0088ce', fg: '#ffffff', border: '#0b1e36' };
    if (c.indexOf('ACC') >= 0) return { tag: 'ACC', bg: '#013ca6', fg: '#ffffff', border: '#9eb8e8' };
    if (c.indexOf('XII') >= 0 || c.indexOf('BIG 12') >= 0 || c.indexOf('BIG12') >= 0) return { tag: 'XII', bg: '#c8102e', fg: '#ffffff', border: '#111827' };
    if (c.indexOf('PAC') >= 0) return { tag: 'PAC', bg: '#002244', fg: '#38bdf8', border: '#ffffff' };
    if (c.indexOf('AAC') >= 0 || c.indexOf('AMERICAN') >= 0) return { tag: 'AAC', bg: '#0b2149', fg: '#ef4444', border: '#ffffff' };
    if (c.indexOf('INDEP') >= 0 || c === 'IND') return { tag: 'IND', bg: '#0c2340', fg: '#ffffff', border: '#e8c14b' };
    if (c.indexOf('CUSA') >= 0 || c.indexOf('C-USA') >= 0 || c.indexOf('CONFERENCE USA') >= 0) return { tag: 'CUSA', bg: '#0a2240', fg: '#facc15', border: '#ef4444' };
    if (c.indexOf('MAC') >= 0) return { tag: 'MAC', bg: '#046a38', fg: '#ffffff', border: '#facc15' };
    if (c === 'MW' || c === 'MWC' || c.indexOf('MOUNTAIN') >= 0) return { tag: 'MW', bg: '#311b6b', fg: '#d4d4d8', border: '#ffffff' };
    if (c.indexOf('SBC') >= 0 || c.indexOf('SUN BELT') >= 0) return { tag: 'SBC', bg: '#002d62', fg: '#f5b800', border: '#ffffff' };
    if (String(subdiv || '').toUpperCase() === 'D2' || c.indexOf('SIAC') >= 0 || c.indexOf('CIAA') >= 0 || c.indexOf('PSAC') >= 0 || c.indexOf('GSC') >= 0) {
      var d2Tag = c.replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'D2';
      return { tag: d2Tag, bg: '#1e293b', fg: '#fbbf24', border: '#ffffff' };
    }
    if (String(subdiv || '').toUpperCase() === 'FCS' || c.indexOf('SWAC') >= 0 || c.indexOf('MEAC') >= 0 || c.indexOf('IVY') >= 0 || c.indexOf('CAA') >= 0 || c.indexOf('MVFC') >= 0) {
      var fcsTag = c.replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'FCS';
      return { tag: fcsTag, bg: '#14532d', fg: '#ffffff', border: '#fbbf24' };
    }
    var fallbackTag = c.replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'NCAA';
    return { tag: fallbackTag, bg: '#0f172a', fg: '#ffffff', border: '#e8c14b' };
  }

  function getCustomTurfSprite(cfg, isCoMode) {
    var cf = cfg.customField || {};
    var raw1 = String(cfg.homeTurfPrimary || cf.turfPrimary || '#2f8236').trim();
    var raw2 = String(cfg.homeTurfSecondary || cf.turfSecondary || '#29722f').trim();
    var mowed = cf.mowedStripes !== false;

    var atlasKey = isCoMode ? 'co' : 'pro';
    startTurfAtlasLoad(isCoMode);
    var baseImgData = bridgeState.turfAtlasCache && bridgeState.turfAtlasCache[atlasKey];
    if (!baseImgData) return null;

    var key = 'turf_hd_v4_' + atlasKey + '_' + raw1 + '_' + raw2 + '_' + (mowed ? 1 : 0);
    return getOrCreatePixelFieldSprite(key, 2000, 336, function (ctx, w, h) {
      var rgb1 = parseHexBytes(raw1, '#2f8236');
      var rgb2 = parseHexBytes(raw2, '#29722f');
      var out = ctx.createImageData(w, h);
      var src = baseImgData.data;
      var dst = out.data;
      var baseW = 1000;
      var baseH = 168;

      for (var py = 0; py < baseH; py++) {
        var edgeShadow = py < 6 ? 0.87 + (py / 6) * 0.13 : py > baseH - 7 ? 0.88 + ((baseH - 1 - py) / 6) * 0.12 : 1.0;
        var inHashY = py >= 56 && py <= 112;
        for (var px = 0; px < baseW; px++) {
          var sIdx = (py * baseW + px) * 4;
          var r = src[sIdx];
          var g = src[sIdx + 1];
          var b = src[sIdx + 2];
          var a = src[sIdx + 3];
          // Mask ONLY the exact 25-yd RB/RBC emblem stamps & tiny 50-yd RBC mark while keeping all white/chalk lines & numbers untouched
          var inRb25Corner =
            ((py <= 26 || py >= 142) && ((px >= 224 && px <= 276) || (px >= 724 && px <= 776))) ||
            (px >= 492 && px <= 508 && py >= 76 && py <= 91);
          var maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
          var minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
          var isChalkLineOrNum = (r + g + b) > 420 && (maxC - minC) < 42;
          var isGrass = a > 128 && g > r + 20 && g > b + 24 && r < 140;
          var isMud = a > 128 && r >= 70 && r <= 110 && g >= 60 && g <= 96 && b <= 52;
          var isRbStampPixel = inRb25Corner && a > 120 && !isChalkLineOrNum && !isGrass;

          var isPaintTurf = isGrass || isMud || isRbStampPixel;
          if (!isPaintTurf) continue;

          var band = Math.floor(px / 50);
          var bandPos = (px % 50) / 50;
          var isAlt = mowed && band % 2 === 1;
          var col = isAlt ? rgb2 : rgb1;
          // Subtle directional mow sheen across each 5-yard stripe
          var mowSheen = mowed ? (isAlt ? 0.985 + bandPos * 0.03 : 1.02 - bandPos * 0.03) : 1.0;
          var baseShade = (isRbStampPixel ? 1.0 : g < 134 ? 0.95 : g > 145 ? 1.045 : 1.0) * mowSheen * edgeShadow;
          // Very subtle center-field / between-the-hashes wear
          var wearAmt = 0;
          if (inHashY && px >= 220 && px <= 780) {
            var cxD = 1.0 - Math.abs(px - 500) / 280;
            var cyD = 1.0 - Math.abs(py - 84) / 28;
            wearAmt = cxD * cyD * 0.045;
          }

          var baseR = col[0] * baseShade;
          var baseG = col[1] * baseShade;
          var baseB = col[2] * baseShade;

          // Fill 2x2 HD sub-pixels with organic micro-blade turf grain
          for (var sy = 0; sy < 2; sy++) {
            var dy = py * 2 + sy;
            for (var sx = 0; sx < 2; sx++) {
              var dx = px * 2 + sx;
              var dIdx = (dy * w + dx) * 4;
              var h1 = ((dx * 374761393 + dy * 668265263) ^ (dx * 1274126177)) >>> 0;
              var grain = (((h1 & 255) / 255) - 0.5) * 0.085;
              // Vertical blade micro-streak
              var blade = (((dx * 1103515245 + (dy >> 1) * 12345) & 31) / 31 - 0.5) * 0.035;
              var mult = 1.0 + grain + blade;
              var fr = baseR * mult + wearAmt * 18;
              var fg = baseG * mult - wearAmt * 8;
              var fb = baseB * mult - wearAmt * 14;
              dst[dIdx] = fr < 0 ? 0 : fr > 255 ? 255 : fr | 0;
              dst[dIdx + 1] = fg < 0 ? 0 : fg > 255 ? 255 : fg | 0;
              dst[dIdx + 2] = fb < 0 ? 0 : fb > 255 ? 255 : fb | 0;
              dst[dIdx + 3] = 255;
            }
          }
        }
      }
      ctx.putImageData(out, 0, 0);

      // Subtle painted chalk goal lines & crisp sideline apron borders (native 1:1 sharpness)
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fillRect(0, 0, w, 3);
      ctx.fillRect(0, h - 3, w, 3);
      ctx.fillRect(0, 0, 4, h);
      ctx.fillRect(w - 4, 0, 4, h);

      // Crisp subtle 5-yard stripe seam highlights for broadcast readability
      if (mowed) {
        ctx.fillStyle = 'rgba(255,255,255,0.045)';
        for (var seamX = 100; seamX < w; seamX += 200) {
          ctx.fillRect(seamX - 1, 3, 2, h - 6);
        }
      }
    });
  }

  function getCommemorativeStampSprite(stamp) {
    if (!stamp || stamp === 'NONE') return null;
    var txt = stamp === 'AMERICA_250' ? 'USA 250' : stamp === 'SUPER_BOWL' ? 'CHAMP' : stamp === 'STATE_FINALS' ? 'FINALS' : 'CFP';
    return getOrCreatePixelFieldSprite('stamp_' + stamp, 76, 26, function (ctx, w, h) {
      ctx.fillStyle = '#0b1220';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      drawPixelGlyphText(ctx, txt, w * 0.5, h * 0.5, 2, '#facc15', '#000000');
    });
  }

  function getCustomEndzoneSprite(side, cfg) {
    var cf = cfg.customField || {};
    var isNeutral = Boolean(cfg.isNeutralSite);
    var useAway = isNeutral && side === 'L';
    var bgHex = useAway ? cfg.awayEndzoneHex || '#1e3a8a' : cfg.homeEndzoneHex || cf.endzoneBg || '#1e3a8a';
    var secHex = useAway ? cfg.awayEndzoneSecondaryHex || '#ffffff' : cfg.homeEndzoneSecondaryHex || cf.endzoneBorderColor || '#ffffff';
    var labelRaw = useAway ? cfg.awayEndzoneText || cfg.awayShortName || 'AWAY' : cfg.homeEndzoneText || cf.endzoneText || cfg.homeShortName || 'HOME';
    var label = String(labelRaw).toUpperCase().replace(/[^A-Z0-9\-\.\s]/g, '').trim().slice(0, 14) || 'HOME';
    var pattern = isNeutral ? 'SOLID' : String(cfg.endzonePattern || 'SOLID');
    var textHex = cf.endzoneTextColor && !useAway && cf.endzoneTextColor.toLowerCase() !== bgHex.toLowerCase()
      ? cf.endzoneTextColor
      : isLightColorHex(bgHex)
        ? '#0b1220'
        : '#ffffff';
    var outlineHex = secHex.toLowerCase() === textHex.toLowerCase() ? '#090d16' : secHex;

    var key = 'ez_hd_v2_' + side + '_' + bgHex + '_' + secHex + '_' + textHex + '_' + pattern + '_' + label;
    return getOrCreatePixelFieldSprite(key, 200, 336, function (ctx, w, h) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, w, h);

      if (pattern === 'CHECKERBOARD') {
        var sq = 34;
        for (var ry = 6; ry < h - 6; ry += sq) {
          for (var rx = 6; rx < w - 6; rx += sq) {
            if ((Math.floor(rx / sq) + Math.floor(ry / sq)) % 2 === 1) {
              ctx.fillStyle = secHex;
              ctx.fillRect(rx, ry, Math.min(sq, w - 6 - rx), Math.min(sq, h - 6 - ry));
            }
          }
        }
        ctx.fillStyle = bgHex;
        ctx.fillRect(52, 24, w - 104, h - 48);
      } else if (pattern === 'DIAGONAL') {
        ctx.fillStyle = secHex;
        for (var d = -h; d < w + h; d += 36) {
          ctx.beginPath();
          ctx.moveTo(d, 0);
          ctx.lineTo(d + 16, 0);
          ctx.lineTo(d + 16 - h * 0.45, h);
          ctx.lineTo(d - h * 0.45, h);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = bgHex;
        ctx.fillRect(46, 22, w - 92, h - 44);
      } else if (pattern === 'MARYLAND_FLAG') {
        var mColors = ['#0f172a', '#facc15', '#dc2626', '#ffffff'];
        var tile = 28;
        for (var my = 6; my < h - 6; my += tile) {
          for (var mx = 6; mx < w - 6; mx += tile) {
            var idx = (Math.floor(mx / tile) + Math.floor(my / tile)) % 4;
            ctx.fillStyle = mColors[idx];
            ctx.fillRect(mx, my, Math.min(tile, w - 6 - mx), Math.min(tile, h - 6 - my));
          }
        }
        ctx.fillStyle = bgHex;
        ctx.fillRect(52, 24, w - 104, h - 48);
      } else {
        // Subtle diagonal turf sheen bars on solid endzones
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        for (var sb = 0; sb < w; sb += 40) {
          ctx.fillRect(sb, 0, 20, h);
        }
      }

      // Painted turf blade grain so endzones look like real dyed stadium grass
      var imgData = ctx.getImageData(0, 0, w, h);
      var ed = imgData.data;
      for (var gy = 0; gy < h; gy++) {
        var ezEdge = gy < 12 ? 0.88 + (gy / 12) * 0.12 : gy > h - 13 ? 0.88 + ((h - 1 - gy) / 12) * 0.12 : 1.0;
        for (var gx = 0; gx < w; gx++) {
          var eIdx = (gy * w + gx) * 4;
          var eh = ((gx * 374761393 + gy * 668265263) ^ (gx * 1274126177)) >>> 0;
          var eNoise = (((eh & 255) / 255) - 0.5) * 18;
          var er = ed[eIdx] * ezEdge + eNoise;
          var eg = ed[eIdx + 1] * ezEdge + eNoise;
          var eb = ed[eIdx + 2] * ezEdge + eNoise;
          ed[eIdx] = er < 0 ? 0 : er > 255 ? 255 : er | 0;
          ed[eIdx + 1] = eg < 0 ? 0 : eg > 255 ? 255 : eg | 0;
          ed[eIdx + 2] = eb < 0 ? 0 : eb > 255 ? 255 : eb | 0;
        }
      }
      ctx.putImageData(imgData, 0, 0);

      // Secondary inner varsity frame + thin accent pinstripe + crisp chalk perimeter
      ctx.strokeStyle = secHex;
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillRect(0, 0, w, 4);
      ctx.fillRect(0, h - 4, w, 4);
      ctx.fillRect(0, 0, 4, h);
      ctx.fillRect(w - 4, 0, 4, h);

      // 3D-shaded orange corner pylons at the goal line
      var pylonX = side === 'L' ? w - 9 : 2;
      var pylonYs = [2, h - 10];
      for (var pyi = 0; pyi < pylonYs.length; pyi++) {
        var ply = pylonYs[pyi];
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(pylonX + 1, ply + 2, 7, 8);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(pylonX, ply, 7, 8);
        ctx.fillStyle = '#fdba74';
        ctx.fillRect(pylonX, ply, 3, 8);
      }

      // Bold uppercase rotated team lettering (sculpted shadow + thick varsity outline + subtle highlight)
      var fontSize = label.length <= 6 ? 46 : label.length <= 9 ? 38 : label.length <= 12 ? 31 : 25;
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.rotate(side === 'L' ? -Math.PI * 0.5 : Math.PI * 0.5);
      ctx.font = '900 ' + fontSize + 'px Impact, "Arial Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.fillStyle = 'rgba(9,13,22,0.82)';
      ctx.fillText(label, 3, 4);
      ctx.strokeStyle = 'rgba(9,13,22,0.75)';
      ctx.lineWidth = 10;
      ctx.strokeText(label, 0, 0);
      ctx.strokeStyle = outlineHex;
      ctx.lineWidth = 6;
      ctx.strokeText(label, 0, 0);
      ctx.fillStyle = textHex;
      ctx.fillText(label, 0, 0);
      var lGrad = ctx.createLinearGradient(0, -fontSize * 0.45, 0, fontSize * 0.45);
      lGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
      lGrad.addColorStop(0.5, 'rgba(255,255,255,0)');
      lGrad.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = lGrad;
      ctx.fillText(label, 0, 0);
      ctx.restore();
    });
  }

  // Exact non-overlapping rects in image_bee9dbb4.png (702x652)
  var CONF_SHEET_CELLS = {
    AAC: { sx: 28, sy: 0, sw: 184, sh: 198 },
    ACC: { sx: 228, sy: 24, sw: 228, sh: 146 },
    B1G: { sx: 456, sy: 28, sw: 214, sh: 144 },
    XII: { sx: 6, sy: 230, sw: 224, sh: 176 },
    CUSA: { sx: 230, sy: 266, sw: 224, sh: 106 },
    MAC: { sx: 450, sy: 205, sw: 220, sh: 228 },
    MW: { sx: 22, sy: 432, sw: 190, sh: 220 },
    PAC: { sx: 254, sy: 432, sw: 168, sh: 220 },
    SEC: { sx: 448, sy: 432, sw: 228, sh: 220 },
  };

  function startConfSheetLoad() {
    if (bridgeState.confSheetStatus === 'LOADING' || bridgeState.confSheetStatus === 'READY' || bridgeState.confSheetStatus === 'ERR') return;
    bridgeState.confSheetStatus = 'LOADING';
    try {
      var img = new Image();
      img.onload = function () {
        bridgeState.confSheetImg = img;
        bridgeState.confSheetStatus = 'READY';
      };
      img.onerror = function () {
        bridgeState.confSheetStatus = 'ERR';
      };
      img.src = window.location.origin + '/assets/aistudio/image_bee9dbb4.png';
    } catch (e) {
      bridgeState.confSheetStatus = 'ERR';
    }
  }

  function buildSheetConfSprite(tag) {
    if (!isGmlGraphicsReady()) return null;
    var cell = CONF_SHEET_CELLS[tag];
    if (!cell) return null;
    startConfSheetLoad();
    if (bridgeState.confSheetStatus !== 'READY' || !bridgeState.confSheetImg) return null;
    if (!bridgeState.confSheetCache) bridgeState.confSheetCache = {};
    var hitConf = bridgeState.confSheetCache[tag];
    if (hitConf && isCachedSpriteValid(hitConf.spr)) return hitConf;
    if (hitConf) delete bridgeState.confSheetCache[tag];

    try {
      var sheet = bridgeState.confSheetImg;
      if (!sheet || !sheet.complete || !sheet.naturalWidth || !sheet.naturalHeight) return null;
      var sx = Math.max(0, Math.min(sheet.naturalWidth - 10, cell.sx));
      var sy = Math.max(0, Math.min(sheet.naturalHeight - 10, cell.sy));
      var cellW = Math.min(cell.sw, sheet.naturalWidth - sx);
      var cellH = Math.min(cell.sh, sheet.naturalHeight - sy);
      if (cellW < 10 || cellH < 10) return null;

      var tmp = document.createElement('canvas');
      tmp.width = cellW;
      tmp.height = cellH;
      var tctx = tmp.getContext('2d');
      if (!tctx) return null;
      tctx.imageSmoothingEnabled = false;
      tctx.drawImage(sheet, sx, sy, cellW, cellH, 0, 0, cellW, cellH);

      var imgData = tctx.getImageData(0, 0, cellW, cellH);
      var d = imgData.data;
      var cr = 41, cg = 40, cb = 46;
      // Edge BFS flood-fill strip so interior black/navy pixels inside B1G, PAC 12, AAC, MAC stay intact
      var visited = new Uint8Array(cellW * cellH);
      var queue = new Int32Array(cellW * cellH);
      var head = 0, tail = 0;
      var pushBg = function (x, y) {
        if (x < 0 || y < 0 || x >= cellW || y >= cellH) return;
        var p = y * cellW + x;
        if (visited[p]) return;
        var idx = p * 4;
        if (d[idx + 3] < 24) {
          visited[p] = 1;
          queue[tail++] = p;
          return;
        }
        var dist = Math.abs(d[idx] - cr) + Math.abs(d[idx + 1] - cg) + Math.abs(d[idx + 2] - cb);
        if (dist <= 36) {
          visited[p] = 1;
          d[idx + 3] = 0;
          queue[tail++] = p;
        }
      };
      for (var bx = 0; bx < cellW; bx++) { pushBg(bx, 0); pushBg(bx, cellH - 1); }
      for (var by = 0; by < cellH; by++) { pushBg(0, by); pushBg(cellW - 1, by); }
      while (head < tail) {
        var cur = queue[head++];
        var cx = cur % cellW;
        var cy = (cur - cx) / cellW;
        pushBg(cx + 1, cy);
        pushBg(cx - 1, cy);
        pushBg(cx, cy + 1);
        pushBg(cx, cy - 1);
      }

      var minX = cellW, minY = cellH, maxX = -1, maxY = -1;
      for (var y = 0; y < cellH; y++) {
        for (var x = 0; x < cellW; x++) {
          var a = d[(y * cellW + x) * 4 + 3];
          if (a > 24) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      tctx.putImageData(imgData, 0, 0);

      if (maxX <= minX || maxY <= minY) return null;
      var tw = maxX - minX + 1;
      var th = maxY - minY + 1;
      var outW = 60;
      var outH = 44;
      var out = document.createElement('canvas');
      out.width = outW;
      out.height = outH;
      var octx = out.getContext('2d');
      if (!octx) return null;
      octx.imageSmoothingEnabled = false;
      var sc = Math.min((outW - 4) / tw, (outH - 4) / th);
      var dw = Math.max(12, Math.round(tw * sc));
      var dh = Math.max(12, Math.round(th * sc));
      octx.drawImage(tmp, minX, minY, tw, th, Math.round((outW - dw) * 0.5), Math.round((outH - dh) * 0.5), dw, dh);
      var spr = createSpriteFromCanvas(out, 0, 0);
      if (spr < 0) return null;
      var entry = { spr: spr, w: outW, h: outH };
      bridgeState.confSheetCache[tag] = entry;
      return entry;
    } catch (err) {
      return null;
    }
  }

  function getConferenceEmblemSprite(cfg, allowAnyEra) {
    var homeEraUpper = String(cfg.homeEra || cfg.era || '').toUpperCase();
    if (!allowAnyEra && homeEraUpper !== 'COLLEGE') return null;
    var cf = cfg.customField || {};
    var rawBadge = cf.conferenceBadge && cf.conferenceBadge !== 'AUTO' ? String(cf.conferenceBadge).toUpperCase().trim() : '';
    if (homeEraUpper === 'COLLEGE' && (rawBadge === 'HS' || rawBadge === 'HS STATE')) {
      rawBadge = '';
    }
    var confInput = rawBadge || cfg.homeConference || '';
    var info = normalizeConfBadgeLabel(confInput, cfg.homeEra || cfg.era, cfg.homeSubdivision);
    var sheetSpr = buildSheetConfSprite(info.tag);
    if (sheetSpr) return sheetSpr;
    var key = 'conf25_shield_' + info.tag + '_' + info.bg + '_' + info.fg;
    return getOrCreatePixelFieldSprite(key, 60, 38, function (ctx, w, h) {
      ctx.imageSmoothingEnabled = false;
      // Crisp 16-bit Conference Shield Seal (for SBC, FCS, D2, IND, etc.)
      ctx.fillStyle = '#090d16';
      ctx.fillRect(4, 2, w - 8, h - 10);
      ctx.fillRect(8, h - 8, w - 16, 4);
      ctx.fillRect(14, h - 4, w - 28, 3);
      ctx.fillStyle = info.border;
      ctx.fillRect(6, 4, w - 12, h - 14);
      ctx.fillRect(10, h - 10, w - 20, 4);
      ctx.fillStyle = info.bg;
      ctx.fillRect(8, 6, w - 16, h - 18);
      ctx.fillRect(12, h - 12, w - 24, 4);
      drawPixelGlyphText(ctx, info.tag, w * 0.5, h * 0.44, 2, info.fg, 'rgba(0,0,0,0.75)');
    });
  }

  function drawPixelGlyphTextOutlined(ctx, text, cx, cy, pxScale, fillColor, outlineColor, shadowColor) {
    var s = String(text || '').toUpperCase();
    if (!s) return;
    var charW = 5 * pxScale;
    var gap = Math.max(2, pxScale);
    var totalW = s.length * charW + Math.max(0, s.length - 1) * gap;
    var startX = Math.round(cx - totalW * 0.5);
    var startY = Math.round(cy - 3.5 * pxScale);
    var passOffsets = [
      { ox: 2, oy: 2, col: shadowColor || 'rgba(9,13,22,0.9)' },
      { ox: -2, oy: 0, col: outlineColor },
      { ox: 2, oy: 0, col: outlineColor },
      { ox: 0, oy: -2, col: outlineColor },
      { ox: 0, oy: 2, col: outlineColor },
      { ox: -2, oy: -2, col: outlineColor },
      { ox: 2, oy: -2, col: outlineColor },
      { ox: -2, oy: 2, col: outlineColor },
      { ox: 2, oy: 2, col: outlineColor },
      { ox: 0, oy: 0, col: fillColor },
    ];
    for (var pi = 0; pi < passOffsets.length; pi++) {
      var pOff = passOffsets[pi];
      ctx.fillStyle = pOff.col;
      for (var ci = 0; ci < s.length; ci++) {
        var glyph = PIXEL_FONT_5X7[s.charAt(ci)] || PIXEL_FONT_5X7[' '];
        var gx = startX + ci * (charW + gap) + pOff.ox;
        for (var r = 0; r < 7; r++) {
          var row = glyph[r];
          for (var c = 0; c < 5; c++) {
            if (row.charAt(c) === '1') {
              ctx.fillRect(gx + c * pxScale, startY + r * pxScale + pOff.oy, pxScale, pxScale);
            }
          }
        }
      }
    }
  }

  function getMidfieldMonogramSprite(cfg) {
    var cf = cfg.customField || {};
    var txt = String(cf.midfieldText || cfg.homeShortName || 'HS').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'HS';
    var primary = cfg.homeEndzoneHex || (cfg.homeKit && cfg.homeKit.shirt) || '#1e3a8a';
    var secondary = cfg.homeEndzoneSecondaryHex || (cfg.homeKit && cfg.homeKit.sleeve) || '#ffffff';
    if (secondary.toLowerCase() === primary.toLowerCase()) {
      secondary = isLightColorHex(primary) ? '#0f172a' : '#ffffff';
    }
    var outer = isLightColorHex(primary) && isLightColorHex(secondary) ? '#0f172a' : '#ffffff';
    var fontSize = txt.length === 1 ? 94 : txt.length === 2 ? 74 : 54;
    return getOrCreatePixelFieldSprite('mid_hs_varsity_v2_' + txt + '_' + primary + '_' + secondary, 168, 112, function (ctx, w, h) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.font = '900 ' + fontSize + 'px Georgia, "Times New Roman", Impact, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'miter';
      ctx.miterLimit = 2.5;
      // Grounded drop shadow
      ctx.lineWidth = 14;
      ctx.strokeStyle = 'rgba(9,13,22,0.82)';
      ctx.strokeText(txt, w * 0.5 + 3, h * 0.53 + 4);
      // Outer high-contrast rim
      ctx.lineWidth = 12;
      ctx.strokeStyle = outer;
      ctx.strokeText(txt, w * 0.5, h * 0.53);
      // Secondary varsity trim
      ctx.lineWidth = 7;
      ctx.strokeStyle = secondary;
      ctx.strokeText(txt, w * 0.5, h * 0.53);
      // Primary fill
      ctx.fillStyle = primary;
      ctx.fillText(txt, w * 0.5, h * 0.53);
    });
  }

  function saveInstantReplayClip(label, forceAutoPlay) {
    var cfg = readBridgeConfig();
    if (!cfg || cfg.replaysMode === 'OFF') return;
    if (!Array.isArray(bridgeState.replayRing) || bridgeState.replayRing.length < 10) return;
    bridgeState.replayClip = bridgeState.replayRing.slice(-150);
    bridgeState.replayLabel = label || 'BIG PLAY REPLAY';
    bridgeState.replayAvailable = true;
    postToParent({
      type: 'RB_REPLAY_AVAILABLE',
      label: bridgeState.replayLabel,
      frames: bridgeState.replayClip.length,
      ts: Date.now(),
    });
    if (forceAutoPlay && cfg.replaysMode === 'ALL') {
      bridgeState.replayPlaying = true;
      bridgeState.replayIndex = 0;
      postToParent({
        type: 'RB_REPLAY_STATUS',
        playing: true,
        label: bridgeState.replayLabel,
        ts: Date.now(),
      });
    }
  }

  // Exact discrete GML ball flight simulator matching RetroBowl s_update_ball_movement (drag=0.986, zvel-=0.08)
  function simulateThrowTrajectory(qx, qy, aimX, aimY, vInput) {
    var dx = aimX - qx;
    var dy = aimY - qy;
    var dist = Math.hypot(dx, dy);
    var v = typeof vInput === 'number' && isFinite(vInput) ? vInput : solveThrowVelocity(dist);
    var ux = dist > 0.001 ? dx / dist : 1;
    var uy = dist > 0.001 ? dy / dist : 0;
    var curX = qx;
    var curY = qy;
    var h = 9;
    var vel = v;
    var zvel = v * 0.35;
    var points = [];
    for (var t = 1; t <= 120; t++) {
      vel = vel * 0.986;
      zvel = zvel - 0.08;
      curX += ux * vel;
      curY += uy * vel;
      h += zvel;
      points.push({ t: t, x: curX, y: curY, h: h, zvel: zvel });
      if (zvel < 0 && h <= 8) break;
    }
    var lastPt = points.length > 0 ? points[points.length - 1] : { t: 1, x: aimX, y: aimY, h: 8, zvel: -1 };
    return {
      v: v,
      ang: ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360,
      landX: lastPt.x,
      landY: lastPt.y,
      flightFrames: lastPt.t,
      points: points,
    };
  }

  // Accurate NFL/NCAA FG distance from LOS: yards to goal line (50 - scrimmage) + 17 (7-yd snap + 10-yd endzone)
  function computeFgDistanceYards(scrim) {
    return Math.max(18, Math.round(50 - (Number(scrim) || 0) + 17));
  }

  function getFieldWindSpeed(ctxInst, ctxOther) {
    try {
      var wInst = yyInst(ctxInst, ctxOther, YYASSET_REF(0x0000009B));
      if (wInst && typeof wInst.gmlwind === 'number') {
        return Math.max(0, Math.min(9, Number(wInst.gmlwind) || 0));
      }
    } catch (ew) {}
    return 0;
  }

  // Realistic FG make curve by distance, kicker skill, and wind (no auto-make floor)
  function computeRealisticFgMakeProb(fgDist, kickerSkill, windSpeed) {
    var d = Math.max(18, Number(fgDist) || 45);
    var skill = Math.max(1, Math.min(10, Number(kickerSkill) || 6));
    var wind = Math.max(0, Number(windSpeed) || 0);
    var baseProb;
    if (d <= 24) {
      baseProb = 0.97;
    } else if (d <= 34) {
      baseProb = 0.96 - (d - 24) * 0.008;
    } else if (d <= 44) {
      baseProb = 0.88 - (d - 34) * 0.015;
    } else if (d <= 52) {
      baseProb = 0.73 - (d - 44) * 0.032;
    } else if (d <= 58) {
      baseProb = 0.474 - (d - 52) * 0.055;
    } else if (d <= 64) {
      baseProb = 0.144 - (d - 58) * 0.022;
    } else {
      baseProb = 0.01;
    }
    var skillAdj = (skill - 6) * (d >= 55 ? 0.012 : 0.018);
    var windPenalty = wind * (d >= 45 ? 0.025 : 0.014);
    var prob = baseProb + skillAdj - windPenalty;
    var maxRange = 45 + skill * 1.7;
    if (d > maxRange) {
      prob *= Math.max(0.05, 1 - (d - maxRange) * 0.14);
    }
    return Math.max(0.01, Math.min(0.98, prob));
  }

  // Solves Retro Bowl's discrete throw velocity so ball descends to catch height (h<=8) at target distance
  function solveThrowVelocity(dist) {
    var d = Math.max(22, Math.min(480, Number(dist) || 140));
    var lo = 1.4;
    var hi = 11.2;
    for (var it = 0; it < 14; it++) {
      var mid = (lo + hi) * 0.5;
      var vel = mid;
      var zvel = mid * 0.35;
      var h = 9;
      var reach = 0;
      for (var t = 1; t <= 120; t++) {
        vel = vel * 0.986;
        zvel = zvel - 0.08;
        reach += vel;
        h += zvel;
        if (zvel < 0 && h <= 8) break;
      }
      if (reach < d) lo = mid;
      else hi = mid;
    }
    return Math.max(1.8, Math.min(10.5, (lo + hi) * 0.5));
  }

  function collectPlayers(assetRef) {
    var out = [];
    try {
      var arr = GetWithArray(assetRef);
      for (var k in arr) {
        if (Object.prototype.hasOwnProperty.call(arr, k) && arr[k]) {
          out.push(arr[k]);
        }
      }
    } catch (e) {}
    return out;
  }

  function mapCovIdxToGm(covIdx) {
    if (covIdx === 0) return 0; // COVER 0
    if (covIdx === 1) return 1; // COVER 1
    if (covIdx === 2) return 2; // COVER 2
    if (covIdx === 3 || covIdx === 4) return 3; // COVER 3 / COVER 4
    return 3; // PREVENT
  }

  function isFieldPreSnap(ctrl, bInst) {
    if (!ctrl || Number(ctrl.gmlstate) !== 2) return false;
    if (yyGetBool(ctrl.gmlkicking)) return false;
    if (!bInst) return false;
    var bs = Number(bInst.gmlstate);
    return bs === 0 || bs === 18;
  }

  function formatScrimSpot(scrimVal) {
    var s = Math.round(Number(scrimVal) || 0);
    if (s < 0) return 'OWN ' + Math.max(1, 50 + s);
    if (s > 0) return 'OPP ' + Math.max(1, 50 - s);
    return '50';
  }

  function triggerPhaseBuffer(label, key) {
    if (bridgeState.suppressBufferOnce) {
      bridgeState.suppressBufferOnce = false;
      return;
    }
    if (key && bridgeState.lastBufferKey === key) return;
    if (key) bridgeState.lastBufferKey = key;
    var now = Date.now();
    bridgeState.simBufferUntil = now + 5000;
    bridgeState.simBufferLabel = label || 'READY';
    postToParent({
      type: 'RB_PHASE_BUFFER',
      label: bridgeState.simBufferLabel,
      until: bridgeState.simBufferUntil,
      ts: now,
    });
  }

  function purgeSpecialTeamsState(ctrl, keepKicking, destroyAllMatchObjs) {
    if (!keepKicking) {
      bridgeState.customPuntActive = false;
      bridgeState.customKickoffActive = false;
      bridgeState.awaitingConversionChoice = false;
      if (bridgeState.simBufferLabel === 'SPECIAL TEAMS') {
        bridgeState.simBufferUntil = 0;
        bridgeState.simBufferLabel = '';
      }
      if (ctrl) {
        ctrl.gmlkicking = 0;
        if (Number(ctrl.gmldown) === 99 || Number(ctrl.gmldown) > 7) {
          ctrl.gmldown = 1;
          ctrl.gmlyards = 10;
        }
        if (
          typeof ctrl.gmltap_msg === 'string' &&
          /PUNT|KICKOFF|FIELD GOAL|HOLD & RELEASE|AIM & KICK|RECEIVE|FG \d/i.test(ctrl.gmltap_msg)
        ) {
          ctrl.gmltap_msg = '';
        }
      }
      try {
        if (destroyAllMatchObjs && ctrl && typeof gml_Script_s_destroy_match_objects === 'function') {
          gml_Script_s_destroy_match_objects(ctrl, ctrl);
        } else if (typeof instance_destroy === 'function') {
          var ctxD = ctrl || yyInst(null, null, OBJ_CONTROLLER);
          if (ctxD) {
            instance_destroy(ctxD, YYASSET_REF(0x00000010));
            instance_destroy(ctxD, YYASSET_REF(0x0000000F));
            if (destroyAllMatchObjs) {
              instance_destroy(ctxD, YYASSET_REF(0x0000005C));
              instance_destroy(ctxD, YYASSET_REF(0x0000000D));
            }
          }
        }
      } catch (ePurge1) {}
      try {
        var ofPurge = collectPlayers(OBJ_PLAYER_OF);
        if (ofPurge.length > 11 && typeof instance_destroy === 'function') {
          for (var opi = 11; opi < ofPurge.length; opi++) {
            instance_destroy(ofPurge[opi]);
          }
        }
        var dfPurge = collectPlayers(OBJ_PLAYER_DF);
        if (dfPurge.length > 11 && typeof instance_destroy === 'function') {
          for (var dpi = 11; dpi < dfPurge.length; dpi++) {
            instance_destroy(dfPurge[dpi]);
          }
        }
      } catch (ePurge2) {}
      postToParent({ type: 'RB_CLEAR_ST_BANNER', ts: Date.now() });
    }
  }

  function applyCustomOffensivePlay(ctrl) {
    if (!ctrl || Number(ctrl.gmlstate) !== 2 || yyGetBool(ctrl.gmlkicking)) return;
    if (Number(ctrl.gmldown) < 1 || Number(ctrl.gmldown) > 4) return;
    var cfg = readBridgeConfig();
    if (!cfg || cfg.practiceMode || cfg.useCustomPlaybook === false || bridgeState.useCustomPlaybook === false) return;
    var isHumanOff = Number(ctrl.gmlpossession) === Number(ctrl.gmlhuman_team);
    if (!isHumanOff) return;
    var play = bridgeState.activeOffensivePlay || cfg.activeOffensivePlay;
    if (!play || !Array.isArray(play.assignments)) return;

    var dir = Number(ctrl.gmldrivedir) || 1;
    var scrimX = Number(ctrl.gmlx_scrim) || 1300;
    var ofList = collectPlayers(YYASSET_REF(0x00000074));
    if (!ofList.length) return;

    // Identify WR1 (topmost WR), WR2 (bottommost WR), TE, RB
    var wrs = [];
    var teInst = null;
    var rbInst = null;
    for (var i = 0; i < ofList.length; i++) {
      var op = ofList[i];
      var gp = Number(op.gmlposition);
      if (gp === 4) wrs.push(op);
      else if (gp === 3 && !teInst) teInst = op;
      else if (gp === 2 && !rbInst) rbInst = op;
    }
    wrs.sort(function (a, b) { return a.y - b.y; });

    var roleToInst = {
      WR1: wrs[0] || null,
      WR2: wrs[1] || null,
      TE: teInst,
      RB: rbInst,
    };

    var hasRedRoute = false;
    var primaryTargetInst = null;
    for (var ai = 0; ai < play.assignments.length; ai++) {
      var asgn = play.assignments[ai];
      var targetInst = roleToInst[asgn.role];
      if (!targetInst) continue;

      if (asgn.isPrimary) {
        hasRedRoute = true;
        primaryTargetInst = targetInst;
      }

      if (typeof asgn.lineY === 'number') {
        var newY = Math.max(152, Math.min(448, asgn.lineY));
        var backOff = asgn.role === 'RB' ? 62 : 16;
        if (play.formation === 'EMPTY_5_WIDE' && asgn.role === 'RB') backOff = 18;
        else if (play.formation === 'I_FORM' && asgn.role === 'RB') backOff = 88;
        targetInst.y = newY;
        targetInst.x = Math.max(140, Math.min(2460, scrimX - backOff * dir));
        targetInst.__rbLockedPreSnapX = targetInst.x;
        targetInst.__rbLockedPreSnapY = targetInst.y;
      }

      if (asgn.blockAssignment) {
        targetInst.gmlte_blocking = true;
        if (typeof path_exists === 'function' && yyGetBool(path_exists(targetInst.gmlmy_route)) && typeof path_clear_points === 'function') {
          path_clear_points(targetInst.gmlmy_route);
          path_add_point(targetInst.gmlmy_route, 0, 0, 100);
          path_add_point(targetInst.gmlmy_route, 12 * dir, 0, 100);
        }
        continue;
      }

      targetInst.gmlte_blocking = false;
      if (
        Array.isArray(asgn.waypoints) &&
        asgn.waypoints.length > 0 &&
        typeof path_exists === 'function' &&
        yyGetBool(path_exists(targetInst.gmlmy_route)) &&
        typeof path_clear_points === 'function' &&
        typeof path_add_point === 'function'
      ) {
        targetInst.gmlmy_route_startx = targetInst.x;
        targetInst.gmlmy_route_starty = targetInst.y;
        path_clear_points(targetInst.gmlmy_route);
        path_add_point(targetInst.gmlmy_route, 0, 0, 100);
        var invY = targetInst.y > 300 ? -1 : 1;
        for (var wi = 0; wi < asgn.waypoints.length; wi++) {
          var wp = asgn.waypoints[wi];
          var rawDxPx = Math.round((Number(wp.dxYds) || 0) * 20);
          var clampedDxPx = Math.max(-50, Math.min(300, rawDxPx));
          var relPxX = clampedDxPx * dir;
          var desiredWorldY = Math.max(152, Math.min(448, targetInst.y + Math.round((Number(wp.dyYds) || 0) * 20)));
          var relPxY = invY * (desiredWorldY - targetInst.y);
          path_add_point(targetInst.gmlmy_route, relPxX, relPxY, 100);
        }
      }
    }

    bridgeState.lastPlayCalledWasRedPrimary = hasRedRoute;
    bridgeState.__rbPrimaryWrId = primaryTargetInst ? primaryTargetInst.id : -4;
    if (play.id) {
      var prevCount = Number(bridgeState.playSpamCounts[play.id]) || 0;
      bridgeState.playSpamCounts[play.id] = prevCount + 1;
      var callCnt = bridgeState.playSpamCounts[play.id];
      var prevAdapt = bridgeState.defenseAdaptedLevel;
      bridgeState.defenseAdaptedLevel = callCnt >= 5 ? 2 : callCnt >= 3 ? 1 : 0;
      if (bridgeState.defenseAdaptedLevel > prevAdapt) {
        postToParent({
          type: 'RB_DEFENSE_ADAPTED',
          level: bridgeState.defenseAdaptedLevel,
          playName: String(play.name || 'CUSTOM PLAY'),
          ts: Date.now(),
        });
      }
    }
  }

  function triggerPreSnapMotion(ctrl) {
    if (!ctrl || Number(ctrl.gmlstate) !== 2 || yyGetBool(ctrl.gmlkicking)) return false;
    var ball = global.gmlmaster_ball;
    var bInst = ball && typeof instance_exists === 'function' && yyGetBool(instance_exists(ball))
      ? yyInst(ctrl, ctrl, ball)
      : null;
    if (!isFieldPreSnap(ctrl, bInst)) return false;
    var cfg = readBridgeConfig();
    if (!cfg || cfg.practiceMode || Number(ctrl.gmlpossession) !== Number(ctrl.gmlhuman_team)) return false;
    if (bridgeState.motionActiveUntil > Date.now()) return false;

    var ofList = collectPlayers(YYASSET_REF(0x00000074));
    var dir = Number(ctrl.gmldrivedir) || 1;
    var scrimX = Number(ctrl.gmlx_scrim) || 1300;
    var play = bridgeState.activeOffensivePlay || cfg.activeOffensivePlay;
    var desiredRole = (play && play.motionRole) || 'WR2';
    var wrs = [];
    var teInst = null;
    var rbInst = null;
    for (var i = 0; i < ofList.length; i++) {
      var gp = Number(ofList[i].gmlposition);
      if (gp === 4) wrs.push(ofList[i]);
      else if (gp === 3 && !teInst) teInst = ofList[i];
      else if (gp === 2 && !rbInst) rbInst = ofList[i];
    }
    wrs.sort(function (a, b) { return a.y - b.y; });
    var candidate =
      desiredRole === 'WR1' ? (wrs[0] || wrs[1] || teInst) :
      desiredRole === 'TE' ? (teInst || wrs[1] || wrs[0]) :
      desiredRole === 'RB' ? (rbInst || wrs[1] || wrs[0]) :
      (wrs[1] || wrs[0] || teInst);
    if (!candidate) return false;

    var startX = candidate.x;
    var startY = candidate.y;
    var targetY = startY < 300 ? Math.min(436, 300 + Math.max(48, Math.round((300 - startY) * 0.72))) : Math.max(164, 300 - Math.max(48, Math.round((startY - 300) * 0.72)));
    var targetX = Math.max(140, Math.min(2460, scrimX - 24 * dir));
    var nowM = Date.now();
    bridgeState.motionUsedThisPlay = true;
    bridgeState.motionPlayerId = candidate.id;
    bridgeState.motionStartX = startX;
    bridgeState.motionStartY = startY;
    bridgeState.motionTargetX = targetX;
    bridgeState.motionTargetY = targetY;
    bridgeState.motionStartedAt = nowM;
    bridgeState.motionActiveUntil = nowM + 750;
    bridgeState.motionSetRequiredUntil = nowM + 950;

    // Reveal Man vs Zone coverage: in Man (cov 0 or 1), nearest non-safety DB trails across!
    var dfList = collectPlayers(YYASSET_REF(0x00000073));
    var covM = bridgeState.coverageIdx;
    var isManCov = covM === 0 || covM === 1;
    if (isManCov && dfList.length > 0) {
      var bestDb = null;
      var bestDist = 9999;
      for (var di = 0; di < dfList.length; di++) {
        var dp = Number(dfList[di].gmlposition);
        if (dp !== 7 && dp !== 8 && dp !== 9) continue;
        var dd = Math.hypot(dfList[di].x - startX, dfList[di].y - startY);
        if (dd < bestDist) {
          bestDist = dd;
          bestDb = dfList[di];
        }
      }
      if (bestDb) {
        bestDb.__rbTrailStartX = bestDb.x;
        bestDb.__rbTrailStartY = bestDb.y;
        bestDb.__rbTrailTargetX = bestDb.x;
        bestDb.__rbTrailTargetY = Math.max(160, Math.min(440, targetY + (startY < 300 ? -10 : 10)));
        bestDb.__rbTrailStartAt = nowM + 110;
        bestDb.__rbTrailEndAt = nowM + 820;
      }
    }
    postToParent({ type: 'RB_MOTION_STATUS', active: true, setReadyAt: bridgeState.motionSetRequiredUntil, ts: nowM });
    return true;
  }

  function triggerStrictPenalty(ctrl, penaltyInfo) {
    if (!ctrl || !penaltyInfo || bridgeState.pendingPenalty) return false;
    var cfg = readBridgeConfig();
    if (!cfg || cfg.practiceMode || cfg.controlMode === 'CPU_VS_CPU') return false;
    var isClock = Boolean(penaltyInfo.isClockFoul);
    if (!isClock && (bridgeState.penaltiesThisGame >= 5 || bridgeState.penaltyCooldownPlays > 0)) return false;

    bridgeState.penaltiesThisGame += 1;
    bridgeState.penaltyCooldownPlays = isClock ? 1 : 4;
    bridgeState.pendingPenalty = penaltyInfo;
    bridgeState.enginePaused = true;
    resetBridgeInputs(0);

    try {
      if (typeof gml_Script_s_sound_whistle === 'function') {
        gml_Script_s_sound_whistle(ctrl, ctrl);
      }
    } catch (ew) {}

    var isHumanOff = Number(ctrl.gmlpossession) === Number(ctrl.gmlhuman_team);
    var userCommitted =
      (isHumanOff && penaltyInfo.foulSide === 'OFFENSE') ||
      (!isHumanOff && penaltyInfo.foulSide === 'DEFENSE');

    postToParent({
      type: 'RB_PENALTY_FLAG',
      penaltyName: penaltyInfo.penaltyName,
      foulSide: penaltyInfo.foulSide,
      yards: penaltyInfo.yards,
      automaticFirstDown: Boolean(penaltyInfo.automaticFirstDown),
      description: penaltyInfo.description,
      canDecline: !userCommitted,
      userCommitted: userCommitted,
      isPreSnap: Boolean(penaltyInfo.isPreSnap),
      ts: Date.now(),
    });
    return true;
  }

  function applyDefensePreSnapShell(ctrl) {
    if (!ctrl || Number(ctrl.gmlstate) !== 2 || yyGetBool(ctrl.gmlkicking)) return;
    var ball = global.gmlmaster_ball;
    var bInst = ball && typeof instance_exists === 'function' && yyGetBool(instance_exists(ball))
      ? yyInst(ctrl, ctrl, ball)
      : null;
    if (bInst && !isFieldPreSnap(ctrl, bInst)) return;

    var cfg = readBridgeConfig();
    if (!cfg || !isDefenseLiveMode(cfg, ctrl)) return;
    if (Number(ctrl.gmlpossession) === Number(ctrl.gmlhuman_team)) return;

    var dir = Number(ctrl.gmldrivedir) || 1;
    var scrimX = Number(ctrl.gmlx_scrim) || 1300;
    var scrimY = Number(ctrl.gmly_scrim) || 300;
    var dfList = collectPlayers(YYASSET_REF(0x00000073));
    var ofList = collectPlayers(YYASSET_REF(0x00000074));

    // Find outside receivers for CB alignment
    var wrList = [];
    for (var wi = 0; wi < ofList.length; wi++) {
      var op = ofList[wi];
      if (Number(op.gmlposition) === 4 || Number(op.gmlposition) === 3) {
        wrList.push(op);
      }
    }
    wrList.sort(function (a, b) { return a.y - b.y; });

    var shell = bridgeState.disguiseShell || 'BASE';
    var effectiveCov = bridgeState.coverageIdx;
    if (shell === 'SHOW COVER 0') effectiveCov = 0;
    else if (shell === 'SHOW COVER 1') effectiveCov = 1;
    else if (shell === 'SHOW COVER 2') effectiveCov = 2;
    else if (shell === 'SHOW COVER 3') effectiveCov = 3;
    var showBlitz = shell === 'SHOW BLITZ';
    var isPress = bridgeState.leverage === 'PRESS';

    var safeties = [];
    var cbs = [];
    var lbs = [];
    for (var i = 0; i < dfList.length; i++) {
      var d = dfList[i];
      var dp = Number(d.gmlposition);
      if (typeof d.__rbBaseX !== 'number') {
        d.__rbBaseX = d.x;
        d.__rbBaseY = d.y;
        d.__rbBasePos = dp;
      }
      if (dp === 9) safeties.push(d);
      else if (dp === 8) cbs.push(d);
      else if (dp === 7) lbs.push(d);
    }
    cbs.sort(function (a, b) { return a.y - b.y; });
    safeties.sort(function (a, b) { return a.y - b.y; });
    lbs.sort(function (a, b) { return a.y - b.y; });

    // CB alignment + PRESS / OFF leverage
    var cbDepth = isPress ? 22 : effectiveCov === 3 ? 96 : effectiveCov === 4 ? 105 : effectiveCov === 5 ? 165 : 64;
    if (showBlitz && !isPress) cbDepth = 42;
    for (var ci = 0; ci < cbs.length; ci++) {
      var cb = cbs[ci];
      var matchWr = wrList[ci === 0 ? 0 : Math.max(0, wrList.length - 1)];
      var targetY = matchWr ? Math.max(155, Math.min(445, matchWr.y)) : (ci === 0 ? 190 : 410);
      cb.x = Math.max(140, Math.min(2460, scrimX + cbDepth * dir));
      cb.y = targetY;
      cb.__rbLockedPreSnapX = cb.x;
      cb.__rbLockedPreSnapY = cb.y;
    }

    // LB alignment
    for (var li = 0; li < lbs.length; li++) {
      var lb = lbs[li];
      var lbDepth = showBlitz ? (28 + (li % 2) * 8) : effectiveCov === 0 ? 34 : effectiveCov === 5 ? 110 : 54;
      var lbOffset = lbs.length === 1 ? 0 : (li === 0 ? -42 : li === 1 ? 42 : 0);
      lb.x = Math.max(140, Math.min(2460, scrimX + lbDepth * dir));
      lb.y = Math.max(165, Math.min(435, scrimY + lbOffset));
      lb.__rbLockedPreSnapX = lb.x;
      lb.__rbLockedPreSnapY = lb.y;
    }

    // Safety alignment
    for (var si = 0; si < safeties.length; si++) {
      var sf = safeties[si];
      var sfDepth = 155;
      var sfY = 300;
      if (showBlitz) {
        sfDepth = si === 0 ? 34 : 115;
        sfY = si === 0 ? Math.max(175, Math.min(425, scrimY + 48)) : 300;
      } else if (effectiveCov === 0) {
        sfDepth = 52;
        sfY = si === 0 ? 235 : 365;
      } else if (effectiveCov === 1 || effectiveCov === 3) {
        if (si === 0) {
          sfDepth = 178;
          sfY = 300;
        } else {
          sfDepth = 64;
          sfY = Math.max(175, Math.min(425, scrimY + 55));
        }
      } else if (effectiveCov === 2 || effectiveCov === 4) {
        sfDepth = effectiveCov === 4 ? 168 : 148;
        sfY = safeties.length === 1 ? 240 : (si === 0 ? 215 : 385);
      } else if (effectiveCov === 5) {
        sfDepth = 235;
        sfY = safeties.length === 1 ? 300 : (si === 0 ? 225 : 375);
      }
      sf.x = Math.max(140, Math.min(2460, scrimX + sfDepth * dir));
      sf.y = sfY;
      sf.__rbLockedPreSnapX = sf.x;
      sf.__rbLockedPreSnapY = sf.y;
    }

    // Ensure DL & all other defenders have clean pre-snap lock coordinates recorded
    for (var k = 0; k < dfList.length; k++) {
      var df = dfList[k];
      if (Number(df.gmlposition) === 6) {
        df.__rbLockedPreSnapX = Math.max(140, Math.min(2460, scrimX + 20 * dir));
        df.x = df.__rbLockedPreSnapX;
        df.__rbLockedPreSnapY = df.y;
      } else if (typeof df.__rbLockedPreSnapX !== 'number') {
        df.__rbLockedPreSnapX = df.x;
        df.__rbLockedPreSnapY = df.y;
      }
    }
  }

  function findNearestDefenderToBall(ctrl, excludeId) {
    var dfList = collectPlayers(YYASSET_REF(0x00000073));
    if (!dfList.length) return null;
    var refX = ctrl ? (Number(ctrl.gmlx_scrim) || 1300) : 1300;
    var refY = ctrl ? (Number(ctrl.gmly_scrim) || 300) : 300;
    try {
      var ball = global.gmlmaster_ball;
      var bInst = ball && typeof instance_exists === 'function' && yyGetBool(instance_exists(ball))
        ? yyInst(ctrl, ctrl, ball)
        : null;
      if (bInst) {
        if (bInst.gmlholder && bInst.gmlholder !== -4) {
          var h = yyInst(ctrl, ctrl, bInst.gmlholder);
          if (h) {
            refX = h.x;
            refY = h.y;
          }
        } else {
          refX = bInst.x;
          refY = bInst.y;
        }
      }
    } catch (e) {}
    var sorted = dfList.slice().sort(function (a, b) {
      var da = Math.hypot(a.x - refX, a.y - refY);
      var db = Math.hypot(b.x - refX, b.y - refY);
      return da - db;
    });
    if (excludeId && sorted.length > 1 && sorted[0].id === excludeId) {
      return sorted[1];
    }
    return sorted[0] || null;
  }

  function findLockedUserInstance(cfg, ctrl) {
    if (!cfg || !ctrl || cfg.controlMode === 'CPU_VS_CPU') return null;
    if (
      bridgeState.sidelineWatch ||
      (cfg.careerMode !== 'COACH' && cfg.isUserStarter === false && !bridgeState.garbageTimeSubbedIn)
    ) return null;
    var pos = cfg.position || 'QB';
    var onUserOffense = Number(ctrl.gmlpossession) === Number(ctrl.gmlhuman_team);

    if (cfg.practiceMode && cfg.practiceMode > 0) {
      var pracPool = collectPlayers(YYASSET_REF(0x00000074));
      if (!pracPool.length) return null;
      try {
        var ballP = global.gmlmaster_ball;
        var bInstP = ballP && typeof instance_exists === 'function' && yyGetBool(instance_exists(ballP))
          ? yyInst(ctrl, ctrl, ballP)
          : null;
        if (bInstP && bInstP.gmlholder && bInstP.gmlholder !== -4) {
          for (var phi = 0; phi < pracPool.length; phi++) {
            if (pracPool[phi].id === bInstP.gmlholder) return pracPool[phi];
          }
        }
      } catch (ep) {}
      if (bridgeState.practiceActiveDrill === 2 || cfg.practiceMode === 2) {
        for (var pri = 0; pri < pracPool.length; pri++) {
          if (Number(pracPool[pri].gmlposition) === 2 || Number(pracPool[pri].gmlposition) === 3) {
            return pracPool[pri];
          }
        }
      }
      for (var pqi = 0; pqi < pracPool.length; pqi++) {
        if (Number(pracPool[pqi].gmlposition) === 1) return pracPool[pqi];
      }
      return pracPool[0];
    }

    // When playing BOTH sides (Exhibition / Coach / Online), user controls Offense on Offense AND nearest/switched Defender on Defense!
    if (cfg.playBothSides || cfg.careerMode === 'COACH') {
      var poolBoth = collectPlayers(onUserOffense ? YYASSET_REF(0x00000074) : YYASSET_REF(0x00000073));
      if (!poolBoth.length) return null;
      if (onUserOffense) {
        try {
          var ballB = global.gmlmaster_ball;
          var bInstB = ballB && typeof instance_exists === 'function' && yyGetBool(instance_exists(ballB))
            ? yyInst(ctrl, ctrl, ballB)
            : null;
          if (bInstB && bInstB.gmlholder && bInstB.gmlholder !== -4) {
            for (var hi = 0; hi < poolBoth.length; hi++) {
              if (poolBoth[hi].id === bInstB.gmlholder) return poolBoth[hi];
            }
          }
        } catch (eb) {}
        if (bridgeState.activePlayerId && bridgeState.activePlayerId !== -4) {
          for (var bi = 0; bi < poolBoth.length; bi++) {
            if (poolBoth[bi].id === bridgeState.activePlayerId) return poolBoth[bi];
          }
        }
        for (var qi = 0; qi < poolBoth.length; qi++) {
          if (Number(poolBoth[qi].gmlposition) === 1) return poolBoth[qi];
        }
        return poolBoth[0];
      }
      if (bridgeState.activePlayerId && bridgeState.activePlayerId !== -4) {
        for (var biD = 0; biD < poolBoth.length; biD++) {
          if (poolBoth[biD].id === bridgeState.activePlayerId) return poolBoth[biD];
        }
      }
      var nearestDef = findNearestDefenderToBall(ctrl, -4);
      return nearestDef || poolBoth[0];
    }

    var wantOffense = isDefensivePosition(pos) ? false : true;
    var isKickReturnPos = pos === 'KR' || pos === 'PR';

    if (isKickReturnPos && typeof gml_Script_s_is_kickoff === 'function' && yyGetBool(gml_Script_s_is_kickoff(ctrl, ctrl, false))) {
      wantOffense = true;
    } else if (wantOffense !== onUserOffense) {
      return null;
    }

    var pool = collectPlayers(wantOffense ? YYASSET_REF(0x00000074) : YYASSET_REF(0x00000073));
    if (!pool.length) return null;

    if (!wantOffense && bridgeState.activePlayerId && bridgeState.activePlayerId !== -4) {
      for (var si2 = 0; si2 < pool.length; si2++) {
        if (pool[si2].id === bridgeState.activePlayerId) return pool[si2];
      }
    }

    var wantLast = String(cfg.playerLastName || '').toLowerCase();
    var targetGmPos = typeof cfg.gmPos === 'number' ? cfg.gmPos : 1;
    for (var i = 0; i < pool.length; i++) {
      var p = pool[i];
      try {
        if (p.gmlpmap && typeof ds_map_find_value === 'function') {
          var l = String(ds_map_find_value(p.gmlpmap, 'lname') || '').toLowerCase();
          var gPos = Number(ds_map_find_value(p.gmlpmap, 'position') || 0);
          if (l && wantLast && l === wantLast && (gPos === targetGmPos || isKickReturnPos)) {
            return p;
          }
        }
      } catch (e) {}
    }

    for (var j = 0; j < pool.length; j++) {
      var c = pool[j];
      if (isKickReturnPos && Number(c.gmlposition) === 14) return c;
      if (Number(c.gmlposition) === targetGmPos) return c;
      if ((pos === 'DB' || pos === 'CB' || pos === 'S') && (Number(c.gmlposition) === 8 || Number(c.gmlposition) === 9)) {
        return c;
      }
      if ((pos === 'K' || pos === 'P') && Number(c.gmlposition) === 1) return c;
    }
    return pool[0] || null;
  }

  // Critical GameMaker hooker: replaces BOTH window[fn] AND JSON_game.Scripts[idx] (used by s_safe_run!)
  function hookGmlScript(scriptName, kConstName, wrapperFactory) {
    var orig = window[scriptName];
    if (typeof orig !== 'function') return;
    var wrapped = wrapperFactory(orig);
    window[scriptName] = wrapped;

    try {
      if (typeof JSON_game === 'object' && Array.isArray(JSON_game.Scripts)) {
        var replaced = false;
        if (kConstName && typeof window[kConstName] === 'number') {
          var kIdx = window[kConstName] - 100000;
          if (kIdx >= 0 && kIdx < JSON_game.Scripts.length) {
            JSON_game.Scripts[kIdx] = wrapped;
            replaced = true;
          }
        }
        if (!replaced) {
          for (var i = 0; i < JSON_game.Scripts.length; i++) {
            if (JSON_game.Scripts[i] === orig) {
              JSON_game.Scripts[i] = wrapped;
            }
          }
        }
      }
    } catch (e) {}
  }

  function safeAssetRef(id) {
    if (typeof YYASSET_REF === 'function') return YYASSET_REF(id);
    if (typeof window !== 'undefined' && typeof window.YYASSET_REF === 'function') return window.YYASSET_REF(id);
    return id;
  }

  function installBridgeHooks() {
    var RM_MATCH = safeAssetRef(0x03000011);
    var OBJ_UNIFORM = safeAssetRef(0x00000097);
    var OBJ_CONTROLLER = safeAssetRef(0x0000002B);
    var OBJ_MASTER = safeAssetRef(0x00000056);
    var OBJ_PLAYER_OF = safeAssetRef(0x00000074);
    var OBJ_PLAYER_DF = safeAssetRef(0x00000073);
    var OBJ_MSGBG = safeAssetRef(0x00000066);
    var OBJ_MSGBOX = safeAssetRef(0x0000005B);

    // Prewarm turf atlases, 3x3 conference emblem sheet, and active midfield logo at boot
    try {
      startTurfAtlasLoad(false);
      startTurfAtlasLoad(true);
      startConfSheetLoad();
      var initCfg = readBridgeConfig();
      if (initCfg) prewarmFieldVisualAssets(initCfg);
    } catch (eBootPre) {}

    function hasNativePopupOpen() {
      try {
        if (typeof instance_exists === 'function') {
          if (yyGetBool(instance_exists(OBJ_MSGBG)) || yyGetBool(instance_exists(OBJ_MSGBOX))) {
            return true;
          }
        }
      } catch (ePop) {}
      return false;
    }

    // 1. Direct-to-match boot + save wipe shield + full roster + authentic uniforms injection
    hookGmlScript('gml_Script_s_startup_handle_saved_game', 'kgml_Script_s_startup_handle_saved_game', function (origHandleSave) {
      return function (_inst, _other) {
        var cfg = readBridgeConfig();
        if (cfg && cfg.autoLaunchMatch) {
          _inst.gmlqb_mode = 0;
        }
        return origHandleSave.apply(this, arguments);
      };
    });

    hookGmlScript('gml_Script_s_startup_browser', 'kgml_Script_s_startup_browser', function (origStartupBrowser) {
      return function (_inst, _other) {
        markGmlGraphicsReady();
        var cfg = readBridgeConfig();
        if (!cfg || !cfg.autoLaunchMatch) {
          return origStartupBrowser.apply(this, arguments);
        }
        try {
          seedGmStorageOverrides(cfg);
          global.gmlexhibition = false;
          _inst.gmlintro = 0;
          _inst.gmlgamestarts = 2;
          _inst.gmldo_welcome_msg = false;
          _inst.gmlfirst_load = false;
          _inst.gmltimeout_message_done = true;
          _inst.gmlbullet_throw_message_done = true;
          _inst.gmltag_kr_message_done = 3;
          var isTwoMinBoot = Boolean(cfg.practiceMode === 4 || cfg.practiceSequence === 'TWO_MIN');
          _inst.gmlgamepractice = !isTwoMinBoot && cfg.practiceMode && cfg.practiceMode > 0 ? cfg.practiceMode : 0;
          bridgeState.practiceActiveDrill = isTwoMinBoot ? 4 : _inst.gmlgamepractice;
          bridgeState.twoMinDrill = isTwoMinBoot;
          bridgeState.twoMinInitialized = false;
          bridgeState.twoMinSnapSeen = false;
          bridgeState.practiceCompletedPosted = false;
          bridgeState.sidelineWatch = Boolean(cfg.careerMode !== 'COACH' && cfg.isUserStarter === false);
          bridgeState.blowoutRotationApplied = false;
          bridgeState.performanceBenchApplied = false;
          bridgeState.garbageTimeSubbedIn = false;
          bridgeState.justScoredTdAt = 0;
          bridgeState.enginePaused = false;
          bridgeState.fourthDownPending = false;
          bridgeState.thirdDownPending = false;
          bridgeState.fourthDownHandledKey = '';
          bridgeState.thirdDownHandledKey = '';
          bridgeState.snapSafetyUntil = Date.now() + 450;
          _inst.gmlmyteam_id = 0;
          // Note: qb_mode triggers special QB career hooks inside RetroBowl.js; in 2-min drill user controls QB manually
          _inst.gmlqb_mode = (!cfg.practiceMode || isTwoMinBoot) && (cfg.position === 'QB' || isTwoMinBoot) && !bridgeState.sidelineWatch && cfg.controlMode !== 'CPU_VS_CPU' ? 1 : 0;
          _inst.gmlop_difficulty = typeof cfg.difficulty === 'number' ? cfg.difficulty : 0;
          _inst.gmlop_matchlength = typeof cfg.matchLength === 'number' ? cfg.matchLength : 1;
          _inst.gmlrelationship_boss = 85;
          _inst.gmlrelationship_team = 85;
          _inst.gmlrelationship_fans = 85;

          if (typeof _inst.gmlmap_options !== 'undefined') {
            ds_map_set(_inst.gmlmap_options, 'fullversion', 1);
            ds_map_set(_inst.gmlmap_options, 'op_kickoffs', 1);
            ds_map_set(_inst.gmlmap_options, 'op_difficulty', _inst.gmlop_difficulty);
            ds_map_set(_inst.gmlmap_options, 'op_matchlength', _inst.gmlop_matchlength);
            if (typeof cfg.musicEnabled === 'boolean') {
              ds_map_set(_inst.gmlmap_options, 'op_music', cfg.musicEnabled ? 1 : 0);
            }
            if (typeof cfg.sfxEnabled === 'boolean') {
              ds_map_set(_inst.gmlmap_options, 'op_soundfx', cfg.sfxEnabled ? 1 : 0);
            }
          }

          if (typeof gml_Script_s_load_teams === 'function') {
            _inst.gmlteamlist = gml_Script_s_load_teams(_inst, _other);
            if (typeof gml_Script_s_set_teams_min_max_ids === 'function') {
              gml_Script_s_set_teams_min_max_ids(_inst, _other);
            }
          }

          var awayUid = cfg.isHome ? 1 : 0;
          var homeUid = cfg.isHome ? 0 : 1;

          _inst.gmlteam = __yy_gml_array_check(_inst.gmlteam, 666949010);
          _inst.gmlteam[__yy_gml_array_check_index_set(0)] = ds_list_find_value(_inst.gmlteamlist, awayUid);
          _inst.gmlteam[__yy_gml_array_check_index_set(1)] = ds_list_find_value(_inst.gmlteamlist, homeUid);
          _inst.gmlplayerteamindex = cfg.isHome ? 1 : 0;
          _inst.gmlmyteam = ds_list_find_value(_inst.gmlteamlist, 0);

          if (!ds_exists(_inst.gmlfixturelist, 2)) {
            _inst.gmlfixturelist = ds_list_create();
          }
          var weekFix = -4;
          if (typeof gml_Script_s_get_human_fixture_by_week === 'function') {
            weekFix = gml_Script_s_get_human_fixture_by_week(_inst, _other, _inst.gmlweek);
          }
          if (!yyGetBool(weekFix)) {
            weekFix = ds_map_create();
            ds_map_set(weekFix, 'week', _inst.gmlweek);
            ds_list_add(_inst.gmlfixturelist, weekFix);
          }
          ds_map_set(weekFix, 'away_team', awayUid);
          ds_map_set(weekFix, 'home_team', homeUid);
          ds_map_set(weekFix, 'away_score', -1);
          ds_map_set(weekFix, 'home_score', -1);
          ds_map_set(weekFix, 'human_win', 'unplayed');

          if (!ds_exists(_inst.gmlroster, 2)) {
            _inst.gmlroster = ds_list_create();
          } else {
            ds_list_clear(_inst.gmlroster);
          }

          var slots = Array.isArray(cfg.rosterSlots) && cfg.rosterSlots.length > 0 ? cfg.rosterSlots : [];
          for (var si = 0; si < slots.length; si++) {
            var sl = slots[si];
            if (typeof gml_Script_s_create_player !== 'function') break;
            var pmap = gml_Script_s_create_player(_inst, _other, Number(sl.gmPos) || 1, 0, 0, 5);
            if (!pmap || pmap === -4) continue;
            ds_map_set(pmap, 'fname', String(sl.firstName || 'Player'));
            ds_map_set(pmap, 'lname', String(sl.lastName || 'Player' + si));
            ds_map_set(pmap, 'position', Number(sl.gmPos) || 1);
            ds_map_set(pmap, 'speed', clampAttr(sl.speed, 6));
            ds_map_set(pmap, 'strength', clampAttr(sl.strength, 6));
            ds_map_set(pmap, 'skill', clampAttr(sl.skill, 7));
            ds_map_set(pmap, 'stamina', clampAttr(sl.stamina, 7));
            ds_map_set(pmap, 'max_speed', 10);
            ds_map_set(pmap, 'max_strength', 10);
            ds_map_set(pmap, 'max_skill', 10);
            ds_map_set(pmap, 'max_stamina', 10);
            ds_map_set(pmap, 'condition', 100);
            ds_map_set(pmap, 'attitude', 90);
            ds_map_set(pmap, 'resting', 0);
            ds_map_set(pmap, 'injury', 0);
            ds_map_set(pmap, 'backup', 0);
            ds_map_set(pmap, 'energy', 100);
            ds_map_set(pmap, 'teamid', 0);
            if ((cfg.position === 'KR' || cfg.position === 'PR') && sl.isUser) {
              ds_map_set(pmap, 'kr', true);
            }
            ds_list_add(_inst.gmlroster, pmap);
          }

          bridgeState.userRosterLastName = String(cfg.playerLastName || '');
          bridgeState.userGmPos = typeof cfg.gmPos === 'number' ? cfg.gmPos : 1;

          var choiceIdx = cfg.uniformChoice === 'away' ? 1 : cfg.uniformChoice === 'alt' ? 2 : 0;
          var awayKitIdx = cfg.isHome ? 1 : choiceIdx;
          var homeKitIdx = cfg.isHome ? choiceIdx : 0;

          var uniAway = instance_create_layer(0, 0, 'Instances', OBJ_UNIFORM);
          var uniHome = instance_create_layer(0, 0, 'Instances', OBJ_UNIFORM);
          yyInst(_inst, _other, uniAway).visible = false;
          yyInst(_inst, _other, uniHome).visible = false;

          var uniformsFile =
            typeof gml_Script_s_uniforms_default_file === 'function'
              ? gml_Script_s_uniforms_default_file(_inst, _other)
              : 'uniforms_default.txt';
          gml_Script_s_load_uniform_file2(_inst, _other, awayUid, uniAway, awayKitIdx, uniformsFile, true);
          gml_Script_s_load_uniform_file2(_inst, _other, homeUid, uniHome, homeKitIdx, uniformsFile, true);

          var uH = yyInst(_inst, _other, uniHome);
          var uA = yyInst(_inst, _other, uniAway);
          _inst.gmlcol_helmet_home = uH.gmlhelmet;
          _inst.gmlcol_logo_home = uH.gmllogo;
          _inst.gmlcol_shirt_home = uH.gmlshirt;
          _inst.gmlcol_sleeve_home = uH.gmlsleeve;
          _inst.gmlcol_pants_home = uH.gmlpants;
          _inst.gmlcol_pants_home_b = uH.gmlpants_b;
          _inst.gmlcol_stripe_home = uH.gmlstripe;
          _inst.gmlcol_socks1_home = uH.gmlsocks1;
          _inst.gmlcol_socks2_home = uH.gmlsocks2;
          _inst.gmlcol_endzone_home = uH.gmlendzone;

          _inst.gmlcol_helmet_away = uA.gmlhelmet;
          _inst.gmlcol_logo_away = uA.gmllogo;
          _inst.gmlcol_shirt_away = uA.gmlshirt;
          _inst.gmlcol_sleeve_away = uA.gmlsleeve;
          _inst.gmlcol_pants_away = uA.gmlpants;
          _inst.gmlcol_pants_away_b = uA.gmlpants_b;
          _inst.gmlcol_stripe_away = uA.gmlstripe;
          _inst.gmlcol_socks1_away = uA.gmlsocks1;
          _inst.gmlcol_socks2_away = uA.gmlsocks2;
          _inst.gmlcol_endzone_away = uA.gmlendzone;

          // Guarantee explicit kit colors override any cached default uniform colors
          applyKitToMasterAndControllers(cfg, _inst, null);

          instance_destroy(uniAway);
          instance_destroy(uniHome);

          _inst.gmlstage = 4;
          room_goto(RM_MATCH);
          return;
        } catch (err) {
          postToParent({ type: 'RB_ENGINE_ERROR', error: String((err && err.message) || err) });
          return origStartupBrowser.apply(this, arguments);
        }
      };
    });

    // 2. Patch weather accurately + guarantee uniform kit application on controller & weather creation
    if (typeof JSON_game === 'object' && Array.isArray(JSON_game.GMObjects)) {
      for (var oi = 0; oi < JSON_game.GMObjects.length; oi++) {
        var objDef = JSON_game.GMObjects[oi];
        if (objDef && objDef.pName === 'obj_weather' && typeof objDef.CreateEvent === 'function') {
          var origWeatherCreate = objDef.CreateEvent;
          objDef.CreateEvent = function (_inst, _other) {
            origWeatherCreate.apply(this, arguments);
            var cfg = readBridgeConfig();
            if (cfg && typeof cfg.weatherType === 'number') {
              var ctrl = yyInst(_inst, _other, OBJ_CONTROLLER);
              var roofVal = 0;
              try {
                if (ctrl && ctrl.gmlteam && ctrl.gmlteam[1]) {
                  roofVal = Number(ds_map_find_value(ctrl.gmlteam[1], 'roof')) || 0;
                }
              } catch (e) {}
              if (roofVal === 1 || roofVal === 2) {
                _inst.gmltype = 0;
                _inst.gmlwind = 0;
              } else {
                _inst.gmltype = cfg.weatherType;
                var rawW = String(cfg.rawWeather || '').toUpperCase();
                if (rawW === 'HEAVY_WIND') {
                  _inst.gmlwind = 8;
                } else if (rawW === 'SNOW') {
                  _inst.gmlwind = 4;
                } else if (cfg.weatherType === 1) {
                  _inst.gmlwind = 3;
                } else {
                  _inst.gmlwind = 1;
                }
              }
            }
          };
        } else if (objDef && objDef.pName === 'obj_controller' && typeof objDef.CreateEvent === 'function') {
          var origCtrlCreate = objDef.CreateEvent;
          objDef.CreateEvent = function (_inst, _other) {
            origCtrlCreate.apply(this, arguments);
            try {
              markGmlGraphicsReady();
              var cfg = readBridgeConfig();
              var master = yyInst(_inst, _other, OBJ_MASTER);
              applyKitToMasterAndControllers(cfg, master, _inst);
              bridgeState.lastClockQuarter = 0;
            } catch (e) {}
          };
        } else if (objDef && objDef.pName === 'obj_btn_kickoff') {
          // Enforce responsive button-bounds click in manual modes; autonomous 1.0s click ONLY in CPU_VS_CPU
          objDef.StepNormalEvent = function (_inst, _other) {
            try {
              if (hasNativePopupOpen()) return;
              var cfgKoBtn = readBridgeConfig();
              if (cfgKoBtn && cfgKoBtn.controlMode === 'CPU_VS_CPU') {
                if (!_inst.__rbCpuKoAt) {
                  _inst.__rbCpuKoAt = Date.now() + 1000;
                }
                if (Date.now() >= _inst.__rbCpuKoAt) {
                  _inst.visible = false;
                  if (typeof gml_Script_btn_kick_off === 'function') {
                    gml_Script_btn_kick_off(_inst, _other);
                  }
                }
                return;
              }
              _inst.gmlmx = typeof device_mouse_x_to_gui === 'function' ? device_mouse_x_to_gui(0) : 0;
              _inst.gmlmy = typeof device_mouse_y_to_gui === 'function' ? device_mouse_y_to_gui(0) : 0;
              _inst.gmlhover = false;
              var sw = Number(_inst.sprite_width) || 96;
              var sh = Number(_inst.sprite_height) || 32;
              if (
                typeof point_in_rectangle === 'function' &&
                yyGetBool(point_in_rectangle(_inst.gmlmx, _inst.gmlmy, _inst.x, _inst.y, _inst.x + sw, _inst.y + sh))
              ) {
                _inst.gmlhover = true;
              }
              var isClickTriggered = false;
              if (
                _inst.gmlhover &&
                typeof gml_Script_s_is_touch_allowed === 'function' &&
                yyGetBool(gml_Script_s_is_touch_allowed(_inst, _other))
              ) {
                if (typeof mouse_check_button_released === 'function' && yyGetBool(mouse_check_button_released(1))) {
                  isClickTriggered = true;
                }
                if (typeof mouse_check_button_pressed === 'function' && yyGetBool(mouse_check_button_pressed(1))) {
                  isClickTriggered = true;
                }
              }
              if (isClickTriggered) {
                _inst.visible = false;
                if (typeof gml_Script_btn_kick_off === 'function') {
                  gml_Script_btn_kick_off(_inst, _other);
                }
              }
            } catch (eKoStep) {}
          };
        } else if (objDef && objDef.pName === 'obj_btn_audible') {
          var origAudStep = objDef.StepNormalEvent;
          var origAudDrawGui = objDef.DrawGUI;
          var origAudDrawGuiEnd = objDef.DrawGUIEnd;
          var origAudDraw0 = objDef.DrawEvent;
          var canShowNativeAudible = function (_inst, _other) {
            try {
              var cfgAud = readBridgeConfig();
              if (cfgAud && cfgAud.practiceMode > 0) return false;
              if (hasNativePopupOpen()) return false;
              if (bridgeState.playbookOpen || bridgeState.isLivePlay) return false;
              var ctrlAud = yyInst(_inst, _other, OBJ_CONTROLLER);
              if (!ctrlAud || Number(ctrlAud.gmlstate) !== 2) return false;
              if (yyGetBool(ctrlAud.gmlkicking)) return false;
              var dAud = Number(ctrlAud.gmldown);
              if (dAud < 1 || dAud > 4) return false;
              if (Number(ctrlAud.gmlpossession) !== Number(ctrlAud.gmlhuman_team)) return false;
              var ballAud = global.gmlmaster_ball;
              var bInstAud =
                ballAud && typeof instance_exists === 'function' && yyGetBool(instance_exists(ballAud))
                  ? yyInst(_inst, _other, ballAud)
                  : null;
              if (!isFieldPreSnap(ctrlAud, bInstAud)) return false;
              var cntAud =
                typeof gml_Script_s_count_audibles === 'function'
                  ? Number(gml_Script_s_count_audibles(_inst, _other)) || 0
                  : 0;
              return cntAud > 0;
            } catch (eAudChk) {
              return false;
            }
          };
          if (typeof origAudStep === 'function') {
            objDef.StepNormalEvent = function (_inst, _other) {
              if (!canShowNativeAudible(_inst, _other)) {
                _inst.gmlhover = false;
                return;
              }
              return origAudStep.apply(this, arguments);
            };
          }
          if (typeof origAudDrawGui === 'function') {
            objDef.DrawGUI = function (_inst, _other) {
              if (!canShowNativeAudible(_inst, _other)) return;
              return origAudDrawGui.apply(this, arguments);
            };
          }
          if (typeof origAudDrawGuiEnd === 'function') {
            objDef.DrawGUIEnd = function (_inst, _other) {
              if (!canShowNativeAudible(_inst, _other)) return;
              return origAudDrawGuiEnd.apply(this, arguments);
            };
          }
          if (typeof origAudDraw0 === 'function') {
            objDef.DrawEvent = function (_inst, _other) {
              if (!canShowNativeAudible(_inst, _other)) return;
              return origAudDraw0.apply(this, arguments);
            };
          }
        }
      }
    }

    // 2a-ter. Hook s_obj_player_draw_begin & s_check_human_control for authentic under-player RED circle, sideline lock & clean possession transitions
    hookGmlScript('gml_Script_s_obj_player_draw_begin', 'kgml_Script_s_obj_player_draw_begin', function (origPlayerDrawBegin) {
      return function (_inst, _other) {
        // Hide leftover players cleanly whenever possession is over / inter-possession commentary is active (gmlstate === 1)
        try {
          var ctrlVis = yyInst(_inst, _other, OBJ_CONTROLLER);
          var ctrlStVis = ctrlVis ? Number(ctrlVis.gmlstate) : 2;
          if (_inst && !bridgeState.replayPlaying && ctrlStVis === 1) {
            _inst.visible = false;
            return;
          }
          if (_inst && ctrlStVis !== 1 && !_inst.visible) {
            _inst.visible = true;
          }
        } catch (eVis) {}
        var resPdb = origPlayerDrawBegin.apply(this, arguments);
        try {
          var cfgRing = readBridgeConfig();
          var allowedRing =
            cfgRing &&
            cfgRing.controlMode !== 'CPU_VS_CPU' &&
            !bridgeState.sidelineWatch &&
            !(cfgRing.careerMode !== 'COACH' && cfgRing.isUserStarter === false && !bridgeState.garbageTimeSubbedIn);
          if (
            allowedRing &&
            (!cfgRing.practiceMode || Number(cfgRing.practiceMode) === 4) &&
            _inst &&
            _inst.id === bridgeState.activePlayerId &&
            Number.isFinite(_inst.x) &&
            Number.isFinite(_inst.y)
          ) {
            var rxP = _inst.x;
            var ryP = _inst.y + 4;
            if (typeof shader_reset === 'function') shader_reset();
            if (typeof draw_set_alpha === 'function') draw_set_alpha(1);
            if (typeof draw_set_colour === 'function') draw_set_colour(16777215);
            var redRingSpr = getOrCreatePixelFieldSprite('ctrl_red_ring_v3', 44, 20, function (rCtx, rw, rh) {
              rCtx.imageSmoothingEnabled = false;
              rCtx.strokeStyle = '#7F1D1D';
              rCtx.lineWidth = 4;
              rCtx.beginPath();
              rCtx.ellipse(rw * 0.5, rh * 0.5, rw * 0.5 - 3, rh * 0.5 - 3, 0, 0, Math.PI * 2);
              rCtx.stroke();
              rCtx.strokeStyle = '#EF4444';
              rCtx.lineWidth = 2.5;
              rCtx.beginPath();
              rCtx.ellipse(rw * 0.5, rh * 0.5, rw * 0.5 - 3, rh * 0.5 - 3, 0, 0, Math.PI * 2);
              rCtx.stroke();
            });
            if (redRingSpr && redRingSpr.spr >= 0) {
              drawCachedPixelSprite(_inst, redRingSpr, Math.round(rxP - redRingSpr.w * 0.5), Math.round(ryP - redRingSpr.h * 0.5), 0.96);
            } else if (typeof draw_ellipse_colour === 'function') {
              var rOutCol = hexToGmColor('#7F1D1D');
              var rInCol = hexToGmColor('#EF4444');
              draw_ellipse_colour(rxP - 19, ryP - 8, rxP + 19, ryP + 8, rOutCol, rOutCol, true);
              draw_ellipse_colour(rxP - 17, ryP - 7, rxP + 17, ryP + 7, rInCol, rInCol, true);
            }
          }
        } catch (ePdbRing) {}
        return resPdb;
      };
    });

    hookGmlScript('gml_Script_s_check_human_control', 'kgml_Script_s_check_human_control', function (origCheckHumanCtrl) {
      return function (_inst, _other) {
        var cfgHc = readBridgeConfig();
        if (
          cfgHc &&
          (cfgHc.controlMode === 'CPU_VS_CPU' ||
            bridgeState.sidelineWatch ||
            (cfgHc.careerMode !== 'COACH' && cfgHc.isUserStarter === false && !bridgeState.garbageTimeSubbedIn))
        ) {
          return;
        }
        return origCheckHumanCtrl.apply(this, arguments);
      };
    });

    // 2a-bis. Guarantee Kickoff/Receive button disappears immediately once clicked and kicks off cleanly
    hookGmlScript('gml_Script_btn_kick_off', 'kgml_Script_btn_kick_off', function (origBtnKickOff) {
      return function (_inst, _other) {
        try {
          if (_inst) {
            _inst.visible = false;
            if (typeof instance_destroy === 'function') {
              try { instance_destroy(_inst); } catch (ed1) {}
            }
          }
          var resKo = origBtnKickOff.apply(this, arguments);
          if (typeof GetWithArray === 'function' && typeof instance_destroy === 'function' && typeof YYASSET_REF === 'function') {
            var koBtns = GetWithArray(YYASSET_REF(732));
            for (var kbi in koBtns) {
              if (Object.prototype.hasOwnProperty.call(koBtns, kbi) && koBtns[kbi]) {
                koBtns[kbi].visible = false;
                try { instance_destroy(koBtns[kbi]); } catch (ed2) {}
              }
            }
          }
          if (typeof GetWithArray === 'function') {
            var ctrlKoArr = GetWithArray(OBJ_CONTROLLER);
            for (var cki in ctrlKoArr) {
              if (Object.prototype.hasOwnProperty.call(ctrlKoArr, cki) && ctrlKoArr[cki]) {
                ctrlKoArr[cki].gmlcomm_proceed = true;
                ctrlKoArr[cki].gmlbtn_kickoff = -4;
              }
            }
          }
          resetBridgeInputs(350);
          return resKo;
        } catch (eKoClick) {
          return origBtnKickOff.apply(this, arguments);
        }
      };
    });

    // 2b. Prevent vanilla draft / contract / front-office menus from hijacking auto-launched matches (K/P/QB/RB/etc.)
    ['s_check_draft', 's_check_draft_QB', 's_check_draft_CO'].forEach(function (scriptBase) {
      hookGmlScript('gml_Script_' + scriptBase, 'kgml_Script_' + scriptBase, function (origFn) {
        return function (_inst, _other) {
          var cfg = readBridgeConfig();
          if (cfg && cfg.autoLaunchMatch) {
            return;
          }
          return origFn.apply(this, arguments);
        };
      });
    });

    hookGmlScript('gml_Script_s_play', 'kgml_Script_s_play', function (origPlay) {
      return function (_inst, _other, argument0) {
        var cfg = readBridgeConfig();
        if (cfg && cfg.autoLaunchMatch) {
          var masterP = yyInst(_inst, _other, OBJ_MASTER);
          if (masterP) masterP.gmlstage = 4;
          return;
        }
        return origPlay.apply(this, arguments);
      };
    });

    // 2c. Practice / Tutorial HUD sync, Moving Red Defender interception fix, & Non-blocking Popups
    hookGmlScript('gml_Script_s_create_message', 'kgml_Script_s_create_message', function (origCreateMsg) {
      return function (_inst, _other, _arg0, _arg1) {
        var cfgM = readBridgeConfig();
        var ctrlM = yyInst(_inst, _other, OBJ_CONTROLLER);
        if (cfgM && cfgM.practiceMode && cfgM.practiceMode > 0) {
          var mastM = yyInst(_inst, _other, OBJ_MASTER);
          var drillM = mastM ? Number(mastM.gmlgamepractice) || cfgM.practiceMode : cfgM.practiceMode;
          var txtM = String(_arg1 || '').trim();
          var repM = ctrlM ? Number(ctrlM.gmlpractice_count) || 1 : 1;
          var succM = ctrlM ? Number(ctrlM.gmlpractice_success) || 0 : 0;
          postToParent({
            type: 'RB_PRACTICE_STATUS',
            drillMode: drillM,
            rep: repM,
            successCount: succM,
            message: txtM,
            ts: Date.now(),
          });
          return -4;
        }
        // Suppress native GML playcalling/kick popups on CPU possessions or sideline watch so user is NEVER asked to call CPU plays
        if (
          cfgM &&
          ctrlM &&
          cfgM.controlMode !== 'CPU_VS_CPU' &&
          (Number(ctrlM.gmlpossession) !== Number(ctrlM.gmlhuman_team) ||
            bridgeState.sidelineWatch ||
            (cfgM.careerMode !== 'COACH' && cfgM.isUserStarter === false))
        ) {
          ctrlM.gmlcomm_proceed = true;
          return -4;
        }
        return origCreateMsg.apply(this, arguments);
      };
    });

    hookGmlScript('gml_Script_s_practice_passing', 'kgml_Script_s_practice_passing', function (origPracPass) {
      return function (_inst, _other) {
        var res = origPracPass.apply(this, arguments);
        try {
          var cfgPP = readBridgeConfig();
          if (cfgPP && cfgPP.practiceMode && cfgPP.practiceMode > 0) {
            // Rep 2+ adds a moving red defender patrol lane so player practices leading open WRs
            var repPP = Number(_inst.gmlpractice_count) || 1;
            if (repPP >= 2 && typeof gml_Script_s_create_dummy === 'function') {
              var ddPP = Number(_inst.gmldrivedir) || -1;
              var patX = (Number(_inst.gmlx_scrim) || 1300) + 170 * ddPP;
              gml_Script_s_create_dummy(_inst, _other, patX, 300, 1.55, 0, 58);
            }
            var mastPP = yyInst(_inst, _other, OBJ_MASTER);
            applyKitToMasterAndControllers(cfgPP, mastPP, _inst);
          }
        } catch (ePP) {}
        return res;
      };
    });

    hookGmlScript('gml_Script_s_check_dummy_collision', 'kgml_Script_s_check_dummy_collision', function (origDummyCol) {
      return function (_inst, _other) {
        var mastDC = yyInst(_inst, _other, OBJ_MASTER);
        var gpDC = mastDC ? Number(mastDC.gmlgamepractice) || 0 : 0;
        if (gpDC === 3) {
          if (
            Number(_inst.gmlheight) < 24 &&
            !yyGetBool(yyInst(_inst, _other, global.gmlmaster_ball).gmlis_dead) &&
            typeof distance_to_object === 'function' &&
            distance_to_object(_inst, YYASSET_REF(0x00000033)) < 10
          ) {
            if (typeof gml_Script_s_sound_bounce === 'function') gml_Script_s_sound_bounce(_inst, _other);
            _inst.gmlstate = 17;
            var ctrlDC = yyInst(_inst, _other, OBJ_CONTROLLER);
            if (ctrlDC) {
              ctrlDC.gmlpractice_chain_qb_mode = 0;
              postToParent({
                type: 'RB_PRACTICE_STATUS',
                drillMode: 3,
                rep: Number(ctrlDC.gmlpractice_count) || 1,
                successCount: Number(ctrlDC.gmlpractice_success) || 0,
                message: 'INTERCEPTED BY RED DEFENDER! LEAD YOUR RECEIVER.',
                ts: Date.now(),
              });
            }
            if (typeof gml_Script_s_action_result === 'function') {
              gml_Script_s_action_result(_inst, _other, 11);
            }
          }
          return;
        }
        return origDummyCol.apply(this, arguments);
      };
    });

    hookGmlScript('gml_Script_s_set_up_practice', 'kgml_Script_s_set_up_practice', function (origSetPractice) {
      return function (_inst, _other) {
        var cfgP = readBridgeConfig();
        if (cfgP && cfgP.practiceMode && cfgP.practiceMode > 0) {
          var mastP = yyInst(_inst, _other, OBJ_MASTER);
          var curPractice = mastP ? Number(mastP.gmlgamepractice) || cfgP.practiceMode : cfgP.practiceMode;
          if (Number(_inst.gmlpractice_success) === -1) {
            var seqP = cfgP.practiceSequence || 'ALL';
            var isDoneSeq = seqP !== 'ALL' || curPractice === 1;
            if (isDoneSeq) {
              if (!bridgeState.practiceCompletedPosted) {
                bridgeState.practiceCompletedPosted = true;
                bridgeState.enginePaused = true;
                resetBridgeInputs(0);
                postToParent({
                  type: 'RB_PRACTICE_COMPLETE',
                  sequence: seqP,
                  xpEarned: seqP === 'ALL' ? 85 : 45,
                  condGain: seqP === 'ALL' ? 6 : 4,
                  ts: Date.now(),
                });
              }
              return;
            }
          }
        }
        var resP = origSetPractice.apply(this, arguments);
        try {
          if (cfgP && cfgP.practiceMode && cfgP.practiceMode > 0 && cfgP.practiceMode !== 4) {
            var mastP2 = yyInst(_inst, _other, OBJ_MASTER);
            var activeDrillNow = mastP2 ? Number(mastP2.gmlgamepractice) || cfgP.practiceMode : cfgP.practiceMode;
            bridgeState.practiceActiveDrill = activeDrillNow;
            if (activeDrillNow === 1 && !yyGetBool(_inst.gmlkicking) && typeof gml_Script_s_set_up_fieldgoal === 'function') {
              try {
                gml_Script_s_set_up_fieldgoal(_inst, _inst, 1);
                _inst.gmlstate = 2;
              } catch (eFgPr) {}
            }
            applyKitToMasterAndControllers(cfgP, mastP2, _inst);
            postToParent({
              type: 'RB_PRACTICE_STATUS',
              drillMode: activeDrillNow,
              rep: Number(_inst.gmlpractice_count) || 1,
              successCount: Number(_inst.gmlpractice_success) || 0,
              message:
                activeDrillNow === 3
                  ? 'PASSING DRILL: DRAG BACK TO AIM — AVOID RED DEFENDERS'
                  : activeDrillNow === 2
                    ? 'RUSHING DRILL: W / S OR SWIPE TO JUKE — D TO DIVE'
                    : 'KICKING DRILL: LOCK AIM ARROW & POWER IN GREEN ZONE',
              ts: Date.now(),
            });
          }
        } catch (ep) {}
        return resP;
      };
    });

    // Real-time timeout helpers synced with GML gmltimeouts / gmltimeouts_p2 + tactical CPU timeouts
    function isSplitExhibitionTimeouts() {
      try {
        var m = typeof yyInst === 'function' ? yyInst(null, null, OBJ_MASTER) : null;
        return Boolean(global.gmlexhibition && m && Number(m.gmlplayerteamindex) === -1);
      } catch (e) {
        return false;
      }
    }

    function getTeamTimeouts(ctrl) {
      if (!ctrl) return { away: 3, home: 3, human: 3, cpu: 3 };
      var humanIdx = Number(ctrl.gmlhuman_team) === 1 ? 1 : 0;
      var t0 = Math.max(0, Math.min(3, Math.round(Number(ctrl.gmltimeouts) || 0)));
      var t1 = Math.max(0, Math.min(3, Math.round(Number(ctrl.gmltimeouts_p2) || 0)));
      if (isSplitExhibitionTimeouts()) {
        return {
          away: t0,
          home: t1,
          human: humanIdx === 1 ? t1 : t0,
          cpu: humanIdx === 1 ? t0 : t1,
        };
      }
      return {
        away: humanIdx === 0 ? t0 : t1,
        home: humanIdx === 1 ? t0 : t1,
        human: t0,
        cpu: t1,
      };
    }
    bridgeState.getTeamTimeouts = getTeamTimeouts;

    function decrementCpuTimeout(ctrl) {
      if (!ctrl) return false;
      if (isSplitExhibitionTimeouts()) {
        var humanIdx = Number(ctrl.gmlhuman_team) === 1 ? 1 : 0;
        if (humanIdx === 0) {
          var c1 = Math.max(0, Math.round(Number(ctrl.gmltimeouts_p2) || 0));
          if (c1 <= 0) return false;
          ctrl.gmltimeouts_p2 = c1 - 1;
          return true;
        }
        var c0 = Math.max(0, Math.round(Number(ctrl.gmltimeouts) || 0));
        if (c0 <= 0) return false;
        ctrl.gmltimeouts = c0 - 1;
        return true;
      }
      var cur = Math.max(0, Math.round(Number(ctrl.gmltimeouts_p2) || 0));
      if (cur <= 0) return false;
      ctrl.gmltimeouts_p2 = cur - 1;
      return true;
    }

    function tryCallCpuTimeout(ctrl, cfg, context) {
      if (!ctrl || !cfg) return false;
      if (bridgeState.twoMinDrill || (cfg.practiceMode && Number(cfg.practiceMode) > 0 && Number(cfg.practiceMode) !== 4)) return false;
      if (yyGetBool(ctrl.gmltimeout_called)) return false;
      var q = Number(ctrl.gmlquarter) || 1;
      if (q !== 2 && q !== 4) return false;
      var clockSecs = Math.max(0, Math.round((Number(ctrl.gmlminutes) || 0) * 60 + (Number(ctrl.gmlseconds) || 0)));
      if (clockSecs < 5 || clockSecs > 115) return false;
      var now = Date.now();
      if (now - (bridgeState.lastCpuTimeoutAt || 0) < 12000) return false;
      if (bridgeState.lastCpuTimeoutQuarter === q && bridgeState.lastCpuTimeoutClock > 0 && bridgeState.lastCpuTimeoutClock - clockSecs < 9) return false;
      var toInfo = getTeamTimeouts(ctrl);
      if (toInfo.cpu <= 0) return false;
      var humanIdx = Number(ctrl.gmlhuman_team) === 1 ? 1 : 0;
      var cpuIdx = humanIdx === 1 ? 0 : 1;
      var humanS = ctrl.gmlteam_score ? Number(ctrl.gmlteam_score[humanIdx]) || 0 : 0;
      var cpuS = ctrl.gmlteam_score ? Number(ctrl.gmlteam_score[cpuIdx]) || 0 : 0;
      var scoreDiffCpu = cpuS - humanS;
      var shouldCall = false;
      if (context === 'DEFENSE') {
        if (scoreDiffCpu <= 0 && Math.abs(scoreDiffCpu) <= 17 && clockSecs <= 115) {
          shouldCall = Math.random() < (clockSecs <= 45 ? 0.82 : 0.42);
        } else if (scoreDiffCpu > 0 && scoreDiffCpu <= 7 && q === 2 && clockSecs <= 60) {
          shouldCall = Math.random() < 0.3;
        }
      } else if (context === 'OFFENSE_SIM') {
        if (scoreDiffCpu <= 0 && clockSecs <= 90 && clockSecs >= 6) {
          shouldCall = Math.random() < (clockSecs <= 40 ? 0.88 : 0.5);
        }
      }
      if (!shouldCall) return false;
      if (!decrementCpuTimeout(ctrl)) return false;
      ctrl.gmltimeout_called = true;
      bridgeState.lastCpuTimeoutAt = now;
      bridgeState.lastCpuTimeoutClock = clockSecs;
      bridgeState.lastCpuTimeoutQuarter = q;
      var cpuName = '';
      try {
        if (ctrl.gmlteam_name && ctrl.gmlteam_name[cpuIdx]) cpuName = String(ctrl.gmlteam_name[cpuIdx]);
      } catch (en) {}
      var label = (cpuName ? cpuName.toUpperCase() : 'OPP') + ' TIMEOUT!';
      try {
        if (typeof audio_play_sound === 'function' && typeof YYASSET_REF === 'function') {
          audio_play_sound(YYASSET_REF(0x02000007), 1, false);
          audio_play_sound(YYASSET_REF(0x0200001A), 1, false);
        }
      } catch (es) {}
      postToParent({
        type: 'RB_PHASE_SUMMARY',
        summary: label,
        ts: now,
      });
      return true;
    }

    // 3. Hook s_set_up_play: 4th down modal + auto-sim punt/FG, special-teams routing (K/P), defense alignment, and kit sync
    function sanitizeDownSpotAndLines(ctrl) {
      if (!ctrl) return;
      var dNow = Number(ctrl.gmldown);
      // Leave kickoff (99), turnover-on-downs (5), PAT/2PT (6), and missed 2PT (7) untouched!
      if (dNow === 99 || dNow === 5 || dNow === 6 || dNow === 7) {
        if (!isFinite(Number(ctrl.gmlscrimmage))) ctrl.gmlscrimmage = (dNow === 6 || dNow === 7) ? 48 : -15;
        return;
      }
      var dirNow = Number(ctrl.gmldrivedir) === -1 ? -1 : 1;
      var sNow = Number(ctrl.gmlscrimmage);
      if (!isFinite(sNow)) sNow = -25;
      // Never spawn scrimmage inside an end zone (causes end-zone crash & 3rd and 42!)
      if (sNow > 49) sNow = 49;
      if (sNow < -49) sNow = -49;
      sNow = Math.round(sNow);
      ctrl.gmlscrimmage = sNow;
      if (!isFinite(dNow) || dNow < 1 || dNow > 4) {
        ctrl.gmldown = 1;
      } else {
        ctrl.gmldown = Math.round(dNow);
      }
      var maxPossibleToGo = Math.max(1, 50 - sNow);
      var yNow = Number(ctrl.gmlyards);
      if (!isFinite(yNow) || yNow < 1) {
        yNow = Math.min(10, maxPossibleToGo);
      } else if (yNow > maxPossibleToGo || yNow > 35) {
        yNow = Math.min(maxPossibleToGo, Math.max(1, Math.min(10, maxPossibleToGo)));
      }
      ctrl.gmlyards = Math.round(yNow);
      ctrl.gmlx_scrim = 1300 + sNow * 20 * dirNow;
      ctrl.gmlx_yards = ctrl.gmlx_scrim + ctrl.gmlyards * 20 * dirNow;
    }

    function getConfiguredDriveDir(cfg) {
      var raw = '';
      if (cfg && typeof cfg.driveDirection === 'string') {
        raw = cfg.driveDirection.toUpperCase();
      } else {
        try {
          var optsRaw = localStorage.getItem('rb_retro_options_v1');
          if (optsRaw) {
            var parsedOpts = JSON.parse(optsRaw);
            if (parsedOpts && typeof parsedOpts.driveDirection === 'string') {
              raw = parsedOpts.driveDirection.toUpperCase();
            }
          }
        } catch (eOpt) {}
      }
      if (raw === 'RIGHT') return 1;
      if (raw === 'LEFT') return -1;
      return 0; // BOTH
    }

    function applyDriveDirectionOption(ctrl, cfg) {
      var dd = getConfiguredDriveDir(cfg);
      try {
        var mastDd = typeof yyInst === 'function' ? yyInst(ctrl, ctrl, OBJ_MASTER) : null;
        if (mastDd && mastDd.gmlmap_options && typeof ds_map_set === 'function') {
          ds_map_set(mastDd.gmlmap_options, 'op_drivedir', dd);
          ds_map_set(mastDd.gmlmap_options, 'exh_op_drivedir', dd);
        }
      } catch (eMd) {}
      if (ctrl && dd !== 0 && Number(ctrl.gmldrivedir) !== dd) {
        ctrl.gmldrivedir = dd;
        var sDd = Number(ctrl.gmlscrimmage);
        var yDd = Number(ctrl.gmlyards);
        if (isFinite(sDd)) {
          ctrl.gmlx_scrim = 1300 + sDd * 20 * dd;
          if (isFinite(yDd)) {
            ctrl.gmlx_yards = ctrl.gmlx_scrim + yDd * 20 * dd;
          }
        }
      }
      return dd;
    }
    bridgeState.applyDriveDirectionOption = applyDriveDirectionOption;

    hookGmlScript('gml_Script_s_switch_drivedirection', 'kgml_Script_s_switch_drivedirection', function (origSwitchDd) {
      return function (_inst, _other) {
        var cfgDd = readBridgeConfig();
        var ctrlDd = typeof yyInst === 'function' ? yyInst(_inst, _other, OBJ_CONTROLLER) : _inst;
        var ddPref = getConfiguredDriveDir(cfgDd);
        if (ddPref !== 0) {
          applyDriveDirectionOption(ctrlDd, cfgDd);
          return;
        }
        applyDriveDirectionOption(ctrlDd, cfgDd);
        return origSwitchDd.apply(this, arguments);
      };
    });

    hookGmlScript('gml_Script_s_change_possession', 'kgml_Script_s_change_possession', function (origChangePoss) {
      return function (_inst, _other) {
        var ctrlPreC = yyInst(_inst, _other, OBJ_CONTROLLER);
        var wasTdRecent = bridgeState.justScoredTdAt > 0 && (Date.now() - bridgeState.justScoredTdAt < 5000);
        var preLastPlay = ctrlPreC ? Number(ctrlPreC.gmllast_play) || 0 : 0;
        bridgeState.inTwoPtAttempt = false;
        bridgeState.twoPtSnapSeen = false;
        var resC = origChangePoss.apply(this, arguments);
        try {
          var ctrlPostC = yyInst(_inst, _other, OBJ_CONTROLLER);
          if (ctrlPostC) {
            bridgeState.simDrive = { poss: -1, down: 1, toGo: 10 };
            bridgeState.simDriveClockUsed = 0;
            // After a TD, always start the opponent on a clean kickoff / own 25 (NEVER opp 5!)
            if (wasTdRecent && preLastPlay !== 1 && Number(ctrlPostC.gmldown) !== 99) {
              ctrlPostC.gmlscrimmage = -25;
              bridgeState.justScoredTdAt = 0;
            }
            if (Number(ctrlPostC.gmldown) !== 99) {
              var sAfterC = Number(ctrlPostC.gmlscrimmage);
              if (!isFinite(sAfterC) || sAfterC <= -50 || sAfterC >= 46) {
                ctrlPostC.gmlscrimmage = sAfterC >= 46 ? -25 : Math.max(-45, Math.min(45, sAfterC));
              }
              ctrlPostC.gmldown = 1;
              ctrlPostC.gmlyards = Math.min(10, Math.max(1, 50 - Math.round(Number(ctrlPostC.gmlscrimmage) || 0)));
              sanitizeDownSpotAndLines(ctrlPostC);
            }
          }
        } catch (eCp) {}
        return resC;
      };
    });

    hookGmlScript('gml_Script_s_set_up_play', 'kgml_Script_s_set_up_play', function (origSetUpPlay) {
      return function (_inst, _other, argument0) {
        var cfgPreDd = readBridgeConfig();
        applyDriveDirectionOption(_inst, cfgPreDd);
        sanitizeDownSpotAndLines(_inst);
        var rawDownSup = Number(_inst.gmldown);
        // Hard guard: a missed 2-point conversion (down=7) or repeated 2pt entry after snap MUST end the try and kick off!
        if (rawDownSup === 7 || (bridgeState.inTwoPtAttempt && (rawDownSup !== 6 || bridgeState.twoPtSnapSeen))) {
          bridgeState.inTwoPtAttempt = false;
          bridgeState.twoPtSnapSeen = false;
          bridgeState.awaitingConversionChoice = false;
          _inst.gmldown = 6;
          if (typeof gml_Script_s_action_result === 'function') {
            gml_Script_s_action_result(_inst, _other, 4);
          } else {
            _inst.gmldown = 1;
            _inst.gmlyards = 10;
            _inst.gmlscrimmage = -25;
            _inst.gmlcomm_stage = 1;
            _inst.gmlstate = 1;
            _inst.gmlcomm_proceed = true;
          }
          if (Number(_inst.gmlcomm_stage) !== 17) {
            _inst.gmldown = 1;
            _inst.gmlyards = 10;
            _inst.gmlscrimmage = -25;
            _inst.gmlcomm_stage = 1;
            _inst.gmlstate = 1;
            _inst.gmlcomm_proceed = true;
          }
          return;
        }
        // Hard guard: turnover on downs (down=5) must NEVER be reset to 1st down!
        if (rawDownSup === 5) {
          return origSetUpPlay.apply(this, arguments);
        }
        var cfg = readBridgeConfig();
        var mastSup = yyInst(_inst, _other, OBJ_MASTER);
        var isKickDrillSup = Boolean((cfg && Number(cfg.practiceMode) === 1) || (mastSup && Number(mastSup.gmlgamepractice) === 1));
        if (!isKickDrillSup) {
          purgeSpecialTeamsState(_inst, false, false);
        }

        if (cfg && (!cfg.practiceMode || cfg.practiceMode === 4)) {
          var pos = cfg.position || 'QB';
          var isHumanPoss = Number(_inst.gmlpossession) === Number(_inst.gmlhuman_team);
          if (Number(_inst.gmldown) === 99 && !(pos === 'KR' && !isHumanPoss)) {
            _inst.gmldown = 1;
            _inst.gmlyards = 10;
            _inst.gmlkicking = 0;
          }
          var downNum = Number(_inst.gmldown) || 1;
          var scrim = Number(_inst.gmlscrimmage) || 0;
          var ydsToGo4 = Math.max(1, Math.round(Number(_inst.gmlyards) || 10));
          var down4Key = [_inst.gmlquarter, _inst.gmldrives, _inst.gmlsnaps, Math.round(scrim)].join('|');

          var isNonStarterSup = Boolean(cfg.careerMode !== 'COACH' && cfg.isUserStarter === false);
          var inTwoMinOrPractice = Boolean(bridgeState.twoMinDrill || (cfg.practiceMode && Number(cfg.practiceMode) > 0));
          var canUserCallPlay = Boolean(
            cfg.controlMode !== 'CPU_VS_CPU' &&
            !bridgeState.sidelineWatch &&
            !isNonStarterSup &&
            isHumanPoss &&
            (cfg.playBothSides || cfg.careerMode === 'COACH' || (!isDefensivePosition(pos) && pos !== 'K' && pos !== 'P'))
          );

          // In 2-Min Drill, Sideline Watch, Backup, or Defense, suppress native <20s obj_messagebox offers cleanly!
          if (inTwoMinOrPractice || !canUserCallPlay) {
            argument0 = true;
          }

          // 3rd / Early-Down Late-Half or College OT Field Goal Offer (ONLY for human-controlled offense in real games)
          var isLateHalfFgOffer =
            !inTwoMinOrPractice &&
            canUserCallPlay &&
            downNum >= 1 &&
            downNum <= 3 &&
            !yyGetBool(argument0) &&
            scrim >= 10 &&
            ((typeof gml_Script_s_college_overtime_offer_kick === 'function' &&
              yyGetBool(gml_Script_s_college_overtime_offer_kick(_inst, _other))) ||
              (typeof gml_Script_s_last_secs_of_half === 'function' &&
                yyGetBool(gml_Script_s_last_secs_of_half(_inst, _other, 20))));

          if (
            isLateHalfFgOffer &&
            bridgeState.thirdDownHandledKey !== down4Key
          ) {
            bridgeState.thirdDownPending = true;
            bridgeState.fourthDownPending = false;
            bridgeState.enginePaused = true;
            resetBridgeInputs(0);
            _inst.gmlstate = 1;
            _inst.gmlcomm_proceed = false;
            var fgDist3 = computeFgDistanceYards(scrim);
            postToParent({
              type: 'RB_4TH_DOWN_PROMPT',
              down: downNum,
              yardsToGo: ydsToGo4,
              scrimmage: Math.round(scrim),
              fgDist: fgDist3,
              inFgRange: scrim >= 10,
              isLateHalfFg: true,
              isKicker: false,
              isPunter: false,
              playBothSides: Boolean(cfg.playBothSides),
              ts: Date.now(),
            });
            return;
          }

          // 4th Down Modal ONLY for user-controlled offense (never on Defense, Sideline Watch, Non-Starter, or 2-Min Drill)
          if (
            !inTwoMinOrPractice &&
            canUserCallPlay &&
            downNum === 4 &&
            !yyGetBool(argument0) &&
            bridgeState.fourthDownHandledKey !== down4Key
          ) {
            bridgeState.fourthDownPending = true;
            bridgeState.thirdDownPending = false;
            bridgeState.enginePaused = true;
            resetBridgeInputs(0);
            _inst.gmlstate = 1;
            _inst.gmlcomm_proceed = false;
            var fgDist4 = computeFgDistanceYards(scrim);
            postToParent({
              type: 'RB_4TH_DOWN_PROMPT',
              down: 4,
              yardsToGo: ydsToGo4,
              scrimmage: Math.round(scrim),
              fgDist: fgDist4,
              inFgRange: scrim >= 10,
              isLateHalfFg: false,
              isKicker: false,
              isPunter: false,
              playBothSides: Boolean(cfg.playBothSides),
              ts: Date.now(),
            });
            return;
          }

          if (cfg.controlMode === 'CPU_VS_CPU' && downNum === 4 && bridgeState.fourthDownHandledKey !== down4Key) {
            var cpuMyScore4 = _inst.gmlteam_score ? Number(_inst.gmlteam_score[Number(_inst.gmlpossession) === 1 ? 1 : 0]) || 0 : 0;
            var cpuOppScore4 = _inst.gmlteam_score ? Number(_inst.gmlteam_score[Number(_inst.gmlpossession) === 1 ? 0 : 1]) || 0 : 0;
            var cpuTrailLate4 = Number(_inst.gmlquarter) >= 4 && cpuMyScore4 < cpuOppScore4;
            var cpuAutoChoice4 =
              scrim >= 15
                ? 'FG'
                : (cpuTrailLate4 || (scrim >= 3 && ydsToGo4 <= 2))
                  ? 'GO'
                  : 'PUNT';
            bridgeState.fourthDownPending = true;
            bridgeState.thirdDownPending = false;
            bridgeState.enginePaused = true;
            resetBridgeInputs(0);
            _inst.gmlstate = 1;
            _inst.gmlcomm_proceed = false;
            postToParent({
              type: 'RB_4TH_DOWN_PROMPT',
              down: 4,
              yardsToGo: ydsToGo4,
              scrimmage: Math.round(scrim),
              fgDist: computeFgDistanceYards(scrim),
              inFgRange: scrim >= 10,
              isLateHalfFg: false,
              isKicker: false,
              isPunter: false,
              playBothSides: true,
              autoCpuChoice: cpuAutoChoice4,
              ts: Date.now(),
            });
            return;
          }

          // Autonomous CPU Offense Decision (never show any popup on defense, backup, or sideline watch!)
          if (cfg.controlMode !== 'CPU_VS_CPU' && (!isHumanPoss || bridgeState.sidelineWatch || isNonStarterSup)) {
            if (downNum === 4) {
              var cpuOffIdx4 = Number(_inst.gmlpossession) === 1 ? 1 : 0;
              var cpuOffSc4 = _inst.gmlteam_score ? Number(_inst.gmlteam_score[cpuOffIdx4]) || 0 : 0;
              var cpuDefSc4 = _inst.gmlteam_score ? Number(_inst.gmlteam_score[cpuOffIdx4 === 1 ? 0 : 1]) || 0 : 0;
              var cpuLateTrail = Number(_inst.gmlquarter) >= 4 && cpuOffSc4 < cpuDefSc4;
              var cpuGoForIt = (cpuLateTrail && ydsToGo4 <= 6) || (scrim >= 2 && ydsToGo4 <= 1);
              if (!cpuGoForIt) {
                if (scrim >= 16) {
                  var fgDistAuto = computeFgDistanceYards(scrim);
                  var fgWindAuto = getFieldWindSpeed(_inst, _other);
                  var fgGoodAuto = Math.random() < computeRealisticFgMakeProb(fgDistAuto, 6, fgWindAuto);
                  if (typeof gml_Script_s_subtract_time === 'function') {
                    gml_Script_s_subtract_time(_inst, _other, 4, 5, 'FG');
                  }
                  if (fgGoodAuto) {
                    _inst.gmlteam_score[cpuOffIdx4] = cpuOffSc4 + 3;
                    if (typeof gml_Script_s_sound_audience_fg === 'function') gml_Script_s_sound_audience_fg(_inst, _other);
                    if (typeof gml_Script_s_change_possession === 'function') gml_Script_s_change_possession(_inst, _other);
                    _inst.gmlscrimmage = -25;
                  } else {
                    if (typeof gml_Script_s_sound_audience_dis === 'function') gml_Script_s_sound_audience_dis(_inst, _other);
                    var missSpotAuto = Math.max(-45, Math.min(40, -Math.min(30, Math.round(scrim) - 7)));
                    if (typeof gml_Script_s_change_possession === 'function') gml_Script_s_change_possession(_inst, _other);
                    _inst.gmlscrimmage = missSpotAuto;
                  }
                  _inst.gmldown = 1;
                  _inst.gmlyards = 10;
                  _inst.gmlx_scrim = 1300 + Number(_inst.gmlscrimmage) * 20 * (Number(_inst.gmldrivedir) || 1);
                  _inst.gmlx_yards = _inst.gmlx_scrim + 10 * 20 * (Number(_inst.gmldrivedir) || 1);
                  _inst.gmlstate = 1;
                  _inst.gmlcomm_stage = 2;
                  _inst.gmlcomm_proceed = true;
                  postToParent({
                    type: 'RB_PHASE_SUMMARY',
                    summary: 'CPU ' + fgDistAuto + '-YD FG ' + (fgGoodAuto ? 'GOOD (+3)' : 'NO GOOD'),
                    ts: Date.now(),
                  });
                  return;
                } else {
                  var puntNetAuto = 38 + Math.floor(Math.random() * 14);
                  var oppSpotAuto = -(Math.round(scrim) + puntNetAuto);
                  if (oppSpotAuto <= -50) oppSpotAuto = -30;
                  oppSpotAuto = Math.max(-46, Math.min(40, Math.round(oppSpotAuto)));
                  if (typeof gml_Script_s_subtract_time === 'function') {
                    gml_Script_s_subtract_time(_inst, _other, 4, 6, 'PUNT');
                  }
                  if (typeof gml_Script_s_change_possession === 'function') {
                    gml_Script_s_change_possession(_inst, _other);
                  }
                  _inst.gmldown = 1;
                  _inst.gmlyards = 10;
                  _inst.gmlscrimmage = oppSpotAuto;
                  _inst.gmlx_scrim = 1300 + oppSpotAuto * 20 * (Number(_inst.gmldrivedir) || 1);
                  _inst.gmlx_yards = _inst.gmlx_scrim + 10 * 20 * (Number(_inst.gmldrivedir) || 1);
                  _inst.gmllast_play = 5;
                  _inst.gmlcomm_stage = 2;
                  _inst.gmlstate = 1;
                  _inst.gmlcomm_proceed = true;
                  postToParent({
                    type: 'RB_PHASE_SUMMARY',
                    summary: 'CPU PUNT ' + puntNetAuto + ' YDS · BALL AT ' + formatScrimSpot(oppSpotAuto),
                    ts: Date.now(),
                  });
                  return;
                }
              }
              argument0 = true;
            }
          }

          if (cfg.controlMode !== 'CPU_VS_CPU' && !cfg.playBothSides && pos === 'K' && isHumanPoss && !bridgeState.awaitingConversionChoice) {
            if (downNum === 6 && typeof gml_Script_s_set_up_fieldgoal === 'function') {
              gml_Script_s_set_up_fieldgoal(_inst, _other, 2);
              return;
            }
            if (downNum === 4 && !yyGetBool(argument0)) {
              if (scrim >= 7 && typeof gml_Script_s_set_up_fieldgoal === 'function') {
                gml_Script_s_set_up_fieldgoal(_inst, _other, 1);
                return;
              }
              if (typeof gml_Script_s_action_result === 'function') {
                gml_Script_s_action_result(_inst, _other, 5);
                return;
              }
            }
          }

          if (cfg.controlMode !== 'CPU_VS_CPU' && !cfg.playBothSides && pos === 'P' && isHumanPoss && downNum === 4 && scrim < 25 && !yyGetBool(argument0)) {
            if (typeof gml_Script_s_set_up_fieldgoal === 'function') {
              bridgeState.customPuntActive = true;
              bridgeState.customKickDriveDir = Number(_inst.gmldrivedir) || 1;
              bridgeState.customKickStartX = 1300 + scrim * 20 * bridgeState.customKickDriveDir;
              gml_Script_s_set_up_fieldgoal(_inst, _other, 1);
              _inst.gmltap_msg = 'PUNT · HOLD & RELEASE';
              return;
            }
          }
        }

        var res = origSetUpPlay.apply(this, [_inst, _other, argument0]);
        try {
          if (cfg) {
            var master = yyInst(_inst, _other, OBJ_MASTER);
            applyKitToMasterAndControllers(cfg, master, _inst);

            if (isDefenseLiveMode(cfg, _inst) && Number(_inst.gmlpossession) !== Number(_inst.gmlhuman_team)) {
              var dpShell = bridgeState.activeDefensivePlay || cfg.activeDefensivePlay;
              if (dpShell && typeof dpShell.shell === 'string') {
                var sMapP = {
                  COVER_0: 0,
                  ZERO_BLITZ: 0,
                  COVER_1_MAN: 1,
                  COVER_2_ZONE: 2,
                  COVER_3_SKY: 3,
                  ZONE_BLITZ: 3,
                  COVER_4_QUARTERS: 4,
                };
                if (typeof sMapP[dpShell.shell] === 'number') {
                  bridgeState.coverageIdx = sMapP[dpShell.shell];
                }
              }
              _inst.gmldefensive_cover = mapCovIdxToGm(bridgeState.coverageIdx);
              applyDefensePreSnapShell(_inst);
            } else if (Number(_inst.gmlpossession) === Number(_inst.gmlhuman_team)) {
              applyCustomOffensivePlay(_inst);
            }

            if (bridgeState.penaltyCooldownPlays > 0) {
              bridgeState.penaltyCooldownPlays -= 1;
            }
            bridgeState.preSnapViolationChecked = false;
            bridgeState.dpiCollisionTriggered = false;
            bridgeState.dpiEvaluatedThisPlay = false;
            bridgeState.facemaskTriggered = false;
            bridgeState.holdGrappleTicks = {};
            bridgeState.motionActiveUntil = 0;
            bridgeState.motionSetRequiredUntil = 0;
            bridgeState.motionUsedThisPlay = false;
            bridgeState.motionPlayerId = -4;
            bridgeState.trickPhase = 0;
            bridgeState.trickDefBiteUntil = 0;
            bridgeState.trickCarrierId = -4;
            bridgeState.trickQbId = -4;
            bridgeState.trickLateraled = false;

            // Verify strictly 11 offense & 11 defense on scrimmage plays and purge any leftover ST UI/entities
            if (Number(_inst.gmldown) >= 1 && Number(_inst.gmldown) <= 4 && !yyGetBool(_inst.gmlkicking)) {
              purgeSpecialTeamsState(_inst, false, false);
            }

            // Record initial pre-snap coordinates for all 22 players
            var ofInit = collectPlayers(OBJ_PLAYER_OF);
            for (var oi2 = 0; oi2 < ofInit.length; oi2++) {
              ofInit[oi2].__rbLockedPreSnapX = ofInit[oi2].x;
              ofInit[oi2].__rbLockedPreSnapY = ofInit[oi2].y;
            }
            var dfInit = collectPlayers(OBJ_PLAYER_DF);
            for (var di2 = 0; di2 < dfInit.length; di2++) {
              if (typeof dfInit[di2].__rbLockedPreSnapX !== 'number') {
                dfInit[di2].__rbLockedPreSnapX = dfInit[di2].x;
                dfInit[di2].__rbLockedPreSnapY = dfInit[di2].y;
              }
            }
            // Allow CPU opponent to tactically call timeout late in Q2/Q4 to stop the clock on live defense
            if (
              Number(_inst.gmldown) >= 1 &&
              Number(_inst.gmldown) <= 4 &&
              !yyGetBool(_inst.gmlkicking) &&
              Number(_inst.gmlpossession) === Number(_inst.gmlhuman_team) &&
              cfg &&
              cfg.controlMode !== 'CPU_VS_CPU'
            ) {
              tryCallCpuTimeout(_inst, cfg, 'DEFENSE');
            }
          }
        } catch (e) {}
        return res;
      };
    });

    // 3b. Hook s_kick_off: K plays live kickoffs, KR plays live kickoff returns, and non-ST/non-starters auto-sim kickoffs cleanly
    hookGmlScript('gml_Script_s_kick_off', 'kgml_Script_s_kick_off', function (origKickOff) {
      return function (_inst, _other) {
        var cfg = readBridgeConfig();
        applyDriveDirectionOption(_inst, cfg);
        if (!cfg) {
          return origKickOff.apply(this, arguments);
        }

        var pos = cfg.position || 'QB';
        var isHumanPoss = Number(_inst.gmlpossession) === Number(_inst.gmlhuman_team);
        var isNonStarterKo = Boolean(cfg.careerMode !== 'COACH' && cfg.isUserStarter === false);

        if (!bridgeState.sidelineWatch && !isNonStarterKo && cfg.controlMode !== 'CPU_VS_CPU' && !cfg.playBothSides && pos === 'K' && isHumanPoss && typeof gml_Script_s_set_up_fieldgoal === 'function') {
          bridgeState.customKickoffActive = true;
          bridgeState.customKickDriveDir = Number(_inst.gmldrivedir) || 1;
          _inst.gmldown = 1;
          _inst.gmlyards = 10;
          _inst.gmlscrimmage = -15;
          bridgeState.customKickStartX = 1300 + -15 * 20 * bridgeState.customKickDriveDir;
          gml_Script_s_set_up_fieldgoal(_inst, _other, 1);
          _inst.gmltap_msg = 'KICKOFF · HOLD & RELEASE';
          if (bridgeState.wasAutoSimmingPhase) {
            bridgeState.wasAutoSimmingPhase = false;
            triggerPhaseBuffer('SPECIAL TEAMS', 'ko_k_' + _inst.gmlquarter + '_' + _inst.gmldrives);
          }
          return;
        }

        if (!bridgeState.sidelineWatch && !isNonStarterKo && cfg.controlMode !== 'CPU_VS_CPU' && !cfg.playBothSides && pos === 'KR' && !isHumanPoss && typeof gml_Script_s_set_up_kickoff === 'function') {
          // Keep possession on the kicking CPU team so s_set_up_kickoff spots the ball & returner correctly and flips to user AFTER return!
          _inst.gmldown = 99;
          _inst.gmlyards = 10;
          _inst.gmlscrimmage = -15;
          _inst.gmllast_play = 1;
          gml_Script_s_set_up_kickoff(_inst, _other);
          _inst.gmlstate = 2;
          if (bridgeState.wasAutoSimmingPhase) {
            bridgeState.wasAutoSimmingPhase = false;
            triggerPhaseBuffer('SPECIAL TEAMS', 'kr_' + _inst.gmlquarter + '_' + _inst.gmldrives);
          }
          return;
        }

        // Every other case (K receiving opponent kickoff, P, PR, KR kicking off, O/D positions, TEAM_USER, CPU_VS_CPU): auto-sim cleanly to OWN 25
        purgeSpecialTeamsState(_inst, false, true);
        _inst.gmldown = 1;
        _inst.gmlyards = 10;
        // Set +25 BEFORE s_change_possession (which negates scrimmage -> -25 = OWN 25) and re-assert -25 after!
        _inst.gmlscrimmage = 25;
        if (typeof gml_Script_s_subtract_time === 'function') {
          gml_Script_s_subtract_time(_inst, _other, 3, 5, 'COMM_STAGE_KICKOFF');
        }
        if (typeof gml_Script_s_change_possession === 'function') {
          gml_Script_s_change_possession(_inst, _other);
        }
        _inst.gmlkicking = 0;
        _inst.gmldown = 1;
        _inst.gmlyards = 10;
        _inst.gmlscrimmage = -25;
        _inst.gmlx_scrim = 1300 + (-25) * 20 * (Number(_inst.gmldrivedir) || 1);
        _inst.gmlx_yards = _inst.gmlx_scrim + 10 * 20 * (Number(_inst.gmldrivedir) || 1);
        _inst.gmllast_play = 1;
        _inst.gmlcomm_stage = 2;
        if (cfg.controlMode !== 'CPU_VS_CPU') {
          bridgeState.wasAutoSimmingPhase = true;
        }
        postToParent({
          type: 'RB_PHASE_SUMMARY',
          summary: 'KICKOFF · TOUCHBACK (OWN 25)',
          ts: Date.now(),
        });
        return;
      };
    });

    // 3b2. Hook s_set_position_offense_fg: realign Punt (P) into an authentic standing Punt Formation (11 yds deep, standing Upback, Long Snapper, 6 OL shield, 2 wide Gunners)
    hookGmlScript('gml_Script_s_set_position_offense_fg', 'kgml_Script_s_set_position_offense_fg', function (origSetPosFg) {
      return function (_inst, _other) {
        var res = origSetPosFg.apply(this, arguments);
        if (bridgeState.customPuntActive) {
          var ctrl = yyInst(_inst, _other, OBJ_CONTROLLER);
          var sx = ctrl ? Number(ctrl.gmlx_scrim) || 1300 : 1300;
          var sy = ctrl ? Number(ctrl.gmly_scrim) || 300 : 300;
          var fac = Number(_inst.gmlfacing) || (ctrl ? Number(ctrl.gmldrivedir) || 1 : 1);
          var n = Number(_inst.gmlinum) || 0;
          if (n === 1) {
            // Standing Punter 11 yards deep (220px) directly behind Long Snapper
            _inst.gmlposition = 1;
            _inst.x = sx - 220 * fac;
            _inst.y = sy;
          } else if (n === 2) {
            // Standing Upback Protector (NEVER kneeling holder position=11)
            _inst.gmlposition = 5;
            _inst.x = sx - 105 * fac;
            _inst.y = sy - 20;
            if (typeof gml_Script_s_set_anim === 'function') {
              gml_Script_s_set_anim(_inst, _other, 0);
            }
          } else if (n >= 3 && n <= 9) {
            // Long Snapper + tight punt protection wall
            _inst.gmlposition = 5;
            var olOffsets = { 3: 0, 4: -14, 5: 14, 6: -28, 7: 28, 8: -42, 9: 42 };
            _inst.x = sx - (n === 3 ? 10 : 18) * fac;
            _inst.y = sy + (olOffsets[n] || 0);
          } else if (n === 10 || n === 11) {
            // Two outside Gunners split wide
            _inst.gmlposition = 4;
            _inst.x = sx - 12 * fac;
            _inst.y = Math.max(148, Math.min(452, sy + (n === 10 ? -118 : 118)));
          }
          _inst.__rbLockedPreSnapX = _inst.x;
          _inst.__rbLockedPreSnapY = _inst.y;
        }
        return res;
      };
    });

    // 3b3. Hook s_kick_ball: boost custom Punt hangtime/distance instead of FG no-holder squib nerf
    hookGmlScript('gml_Script_s_kick_ball', 'kgml_Script_s_kick_ball', function (origKickBall) {
      return function (_inst, _other) {
        var wasPunt = bridgeState.customPuntActive;
        var res = origKickBall.apply(this, arguments);
        if (wasPunt) {
          _inst.gmlvelocity = Math.max(4.6, (Number(_inst.gmlvelocity) || 3) * 1.48);
          _inst.gmlzvel = Math.max(5.5, (Number(_inst.gmlzvel) || 2.8) * 1.52);
        }
        return res;
      };
    });

    // 3c. Hook s_update_ball_fieldgoal: enforce 5s buffer on K/P, remove GoFor2 button on P/KO, and resolve custom Punt (P) & Kickoff (K) flights
    hookGmlScript('gml_Script_s_update_ball_fieldgoal', 'kgml_Script_s_update_ball_fieldgoal', function (origBallFg) {
      return function (_inst, _other) {
        if (bridgeState.enginePaused) return;
        var ctrlBuf = yyInst(_inst, _other, OBJ_CONTROLLER);
        if (bridgeState.customPuntActive || bridgeState.customKickoffActive) {
          try {
            instance_destroy(_inst, YYASSET_REF(0x00000010)); // Destroy GoFor2 / GoFor1 toggle button during Punts & Kickoffs
          } catch (e) {}
        }
        if (ctrlBuf && Date.now() < bridgeState.simBufferUntil && Number(_inst.gmlstate) === 0) {
          _inst.x = ctrlBuf.gmlx_scrim;
          _inst.y = ctrlBuf.gmly_scrim;
          _inst.gmlkickpow = 20;
          return;
        }
        if (bridgeState.customPuntActive && Number(_inst.gmlstate) === 2 && _inst.gmlholder && _inst.gmlholder !== -4) {
          try {
            var pHolder = yyInst(_inst, _other, _inst.gmlholder);
            if (pHolder) {
              _inst.x = pHolder.x;
              _inst.y = pHolder.y;
            }
          } catch (e) {}
        }
        var res = origBallFg.apply(this, arguments);
        if (
          (bridgeState.customPuntActive || bridgeState.customKickoffActive) &&
          Number(_inst.gmlstate) === 3 &&
          Date.now() - bridgeState.customKickCompletedAt > 800
        ) {
          var landed = Number(_inst.gmlbouncecount) >= 1 || Number(_inst.gmlheight) <= 1.2 && Math.abs(Number(_inst.gmlzvel) || 0) < 0.2;
          var outBounds = _inst.x <= 120 || _inst.x >= 2480 || _inst.y <= 132 || _inst.y >= 468;
          if (landed || outBounds) {
            bridgeState.customKickCompletedAt = Date.now();
            var isPunt = bridgeState.customPuntActive;
            bridgeState.customPuntActive = false;
            bridgeState.customKickoffActive = false;
            var ctrl = yyInst(_inst, _other, OBJ_CONTROLLER);
            if (ctrl) {
              var distPx = (_inst.x - bridgeState.customKickStartX) * bridgeState.customKickDriveDir;
              var yds = Math.max(isPunt ? 28 : 38, Math.min(isPunt ? 68 : 74, Math.round(Math.abs(distPx) / 20)));
              var spot = Math.round((_inst.x - 1300) / 20) * bridgeState.customKickDriveDir;
              var oppScrim = -spot;
              if (oppScrim <= -50) {
                oppScrim = isPunt ? -30 : -25;
              } else if (!isPunt) {
                var retGain = 14 + Math.floor(Math.random() * 14);
                oppScrim = Math.min(40, oppScrim + retGain);
              }
              oppScrim = Math.max(-46, Math.min(45, Math.round(oppScrim)));
              if (isPunt) {
                var cfgPunt = readBridgeConfig();
                if (!isUserCurrentlySitting(cfgPunt) && cfgPunt && (cfgPunt.careerMode === 'COACH' || cfgPunt.position === 'P')) {
                  bridgeState.livePunts += 1;
                  bridgeState.livePuntYds += yds;
                  if (oppScrim <= -30) bridgeState.livePuntIn20 += 1;
                }
                postToParent({
                  type: 'RB_PHASE_SUMMARY',
                  summary: 'PUNT ' + yds + ' YDS · BALL AT ' + formatScrimSpot(oppScrim),
                  ts: Date.now(),
                });
              } else {
                postToParent({
                  type: 'RB_PHASE_SUMMARY',
                  summary: 'KICKOFF ' + yds + ' YDS · BALL AT ' + formatScrimSpot(oppScrim),
                  ts: Date.now(),
                });
              }
              ctrl.gmlkicking = 0;
              _inst.gmlstate = 20;
              purgeSpecialTeamsState(ctrl, false, true);
              if (typeof gml_Script_s_change_possession === 'function') {
                gml_Script_s_change_possession(ctrl, ctrl);
              }
              ctrl.gmldown = 1;
              ctrl.gmlyards = 10;
              ctrl.gmlscrimmage = oppScrim;
              ctrl.gmlx_scrim = 1300 + oppScrim * 20 * (Number(ctrl.gmldrivedir) || 1);
              ctrl.gmlx_yards = ctrl.gmlx_scrim + 10 * 20 * (Number(ctrl.gmldrivedir) || 1);
              ctrl.gmlstate = 1;
              ctrl.gmlcomm_stage = 2;
              ctrl.gmllast_play = isPunt ? 5 : 1;
            }
          }
        }
        return res;
      };
    });

    hookGmlScript('gml_Script_s_update_ball', 'kgml_Script_s_update_ball', function (origUpdateBall) {
      return function (_inst, _other) {
        if (bridgeState.enginePaused) return;
        var cfg = readBridgeConfig();
        var ctrl = yyInst(_inst, _other, OBJ_CONTROLLER);
        var now = Date.now();
        var bs = Number(_inst.gmlstate);

        // Passing practice (gmlgamepractice === 3): intercept/fail if thrown directly into any patrolling red defender
        if (cfg && cfg.practiceMode && bs === 3 && !yyGetBool(_inst.gmlis_dead) && Number(_inst.gmlheight) < 24) {
          var mastUB = yyInst(_inst, _other, OBJ_MASTER);
          if (mastUB && Number(mastUB.gmlgamepractice) === 3) {
            var dfPract = collectPlayers(OBJ_PLAYER_DF);
            for (var dpi = 0; dpi < dfPract.length; dpi++) {
              if (Math.hypot(dfPract[dpi].x - _inst.x, dfPract[dpi].y - _inst.y) < 16) {
                _inst.gmlstate = 17;
                if (typeof gml_Script_s_sound_bounce === 'function') gml_Script_s_sound_bounce(_inst, _other);
                if (typeof gml_Script_s_action_result === 'function') gml_Script_s_action_result(_inst, _other, 11);
                return;
              }
            }
          }
        }

        // Enforce post-modal / post-unpause 450ms safety guard so no pre-aim arrow or instant throw fires on click
        if (now < bridgeState.snapSafetyUntil && (bs === 0 || bs === 1 || bs === 2 || bs === 18)) {
          _inst.gmldragdist = 0;
          _inst.gmlxtouch = 0;
          _inst.gmlytouch = 0;
          if (bs === 0 || bs === 1 || bs === 18) {
            _inst.gmlstate = 0;
            if (ctrl) {
              _inst.x = ctrl.gmlx_scrim;
              _inst.y = ctrl.gmly_scrim;
            }
          } else if (_inst.gmlholder && _inst.gmlholder !== -4 && typeof gml_Script_s_update_ball_offset === 'function') {
            gml_Script_s_update_ball_offset(_inst, _other);
          }
          return;
        }

        // Enforce 5.0-second Sim-to-Snap Transition Buffer before snap triggers become active
        if (ctrl && now < bridgeState.simBufferUntil && (bs === 0 || bs === 1 || bs === 18)) {
          _inst.gmlstate = 0;
          _inst.x = ctrl.gmlx_scrim;
          _inst.y = ctrl.gmly_scrim;
          _inst.gmldragdist = 0;
          return;
        }

        // When AI is playing QB (User on Defense, non-QB Offense, Sideline Watch, or CPU_VS_CPU), guard pre-snap & pocket aiming
        if (cfg && ctrl && Number(ctrl.gmlstate) === 2 && !yyGetBool(ctrl.gmlkicking) && (!cfg.practiceMode || (cfg.practiceMode === 4 && cfg.controlMode === 'CPU_VS_CPU'))) {
          var pos = cfg.position || 'QB';
          var humanOffense = Number(ctrl.gmlpossession) === Number(ctrl.gmlhuman_team);
          var needAiQb = cfg.controlMode === 'CPU_VS_CPU' || bridgeState.sidelineWatch || !humanOffense || (pos !== 'QB' && !cfg.playBothSides);
          if (needAiQb && (bs === 0 || bs === 1 || bs === 2 || bs === 18)) {
            if (bs === 0 || bs === 1 || bs === 18) {
              _inst.gmlstate = 0;
              _inst.x = ctrl.gmlx_scrim;
              _inst.y = ctrl.gmly_scrim;
            } else if (_inst.gmlholder && _inst.gmlholder !== -4 && typeof gml_Script_s_update_ball_offset === 'function') {
              gml_Script_s_update_ball_offset(_inst, _other);
            }
            return;
          }
        }

        return origUpdateBall.apply(this, arguments);
      };
    });

    // 3d. Hook s_set_up_fieldgoal: never skip live kicking when user plays K + sync exact NFL/NCAA FG distance
    hookGmlScript('gml_Script_s_set_up_fieldgoal', 'kgml_Script_s_set_up_fieldgoal', function (origSetUpFg) {
      return function (_inst, _other, argument0) {
        var cfg = readBridgeConfig();
        if (cfg && cfg.position === 'K') {
          try {
            var m = yyInst(_inst, _other, OBJ_MASTER);
            if (m) m.gmlqb_mode = 0;
          } catch (e) {}
        }
        var resFg = origSetUpFg.apply(this, arguments);
        if (!bridgeState.customPuntActive && !bridgeState.customKickoffActive) {
          try {
            if (typeof GetWithArray === 'function') {
              var ctrlArrFg = GetWithArray(OBJ_CONTROLLER);
              for (var kFg in ctrlArrFg) {
                if (Object.prototype.hasOwnProperty.call(ctrlArrFg, kFg) && ctrlArrFg[kFg]) {
                  var cFg = ctrlArrFg[kFg];
                  cFg.gmlkick_dist = computeFgDistanceYards(cFg.gmlscrimmage);
                }
              }
            }
          } catch (eDist) {}
        }
        return resFg;
      };
    });

    // 3e. Hook s_set_skills_and_skin_new + s_shader_set_uniforms: enforce accurate skin tones (user skinColor + varied teammates/opponents) & team kits
    hookGmlScript('gml_Script_s_set_skills_and_skin_new', 'kgml_Script_s_set_skills_and_skin_new', function (origSetSkin) {
      return function (_inst, _other) {
        var res = origSetSkin.apply(this, arguments);
        try {
          var cfgSk = readBridgeConfig();
          var userLast = cfgSk && cfgSk.playerLastName ? String(cfgSk.playerLastName).toLowerCase() : '';
          var pLast = '';
          var pPos = Number(_inst.gmlposition) || 0;
          if (_inst.gmlpmap && typeof ds_map_find_value === 'function') {
            pLast = String(ds_map_find_value(_inst.gmlpmap, 'lname') || '').toLowerCase();
          }
          var isCreatedUser =
            Boolean(cfgSk && cfgSk.playerSkinTone) &&
            ((userLast && pLast === userLast && pPos === Number(cfgSk.gmPos)) ||
              (_inst.id && _inst.id === bridgeState.activePlayerId));
          var rgb = isCreatedUser
            ? hexToNormalizedRgb(cfgSk.playerSkinTone, '#f5d0b5')
            : pickVariedSkinRgb((Number(_inst.gmlinum) || 0) + (Number(_inst.id) || 0) + pPos);
          _inst.__rbSkinRgb = rgb;
          _inst.gmlcol_skin_r = rgb.r;
          _inst.gmlcol_skin_g = rgb.g;
          _inst.gmlcol_skin_b = rgb.b;
        } catch (eSk) {}
        return res;
      };
    });

    hookGmlScript('gml_Script_s_shader_set_uniforms', 'kgml_Script_s_shader_set_uniforms', function (origShaderSet) {
      return function (_inst, _other) {
        try {
          var cfgU = readBridgeConfig();
          if (cfgU && cfgU.homeKit && cfgU.awayKit && _inst && typeof _inst.gmloffense !== 'undefined') {
            var ctrlU = yyInst(_inst, _other, OBJ_CONTROLLER);
            var isKickU = typeof gml_Script_s_is_kickoff === 'function' && ctrlU && yyGetBool(gml_Script_s_is_kickoff(ctrlU, ctrlU, 0));
            var possU = ctrlU ? (Number(ctrlU.gmlpossession) === 1 ? 1 : 0) : 1;
            var ofIsHomeU = isKickU ? (possU === 0) : (possU === 1);
            var useHome = yyGetBool(_inst.gmloffense) ? ofIsHomeU : !ofIsHomeU;
            var uKit = useHome ? cfgU.homeKit : cfgU.awayKit;
            if (uKit) {
              _inst.gmlhelmet = hexToShaderVec(uKit.helmet, 256);
              _inst.gmllogo = hexToShaderVec(uKit.logo, 256);
              _inst.gmlshirt = hexToShaderVec(uKit.shirt, 256);
              _inst.gmlsleeve = hexToShaderVec(uKit.sleeve, 256);
              _inst.gmlpants = hexToShaderVec(uKit.pants, 256);
              _inst.gmlpants_b = hexToShaderVec(uKit.pants, 300);
              _inst.gmlstripe = hexToShaderVec(uKit.stripe, 256);
              _inst.gmlsocks1 = hexToShaderVec(uKit.socks1, 256);
              _inst.gmlsocks2 = hexToShaderVec(uKit.socks2, 256);
            }

            // Guarantee accurate skin tone uniform (0..1 RGB) so selected light/tan skin tones NEVER turn black
            var uLast = cfgU.playerLastName ? String(cfgU.playerLastName).toLowerCase() : '';
            var pLastU = '';
            if (_inst.gmlpmap && typeof ds_map_find_value === 'function') {
              pLastU = String(ds_map_find_value(_inst.gmlpmap, 'lname') || '').toLowerCase();
            }
            var isUserSpr =
              Boolean(cfgU.playerSkinTone) &&
              (_inst.id === bridgeState.activePlayerId ||
                (uLast && pLastU === uLast && Number(_inst.gmlposition) === Number(cfgU.gmPos)));
            if (isUserSpr) {
              var uRgb = hexToNormalizedRgb(cfgU.playerSkinTone, '#f5d0b5');
              _inst.gmlcol_skin_r = uRgb.r;
              _inst.gmlcol_skin_g = uRgb.g;
              _inst.gmlcol_skin_b = uRgb.b;
            } else if (_inst.__rbSkinRgb) {
              _inst.gmlcol_skin_r = _inst.__rbSkinRgb.r;
              _inst.gmlcol_skin_g = _inst.__rbSkinRgb.g;
              _inst.gmlcol_skin_b = _inst.__rbSkinRgb.b;
            } else if (
              (Number(_inst.gmlcol_skin_r) || 0) === 0 &&
              (Number(_inst.gmlcol_skin_g) || 0) === 0 &&
              (Number(_inst.gmlcol_skin_b) || 0) === 0
            ) {
              var fbRgb = pickVariedSkinRgb((Number(_inst.gmlinum) || 0) + (Number(_inst.id) || 0));
              _inst.gmlcol_skin_r = fbRgb.r;
              _inst.gmlcol_skin_g = fbRgb.g;
              _inst.gmlcol_skin_b = fbRgb.b;
            }
          }
        } catch (eu) {}
        return origShaderSet.apply(this, arguments);
      };
    });

    // 3g. Explicit Stat Hooks: track passAtt/targets on throw, receptions/passComp on catch, INTs, yards & TDs accurately
    hookGmlScript('gml_Script_s_throw_ball', 'kgml_Script_s_throw_ball', function (origThrowBall) {
      return function (_inst, _other) {
        var ctrlT = yyInst(_inst, _other, OBJ_CONTROLLER);
        var cfgT = readBridgeConfig();
        var isHumanPossT = ctrlT && Number(ctrlT.gmlpossession) === Number(ctrlT.gmlhuman_team);
        var isLiveRegDown = ctrlT && Number(ctrlT.gmldown) < 5 && !yyGetBool(ctrlT.gmlkicking);
        var res = origThrowBall.apply(this, arguments);
        try {
          if (ctrlT && cfgT && isLiveRegDown && !yyGetBool(ctrlT.gmlrunning_play)) {
            bridgeState.playBallWasThrown = true;
            // Find receiver closest to predicted trajectory / target to credit target stat
            var angRad = ((Number(_inst.gmldirec) || 0) * Math.PI) / 180;
            var estVelT = Number(_inst.gmlvelocity) || 5;
            var approxDist = Math.min(420, Math.max(40, estVelT * 38));
            var estX = _inst.x + Math.cos(angRad) * approxDist;
            var estY = _inst.y - Math.sin(angRad) * approxDist;
            var ofT = collectPlayers(OBJ_PLAYER_OF);
            var bestTarget = null;
            var bestTargetD = 9999;
            for (var ti = 0; ti < ofT.length; ti++) {
              var candT = ofT[ti];
              var cp = Number(candT.gmlposition);
              if (cp !== 2 && cp !== 3 && cp !== 4) continue;
              var dTo = Math.hypot(candT.x - estX, candT.y - estY);
              if (dTo < bestTargetD) {
                bestTargetD = dTo;
                bestTarget = candT;
              }
            }
            bridgeState.playTargetReceiverId = bestTarget ? bestTarget.id : -4;
            var isNonQbOffT = Boolean(
              cfgT && !cfgT.playBothSides && isOffensivePosition(cfgT.position) && cfgT.position !== 'QB'
            );
            if (isHumanPossT && !isUserCurrentlySitting(cfgT)) {
              bridgeState.matchTelemetry.passAtt += 1;
              if (bestTarget) {
                if (isNonQbOffT) {
                  if (bestTarget.id === bridgeState.activePlayerId) {
                    bridgeState.matchTelemetry.targets += 1;
                  }
                } else if (
                  bestTarget.id === bridgeState.activePlayerId ||
                  cfgT.playBothSides ||
                  cfgT.position === 'QB'
                ) {
                  bridgeState.matchTelemetry.targets += 1;
                }
              }
            }
          }
        } catch (et) {}
        return res;
      };
    });

    hookGmlScript('gml_Script_s_receive_ball', 'kgml_Script_s_receive_ball', function (origReceiveBall) {
      return function (_inst, _other) {
        var res = origReceiveBall.apply(this, arguments);
        try {
          var ctrlR = yyInst(_inst, _other, OBJ_CONTROLLER);
          var cfgR = readBridgeConfig();
          var isHumanPossR = ctrlR && Number(ctrlR.gmlpossession) === Number(ctrlR.gmlhuman_team);
          var posR = Number(_inst.gmlposition);
          var isRegPlay = ctrlR && Number(ctrlR.gmldown) < 5 && !yyGetBool(ctrlR.gmlkicking);
          var isKoR = typeof gml_Script_s_is_kickoff === 'function' && yyGetBool(gml_Script_s_is_kickoff(_inst, _other, true));
          if (ctrlR && cfgR && isRegPlay && !isKoR && yyGetBool(_inst.gmloffense) && !yyGetBool(ctrlR.gmlrunning_play) && (posR === 2 || posR === 3 || posR === 4)) {
            if (isHumanPossR && bridgeState.playBallWasThrown) {
              bridgeState.playBallWasThrown = false;
              if (!isUserCurrentlySitting(cfgR)) {
                bridgeState.matchTelemetry.passComp += 1;
                // Sync GML pmap stat_complete strictly on the actual catching receiver
                if (_inst.gmlpmap && typeof ds_map_find_value === 'function' && typeof ds_map_set === 'function') {
                  var prevComp = Number(ds_map_find_value(_inst.gmlpmap, 'stat_complete') || 0) || 0;
                  ds_map_set(_inst.gmlpmap, 'stat_complete', prevComp + 1);
                }
                var userIsReceiver = Boolean(
                  cfgR && (cfgR.position === 'WR' || cfgR.position === 'TE' || cfgR.position === 'RB')
                );
                var isMyCatch = userIsReceiver && (_inst.id === bridgeState.activePlayerId || _inst.id === bridgeState.userLockedPlayerId);
                if (isMyCatch) {
                  bridgeState.matchTelemetry.receptions += 1;
                  bridgeState.matchTelemetry.targets = Math.max(
                    bridgeState.matchTelemetry.targets,
                    bridgeState.matchTelemetry.receptions
                  );
                  if (bridgeState.lastPlayCalledWasRedPrimary && _inst.id === bridgeState.__rbPrimaryWrId) {
                    bridgeState.matchTelemetry.redRouteCompletions += 1;
                  }
                }
              }
            }
          }
        } catch (er) {}
        return res;
      };
    });

    // 3h. Contested-Catch, Tipped-Pass Pops & Realistic Tip-Drill Interceptions
    hookGmlScript('gml_Script_s_check_tipped', 'kgml_Script_s_check_tipped', function (origCheckTipped) {
      return function (_inst, _other) {
        var ballT = global.gmlmaster_ball;
        var bInstT = ballT && typeof instance_exists === 'function' && yyGetBool(instance_exists(ballT))
          ? yyInst(_inst, _other, ballT)
          : null;
        var wasLiveThrow = Boolean(
          bInstT &&
            Number(bInstT.gmlstate) === 3 &&
            Number(bInstT.gmlbouncecount) === 0 &&
            !yyGetBool(bInstT.gmlis_dead) &&
            !bInstT.__rbTippedAt
        );
        var tipRes = origCheckTipped.apply(this, arguments);
        try {
          // ~28% of native low-catch tips pop into the air alive so nearby defenders/receivers can play the tip drill!
          if (tipRes && wasLiveThrow && bInstT && Math.random() < 0.28) {
            bInstT.gmlis_dead = false;
            bInstT.gmlstate = 3;
            bInstT.gmlbouncecount = 0;
            bInstT.gmlzvel = 2.5 + Math.random() * 0.9;
            bInstT.gmlvelocity = Math.max(0.8, Math.min(2.2, (Number(bInstT.gmlvelocity) || 2) * 0.34));
            bInstT.gmldirec = ((Number(bInstT.gmldirec) || 0) + (Math.random() * 90 - 45) + 360) % 360;
            bInstT.__rbTippedAt = Date.now();
            bInstT.__rbTippedById = _inst ? _inst.id : -4;
            bInstT.gmldropped_time = 0;
            if (typeof gml_Script_s_fieldtxt === 'function') {
              gml_Script_s_fieldtxt(_inst, _other, 'TIPPED!');
            }
          }
        } catch (eTip) {}
        return tipRes;
      };
    });

    hookGmlScript('gml_Script_s_check_ball_collision', 'kgml_Script_s_check_ball_collision', function (origCheckBallCol) {
      return function (_inst, _other) {
        try {
          var cfgC = readBridgeConfig();
          var ctrlC = yyInst(_inst, _other, OBJ_CONTROLLER);
          var ballC = global.gmlmaster_ball;
          var bInstC = ballC && typeof instance_exists === 'function' && yyGetBool(instance_exists(ballC))
            ? yyInst(_inst, _other, ballC)
            : null;
          if (
            cfgC &&
            !cfgC.practiceMode &&
            ctrlC &&
            bInstC &&
            Number(bInstC.gmlstate) === 3 &&
            Number(bInstC.gmlbouncecount) === 0 &&
            !yyGetBool(bInstC.gmlis_dead) &&
            typeof gml_Script_s_is_kickoff === 'function' &&
            !yyGetBool(gml_Script_s_is_kickoff(_inst, _other, true))
          ) {
            var nowTip = Date.now();
            // 1) Resolve LIVE tipped/deflected pass (gives defenders a realistic tip-drill interception chance!)
            if (bInstC.__rbTippedAt && nowTip - bInstC.__rbTippedAt <= 2200) {
              var tipAge = nowTip - bInstC.__rbTippedAt;
              var isDefTip = !yyGetBool(_inst.gmloffense);
              var sameTipper = _inst.id === bInstC.__rbTippedById;
              if (tipAge >= (sameTipper ? 240 : 120) && Number(_inst.gmlballdist) <= (isDefTip ? 24 : 20) && Number(bInstC.gmlheight) <= 36) {
                var tipDiff = cfgC && typeof cfgC.difficulty === 'number' ? cfgC.difficulty : 0;
                var effTipDiff = tipDiff === 0 ? 2 : tipDiff;
                var actorSkillT = 6;
                try {
                  if (_inst.gmlpmap && typeof ds_map_find_value === 'function') {
                    actorSkillT = Number(ds_map_find_value(_inst.gmlpmap, 'skill') || 6) || 6;
                  }
                } catch (ets) {}
                if (isDefTip) {
                  var tipPickOdds = Math.max(0.28, Math.min(0.56, 0.30 + actorSkillT * 0.02 + (effTipDiff - 2) * 0.04));
                  if (Math.random() < tipPickOdds && typeof gml_Script_s_receive_ball === 'function') {
                    bInstC.__rbTippedAt = 0;
                    gml_Script_s_receive_ball(_inst, _other);
                    if (typeof gml_Script_s_fieldtxt === 'function') {
                      gml_Script_s_fieldtxt(_inst, _other, 'TIPPED PICK!');
                    }
                    return true;
                  }
                } else if (Number(_inst.gmlposition) >= 2 && Number(_inst.gmlposition) <= 4) {
                  var tipSaveOdds = Math.max(0.18, Math.min(0.38, 0.18 + actorSkillT * 0.02));
                  if (Math.random() < tipSaveOdds && typeof gml_Script_s_receive_ball === 'function') {
                    bInstC.__rbTippedAt = 0;
                    gml_Script_s_receive_ball(_inst, _other);
                    if (typeof gml_Script_s_fieldtxt === 'function') {
                      gml_Script_s_fieldtxt(_inst, _other, 'TIPPED CATCH!');
                    }
                    return true;
                  }
                }
                // Otherwise let it deflect incomplete to the turf
                bInstC.__rbTippedAt = 0;
                bInstC.gmlbouncecount = 1;
                bInstC.gmlstate = 7;
                bInstC.gmlzvel = 1.2;
                bInstC.gmlvelocity = Math.max(0.9, (Number(bInstC.gmlvelocity) || 1.5) * 0.35);
                if (typeof gml_Script_s_sound_bounce === 'function') {
                  gml_Script_s_sound_bounce(_inst, _other);
                }
                return false;
              }
              return false;
            }

            // 2) Contested-catch resolution when defender contests a receiver right at the catch point
            if (!yyGetBool(_inst.gmloffense) && Number(_inst.gmlballdist) <= 22) {
              var ofC = collectPlayers(OBJ_PLAYER_OF);
              var nearWr = null;
              var nearWrBallDist = 999;
              for (var wiC = 0; wiC < ofC.length; wiC++) {
                var candWr = ofC[wiC];
                var cpW = Number(candWr.gmlposition);
                if (cpW !== 2 && cpW !== 3 && cpW !== 4) continue;
                var wd = Math.hypot(candWr.x - bInstC.x, candWr.y - bInstC.y);
                if (wd < nearWrBallDist) {
                  nearWrBallDist = wd;
                  nearWr = candWr;
                }
              }
              // Resolve contested catch realistically using BOTH WR & DB skill, leverage, and difficulty
              if (nearWr && nearWrBallDist <= 28 && Number(bInstC.gmlheight) <= 32) {
                var dirC = Number(ctrlC.gmldrivedir) || 1;
                var defInFrontOfWr = (_inst.x - nearWr.x) * dirC >= -3;
                var wrSkillC = 6;
                var defSkillC = 6;
                try {
                  if (nearWr.gmlpmap && typeof ds_map_find_value === 'function') {
                    wrSkillC = Number(ds_map_find_value(nearWr.gmlpmap, 'skill') || 6) || 6;
                  }
                  if (_inst.gmlpmap && typeof ds_map_find_value === 'function') {
                    defSkillC = Number(ds_map_find_value(_inst.gmlpmap, 'skill') || 6) || 6;
                  }
                } catch (ewc) {}
                var diffC = cfgC && typeof cfgC.difficulty === 'number' ? cfgC.difficulty : 0;
                var effDiffC = diffC === 0 ? 2 : diffC;
                var chemBoostC = Number(cfgC.duoChemistryBoost) || 0;
                var skillEdgeC = (wrSkillC - defSkillC) * 0.03;
                var userOffContestPen = Number(ctrlC.gmlpossession) === Number(ctrlC.gmlhuman_team) && effDiffC >= 3 ? (effDiffC - 2) * 0.05 : (effDiffC - 2) * 0.03;
                var catchOdds = Math.max(
                  0.18,
                  Math.min(0.58, 0.35 + skillEdgeC + chemBoostC - (defInFrontOfWr ? 0.09 : 0.01) - userOffContestPen)
                );
                var deflectOdds = defInFrontOfWr ? 0.39 : 0.36;
                var rollC = Math.random();
                if (rollC < catchOdds && nearWrBallDist <= 24 && typeof gml_Script_s_receive_ball === 'function') {
                  gml_Script_s_receive_ball(nearWr, _other);
                  if (typeof gml_Script_s_fieldtxt === 'function') {
                    gml_Script_s_fieldtxt(nearWr, _other, 'CONTESTED CATCH!');
                  }
                  return true;
                } else if (rollC < catchOdds + deflectOdds) {
                  // ~30% of deflections pop UP alive as a tip-drill chance (can be picked off!); rest knock down incomplete
                  if (Math.random() < 0.30) {
                    bInstC.gmlstate = 3;
                    bInstC.gmlbouncecount = 0;
                    bInstC.gmlzvel = 2.6 + Math.random() * 0.85;
                    bInstC.gmlvelocity = Math.max(0.85, Math.min(2.2, (Number(bInstC.gmlvelocity) || 2) * 0.32));
                    bInstC.gmldirec = ((Number(bInstC.gmldirec) || 0) + (Math.random() * 110 - 55) + 360) % 360;
                    bInstC.__rbTippedAt = nowTip;
                    bInstC.__rbTippedById = _inst.id;
                    if (typeof gml_Script_s_fieldtxt === 'function') {
                      gml_Script_s_fieldtxt(_inst, _other, 'TIPPED!');
                    }
                  } else {
                    bInstC.gmlbouncecount = 1;
                    bInstC.gmlstate = 7;
                    bInstC.gmlzvel = 1.6;
                    bInstC.gmlvelocity = Math.max(1.2, (Number(bInstC.gmlvelocity) || 2) * 0.35);
                    if (typeof gml_Script_s_fieldtxt === 'function') {
                      gml_Script_s_fieldtxt(_inst, _other, 'DEFLECTED!');
                    }
                  }
                  if (typeof gml_Script_s_sound_bounce === 'function') {
                    gml_Script_s_sound_bounce(_inst, _other);
                  }
                  return false;
                }
                // Otherwise fall through to native interception check so defender can win contested balls!
              }
            }
          }
        } catch (ebc) {}
        return origCheckBallCol.apply(this, arguments);
      };
    });

    hookGmlScript('gml_Script_s_update_yard_gain', 'kgml_Script_s_update_yard_gain', function (origYardGain) {
      return function (_inst, _other) {
        var res = origYardGain.apply(this, arguments);
        try {
          var ctrlY = yyInst(_inst, _other, OBJ_CONTROLLER);
          var ballY = global.gmlmaster_ball;
          var bInstY = ballY && typeof instance_exists === 'function' && yyGetBool(instance_exists(ballY))
            ? yyInst(_inst, _other, ballY)
            : null;
          if (ctrlY && bInstY && bInstY.gmlholder && bInstY.gmlholder !== -4) {
            var hInst = yyInst(_inst, _other, bInstY.gmlholder);
            var ddY = Number(ctrlY.gmldrivedir) || 1;
            var bxY = Math.max(300, Math.min(2300, Number(bInstY.gmlxdead) || Number(bInstY.x) || 1300));
            var gainY = ddY === -1
              ? (Number(ctrlY.gmlx_scrim) - bxY) / 20
              : (bxY - Number(ctrlY.gmlx_scrim)) / 20;
            gainY = Math.round(gainY);
            bridgeState.playLastYardGain = gainY;
            var isHumanY = Number(ctrlY.gmlpossession) === Number(ctrlY.gmlhuman_team);
            var isRunY = yyGetBool(ctrlY.gmlrunning_play);
            var isTdState = Number(bInstY.gmlstate) === 6;
            var cfgY = readBridgeConfig();
            var userPos = cfgY ? cfgY.position : 'QB';
            var userIsRec = userPos === 'WR' || userPos === 'TE' || userPos === 'RB';
            var userIsQb = userPos === 'QB';
            var userIsRb = userPos === 'RB';
            var isTeamCoachCtrl = Boolean(cfgY && (cfgY.careerMode === 'COACH' || cfgY.playBothSides || cfgY.controlMode === 'TEAM_USER'));
            var isUserCarrier = Boolean(
              hInst && (hInst.id === bridgeState.activePlayerId || hInst.id === bridgeState.userLockedPlayerId)
            );

            if (isHumanY && !isUserCurrentlySitting(cfgY) && Number(ctrlY.gmldown) < 5 && hInst && yyGetBool(hInst.gmloffense)) {
              if ((isUserCarrier || isTeamCoachCtrl) && gainY > bridgeState.matchTelemetry.longestPlay) {
                bridgeState.matchTelemetry.longestPlay = gainY;
              }
              if (isRunY) {
                if (isTeamCoachCtrl || (userIsRb && isUserCarrier) || (userIsQb && Number(hInst.gmlposition) === 1)) {
                  bridgeState.matchTelemetry.rushAtt += 1;
                  bridgeState.matchTelemetry.rushYds += gainY;
                  if (isTdState) bridgeState.matchTelemetry.rushTd += 1;
                }
              } else if (Number(hInst.gmlposition) !== 1) {
                if (isTeamCoachCtrl || userIsQb) {
                  bridgeState.matchTelemetry.passYds += gainY;
                  if (isTdState) bridgeState.matchTelemetry.passTd += 1;
                }
                if ((isTeamCoachCtrl || userIsRec) && (isUserCarrier || isTeamCoachCtrl)) {
                  bridgeState.matchTelemetry.recYds += gainY;
                  if (isTdState) bridgeState.matchTelemetry.recTd += 1;
                }
              }
            }
            if (Math.abs(gainY) >= 20 && !isTdState) {
              saveInstantReplayClip('BIG PLAY · ' + (gainY >= 0 ? '+' : '') + gainY + ' YDS', false);
            }
            if (isHumanY && gainY >= 24 && !isRunY) {
              emitBadgeTrigger(cfg, 'DEEP_THREAT', 'DEEP THREAT', '+' + gainY + ' YD EXPLOSIVE GAIN');
            }
            if (isHumanY && Number(ctrlY.gmlscrimmage) >= 30 && !isRunY && isTdState) {
              emitBadgeTrigger(cfg, 'REDZONE_THREAT', 'REDZONE THREAT', 'CLUTCH ENDZONE GRAB');
            }
          }
        } catch (ey) {}
        return res;
      };
    });

    // 3e. Hook s_action_result: prompt user for 1 PT (PAT Kick) vs 2 PT Conversion BEFORE running play + capture TD/TO/Sack replays!
    hookGmlScript('gml_Script_s_action_result', 'kgml_Script_s_action_result', function (origActionResult) {
      return function (_inst, _other, argument0) {
        var cfg = readBridgeConfig();
        var ctrlPre = yyInst(_inst, _other, OBJ_CONTROLLER);
        var actNum = Number(argument0);
        var isTdAct = actNum === 1 || actNum === 2;
        var isIntAct = actNum === 3;
        var isFumbleAct = actNum === 4;
        var downBefore = ctrlPre ? Number(ctrlPre.gmldown) || 1 : 1;
        var isTwoPtPlay = downBefore >= 6 && downBefore < 99;
        var kickingBefore = ctrlPre ? Number(ctrlPre.gmlkicking) || 0 : 0;
        var humanIdx = ctrlPre ? (Number(ctrlPre.gmlhuman_team) || 0) : 0;
        var isHumanPre = ctrlPre ? Number(ctrlPre.gmlpossession) === humanIdx : true;
        var scoreBefore = (ctrlPre && ctrlPre.gmlteam_score) ? Number(ctrlPre.gmlteam_score[humanIdx]) || 0 : 0;

        bridgeState.customPuntActive = false;
        bridgeState.customKickoffActive = false;

        if (isIntAct && !isUserCurrentlySitting(cfg)) {
          if (isHumanPre) {
            bridgeState.matchTelemetry.ints += 1;
            if (bridgeState.lastPlayCalledWasRedPrimary) {
              bridgeState.matchTelemetry.redRouteInts += 1;
            }
          } else {
            bridgeState.matchTelemetry.defInts += 1;
          }
        }

        // Physics-Verified Late Hit OOB / Roughing Tackle Check
        try {
          var bObjAct = global.gmlmaster_ball;
          var bInstAct = bObjAct && typeof instance_exists === 'function' && yyGetBool(instance_exists(bObjAct))
            ? yyInst(_inst, _other, bObjAct)
            : null;
          if (
            ctrlPre &&
            !bridgeState.facemaskTriggered &&
            Number(ctrlPre.gmldown) >= 1 &&
            Number(ctrlPre.gmldown) <= 4 &&
            bInstAct &&
            bInstAct.gmlholder &&
            bInstAct.gmlholder !== -4
          ) {
            var hAct = yyInst(_inst, _other, bInstAct.gmlholder);
            if (hAct && (hAct.y <= 135 || hAct.y >= 465) && (actNum === 0 || Number(bInstAct.gmlstate) === 8)) {
              var dfAct = collectPlayers(OBJ_PLAYER_DF);
              for (var dfa = 0; dfa < dfAct.length; dfa++) {
                if (Number(dfAct[dfa].gmlanim) === 5 && Math.hypot(dfAct[dfa].x - hAct.x, dfAct[dfa].y - hAct.y) <= 15) {
                  bridgeState.facemaskTriggered = true;
                  triggerStrictPenalty(ctrlPre, {
                    penaltyName: 'UNNECESSARY ROUGHNESS',
                    foulSide: 'DEFENSE',
                    yards: 15,
                    automaticFirstDown: true,
                    description: 'LATE DIVING TACKLE OUT OF BOUNDS (+15 YDS)',
                    isPreSnap: false,
                  });
                  break;
                }
              }
            }
          }
        } catch (eFac) {}

        var res = origActionResult.apply(this, arguments);

        try {
          var mastAct = yyInst(_inst, _other, OBJ_MASTER);
          var isKickDrillAct = Boolean((cfg && Number(cfg.practiceMode) === 1) || (mastAct && Number(mastAct.gmlgamepractice) === 1));
          if (!isKickDrillAct && ctrlPre && (downBefore === 99 || kickingBefore > 0 || !yyGetBool(ctrlPre.gmlkicking))) {
            purgeSpecialTeamsState(ctrlPre, false, false);
          }
          if (bridgeState.twoMinDrill && !bridgeState.practiceCompletedPosted && ctrlPre) {
            var possNow2M = Number(ctrlPre.gmlpossession) === 1 ? 1 : 0;
            if (isTdAct && isHumanPre) {
              bridgeState.practiceCompletedPosted = true;
              bridgeState.enginePaused = true;
              resetBridgeInputs(0);
              postToParent({
                type: 'RB_PRACTICE_COMPLETE',
                sequence: 'TWO_MIN',
                xpEarned: 65,
                condGain: 0,
                clutchBonus: 1,
                ts: Date.now(),
              });
            } else if (bridgeState.twoMinSnapSeen && (isIntAct || isFumbleAct || possNow2M !== humanIdx)) {
              bridgeState.practiceCompletedPosted = true;
              bridgeState.enginePaused = true;
              resetBridgeInputs(0);
              postToParent({
                type: 'RB_PRACTICE_FAILED',
                sequence: 'TWO_MIN',
                reason: isIntAct ? 'INTERCEPTED IN 2-MINUTE DRILL!' : 'TURNOVER — DRIVE STOPPED!',
                ts: Date.now(),
              });
            }
          }
          if (isTwoPtPlay && ctrlPre) {
            bridgeState.inTwoPtAttempt = false;
            bridgeState.twoPtSnapSeen = false;
            bridgeState.awaitingConversionChoice = false;
            if (Number(ctrlPre.gmlcomm_stage) !== 17 && !yyGetBool(ctrlPre.gmlcollege_overtime)) {
              ctrlPre.gmldown = 1;
              ctrlPre.gmlyards = 10;
              ctrlPre.gmlscrimmage = -25;
              ctrlPre.gmlcomm_stage = 1;
              ctrlPre.gmlstate = 1;
              ctrlPre.gmlcomm_proceed = true;
            }
            if (actNum === 1) {
              bridgeState.crowdCheerUntil = Date.now() + 2600;
              postToParent({ type: 'RB_PHASE_SUMMARY', summary: '2-PT CONVERSION GOOD (+2)', ts: Date.now() });
            } else if (actNum === 2) {
              bridgeState.crowdCheerUntil = Date.now() + 2600;
              postToParent({ type: 'RB_PHASE_SUMMARY', summary: 'DEFENSIVE 2-PT RETURN (+2)', ts: Date.now() });
            } else if (actNum === 3 || actNum === 4) {
              postToParent({ type: 'RB_PHASE_SUMMARY', summary: '2-PT CONVERSION FAILED', ts: Date.now() });
            }
          } else if (isTdAct) {
            bridgeState.justScoredTdAt = Date.now();
            bridgeState.crowdCheerUntil = Date.now() + 3400;
            saveInstantReplayClip('TOUCHDOWN REPLAY', true);
          } else if (isIntAct) {
            bridgeState.crowdCheerUntil = Date.now() + 2600;
            saveInstantReplayClip('INTERCEPTION REPLAY', true);
          } else if (isFumbleAct) {
            bridgeState.crowdCheerUntil = Date.now() + 2600;
            saveInstantReplayClip('TURNOVER REPLAY', false);
          }
          if (
            isTdAct &&
            cfg &&
            !bridgeState.twoMinDrill &&
            ctrlPre &&
            !yyGetBool(ctrlPre.gmlcollege_overtime)
          ) {
            var downAfter = Number(ctrlPre.gmldown) || 1;
            var possAfter = Number(ctrlPre.gmlpossession) || 0;
            var scoreAfter = ctrlPre.gmlteam_score ? Number(ctrlPre.gmlteam_score[humanIdx]) || 0 : 0;
            var possScoreAfter = ctrlPre.gmlteam_score ? Number(ctrlPre.gmlteam_score[possAfter]) || 0 : 0;
            var oppConvScore = ctrlPre.gmlteam_score ? Number(ctrlPre.gmlteam_score[possAfter === 1 ? 0 : 1]) || 0 : 0;
            if (cfg.controlMode !== 'CPU_VS_CPU' && (possAfter !== humanIdx || bridgeState.sidelineWatch) && downBefore < 6 && downAfter === 6 && Number(ctrlPre.gmlcomm_stage) !== 17) {
              var patGoodCpu = Math.random() < 0.94;
              if (patGoodCpu) ctrlPre.gmlteam_score[possAfter] = possScoreAfter + 1;
              ctrlPre.gmldown = 1;
              ctrlPre.gmlcomm_stage = 1;
              ctrlPre.gmlstate = 1;
              ctrlPre.gmlcomm_proceed = true;
              postToParent({ type: 'RB_PHASE_SUMMARY', summary: patGoodCpu ? 'PAT KICK GOOD (+1)' : 'PAT KICK NO GOOD', ts: Date.now() });
            } else if (!bridgeState.sidelineWatch && (cfg.controlMode === 'CPU_VS_CPU' || isOffensivePosition(cfg.position) || cfg.position === 'K' || cfg.playBothSides || cfg.careerMode === 'COACH')) {
            var isCpuConvTrig = cfg.controlMode === 'CPU_VS_CPU' && downBefore < 6 && downAfter === 6 && Number(ctrlPre.gmlcomm_stage) !== 17;
            var isUserConvTrig = downBefore < 6 && downAfter === 6 && possAfter === humanIdx && scoreAfter - scoreBefore >= 6 && Number(ctrlPre.gmlcomm_stage) !== 17;
            if (isCpuConvTrig || isUserConvTrig) {
              if (typeof gml_Script_s_msg_clear === 'function') {
                gml_Script_s_msg_clear(ctrlPre, ctrlPre, -4);
              }
              bridgeState.awaitingConversionChoice = true;
              bridgeState.enginePaused = cfg.controlMode === 'CPU_VS_CPU';
              ctrlPre.gmlstate = 1;
              ctrlPre.gmlcomm_proceed = false;
              if (ctrlPre.alarm) ctrlPre.alarm[1] = 100;
              var awayS = ctrlPre.gmlteam_score ? Math.round(Number(ctrlPre.gmlteam_score[0]) || 0) : 0;
              var homeS = ctrlPre.gmlteam_score ? Math.round(Number(ctrlPre.gmlteam_score[1]) || 0) : 0;
              var diffConv = oppConvScore - possScoreAfter;
              var cpuPtsChoice = (Number(ctrlPre.gmlquarter) >= 4 && (diffConv === 2 || diffConv === 5 || diffConv === 10)) ? 2 : 1;
                postToParent({
                  type: 'RB_CONVERSION_PROMPT',
                  awayScore: awayS,
                  homeScore: homeS,
                  quarter: Number(ctrlPre.gmlquarter) || 1,
                  autoCpuPoints: cfg.controlMode === 'CPU_VS_CPU' ? cpuPtsChoice : undefined,
                  ts: Date.now(),
                });
              }
            }
          }
        } catch (e) {}

        return res;
      };
    });

    // 4. Hook s_update_commentary: strict side-of-ball automation + playBothSides support + realistic balanced drive simulation
    hookGmlScript('gml_Script_s_update_commentary', 'kgml_Script_s_update_commentary', function (origUpdateComm) {
      return function (_inst, _other) {
        var cfg = readBridgeConfig();
        if (cfg && !bridgeState.sidelineWatch) {
          var pos = cfg.position || 'QB';
          var commStage = Number(_inst.gmlcomm_stage);
          var isHumanPoss = Number(_inst.gmlpossession) === Number(_inst.gmlhuman_team);
          var isSimming = typeof gml_Script_s_simming_action === 'function' && yyGetBool(gml_Script_s_simming_action(_inst, _other));
          var downNum = Number(_inst.gmldown) || 1;
          var scrim = Number(_inst.gmlscrimmage) || 0;
          var lastPlay = Number(_inst.gmllast_play) || 0;

          if (commStage === 6 || commStage === 7) {
            if (typeof gml_Script_s_stop_brass_loop === 'function') gml_Script_s_stop_brass_loop(_inst, _other);
            _inst.gmlcomm_proceed = false;
            _inst.gmltap_msg = '';
            _inst.gmllast_stage = commStage;
            if (_inst.alarm) _inst.alarm[1] = yyGetBool(_inst.gmlskip_half) ? 1 : 100;
            var fgPoss = Number(_inst.gmlpossession) === 1 ? 1 : 0;
            if (commStage === 6) {
              var fgDist6 = computeFgDistanceYards(scrim);
              _inst.__rbFgScrim = scrim;
              _inst.__rbFgDist = fgDist6;
              var fgTxt6 = typeof gml_Script_s_str === 'function' ? gml_Script_s_str(_inst, _other, 'comm_stage_FieldGoal1') : '';
              var teamName6 = _inst.gmlteam_name ? _inst.gmlteam_name[fgPoss] : 'TEAM';
              if (fgTxt6) {
                fgTxt6 = String(fgTxt6).replace('$num', String(fgDist6)).replace('$teamname', String(teamName6 || 'TEAM'));
              } else {
                fgTxt6 = (teamName6 || 'TEAM') + ' attempts ' + fgDist6 + '-yd FG.';
              }
              _inst.gmlcomm_txt = fgTxt6;
              _inst.gmlcomm_stage = 7;
              try {
                if (isSimming && isHumanPoss && _inst.gmlteam_roster && _inst.gmlteam_roster[fgPoss] && typeof gml_Script_s_get_player_by_position_from_roster === 'function') {
                  var kMap6 = gml_Script_s_get_player_by_position_from_roster(_inst, _other, 10, 1, _inst.gmlteam_roster[fgPoss]);
                  if (kMap6 && kMap6 !== -4 && typeof gml_Script_s_sim_stat_increment === 'function') {
                    gml_Script_s_sim_stat_increment(_inst, _other, kMap6, 'stat_attempts', 1);
                  }
                }
              } catch (efg6) {}
              if (typeof gml_Script_s_sound_kick === 'function') gml_Script_s_sound_kick(_inst, _other);
              return;
            } else {
              if (typeof gml_Script_s_subtract_time === 'function') gml_Script_s_subtract_time(_inst, _other, 4, 5, 'COMM_STAGE_FIELDGOAL2');
              var fgScrim7 = typeof _inst.__rbFgScrim === 'number' ? _inst.__rbFgScrim : scrim;
              var fgDist7 = typeof _inst.__rbFgDist === 'number' ? _inst.__rbFgDist : computeFgDistanceYards(fgScrim7);
              _inst.__rbFgScrim = null;
              _inst.__rbFgDist = null;
              var kSkill7 = 6;
              var kMap7 = null;
              try {
                if (_inst.gmlteam_roster && _inst.gmlteam_roster[fgPoss] && typeof gml_Script_s_get_player_by_position_from_roster === 'function') {
                  kMap7 = gml_Script_s_get_player_by_position_from_roster(_inst, _other, 10, 1, _inst.gmlteam_roster[fgPoss]);
                  if (kMap7 && kMap7 !== -4) {
                    kSkill7 = Number(ds_map_find_value(kMap7, 'skill') || 6) || 6;
                  }
                }
              } catch (efg7) {}
              var fgWind7 = getFieldWindSpeed(_inst, _other);
              var fgPct7 = computeRealisticFgMakeProb(fgDist7, kSkill7, fgWind7);
              if (Math.random() < fgPct7) {
                _inst.gmlcomm_txt = fgDist7 + '-yd FG is GOOD!';
                if (typeof gml_Script_s_sound_audience_fg === 'function') gml_Script_s_sound_audience_fg(_inst, _other);
                try {
                  if (isSimming && isHumanPoss && kMap7 && kMap7 !== -4 && typeof gml_Script_s_sim_stat_increment === 'function') {
                    gml_Script_s_sim_stat_increment(_inst, _other, kMap7, 'stat_complete', 1);
                    gml_Script_s_sim_stat_increment(_inst, _other, kMap7, 'stat_yards', fgDist7);
                    var prevLong7 = Number(ds_map_find_value(kMap7, 'stat_longest') || 0) || 0;
                    if (fgDist7 > prevLong7 && typeof gml_Script_s_sim_stat_update === 'function') {
                      gml_Script_s_sim_stat_update(_inst, _other, kMap7, 'stat_longest', fgDist7);
                    }
                  }
                } catch (efg7s) {}
                if (_inst.gmlteam_score) {
                  _inst.gmlteam_score[fgPoss] = (Number(_inst.gmlteam_score[fgPoss]) || 0) + 3;
                }
                if (yyGetBool(_inst.gmlcollege_overtime) && typeof gml_Script_s_college_overtime_handle_play_end === 'function') {
                  gml_Script_s_college_overtime_handle_play_end(_inst, _other);
                  return;
                }
                if (
                  Number(_inst.gmlquarter) === 5 &&
                  _inst.gmlteam_score &&
                  Number(_inst.gmlteam_score[0]) !== Number(_inst.gmlteam_score[1]) &&
                  typeof gml_Script_s_both_teams_had_possession === 'function' &&
                  yyGetBool(gml_Script_s_both_teams_had_possession(_inst, _other))
                ) {
                  _inst.gmlcomm_stage = 17;
                } else {
                  _inst.gmlcomm_stage = 1;
                }
                return;
              } else {
                _inst.gmlcomm_txt = fgDist7 + '-yd FG is NO GOOD!';
                if (typeof gml_Script_s_sound_audience_dis === 'function') gml_Script_s_sound_audience_dis(_inst, _other);
                if (yyGetBool(_inst.gmlcollege_overtime) && typeof gml_Script_s_college_overtime_handle_play_end === 'function') {
                  gml_Script_s_college_overtime_handle_play_end(_inst, _other);
                  return;
                }
                var missSpot7 = Math.max(-45, Math.min(40, -Math.min(30, fgScrim7 - 7)));
                if (typeof gml_Script_s_change_possession === 'function') gml_Script_s_change_possession(_inst, _other);
                _inst.gmlscrimmage = missSpot7;
                _inst.gmlx_scrim = 1300 + missSpot7 * 20 * (Number(_inst.gmldrivedir) || 1);
                _inst.gmlx_yards = _inst.gmlx_scrim + 10 * 20 * (Number(_inst.gmldrivedir) || 1);
                if (
                  Number(_inst.gmlquarter) === 5 &&
                  _inst.gmlteam_score &&
                  Number(_inst.gmlteam_score[0]) !== Number(_inst.gmlteam_score[1]) &&
                  typeof gml_Script_s_both_teams_had_possession === 'function' &&
                  yyGetBool(gml_Script_s_both_teams_had_possession(_inst, _other))
                ) {
                  _inst.gmlcomm_stage = 17;
                }
                return;
              }
            }
          }

          if (!isSimming) {
            // Play BOTH Sides (Exhibition / Online / CPU_VS_CPU): play live on Defense when Team 1 has possession!
            if ((cfg.playBothSides || cfg.controlMode === 'CPU_VS_CPU') && !isHumanPoss && commStage === 3) {
              if (bridgeState.wasAutoSimmingPhase && cfg.controlMode !== 'CPU_VS_CPU') {
                bridgeState.wasAutoSimmingPhase = false;
                triggerPhaseBuffer('DEFENSE', 'def_both_' + _inst.gmlquarter + '_' + _inst.gmldrives + '_' + _inst.gmlsnaps);
              }
              bridgeState.wasAutoSimmingPhase = false;
              _inst.gmlphase = (Number(_inst.gmlphase) || 0) + 1;
              _inst.gmlstate = 2;
              return;
            }

            // Defensive Lock: auto-sim user's Offense, play live on CPU's Offense (skipped when playBothSides or CPU_VS_CPU)
            if (isDefensivePosition(pos) && !cfg.playBothSides && cfg.controlMode !== 'CPU_VS_CPU') {
              if (commStage === 3 && !isHumanPoss) {
                if (bridgeState.wasAutoSimmingPhase) {
                  bridgeState.wasAutoSimmingPhase = false;
                  triggerPhaseBuffer('DEFENSE', 'def_' + _inst.gmlquarter + '_' + _inst.gmldrives + '_' + _inst.gmlsnaps);
                }
                _inst.gmlphase = (Number(_inst.gmlphase) || 0) + 1;
                _inst.gmlstate = 2;
                return;
              }
              if ((commStage === 3 || commStage === 8) && isHumanPoss) {
                bridgeState.wasAutoSimmingPhase = true;
                _inst.gmlcomm_stage = 4;
                commStage = 4;
              }
            }

            // Offensive Lock (only when NOT playBothSides and NOT CPU_VS_CPU): auto-sim CPU Offense cleanly
            if (isOffensivePosition(pos) && !cfg.playBothSides && cfg.controlMode !== 'CPU_VS_CPU') {
              if (commStage === 3 && isHumanPoss && bridgeState.wasAutoSimmingPhase) {
                bridgeState.wasAutoSimmingPhase = false;
                triggerPhaseBuffer('OFFENSE', 'off_' + _inst.gmlquarter + '_' + _inst.gmldrives + '_' + _inst.gmlsnaps);
              }
              if (!isHumanPoss && (commStage === 3 || commStage === 8)) {
                bridgeState.wasAutoSimmingPhase = true;
                _inst.gmlcomm_stage = 4;
                commStage = 4;
              }
            }

            // Special Teams Lock: auto-sim regular scrimmage plays, hand control ONLY for K / P / KR / PR situations
            if (isSpecialTeamsPosition(pos) && !cfg.playBothSides && cfg.controlMode !== 'CPU_VS_CPU') {
              if (commStage === 8 && isHumanPoss) {
                var wantPr = pos === 'PR' && lastPlay === 5;
                var wantKr = pos === 'KR' && lastPlay === 1;
                if ((wantPr || wantKr) && typeof gml_Script_s_set_up_kickoff === 'function') {
                  if (bridgeState.wasAutoSimmingPhase) {
                    bridgeState.wasAutoSimmingPhase = false;
                    triggerPhaseBuffer('SPECIAL TEAMS', 'ret_' + _inst.gmlquarter + '_' + _inst.gmldrives);
                  }
                  if (typeof gml_Script_s_change_possession === 'function') {
                    // Temporarily assign kicking team so s_set_up_kickoff kicks TO human returner & flips back cleanly!
                    gml_Script_s_change_possession(_inst, _other);
                  }
                  _inst.gmlphase = (Number(_inst.gmlphase) || 0) + 1;
                  gml_Script_s_set_up_kickoff(_inst, _other);
                  _inst.gmlstate = 2;
                  return;
                }
                bridgeState.wasAutoSimmingPhase = true;
                _inst.gmlcomm_stage = 4;
                commStage = 4;
              }

              if (commStage === 3) {
                var activeStPlay =
                  isHumanPoss &&
                  ((pos === 'K' && (downNum === 6 || (downNum === 4 && scrim >= 7))) ||
                    (pos === 'P' && downNum === 4 && scrim < 25));
                if (!activeStPlay) {
                  bridgeState.wasAutoSimmingPhase = true;
                  _inst.gmlcomm_stage = 4;
                  commStage = 4;
                } else {
                  if (pos === 'P' && downNum === 4 && !yyGetBool(_inst.gmlkicking) && typeof gml_Script_s_set_up_fieldgoal === 'function') {
                    var ddP3 = Number(_inst.gmldrivedir) || 1;
                    _inst.gmlx_scrim = 1300 + scrim * 20 * ddP3;
                    _inst.gmlx_yards = _inst.gmlx_scrim + (Number(_inst.gmlyards) || 10) * 20 * ddP3;
                    bridgeState.customPuntActive = true;
                    bridgeState.customKickDriveDir = ddP3;
                    bridgeState.customKickStartX = _inst.gmlx_scrim;
                    try {
                      var mastP3 = yyInst(_inst, _other, OBJ_MASTER);
                      if (mastP3) mastP3.gmlqb_mode = 0;
                    } catch (ep3) {}
                    gml_Script_s_set_up_fieldgoal(_inst, _other, 1);
                    _inst.gmltap_msg = 'PUNT · HOLD & RELEASE';
                    _inst.gmlstate = 2;
                  }
                  if (bridgeState.wasAutoSimmingPhase) {
                    bridgeState.wasAutoSimmingPhase = false;
                    triggerPhaseBuffer('SPECIAL TEAMS', 'st_' + _inst.gmlquarter + '_' + _inst.gmldrives + '_' + _inst.gmlsnaps);
                  }
                  if (pos === 'P' && yyGetBool(_inst.gmlkicking)) return;
                }
              }
            }

            // Normalized Football Simulation for commStage === 4 (accurate ~1 min drive clock + K/P guarantees)
            if (commStage === 4) {
              if (typeof gml_Script_s_stop_brass_loop === 'function') gml_Script_s_stop_brass_loop(_inst, _other);
              _inst.gmlcomm_proceed = false;
              _inst.gmltap_msg = '';
              _inst.gmllast_stage = 4;
              if (_inst.alarm) _inst.alarm[1] = yyGetBool(_inst.gmlskip_half) ? 1 : 90;

              var curPoss = Number(_inst.gmlpossession) === 1 ? 1 : 0;
              var defSide = curPoss === 1 ? 0 : 1;
              if (bridgeState.simDrive.poss !== curPoss) {
                bridgeState.simDrive = { poss: curPoss, down: 1, toGo: 10 };
                bridgeState.simDriveClockUsed = 0;
              }

              var sd = bridgeState.simDrive;
              var curScrim = Math.max(-49, Math.min(49, Number(_inst.gmlscrimmage) || -25));
              var offRat = _inst.gmlteam_offense ? Number(_inst.gmlteam_offense[curPoss]) || 6 : 6;
              var defRat = _inst.gmlteam_defense ? Number(_inst.gmlteam_defense[defSide]) || 6 : 6;
              var diffLv = typeof cfg.difficulty === 'number' ? cfg.difficulty : 0;
              var effDiff = diffLv === 0 ? 2 : diffLv;
              // Calibrated via 20k-game Monte Carlo sims across 5-6 drive games:
              // vs a 4.5★ def, a 3.5★ CPU offense averages ~9 pts Easy, ~14 Med, ~19 Hard, ~21-25 Extreme (~1.6-1.9 stops, ~60% of games with 1+ FG, <3% TD-every-drive).
              var diffEdgeSim = isHumanPoss
                ? (effDiff === 4 ? -0.95 : effDiff === 3 ? -0.25 : effDiff === 2 ? 0.55 : 1.7)
                : (effDiff === 4 ? 2.35 : effDiff === 3 ? 1.25 : effDiff === 2 ? 0.25 : -0.85);
              var edge = (offRat - defRat) * (isHumanPoss ? 0.42 : 0.38) + diffEdgeSim;
              var inRedZone = curScrim >= 30;
              var inTightRZ = curScrim >= 40;
              var rzPen = inTightRZ ? 1.25 : inRedZone ? 0.75 : 0;
              var effEdge = edge - rzPen;

              // Check if quarter already expired
              if (typeof gml_Script_s_is_quarter_over === 'function' && yyGetBool(gml_Script_s_is_quarter_over(_inst, _other))) {
                return origUpdateComm.apply(this, arguments);
              }

              // Decide play type (slightly more run-heavy inside compressed red zone)
              var runProb = sd.toGo <= 2 ? 0.62 : (sd.down >= 3 && sd.toGo >= 7) ? 0.16 : inRedZone ? 0.44 : 0.40;
              var isPass = Math.random() >= runProb;
              _inst.gmlrunorpass = isPass ? 2 : 1;

              var outcomeRoll = Math.random();
              var yds = 0;
              var turnover = false;
              var turnoverText = '';
              var clockMin = 18;
              var clockMax = 27;

              if (isPass) {
                var compRate = Math.max(0.46, Math.min(0.755, 0.635 + effEdge * 0.032));
                var sackRate = Math.max(0.025, Math.min(0.09, 0.048 - effEdge * 0.007));
                var intRate = Math.max(0.011, Math.min(0.064, 0.025 - effEdge * 0.0055));
                if (outcomeRoll < intRate) {
                  turnover = true;
                  turnoverText = 'INTERCEPTED';
                  clockMin = 6;
                  clockMax = 10;
                } else if (outcomeRoll < intRate + sackRate) {
                  yds = -(3 + Math.floor(Math.random() * 5));
                  clockMin = 18;
                  clockMax = 26;
                  _inst.gmlcomm_txt = 'QB sacked for ' + Math.abs(yds) + ' yds.';
                } else if (outcomeRoll < intRate + sackRate + (1 - compRate - intRate - sackRate)) {
                  yds = 0;
                  clockMin = 5;
                  clockMax = 8;
                  _inst.gmlcomm_txt = 'Pass falls incomplete.';
                } else {
                  var expCap = inRedZone ? 0.05 : 0.27;
                  var expPassChance = Math.max(0.03, Math.min(expCap, 0.16 + effEdge * 0.022));
                  var expPass = Math.random() < expPassChance;
                  if (inRedZone) {
                    yds = Math.round(3 + Math.random() * 9 + effEdge * 0.6);
                    yds = Math.max(1, Math.min(20, yds));
                  } else {
                    yds = expPass
                      ? Math.round(15 + Math.random() * 15 + Math.max(0, effEdge * 1.25))
                      : Math.round(4 + Math.random() * 10 + effEdge * 0.72);
                    yds = Math.max(2, Math.min(41, yds));
                  }
                  clockMin = 15;
                  clockMax = 23;
                  _inst.gmlcomm_txt = 'Pass complete for ' + yds + ' yds.';
                }
              } else {
                var fumbleRate = Math.max(0.008, Math.min(0.025, 0.013 - effEdge * 0.002));
                var stuffedCut = Math.max(0.08, Math.min(0.24, 0.13 - effEdge * 0.02));
                if (outcomeRoll < fumbleRate) {
                  turnover = true;
                  turnoverText = 'FUMBLE LOST';
                  clockMin = 8;
                  clockMax = 14;
                } else if (outcomeRoll < stuffedCut) {
                  yds = -Math.floor(Math.random() * 2);
                  _inst.gmlcomm_txt = yds < 0 ? 'Stuffed for a loss of ' + Math.abs(yds) + '.' : 'Stopped for no gain.';
                } else if (outcomeRoll < (inRedZone ? 0.93 : 0.89) - Math.max(0, effEdge * 0.016)) {
                  yds = Math.max(
                    1,
                    Math.min(inRedZone ? 8 : 12, Math.round(3 + Math.random() * (inRedZone ? 4.5 : 6) + effEdge * 0.55))
                  );
                  _inst.gmlcomm_txt = 'Rush up the middle for ' + yds + ' yds.';
                } else {
                  yds = Math.max(
                    8,
                    Math.min(inRedZone ? 16 : 28, Math.round((inRedZone ? 8 : 11) + Math.random() * (inRedZone ? 6 : 12) + Math.max(0, effEdge * 1.05)))
                  );
                  _inst.gmlcomm_txt = 'Breakaway run for ' + yds + ' yds!';
                }
                clockMin = 18;
                clockMax = 27;
              }

              // Bound per-drive clock consumption (~56s on 3:00 QTR, ~48s on 2:30 QTR, ~38s on 2:00 QTR)
              var mLen = typeof cfg.matchLength === 'number' ? cfg.matchLength : 1;
              var driveBudgetSec = mLen >= 2 ? 58 : mLen === 1 ? 48 : 38;
              var lenScale = mLen >= 2 ? 0.34 : mLen === 1 ? 0.29 : 0.23;
              var rawPlaySec = clockMin + Math.random() * Math.max(1, clockMax - clockMin);
              var remBudget = Math.max(0, driveBudgetSec - (bridgeState.simDriveClockUsed || 0));
              var cappedSlice = remBudget > 0 ? Math.min(remBudget, Math.max(2, Math.round(rawPlaySec * lenScale))) : 1;
              if (!isHumanPoss && !turnover && !(isPass && yds === 0) && curScrim + yds < 50 && tryCallCpuTimeout(_inst, cfg, 'OFFENSE_SIM')) {
                cappedSlice = 1;
                _inst.gmlcomm_txt = String(_inst.gmlcomm_txt || '') + ' · TIMEOUT!';
              }
              bridgeState.simDriveClockUsed = (bridgeState.simDriveClockUsed || 0) + cappedSlice;
              _inst.gmltime_subtract = (Number(_inst.gmltime_subtract) || 0) + cappedSlice;

              if (turnover) {
                sd.poss = -1;
                _inst.gmlcomm_txt = turnoverText + '!';
                if (typeof gml_Script_s_change_possession === 'function') {
                  gml_Script_s_change_possession(_inst, _other);
                }
                _inst.gmldown = 1;
                _inst.gmlyards = 10;
                _inst.gmlcomm_stage = 2;
                return;
              }

              var nextScrim = Math.max(-49, Math.min(50, curScrim + yds));
              _inst.gmlscrimmage = nextScrim;

              if (!isPass || yds !== 0) {
                if (isHumanPoss && yds > 0) {
                  try {
                    if (isPass && typeof gml_Script_s_sim_stat_pass === 'function') gml_Script_s_sim_stat_pass(_inst, _other, yds);
                    else if (!isPass && typeof gml_Script_s_sim_stat_run === 'function') gml_Script_s_sim_stat_run(_inst, _other, yds);
                  } catch (se) {}
                }
              }

              // Check Touchdown
              if (nextScrim >= 50) {
                sd.poss = -1;
                bridgeState.justScoredTdAt = Date.now();
                if (isHumanPoss && typeof gml_Script_s_sim_stat_touchdown === 'function') {
                  try { gml_Script_s_sim_stat_touchdown(_inst, _other, isPass ? 2 : 1, yds); } catch (se2) {}
                }
                _inst.gmlteam_score[curPoss] = (Number(_inst.gmlteam_score[curPoss]) || 0) + 6;
                if (Math.random() < 0.93) {
                  _inst.gmlteam_score[curPoss] = (Number(_inst.gmlteam_score[curPoss]) || 0) + 1;
                }
                if (typeof gml_Script_s_sound_audience_fg === 'function') gml_Script_s_sound_audience_fg(_inst, _other);
                _inst.gmlcomm_stage = 1;
                _inst.gmldown = 1;
                _inst.gmlyards = 10;
                _inst.gmlscrimmage = -25;
                if (typeof gml_Script_s_is_quarter_over === 'function' && yyGetBool(gml_Script_s_is_quarter_over(_inst, _other))) {
                  origUpdateComm.apply(this, arguments);
                }
                return;
              }

              // Down & distance progression (strictly bounded inside field limits)
              var maxToGoHere = Math.max(1, 50 - nextScrim);
              if (yds >= sd.toGo) {
                sd.down = 1;
                sd.toGo = Math.min(10, maxToGoHere);
              } else {
                sd.down += 1;
                sd.toGo = Math.max(1, Math.min(maxToGoHere, Math.min(30, sd.toGo - yds)));
              }

              // 4th down decision
              if (sd.down >= 4) {
                var myS = Number(_inst.gmlteam_score[curPoss]) || 0;
                var oppS = Number(_inst.gmlteam_score[defSide]) || 0;
                var trailingLate = Number(_inst.gmlquarter) >= 4 && myS < oppS && (Number(_inst.gmlminutes) || 0) < 2;
                if (trailingLate && sd.toGo <= 6) {
                  sd.down = 4; // Go for it!
                } else if (cfg.controlMode !== 'CPU_VS_CPU' && !cfg.playBothSides && pos === 'P' && isHumanPoss && nextScrim < 25 && typeof gml_Script_s_set_up_fieldgoal === 'function') {
                  // Hand live control directly to user's Punter in Standing Punt Formation!
                  sd.poss = -1;
                  var ddP4 = Number(_inst.gmldrivedir) || 1;
                  _inst.gmldown = 4;
                  _inst.gmlyards = sd.toGo;
                  _inst.gmlscrimmage = nextScrim;
                  _inst.gmlx_scrim = 1300 + nextScrim * 20 * ddP4;
                  _inst.gmlx_yards = _inst.gmlx_scrim + sd.toGo * 20 * ddP4;
                  bridgeState.customPuntActive = true;
                  bridgeState.customKickDriveDir = ddP4;
                  bridgeState.customKickStartX = _inst.gmlx_scrim;
                  try {
                    var mastP4 = yyInst(_inst, _other, OBJ_MASTER);
                    if (mastP4) mastP4.gmlqb_mode = 0;
                  } catch (ep4) {}
                  gml_Script_s_set_up_fieldgoal(_inst, _other, 1);
                  _inst.gmltap_msg = 'PUNT · HOLD & RELEASE';
                  if (bridgeState.wasAutoSimmingPhase) {
                    bridgeState.wasAutoSimmingPhase = false;
                    triggerPhaseBuffer('SPECIAL TEAMS', 'punt_' + _inst.gmlquarter + '_' + _inst.gmldrives + '_' + _inst.gmlsnaps);
                  }
                  _inst.gmlstate = 2;
                  _inst.gmlcomm_stage = 3;
                  return;
                } else if (cfg.controlMode !== 'CPU_VS_CPU' && !cfg.playBothSides && pos === 'K' && isHumanPoss && nextScrim >= 7 && typeof gml_Script_s_set_up_fieldgoal === 'function') {
                  // Hand live FG control directly to user's Kicker at actual line of scrimmage!
                  sd.poss = -1;
                  var ddK4 = Number(_inst.gmldrivedir) || 1;
                  _inst.gmldown = 4;
                  _inst.gmlyards = sd.toGo;
                  _inst.gmlscrimmage = nextScrim;
                  _inst.gmlx_scrim = 1300 + nextScrim * 20 * ddK4;
                  _inst.gmlx_yards = _inst.gmlx_scrim + sd.toGo * 20 * ddK4;
                  try {
                    var mastK4 = yyInst(_inst, _other, OBJ_MASTER);
                    if (mastK4) mastK4.gmlqb_mode = 0;
                  } catch (ek4) {}
                  gml_Script_s_set_up_fieldgoal(_inst, _other, 1);
                  _inst.gmlkick_dist = computeFgDistanceYards(nextScrim);
                  _inst.gmltap_msg = 'FG ' + _inst.gmlkick_dist + 'Y · AIM & KICK';
                  if (bridgeState.wasAutoSimmingPhase) {
                    bridgeState.wasAutoSimmingPhase = false;
                    triggerPhaseBuffer('SPECIAL TEAMS', 'fg_' + _inst.gmlquarter + '_' + _inst.gmldrives + '_' + _inst.gmlsnaps);
                  }
                  _inst.gmlstate = 2;
                  _inst.gmlcomm_stage = 3;
                  return;
                } else if (
                  nextScrim >=
                  ((Number(_inst.gmlquarter) === 2 || Number(_inst.gmlquarter) >= 4) &&
                  (Number(_inst.gmlminutes) || 0) <= 1 &&
                  (Number(_inst.gmlteam_score[curPoss]) || 0) <= (Number(_inst.gmlteam_score[defSide]) || 0)
                    ? 9
                    : 13)
                ) {
                  // Realistic Field Goal attempt using kicker skill, wind, and true NFL/NCAA distance curve
                  var fgDist = computeFgDistanceYards(nextScrim);
                  var kSkillSim = 6;
                  var kMapSim = null;
                  try {
                    if (_inst.gmlteam_roster && _inst.gmlteam_roster[curPoss] && typeof gml_Script_s_get_player_by_position_from_roster === 'function') {
                      kMapSim = gml_Script_s_get_player_by_position_from_roster(_inst, _other, 10, 1, _inst.gmlteam_roster[curPoss]);
                      if (kMapSim && kMapSim !== -4) {
                        kSkillSim = Number(ds_map_find_value(kMapSim, 'skill') || 6) || 6;
                        if (isHumanPoss && typeof gml_Script_s_sim_stat_increment === 'function') {
                          gml_Script_s_sim_stat_increment(_inst, _other, kMapSim, 'stat_attempts', 1);
                        }
                      }
                    }
                  } catch (ekSim) {}
                  var fgWindSim = getFieldWindSpeed(_inst, _other);
                  var fgPct = computeRealisticFgMakeProb(fgDist, kSkillSim, fgWindSim);
                  sd.poss = -1;
                  if (Math.random() < fgPct) {
                    _inst.gmlteam_score[curPoss] = (Number(_inst.gmlteam_score[curPoss]) || 0) + 3;
                    try {
                      if (isHumanPoss && kMapSim && kMapSim !== -4 && typeof gml_Script_s_sim_stat_increment === 'function') {
                        gml_Script_s_sim_stat_increment(_inst, _other, kMapSim, 'stat_complete', 1);
                        gml_Script_s_sim_stat_increment(_inst, _other, kMapSim, 'stat_yards', fgDist);
                        var prevLongSim = Number(ds_map_find_value(kMapSim, 'stat_longest') || 0) || 0;
                        if (fgDist > prevLongSim && typeof gml_Script_s_sim_stat_update === 'function') {
                          gml_Script_s_sim_stat_update(_inst, _other, kMapSim, 'stat_longest', fgDist);
                        }
                      }
                    } catch (ekSim2) {}
                    _inst.gmlcomm_txt = fgDist + '-yd FG is GOOD!';
                    _inst.gmlcomm_stage = 1;
                    _inst.gmldown = 1;
                    _inst.gmlyards = 10;
                    if (typeof gml_Script_s_sound_audience_fg === 'function') gml_Script_s_sound_audience_fg(_inst, _other);
                  } else {
                    var missSpotSim = Math.max(-45, Math.min(40, -Math.min(30, nextScrim - 7)));
                    _inst.gmlcomm_txt = fgDist + '-yd FG is NO GOOD!';
                    if (typeof gml_Script_s_change_possession === 'function') gml_Script_s_change_possession(_inst, _other);
                    _inst.gmlscrimmage = missSpotSim;
                    _inst.gmlx_scrim = 1300 + missSpotSim * 20 * (Number(_inst.gmldrivedir) || 1);
                    _inst.gmlx_yards = _inst.gmlx_scrim + 10 * 20 * (Number(_inst.gmldrivedir) || 1);
                    _inst.gmldown = 1;
                    _inst.gmlyards = 10;
                    _inst.gmlcomm_stage = 2;
                    if (typeof gml_Script_s_sound_audience_dis === 'function') gml_Script_s_sound_audience_dis(_inst, _other);
                  }
                  return;
                } else {
                  // Realistic Punt (36..48 yds net)
                  sd.poss = -1;
                  var puntNet = 36 + Math.floor(Math.random() * 13);
                  var oppSpot = -(nextScrim + puntNet);
                  if (oppSpot <= -50) oppSpot = -30;
                  oppSpot = Math.max(-46, Math.min(40, oppSpot));
                  if (typeof gml_Script_s_change_possession === 'function') gml_Script_s_change_possession(_inst, _other);
                  _inst.gmlscrimmage = oppSpot;
                  _inst.gmldown = 1;
                  _inst.gmlyards = 10;
                  _inst.gmllast_play = 5;
                  _inst.gmlcomm_txt = 'Punt ' + puntNet + ' yds to ' + formatScrimSpot(oppSpot) + '.';
                  _inst.gmlcomm_stage = 2;
                  return;
                }
              }

              _inst.gmldown = sd.down;
              _inst.gmlyards = sd.toGo;
              sanitizeDownSpotAndLines(_inst);
              _inst.gmlcomm_stage = 2;
              return;
            }
          }
        }
        return origUpdateComm.apply(this, arguments);
      };
    });

    // 5. Hook s_obj_controller_step (patched in JSON_game.Scripts!):
    // True Pause Freeze, CPU_VS_CPU/HUD Sync, AI QB orchestrator, camera focus, uniforms sync, and live telemetry
    hookGmlScript('gml_Script_s_obj_controller_step', 'kgml_Script_s_obj_controller_step', function (origCtrlStep) {
      return function (_inst, _other) {
        if (bridgeState.enginePaused) {
          if (_inst.alarm && Number(_inst.alarm[1]) > 0) {
            _inst.alarm[1] = Number(_inst.alarm[1]);
          }
          return;
        }
        var cfg = readBridgeConfig();

        if (!bridgeState.uniformsSynced && cfg) {
          bridgeState.uniformsSynced = true;
          try {
            applyKitToMasterAndControllers(cfg, yyInst(_inst, _other, OBJ_MASTER), _inst);
          } catch (e) {}
        }

        if (cfg && isDefenseLiveMode(cfg, _inst)) {
          _inst.gmldefensive_cover = mapCovIdxToGm(bridgeState.coverageIdx);
        }

        // Advance Instant Replay playback frame timer if active
        if (bridgeState.replayPlaying) {
          bridgeState.replayIndex += 0.55;
          if (!bridgeState.replayClip || bridgeState.replayIndex >= bridgeState.replayClip.length) {
            bridgeState.replayPlaying = false;
            bridgeState.replayIndex = 0;
            postToParent({ type: 'RB_REPLAY_STATUS', playing: false, label: '', ts: Date.now() });
          } else {
            return;
          }
        }

        // Enforce down/distance/spot sanity + trigger garbage-time blowout rotation / rare warranted benching
        if (cfg && Number(_inst.gmlstate) === 2) {
          sanitizeDownSpotAndLines(_inst);
        }
        if (
          cfg &&
          cfg.careerMode !== 'COACH' &&
          cfg.controlMode !== 'CPU_VS_CPU' &&
          !cfg.practiceMode &&
          !bridgeState.twoMinDrill &&
          _inst.gmlteam_score &&
          Number(_inst.gmlstate) === 1
        ) {
          var qB = Number(_inst.gmlquarter) || 1;
          var minsB = Number(_inst.gmlminutes) || 0;
          var hIdxB = Number(_inst.gmlhuman_team) === 1 ? 1 : 0;
          var myScB = Number(_inst.gmlteam_score[hIdxB]) || 0;
          var oppScB = Number(_inst.gmlteam_score[hIdxB === 1 ? 0 : 1]) || 0;
          var marginB = Math.abs(myScB - oppScB);
          var isGarbageTime = (qB === 4 && marginB >= 21) || (qB === 3 && minsB <= 1 && marginB >= 28);
          if (isGarbageTime && !bridgeState.blowoutRotationApplied && !bridgeState.performanceBenchApplied) {
            bridgeState.blowoutRotationApplied = true;
            if (cfg.isUserStarter === false) {
              bridgeState.garbageTimeSubbedIn = true;
              bridgeState.sidelineWatch = false;
              postToParent({
                type: 'RB_BENCH_STATUS',
                benched: false,
                label: 'GARBAGE TIME · YOU ARE IN!',
                reason: 'COACH PUT BACKUPS IN (' + myScB + '-' + oppScB + ')',
                ts: Date.now(),
              });
            } else {
              bridgeState.sidelineWatch = true;
              postToParent({
                type: 'RB_BENCH_STATUS',
                benched: true,
                label: 'RESTING STARTER · BLOWOUT',
                reason: 'COACH RESTING YOU FOR LATE GAME (' + myScB + '-' + oppScB + ')',
                ts: Date.now(),
              });
            }
          } else if (
            !bridgeState.performanceBenchApplied &&
            cfg.isUserStarter !== false &&
            (cfg.position === 'QB' || cfg.position === 'RB' || cfg.position === 'WR') &&
            (Number(bridgeState.matchTelemetry.ints) || 0) >= 3 &&
            oppScB - myScB >= 10 &&
            qB >= 2
          ) {
            bridgeState.performanceBenchApplied = true;
            bridgeState.sidelineWatch = true;
            postToParent({
              type: 'RB_BENCH_STATUS',
              benched: true,
              label: 'BENCHED BY COACH · TURNOVERS',
              reason: 'PULLED AFTER ' + bridgeState.matchTelemetry.ints + ' INTERCEPTIONS',
              ts: Date.now(),
            });
          }
        }

        // Track possession shifts to emit crisp drive summaries when inactive side finishes off-screen
        if (cfg) {
          var curPoss = Number(_inst.gmlpossession);
          var humanIdxP = Number(_inst.gmlhuman_team) || 0;
          var oppIdxP = humanIdxP === 1 ? 0 : 1;
          var curOppScore = _inst.gmlteam_score ? Math.round(Number(_inst.gmlteam_score[oppIdxP]) || 0) : 0;
          if (bridgeState.lastPossession !== -1 && bridgeState.lastPossession !== curPoss && curPoss === humanIdxP) {
            var spotStr = formatScrimSpot(_inst.gmlscrimmage);
            var diffOpp = curOppScore - bridgeState.lastOppScore;
            var sumMsg =
              diffOpp >= 6
                ? 'OPP TD · ' + spotStr
                : diffOpp >= 3
                  ? 'OPP FG · ' + spotStr
                  : 'OPP PUNT · ' + spotStr;
            postToParent({ type: 'RB_PHASE_SUMMARY', summary: sumMsg, ts: Date.now() });
          }
          bridgeState.lastPossession = curPoss;
          bridgeState.lastOppScore = curOppScore;
        }

        // Pause cleanly while user selects 1-PT vs 2-PT conversion or 3rd/4th down decision
        if (
          (bridgeState.awaitingConversionChoice || bridgeState.fourthDownPending || bridgeState.thirdDownPending) &&
          Number(_inst.gmlstate) === 1
        ) {
          _inst.gmlcomm_proceed = false;
          if (_inst.alarm) _inst.alarm[1] = 100;
        }

        // Support 2:00 / 2:30 / 3:00 / 4:00 / 5:00 quarter lengths cleanly when a quarter starts
        if (cfg && typeof cfg.quarterMinutes === 'number' && cfg.quarterMinutes >= 2) {
          var curQClk = Number(_inst.gmlquarter) || 1;
          if (curQClk !== bridgeState.lastClockQuarter && curQClk >= 1 && curQClk <= 4) {
            bridgeState.lastClockQuarter = curQClk;
            var wholeM = Math.floor(cfg.quarterMinutes);
            var remS = Math.round((cfg.quarterMinutes - wholeM) * 60);
            _inst.gmlminutes = wholeM;
            _inst.gmlseconds = remS;
          }
        }

        // 2-Minute Drill Scenario Setup (OWN 25, Q4 2:00, 1 TO, 17-21)
        if (bridgeState.twoMinDrill && !bridgeState.practiceCompletedPosted) {
          if (!bridgeState.twoMinInitialized && Number(_inst.gmlstate) >= 0) {
            bridgeState.twoMinInitialized = true;
            var hIdx2M = Number(_inst.gmlhuman_team) === 1 ? 1 : 0;
            var cIdx2M = hIdx2M === 1 ? 0 : 1;
            _inst.gmlquarter = 4;
            _inst.gmlminutes = 2;
            _inst.gmlseconds = 0;
            bridgeState.lastClockQuarter = 4;
            _inst.gmlpossession = hIdx2M;
            _inst.gmldown = 1;
            _inst.gmlyards = 10;
            _inst.gmlscrimmage = -25;
            if (_inst.gmltimeouts) _inst.gmltimeouts[hIdx2M] = 1;
            if (_inst.gmlteam_score) {
              _inst.gmlteam_score[hIdx2M] = 17;
              _inst.gmlteam_score[cIdx2M] = 21;
            }
            _inst.gmlkicking = 0;
            _inst.gmlcomm_stage = 3;
            _inst.gmlcomm_proceed = true;
            _inst.gmlstate = 2;
            if (typeof gml_Script_s_set_up_play === 'function') {
              try { gml_Script_s_set_up_play(_inst, _inst, true); } catch (e2mInit) {}
            }
          } else if (bridgeState.twoMinSnapSeen) {
            var hIdxChk = Number(_inst.gmlhuman_team) === 1 ? 1 : 0;
            var hScChk = _inst.gmlteam_score ? Number(_inst.gmlteam_score[hIdxChk]) || 0 : 0;
            var qChk = Number(_inst.gmlquarter) || 4;
            var mChk = Number(_inst.gmlminutes) || 0;
            var sChk = Number(_inst.gmlseconds) || 0;
            if (hScChk >= 23) {
              bridgeState.practiceCompletedPosted = true;
              bridgeState.enginePaused = true;
              resetBridgeInputs(0);
              postToParent({
                type: 'RB_PRACTICE_COMPLETE',
                sequence: 'TWO_MIN',
                xpEarned: 65,
                condGain: 0,
                clutchBonus: 1,
                ts: Date.now(),
              });
              return;
            } else if (Number(_inst.gmlpossession) !== hIdxChk) {
              bridgeState.practiceCompletedPosted = true;
              bridgeState.enginePaused = true;
              resetBridgeInputs(0);
              postToParent({
                type: 'RB_PRACTICE_FAILED',
                sequence: 'TWO_MIN',
                reason: 'TURNOVER ON DOWNS — DRIVE STOPPED!',
                ts: Date.now(),
              });
              return;
            } else if (qChk > 4 || (qChk === 4 && mChk <= 0 && sChk <= 0 && Number(_inst.gmlstate) !== 2)) {
              bridgeState.practiceCompletedPosted = true;
              bridgeState.enginePaused = true;
              resetBridgeInputs(0);
              postToParent({
                type: 'RB_PRACTICE_FAILED',
                sequence: 'TWO_MIN',
                reason: 'TIME EXPIRED AT 0:00!',
                ts: Date.now(),
              });
              return;
            }
          }
        }

        // Step past simulated commentary screens ONLY when no kickoff/receive button or modal prompt is open
        var kickoffBtnActive = false;
        try {
          if (_inst.gmlbtn_kickoff && _inst.gmlbtn_kickoff !== -4 && typeof instance_exists === 'function' && yyGetBool(instance_exists(_inst.gmlbtn_kickoff))) {
            kickoffBtnActive = true;
          }
          if (!kickoffBtnActive && typeof YYASSET_REF === 'function' && typeof instance_exists === 'function') {
            kickoffBtnActive = yyGetBool(instance_exists(YYASSET_REF(732)));
          }
        } catch (eKoCheck) {}

        if (
          cfg &&
          !kickoffBtnActive &&
          !bridgeState.awaitingConversionChoice &&
          !bridgeState.fourthDownPending &&
          !bridgeState.thirdDownPending &&
          Number(_inst.gmlstate) === 1 &&
          !hasNativePopupOpen()
        ) {
          var nowMs = Date.now();
          var stage = Number(_inst.gmlcomm_stage);
          // Only block auto-advance on genuine pre-kickoff selection screens (stage 0 or stage 2 on kickoff down 99), NEVER on post-conversion stage 1/2!
          var isKickoffSelectScreen = stage === 0 || (stage === 2 && Number(_inst.gmldown) === 99);
          if (!isKickoffSelectScreen) {
            var cpuOffenseSim =
              cfg.controlMode !== 'CPU_VS_CPU' &&
              Number(_inst.gmlpossession) !== Number(_inst.gmlhuman_team) &&
              !isDefensivePosition(cfg.position) &&
              !cfg.playBothSides;
            var delayMs = cpuOffenseSim ? (bridgeState.sidelineWatch ? 900 : 160) : 520;
            if (nowMs - bridgeState.lastCommAutoAt > delayMs) {
              bridgeState.lastCommAutoAt = nowMs;
              _inst.gmlcomm_proceed = true;
            }
          }
        }

        var res = origCtrlStep.apply(this, arguments);

        try {
          var ball = global.gmlmaster_ball;
          var hasBall = ball && typeof instance_exists === 'function' && yyGetBool(instance_exists(ball));
          var now = Date.now();

          if (cfg && Number(_inst.gmlstate) === 2 && hasBall && !yyGetBool(_inst.gmlkicking)) {
            var bInst = yyInst(_inst, _other, ball);
            var pos = cfg.position || 'QB';
            var humanOffense = Number(_inst.gmlpossession) === Number(_inst.gmlhuman_team);

            // Handle Spacebar or HUD SWITCH Player Request cleanly (never hijack Space during Practice)
            if (bridgeState.switchPlayerRequested) {
              bridgeState.switchPlayerRequested = false;
              var inPracSw = Boolean((cfg && cfg.practiceMode > 0) || bridgeState.practiceActiveDrill > 0);
              var allowSwitch = !inPracSw && (!humanOffense || cfg.playBothSides || !bInst.gmlholder || bInst.gmlholder !== bridgeState.activePlayerId);
              if (allowSwitch) {
                if (!humanOffense) {
                  var nextDef = findNearestDefenderToBall(_inst, bridgeState.activePlayerId);
                  if (nextDef) {
                    bridgeState.activePlayerId = nextDef.id;
                    bridgeState.activePlayerPosLabel = getPlayerPosLabel(Number(nextDef.gmlposition));
                  }
                } else if (cfg.playBothSides) {
                  var ofCycle = collectPlayers(OBJ_PLAYER_OF).filter(function (opC) {
                    var cpC = Number(opC.gmlposition);
                    return cpC === 1 || cpC === 2 || cpC === 3 || cpC === 4;
                  });
                  if (ofCycle.length > 0) {
                    var curIdxC = -1;
                    for (var ciC = 0; ciC < ofCycle.length; ciC++) {
                      if (ofCycle[ciC].id === bridgeState.activePlayerId) { curIdxC = ciC; break; }
                    }
                    var nextOff = ofCycle[(curIdxC + 1) % ofCycle.length];
                    bridgeState.activePlayerId = nextOff.id;
                    bridgeState.activePlayerPosLabel = getPlayerPosLabel(Number(nextOff.gmlposition));
                  }
                }
              }
            }

            var lockedInst = findLockedUserInstance(cfg, _inst);

            if (lockedInst) {
              bridgeState.activePlayerId = lockedInst.id;
              bridgeState.activePlayerX = lockedInst.x;
              bridgeState.activePlayerY = lockedInst.y;
              bridgeState.activePlayerPosLabel = getPlayerPosLabel(Number(lockedInst.gmlposition));
            } else {
              bridgeState.activePlayerId = -4;
              bridgeState.activePlayerPosLabel = '';
            }

            var playKey = [
              _inst.gmlplaystart_time,
              _inst.gmldown,
              _inst.gmlscrimmage,
              _inst.gmlphase,
            ].join('|');
            if (bridgeState.lastPlayKey !== playKey) {
              bridgeState.lastPlayKey = playKey;
              bridgeState.callForBall = false;
              bridgeState.offenseSetReady = false;
              bridgeState.playClockExpiredSnap = false;
              bridgeState.aiHandoffDone = false;
              bridgeState.aiThrowAwayDone = false;
              bridgeState.playBallWasThrown = false;
              bridgeState.playTargetReceiverId = -4;
              bridgeState.aiQbMode = 'DROP';
              bridgeState.qbScramble = false;
              bridgeState.scrambleCheckUsed = false;
              bridgeState.lastScrambleRollAt = 0;
              bridgeState.aiPlayInitAt = now;
              bridgeState.snapOccurredAt = 0;
              bridgeState.aiSnapCadenceMs = cfg.controlMode === 'CPU_VS_CPU' ? 1000 : humanOffense ? 950 : 2200 + Math.random() * 3400;
              var baseRunRate =
                !humanOffense && cfg.opponentTendencies && typeof cfg.opponentTendencies.runRate === 'number'
                  ? cfg.opponentTendencies.runRate
                  : 0.36;
              var downNum = Number(_inst.gmldown) || 1;
              var ydsToGo = Number(_inst.gmlyards) || 10;
              if (downNum === 3 && ydsToGo >= 7) baseRunRate *= 0.35;
              else if (downNum >= 2 && ydsToGo <= 2) baseRunRate = Math.min(0.75, baseRunRate + 0.25);
              var runBias = pos === 'RB' ? 0.52 : (pos === 'WR' || pos === 'TE') ? 0.26 : baseRunRate;
              bridgeState.aiPlayType = Math.random() < runBias ? 'RUN' : 'PASS';
              bridgeState.aiMinReadAt = now + 650;
              bridgeState.aiPocketDeadlineAt = now + 2250; // Deterministic 2.25s 4-stage progression clock
              bridgeState.aiDecisionTime = bridgeState.aiPocketDeadlineAt;
              applyKitToMasterAndControllers(cfg, yyInst(_inst, _other, OBJ_MASTER), _inst);
            }

            var bState = Number(bInst.gmlstate);
            var isTwoMinManual = Boolean(cfg.practiceMode === 4 && cfg.controlMode !== 'CPU_VS_CPU' && !bridgeState.sidelineWatch);
            var needAiQb =
              (!cfg.practiceMode || (cfg.practiceMode === 4 && !isTwoMinManual)) &&
              (cfg.controlMode === 'CPU_VS_CPU' || bridgeState.sidelineWatch || !humanOffense || (pos !== 'QB' && !cfg.playBothSides && cfg.careerMode !== 'COACH'));
            var preSnapNow = isFieldPreSnap(_inst, bInst);

            // Detect exact snap transition (pre-snap -> live play) + check Illegal Motion
            if (bridgeState.lastBallState !== bState) {
              if ((bridgeState.lastBallState === 0 || bridgeState.lastBallState === 1 || bridgeState.lastBallState === 18) && !preSnapNow) {
                bridgeState.snapOccurredAt = now;
                if (bridgeState.twoMinDrill) bridgeState.twoMinSnapSeen = true;
                var curOffPlayT = bridgeState.activeOffensivePlay || (cfg && cfg.activeOffensivePlay);
                if (curOffPlayT && curOffPlayT.trickType) {
                  bridgeState.trickPhase = 1;
                  bridgeState.trickDefBiteUntil = now + 950;
                  bridgeState.trickLateraled = false;
                }
                if (
                  bridgeState.motionSetRequiredUntil > now &&
                  !cfg.practiceMode &&
                  cfg.controlMode !== 'CPU_VS_CPU' &&
                  Number(_inst.gmldown) >= 1 &&
                  Number(_inst.gmldown) <= 4
                ) {
                  bridgeState.motionSetRequiredUntil = 0;
                  bridgeState.motionActiveUntil = 0;
                  triggerStrictPenalty(_inst, {
                    penaltyName: 'ILLEGAL MOTION',
                    foulSide: 'OFFENSE',
                    yards: 5,
                    automaticFirstDown: false,
                    description: 'MOTION RECEIVER DID NOT COME SET BEFORE SNAP (-5 YDS)',
                    isPreSnap: true,
                    isClockFoul: true,
                  });
                }
              }
              bridgeState.lastBallState = bState;
            }

            // Capture 5-second coordinate ring buffer during live play for Instant Replay (low-GC loop)
            if (!preSnapNow && !bridgeState.replayPlaying && Number(_inst.gmlstate) === 2) {
              bridgeState.replayFrameTick += 1;
              var camR = g_pBuiltIn.view_camera && g_pBuiltIn.view_camera[0];
              var recPlayers = [];
              var ofRec = collectPlayers(OBJ_PLAYER_OF);
              for (var rp = 0; rp < ofRec.length; rp++) {
                var rpInst = ofRec[rp];
                recPlayers.push({
                  x: rpInst.x,
                  y: rpInst.y,
                  z: Number(rpInst.gmlz) || 0,
                  spr: rpInst.sprite_index,
                  img: rpInst.image_index,
                  xs: rpInst.image_xscale,
                  ys: rpInst.image_yscale,
                  inst: rpInst,
                });
              }
              var dfRec = collectPlayers(OBJ_PLAYER_DF);
              for (var rp2 = 0; rp2 < dfRec.length; rp2++) {
                var rpInst2 = dfRec[rp2];
                recPlayers.push({
                  x: rpInst2.x,
                  y: rpInst2.y,
                  z: Number(rpInst2.gmlz) || 0,
                  spr: rpInst2.sprite_index,
                  img: rpInst2.image_index,
                  xs: rpInst2.image_xscale,
                  ys: rpInst2.image_yscale,
                  inst: rpInst2,
                });
              }
              bridgeState.replayRing.push({
                camX: camR !== undefined && typeof camera_get_view_x === 'function' ? camera_get_view_x(camR) : Math.max(0, bInst.x - 320),
                camY: camR !== undefined && typeof camera_get_view_y === 'function' ? camera_get_view_y(camR) : 0,
                bx: bInst.x,
                by: bInst.y,
                bh: Number(bInst.gmlheight) || 0,
                players: recPlayers,
              });
              if (bridgeState.replayRing.length > 205) {
                bridgeState.replayRing = bridgeState.replayRing.slice(-165);
              }
            }

            // 2-Phase Trick Plays (Flea Flicker, Halfback Pass, Double Reverse Pass, Hook & Ladder)
            var activeTrickPlay = bridgeState.activeOffensivePlay || (cfg && cfg.activeOffensivePlay);
            if (
              activeTrickPlay &&
              activeTrickPlay.trickType &&
              humanOffense &&
              !preSnapNow &&
              Number(_inst.gmlstate) === 2
            ) {
              var trType = activeTrickPlay.trickType;
              var ofTr = collectPlayers(OBJ_PLAYER_OF);
              var qbTr = null, rbTr = null, wr1Tr = null, wr2Tr = null;
              for (var tri = 0; tri < ofTr.length; tri++) {
                var pTr = ofTr[tri];
                var gpTr = Number(pTr.gmlposition);
                if (gpTr === 1) qbTr = pTr;
                else if (gpTr === 2) rbTr = pTr;
                else if (gpTr === 4) {
                  if (!wr1Tr) wr1Tr = pTr;
                  else if (!wr2Tr) wr2Tr = pTr;
                }
              }
              var trElapsed = now - (bridgeState.snapOccurredAt || now);
              if (trType === 'FLEA_FLICKER' && qbTr && rbTr) {
                if (bridgeState.trickPhase === 1 && bState === 2 && bInst.gmlholder === qbTr.id && trElapsed >= 160) {
                  bridgeState.trickPhase = 2;
                  bridgeState.trickQbId = qbTr.id;
                  if (typeof gml_Script_s_receive_ball === 'function') {
                    gml_Script_s_receive_ball(rbTr, _inst);
                    bInst.gmlholder = rbTr.id;
                    bInst.gmlstate = 2;
                  }
                } else if (bridgeState.trickPhase === 2 && bInst.gmlholder === rbTr.id && trElapsed >= 560) {
                  bridgeState.trickPhase = 3;
                  if (typeof gml_Script_s_receive_ball === 'function') {
                    gml_Script_s_receive_ball(qbTr, _inst);
                    bInst.gmlholder = qbTr.id;
                    bInst.gmlstate = 2;
                    if (typeof gml_Script_s_fieldtxt === 'function') {
                      gml_Script_s_fieldtxt(qbTr, _inst, 'FLEA FLICKER!');
                    }
                  }
                }
              } else if (trType === 'HALFBACK_PASS' && qbTr && rbTr) {
                if (bridgeState.trickPhase === 1 && bInst.gmlholder === qbTr.id && trElapsed >= 200) {
                  bridgeState.trickPhase = 2;
                  if (typeof gml_Script_s_receive_ball === 'function') {
                    gml_Script_s_receive_ball(rbTr, _inst);
                    bInst.gmlholder = rbTr.id;
                    bInst.gmlstate = 2;
                    if (typeof gml_Script_s_fieldtxt === 'function') {
                      gml_Script_s_fieldtxt(rbTr, _inst, 'HB PASS!');
                    }
                  }
                }
              } else if (trType === 'DOUBLE_REVERSE_PASS' && qbTr && (wr2Tr || wr1Tr)) {
                var revTarget = wr2Tr || wr1Tr;
                if (bridgeState.trickPhase === 1 && bInst.gmlholder === qbTr.id && trElapsed >= 240) {
                  bridgeState.trickPhase = 2;
                  if (typeof gml_Script_s_receive_ball === 'function') {
                    gml_Script_s_receive_ball(revTarget, _inst);
                    bInst.gmlholder = revTarget.id;
                    bInst.gmlstate = 2;
                    if (typeof gml_Script_s_fieldtxt === 'function') {
                      gml_Script_s_fieldtxt(revTarget, _inst, 'REVERSE PASS!');
                    }
                  }
                }
              } else if (trType === 'HOOK_AND_LADDER' && !bridgeState.trickLateraled && bInst.gmlholder && bInst.gmlholder !== -4) {
                var hTr = yyInst(_inst, _other, bInst.gmlholder);
                var trailerTr = (hTr && wr1Tr && hTr.id === wr1Tr.id) ? (rbTr || wr2Tr) : (wr2Tr || rbTr);
                if (hTr && trailerTr && hTr.id !== qbTr?.id && (Number(bInst.gmlstate) === 5 || Number(bInst.gmlstate) === 9)) {
                  if (Math.hypot(hTr.x - trailerTr.x, hTr.y - trailerTr.y) <= 68 && trElapsed >= 850) {
                    bridgeState.trickLateraled = true;
                    if (typeof gml_Script_s_receive_ball === 'function') {
                      gml_Script_s_receive_ball(trailerTr, _inst);
                      bInst.gmlholder = trailerTr.id;
                      if (typeof gml_Script_s_fieldtxt === 'function') {
                        gml_Script_s_fieldtxt(trailerTr, _inst, 'HOOK & LADDER!');
                      }
                    }
                  }
                }
              }
            }

            // Non-QB human offense waits for SET button; CPU offense snaps dynamically (1.0s in CPU_VS_CPU) ONLY when no decision modal is open
            var decisionModalOpenNow = Boolean(
              hasNativePopupOpen() ||
              bridgeState.fourthDownPending ||
              bridgeState.thirdDownPending ||
              bridgeState.awaitingConversionChoice ||
              bridgeState.pendingPenalty ||
              bridgeState.enginePaused
            );
            if (!decisionModalOpenNow && needAiQb && preSnapNow && now >= bridgeState.simBufferUntil) {
              if (bridgeState.playbookOpen || bridgeState.motionActiveUntil > now) {
                bridgeState.aiPlayInitAt = now;
              } else {
                var readyForAiSnap = false;
                if (cfg.controlMode === 'CPU_VS_CPU') {
                  readyForAiSnap = now - bridgeState.aiPlayInitAt >= 1000;
                } else if (humanOffense && pos !== 'QB' && cfg.careerMode !== 'COACH') {
                  readyForAiSnap = Boolean(bridgeState.offenseSetReady) || now - bridgeState.aiPlayInitAt >= 2500;
                } else {
                  readyForAiSnap = now - bridgeState.aiPlayInitAt >= bridgeState.aiSnapCadenceMs;
                }
                var userForcedSnap =
                  !humanOffense &&
                  cfg.controlMode !== 'CPU_VS_CPU' &&
                  bridgeState.keys.actionPressed &&
                  !bridgeState.keys.switchPressed &&
                  now >= bridgeState.simBufferUntil;
                if (readyForAiSnap || userForcedSnap) {
                  bridgeState.offenseSetReady = false;
                  bridgeState.playClockExpiredSnap = false;
                  bridgeState.snapOccurredAt = now;
                  bridgeState.aiPlayInitAt = now;
                  bridgeState.scrambleCheckUsed = false;
                  bridgeState.qbScramble = false;
                  bridgeState.aiMinReadAt = now + (bridgeState.aiPlayType === 'RUN' ? 280 : 650);
                  bridgeState.aiPocketDeadlineAt = now + 2250;
                  _inst.gmlplay_start = g_pBuiltIn.get_current_time();
                  bInst.gmlstate = 2; // Live snap!
                  bInst.gmldragdist = 0;
                  bState = 2;
                  if (typeof gml_Script_s_sound_bounce === 'function') {
                    try { gml_Script_s_sound_bounce(bInst, _inst); } catch (e) {}
                  }
                }
              }
            }

            // Automated AI QB Pocket & Handoff Orchestrator when ball is held by AI QB
            if (needAiQb && bState === 2 && bInst.gmlholder && bInst.gmlholder !== -4) {
              var qb = null;
              var ofList = collectPlayers(OBJ_PLAYER_OF);
              var rb = null;
              var targets = [];
              var driveDir = Number(_inst.gmldrivedir) || 1;
              for (var i = 0; i < ofList.length; i++) {
                var p = ofList[i];
                if (p.id === bInst.gmlholder || Number(p.gmlposition) === 1) qb = p;
                if (Number(p.gmlposition) === 2) rb = p;
                if (Number(p.gmlposition) === 2 || Number(p.gmlposition) === 3 || Number(p.gmlposition) === 4) {
                  targets.push(p);
                }
              }

              if (qb) {
                var elapsedSinceSnap = now - (bridgeState.snapOccurredAt || bridgeState.aiPlayInitAt);
                if (elapsedSinceSnap > 220 && typeof gml_Script_s_set_anim === 'function') {
                  gml_Script_s_set_anim(qb, _inst, 11);
                }

                var dfList = collectPlayers(OBJ_PLAYER_DF);
                var minDefDist = 999;
                var nearestDef = null;
                for (var di = 0; di < dfList.length; di++) {
                  var d = dfList[di];
                  var dd = Math.hypot(d.x - qb.x, d.y - qb.y);
                  if (dd < minDefDist) {
                    minDefDist = dd;
                    nearestDef = d;
                  }
                }

                // 1) Clean RUN Handoff Mesh (QB & RB meet smoothly at mesh point before transferring ball)
                if (bridgeState.aiPlayType === 'RUN' && rb && !bridgeState.aiHandoffDone) {
                  var meshDist = Math.hypot(qb.x - rb.x, qb.y - rb.y);
                  var meshTargetX = (qb.x + rb.x) * 0.5;
                  var meshTargetY = rb.y;
                  qb.gmljdir = ((Math.atan2(-(meshTargetY - qb.y), meshTargetX - qb.x) * 180) / Math.PI + 360) % 360;
                  qb.gmljforce = meshDist > 18 ? 0.88 : 0.25;

                  if (meshDist <= 22 || elapsedSinceSnap >= 720) {
                    bridgeState.aiHandoffDone = true;
                    _inst.gmlrunning_play = true;
                    _inst.gmlplay_start = g_pBuiltIn.get_current_time();
                    if (typeof gml_Script_s_set_anim === 'function') {
                      gml_Script_s_set_anim(qb, _inst, 12);
                    }
                    if (typeof gml_Script_s_sound_throw === 'function') {
                      gml_Script_s_sound_throw(qb, _inst);
                    }
                    if (typeof gml_Script_s_receive_ball === 'function') {
                      gml_Script_s_receive_ball(rb, _inst);
                      bInst.gmlholder = rb.id;
                    } else {
                      bInst.gmlstate = 19;
                    }
                  }
                } else {
                  // 2) PASS Play: Pocket Drop + Subtle 1.2-yd (24px) Climb + Step Up vs Edge Rush
                  var scrimX = Number(_inst.gmlx_scrim) || qb.x;
                  var climbPx = elapsedSinceSnap >= 950 ? 24 : 0; // Subtle 1.2-yard pocket climb
                  var pocketHomeX = scrimX - (124 - climbPx) * driveDir;
                  var pocketHomeY = Number(_inst.gmly_scrim) || 300;
                  var minPocketBackX = scrimX - 96 * driveDir;
                  var inFrontOfPocket = driveDir === 1 ? qb.x > minPocketBackX : qb.x < minPocketBackX;
                  if (elapsedSinceSnap < 650 || inFrontOfPocket) {
                    qb.gmljdir = driveDir === 1 ? 180 : 0;
                    qb.gmljforce = elapsedSinceSnap < 650 ? 0.80 : 0.45;
                  } else if (nearestDef && minDefDist < 54) {
                    var awayX = qb.x - nearestDef.x;
                    var awayY = qb.y - nearestDef.y;
                    var stepFwd = (nearestDef.x - qb.x) * driveDir <= 0 ? 14 : -10;
                    var evadeX = stepFwd * driveDir;
                    var latSign = qb.y < 185 ? 1 : qb.y > 415 ? -1 : awayY >= 0 ? 1 : -1;
                    var evadeY = Math.abs(awayY) < 6 ? latSign * 18 : Math.max(-24, Math.min(24, awayY * 1.1));
                    qb.gmljdir = ((Math.atan2(-evadeY, evadeX) * 180) / Math.PI + 360) % 360;
                    qb.gmljforce = 0.52;
                  } else if (Math.hypot(pocketHomeX - qb.x, pocketHomeY - qb.y) > 10) {
                    qb.gmljdir = ((Math.atan2(-(pocketHomeY - qb.y), pocketHomeX - qb.x) * 180) / Math.PI + 360) % 360;
                    qb.gmljforce = 0.36;
                  } else {
                    qb.gmljforce = 0;
                  }

                  var diffLvQ = cfg && typeof cfg.difficulty === 'number' ? cfg.difficulty : 0;
                  var effDiffQ = diffLvQ === 0 ? 2 : diffLvQ;
                  var possTeamIdxQ = Number(_inst.gmlpossession) === 1 ? 1 : 0;
                  var qbSkill = _inst.gmlteam_offense ? (Number(_inst.gmlteam_offense[possTeamIdxQ]) || 6) : 6;
                  var qbSpeed = 5;
                  try {
                    if (qb.gmlpmap && typeof ds_map_find_value === 'function') {
                      var mSkl = Number(ds_map_find_value(qb.gmlpmap, 'skill'));
                      var mSpd = Number(ds_map_find_value(qb.gmlpmap, 'speed'));
                      if (isFinite(mSkl) && mSkl > 0) qbSkill = mSkl;
                      if (isFinite(mSpd) && mSpd > 0) qbSpeed = mSpd;
                    }
                  } catch (qe) {}
                  qbSkill = Math.max(1, Math.min(10, qbSkill));
                  qbSpeed = Math.max(1, Math.min(10, qbSpeed));

                  var passAggr = !humanOffense && cfg && cfg.opponentTendencies && typeof cfg.opponentTendencies.passAggression === 'number'
                    ? cfg.opponentTendencies.passAggression
                    : 0.55;
                  var curDown = Number(_inst.gmldown) || 1;
                  var rusherDist = minDefDist;
                  var heavyPressure = (rusherDist < (effDiffQ >= 3 ? 32 : 26) && elapsedSinceSnap > 950) || (rusherDist < 22 && elapsedSinceSnap > 600);
                  var pocketExpired = elapsedSinceSnap >= 2150 || now >= bridgeState.aiPocketDeadlineAt;
                  var readyToScan = elapsedSinceSnap >= 420 || bridgeState.callForBall || heavyPressure || rusherDist < 26;

                  if (readyToScan && targets.length > 0) {
                    var ordered = targets.slice().sort(function (a, b) {
                      if (bridgeState.callForBall && lockedInst) {
                        if (a.id === lockedInst.id && b.id !== lockedInst.id) return -1;
                        if (b.id === lockedInst.id && a.id !== lockedInst.id) return 1;
                      }
                      var pa = Number(a.gmlposition) === 4 ? 1 : Number(a.gmlposition) === 3 ? 2 : 3;
                      var pb = Number(b.gmlposition) === 4 ? 1 : Number(b.gmlposition) === 3 ? 2 : 3;
                      return pa - pb;
                    });
                    // 4-Stage Deterministic Progression: 0.65-1.25s primary, 1.25-1.85s progression, 1.85-2.25s checkdown/scramble/throwaway
                    var maxReads = elapsedSinceSnap < 1250 ? Math.min(ordered.length, 2) : ordered.length;
                    if (heavyPressure || pocketExpired || bridgeState.callForBall || rusherDist < 24) {
                      maxReads = ordered.length;
                    }

                    var predictReceiverAlongRoute = function (recv, frames, fallVx, fallVy) {
                      var linX = recv.x + fallVx * frames;
                      var linY = recv.y + fallVy * frames;
                      var curSpd = Math.hypot(fallVx, fallVy);
                      if (!isFinite(curSpd) || curSpd < 1.1) curSpd = Math.max(1.5, Math.min(3.4, Number(recv.speed) || 2.15));
                      var budget = curSpd * frames;
                      var hasPath = typeof path_exists === 'function' && yyGetBool(path_exists(recv.gmlmy_route)) && typeof path_get_number === 'function';
                      if (!hasPath) {
                        return { x: linX, y: linY, endDirX: curSpd > 0.2 ? fallVx / curSpd : driveDir, endDirY: curSpd > 0.2 ? fallVy / curSpd : 0, nearBreak: false };
                      }
                      var numPts = path_get_number(recv.gmlmy_route);
                      if (!numPts || numPts <= 0) {
                        return { x: linX, y: linY, endDirX: curSpd > 0.2 ? fallVx / curSpd : driveDir, endDirY: curSpd > 0.2 ? fallVy / curSpd : 0, nearBreak: false };
                      }
                      var curPt = Math.max(0, Number(recv.gmlmy_route_point) || 0);
                      var startX = isFinite(Number(recv.gmlmy_route_startx)) ? Number(recv.gmlmy_route_startx) : recv.x;
                      var startY = isFinite(Number(recv.gmlmy_route_starty)) ? Number(recv.gmlmy_route_starty) : recv.y;
                      var simX = recv.x;
                      var simY = recv.y;
                      var lastDx = curSpd > 0.2 ? fallVx / curSpd : driveDir;
                      var lastDy = curSpd > 0.2 ? fallVy / curSpd : 0;

                      for (var pi = curPt; pi < numPts; pi++) {
                        var wx = startX + path_get_point_x(recv.gmlmy_route, pi);
                        var rawPy = path_get_point_y(recv.gmlmy_route, pi);
                        var wy = startY > 300 ? startY - rawPy : startY + rawPy;
                        var sdx = wx - simX;
                        var sdy = wy - simY;
                        var segLen = Math.hypot(sdx, sdy);
                        if (segLen > 0.5) {
                          lastDx = sdx / segLen;
                          lastDy = sdy / segLen;
                        }
                        if (segLen >= budget) {
                          if (segLen > 0.001) {
                            simX += (sdx / segLen) * budget;
                            simY += (sdy / segLen) * budget;
                          }
                          budget = 0;
                          break;
                        }
                        simX = wx;
                        simY = wy;
                        budget -= segLen;
                      }

                      if (budget > 0.5) {
                        var ed = Number(recv.gmlmy_route_end_dir);
                        var tanX = lastDx;
                        var tanY = lastDy;
                        if (isFinite(ed) && ed < 900) {
                          var rad = (ed * Math.PI) / 180;
                          tanX = Math.cos(rad);
                          tanY = -Math.sin(rad);
                        }
                        simX += tanX * budget;
                        simY += tanY * budget;
                        lastDx = tanX;
                        lastDy = tanY;
                      }

                      // High-skill QBs anticipate exact route waypoints; lower skill QBs lag slightly toward linear tangent
                      var routeAntic = qbSkill >= 6 ? 1.0 : qbSkill >= 4 ? 0.78 : 0.55;
                      return {
                        x: linX + (simX - linX) * routeAntic,
                        y: linY + (simY - linY) * routeAntic,
                        endDirX: lastDx,
                        endDirY: lastDy,
                        nearBreak: curPt >= Math.max(1, numPts - 2),
                      };
                    };

                    // Project a defender's (x, y) at frame t: initial velocity coast then closing break toward ball landing spot
                    var projectDefenderAtTick = function (defObj, t, aimX, aimY) {
                      var dvx = typeof defObj.__rbVx === 'number' ? defObj.__rbVx : (Number(defObj.hspeed) || 0);
                      var dvy = typeof defObj.__rbVy === 'number' ? defObj.__rbVy : (Number(defObj.vspeed) || 0);
                      var curSpd = Math.hypot(dvx, dvy);
                      var dMaxSpd = effDiffQ >= 4 ? 2.45 : effDiffQ === 3 ? 2.25 : effDiffQ === 2 ? 2.0 : 1.75;
                      if (curSpd > dMaxSpd) {
                        dvx = (dvx / curSpd) * dMaxSpd;
                        dvy = (dvy / curSpd) * dMaxSpd;
                      }
                      var reactFrames = Math.min(t, 4);
                      var px = defObj.x + dvx * reactFrames;
                      var py = defObj.y + dvy * reactFrames;
                      var chaseFrames = Math.max(0, t - 4);
                      if (chaseFrames > 0) {
                        var toAimX = aimX - px;
                        var toAimY = aimY - py;
                        var toAimDist = Math.hypot(toAimX, toAimY);
                        var closeRange = effDiffQ >= 3 ? 165 : 135;
                        if (toAimDist <= closeRange && toAimDist > 0.5) {
                          var step = Math.min(toAimDist, dMaxSpd * chaseFrames);
                          px += (toAimX / toAimDist) * step;
                          py += (toAimY / toAimDist) * step;
                        } else if (toAimDist > closeRange) {
                          // Deeper defenders drift partly with momentum and partly converge
                          var driftX = px + dvx * chaseFrames * 0.65;
                          var driftY = py + dvy * chaseFrames * 0.65;
                          var remX = aimX - driftX;
                          var remY = aimY - driftY;
                          var remD = Math.hypot(remX, remY);
                          if (remD > 0.5) {
                            var convStep = Math.min(remD, dMaxSpd * 0.45 * chaseFrames);
                            driftX += (remX / remD) * convStep;
                            driftY += (remY / remD) * convStep;
                          }
                          px = driftX;
                          py = driftY;
                        }
                      }
                      return { x: px, y: py };
                    };

                    var evaluateThrowCandidate = function (cand, aimX, aimY, predAtArrive, traj) {
                      var T = traj.flightFrames;
                      var recDist = Math.hypot(predAtArrive.x - aimX, predAtArrive.y - aimY);

                      // Evaluate all defenders at arrival (both projected AND stationary) + mid-flight occlusion
                      var d1 = 999;
                      var d2 = 999;
                      var d1Def = null;
                      var d1ArrPos = null;
                      var crowd45 = 0;
                      var crowd75 = 0;
                      var crowd105 = 0;

                      for (var dj = 0; dj < dfList.length; dj++) {
                        var defObj = dfList[dj];
                        var pArr = projectDefenderAtTick(defObj, T, aimX, aimY);
                        var distProj = Math.hypot(pArr.x - aimX, pArr.y - aimY);
                        var distStatic = Math.hypot(defObj.x - aimX, defObj.y - aimY);
                        var effD = Math.min(distProj, distStatic * 0.96);
                        if (effD < d1) {
                          d2 = d1;
                          d1 = effD;
                          d1Def = defObj;
                          d1ArrPos = pArr;
                        } else if (effD < d2) {
                          d2 = effD;
                        }
                        if (effD <= 45) crowd45++;
                        if (effD <= 75) crowd75++;
                        if (effD <= 105) crowd105++;
                      }

                      // Determine if primary defender is trailing or merely running alongside (not undercutting in front!)
                      var defAheadOfRec = d1ArrPos ? (d1ArrPos.x - predAtArrive.x) * driveDir : -99;
                      var defLatOffset = d1ArrPos ? Math.abs(d1ArrPos.y - aimY) : 99;
                      var isBehindDef = d1Def ? (defAheadOfRec <= 2 || (d1Def.x - cand.x) * driveDir <= 2) : true;
                      var isAlongsideDef = !isBehindDef && d1Def !== null && defAheadOfRec <= 10 && (defLatOffset >= 9 || Math.abs(d1Def.y - cand.y) >= 10);
                      var trailingOrAlongside = isBehindDef || isAlongsideDef;

                      // Check ball flight path frame-by-frame against intervening defender trajectories
                      var laneMinDist = 999;
                      var jumpRiskDist = 999;
                      for (var pi = 0; pi < traj.points.length; pi++) {
                        var bPt = traj.points[pi];
                        var qbDist = Math.hypot(bPt.x - qb.x, bPt.y - qb.y);
                        if (qbDist < 96) continue; // GML ignores defense collision < 100px from QB
                        if (bPt.h > 58) continue;
                        var distToAim = Math.hypot(bPt.x - aimX, bPt.y - aimY);
                        for (var dj2 = 0; dj2 < dfList.length; dj2++) {
                          // Do not double-penalize a trailing/alongside DB right at the catch point as a passing-lane block
                          if (dfList[dj2] === d1Def && trailingOrAlongside && distToAim < 26) continue;
                          var dPosT = projectDefenderAtTick(dfList[dj2], bPt.t, aimX, aimY);
                          var bDefDist = Math.hypot(dPosT.x - bPt.x, dPosT.y - bPt.y);
                          if (bPt.h <= 34 && bDefDist < laneMinDist) laneMinDist = bDefDist;
                          if (bPt.h <= 56 && bDefDist < jumpRiskDist) jumpRiskDist = bDefDist;
                        }
                      }

                      // 1. Receiver arrival probability
                      var pRec = recDist <= 14 ? 1.0 : Math.max(0.14, 1.0 - (recDist - 14) / 28);

                      // 2. Primary 1-on-1 coverage contest probability + open-space cushion (20px = 1 yard)
                      // Explicitly rewards open space/cushion even when a receiver didn't vertically beat his DB!
                      var openSpaceCushion = Math.max(0, Math.min(48, d1));
                      var pPrimary;
                      if (trailingOrAlongside) {
                        if (d1 <= 10) pPrimary = 0.48;
                        else if (d1 < 16) pPrimary = 0.62 + (d1 - 10) * 0.036;
                        else if (d1 < 24) pPrimary = 0.82 + (d1 - 16) * 0.022;
                        else pPrimary = Math.min(0.99, 0.95 + (d1 - 24) * 0.005);
                        if (isBehindDef && d1 >= 12) {
                          pPrimary = Math.min(0.99, pPrimary + 0.05);
                        }
                      } else {
                        var isUnderneathThrow = ((aimX - (Number(_inst.gmlx_scrim) || qb.x)) * driveDir) <= 260;
                        if (d1 <= 10) pPrimary = isUnderneathThrow ? 0.64 : 0.44;
                        else if (d1 < 16) pPrimary = (isUnderneathThrow ? 0.77 : 0.62) + (d1 - 10) * 0.026;
                        else if (d1 < 24) pPrimary = 0.80 + (d1 - 16) * 0.022;
                        else pPrimary = Math.min(0.98, 0.92 + (d1 - 24) * 0.006);
                      }
                      if (openSpaceCushion >= 20) {
                        pPrimary = Math.min(0.99, pPrimary + Math.min(0.14, (openSpaceCushion - 18) * 0.007));
                      }

                      // 3. Multi-defender crowding penalty
                      var crowdMult = 1.0;
                      if (crowd45 >= 2) crowdMult *= 0.28;
                      if (crowd75 === 2) crowdMult *= 0.85;
                      else if (crowd75 === 3) crowdMult *= 0.12;
                      else if (crowd75 >= 4) crowdMult *= 0.02;
                      if (crowd105 === 3) crowdMult *= 0.70;
                      else if (crowd105 >= 4) crowdMult *= 0.08;
                      if (d2 < 26) crowdMult *= 0.72;

                      // 4. Trajectory path occlusion penalty (avoid deep throws over lurking LBs/safeties)
                      var laneMult = 1.0;
                      if (laneMinDist < 14) laneMult = 0.05;
                      else if (laneMinDist < 24) laneMult = 0.50 + (laneMinDist - 14) * 0.048;
                      if (jumpRiskDist < 16) laneMult *= 0.64;

                      // 5. Sideline safety factor
                      var boundMult = aimY < 162 || aimY > 438 ? 0.90 : 1.0;

                      var catchProb = Math.max(
                        0,
                        Math.min(0.99, pRec * pPrimary * crowdMult * laneMult * boundMult * (0.95 + qbSkill * 0.006))
                      );

                      var estYdsHere = ((aimX - (Number(_inst.gmlx_scrim) || qb.x)) * driveDir) / 20;
                      var hardUnsafe =
                        crowd75 >= 3 ||
                        crowd105 >= 4 ||
                        (crowd45 >= 2 && d1 < 22) ||
                        laneMinDist < 14 ||
                        (estYdsHere > 12 && laneMinDist < 14) ||
                        (!trailingOrAlongside && d1 < 8 && estYdsHere > 18);

                      return {
                        cand: cand,
                        aimX: aimX,
                        aimY: aimY,
                        traj: traj,
                        d1: d1,
                        d2: d2,
                        d1Def: d1Def,
                        crowd45: crowd45,
                        crowd75: crowd75,
                        crowd105: crowd105,
                        laneMinDist: laneMinDist,
                        trailingDef: isBehindDef,
                        trailingOrAlongside: trailingOrAlongside,
                        catchProb: catchProb,
                        hardUnsafe: hardUnsafe,
                      };
                    };

                    var bestOpen = null;
                    var bestOpenScore = -99999;
                    var checkdown = null;
                    var bestCheckScore = -99999;
                    var bestAnyEval = null;
                    var bestAnyScore = -99999;
                    var maxCatchProb = 0;

                    var minProbReq = 0.13;

                    for (var ti = 0; ti < maxReads; ti++) {
                      var cand = ordered[ti];
                      if (cand.y < 152 || cand.y > 448 || cand.x < 185 || cand.x > 2415) continue;
                      var forwardDelta = (cand.x - qb.x) * driveDir;
                      var isRbOrTeCheck = Number(cand.gmlposition) === 2 || Number(cand.gmlposition) === 3;
                      if (forwardDelta < (isRbOrTeCheck ? 2 : 10)) continue;

                      var rvx = typeof cand.__rbVx === 'number' && Math.abs(cand.__rbVx) > 0.01 ? cand.__rbVx : (Number(cand.hspeed) || 0);
                      var rvy = typeof cand.__rbVy === 'number' && Math.abs(cand.__rbVy) > 0.01 ? cand.__rbVy : (Number(cand.vspeed) || 0);

                      var minForwardX = Math.max(
                        driveDir === 1 ? qb.x + 10 : 240,
                        driveDir === 1 ? (Number(_inst.gmlx_scrim) || qb.x) + 2 : 240
                      );
                      var maxForwardX = driveDir === 1 ? 2365 : Math.min(qb.x - 10, (Number(_inst.gmlx_scrim) || qb.x) - 2);

                      // Fixed-point convergence between ball flight time & receiver route position
                      var baseAimX = cand.x;
                      var baseAimY = cand.y;
                      var baseTraj = null;
                      var predMeta = { x: cand.x, y: cand.y, endDirX: driveDir, endDirY: 0, nearBreak: false };
                      for (var itLead = 0; itLead < 4; itLead++) {
                        baseTraj = simulateThrowTrajectory(qb.x, qb.y, baseAimX, baseAimY);
                        predMeta = predictReceiverAlongRoute(cand, baseTraj.flightFrames, rvx, rvy);
                        baseAimX = driveDir === 1
                          ? Math.max(minForwardX, Math.min(2365, predMeta.x))
                          : Math.min(maxForwardX, Math.max(235, predMeta.x));
                        baseAimY = Math.max(158, Math.min(442, predMeta.y));
                      }
                      baseTraj = simulateThrowTrajectory(qb.x, qb.y, baseAimX, baseAimY);
                      predMeta = predictReceiverAlongRoute(cand, baseTraj.flightFrames, rvx, rvy);

                      var throwDistBase = Math.hypot(baseAimX - qb.x, baseAimY - qb.y);
                      if (throwDistBase > 440 || throwDistBase < 18) continue;

                      // Find nearest defender to receiver right now and near predicted catch spot
                      var nearDefY = null;
                      var nearDefDist = 999;
                      var nearDefNow = null;
                      var nearDefNowDist = 999;
                      var safetyAhead = false;
                      for (var nd = 0; nd < dfList.length; nd++) {
                        var ndObj = dfList[nd];
                        var ndDist = Math.hypot(ndObj.x - baseAimX, ndObj.y - baseAimY);
                        if (ndDist < nearDefDist) {
                          nearDefDist = ndDist;
                          nearDefY = ndObj.y;
                        }
                        var ndNow = Math.hypot(ndObj.x - cand.x, ndObj.y - cand.y);
                        if (ndNow < nearDefNowDist) {
                          nearDefNowDist = ndNow;
                          nearDefNow = ndObj;
                        }
                        if ((ndObj.x - baseAimX) * driveDir > 4 && (ndObj.x - baseAimX) * driveDir < 82 && Math.abs(ndObj.y - baseAimY) < 38) {
                          safetyAhead = true;
                        }
                      }

                      // Evaluate candidate aim offsets around the route spot (exact lead, leverage cushion, underneath curl/comeback, in-stride)
                      var aimOffsets = [{ ox: 0, oy: 0 }];
                      if (nearDefY !== null && nearDefDist < 90) {
                        var awaySign = baseAimY >= nearDefY ? 1 : -1;
                        aimOffsets.push({ ox: 0, oy: awaySign * 12 });
                      }
                      if (safetyAhead || nearDefDist < 42 || predMeta.endDirX * driveDir < 0.2) {
                        aimOffsets.push({ ox: -7 * driveDir, oy: 0 });
                      } else if (predMeta.endDirX * driveDir > 0.5 && qbSkill >= 5) {
                        aimOffsets.push({ ox: 8 * driveDir, oy: 0 });
                      }
                      if (Math.abs(predMeta.endDirY) > 0.35) {
                        aimOffsets.push({ ox: Math.round(predMeta.endDirX * 7), oy: Math.round(predMeta.endDirY * 10) });
                      }

                      var bestEvalForCand = null;
                      for (var oi = 0; oi < aimOffsets.length; oi++) {
                        var candAimX = driveDir === 1
                          ? Math.max(minForwardX, Math.min(2365, baseAimX + aimOffsets[oi].ox))
                          : Math.min(maxForwardX, Math.max(235, baseAimX + aimOffsets[oi].ox));
                        var candAimY = Math.max(158, Math.min(442, baseAimY + aimOffsets[oi].oy));
                        var candDist = Math.hypot(candAimX - qb.x, candAimY - qb.y);
                        if (candDist > 440 || candDist < 18) continue;
                        var candTraj = oi === 0 ? baseTraj : simulateThrowTrajectory(qb.x, qb.y, candAimX, candAimY);
                        var candPred = oi === 0 ? predMeta : predictReceiverAlongRoute(cand, candTraj.flightFrames, rvx, rvy);
                        var ev = evaluateThrowCandidate(cand, candAimX, candAimY, candPred, candTraj);
                        var evQuality = ev.catchProb - (ev.hardUnsafe ? 0.35 : 0);
                        var bestQuality = bestEvalForCand ? (bestEvalForCand.catchProb - (bestEvalForCand.hardUnsafe ? 0.35 : 0)) : -99;
                        if (!bestEvalForCand || evQuality > bestQuality) {
                          bestEvalForCand = ev;
                        }
                      }
                      if (!bestEvalForCand) continue;

                      if (bestEvalForCand.catchProb > maxCatchProb) {
                        maxCatchProb = bestEvalForCand.catchProb;
                      }

                      var isUserTarget = lockedInst && cand.id === lockedInst.id;
                      var userHasSep = Math.max(nearDefNowDist, bestEvalForCand.d1) >= 16; // >= 0.8 yards (20px = 1 yd)
                      var userHasUnderneathLev = nearDefNow ? (nearDefNow.x - cand.x) * driveDir >= 4 : false;
                      var userHasInsideLev = nearDefNow ? Math.abs(cand.y - 300) + 4 < Math.abs(nearDefNow.y - 300) : false;
                      var userHasRouteBreakLev = nearDefNow ? (Math.abs(predMeta.endDirY) > 0.35 && predMeta.endDirY * (cand.y - nearDefNow.y) >= 0) : false;
                      var userHasLeverage = userHasSep || userHasUnderneathLev || userHasInsideLev || userHasRouteBreakLev;

                      var canThrowHere = !bestEvalForCand.hardUnsafe && bestEvalForCand.catchProb >= minProbReq;

                      // Primary ranking = highest catch probability + open-space cushion + strong underneath/checkdown preference
                      var gainedYdsEst = ((bestEvalForCand.aimX - (Number(_inst.gmlx_scrim) || qb.x)) * driveDir) / 20;
                      var isUnderneathWindow = gainedYdsEst >= 0.5 && gainedYdsEst <= 14 && bestEvalForCand.laneMinDist >= 14;
                      var spaceBonus = bestEvalForCand.d1 >= 18 ? Math.min(18, (bestEvalForCand.d1 - 16) * 0.9) : 0;
                      var sc =
                        bestEvalForCand.catchProb * 100 +
                        spaceBonus +
                        (isUnderneathWindow && bestEvalForCand.catchProb >= 0.42 ? 20 : 0) +
                        (bestEvalForCand.catchProb >= 0.56 ? Math.min(8, Math.max(-1, gainedYdsEst * 0.35)) : 0) +
                        (bestEvalForCand.trailingOrAlongside && bestEvalForCand.d1 >= 14 ? 5 : 0) +
                        (passAggr > 0.68 && bestEvalForCand.catchProb >= 0.60 && gainedYdsEst >= 10 ? 3 : 0);
                      if (isUserTarget && canThrowHere && (userHasLeverage || bridgeState.callForBall)) {
                        sc += bridgeState.callForBall ? 28 : 16;
                      }

                      if (canThrowHere && sc > bestOpenScore) {
                        bestOpenScore = sc;
                        bestOpen = bestEvalForCand;
                      }

                      // Track best available contested receiver for 4th-down must-make situations
                      var anySc =
                        bestEvalForCand.catchProb * 100 +
                        spaceBonus * 0.7 +
                        (isUnderneathWindow ? 14 : 0) +
                        (isUserTarget && userHasLeverage ? 12 : 0) -
                        (bestEvalForCand.crowd75 >= 4 ? 30 : bestEvalForCand.crowd75 >= 3 ? 12 : 0);
                      if (anySc > bestAnyScore) {
                        bestAnyScore = anySc;
                        bestAnyEval = bestEvalForCand;
                      }

                      // RB/TE Checkdown & underneath safety valve (up to 13 yds underneath, accepts open space)
                      if (
                        (isRbOrTeCheck || gainedYdsEst <= 13) &&
                        bestEvalForCand.crowd75 <= 2 &&
                        bestEvalForCand.crowd105 <= 3 &&
                        bestEvalForCand.laneMinDist >= 12 &&
                        bestEvalForCand.catchProb >= 0.20
                      ) {
                        var checkSc =
                          bestEvalForCand.catchProb * 100 +
                          spaceBonus * 0.8 +
                          (isRbOrTeCheck ? 20 : 14) +
                          (isUserTarget && userHasLeverage ? 12 : 0);
                        if (checkSc > bestCheckScore) {
                          bestCheckScore = checkSc;
                          checkdown = bestEvalForCand;
                        }
                      }
                    }

                    var chosenEval = bestOpen;

                    if (
                      checkdown &&
                      checkdown.catchProb >= 0.42 &&
                      (!chosenEval || (chosenEval.catchProb < 0.62 && elapsedSinceSnap > 420) || (heavyPressure && checkdown.d1 >= 14))
                    ) {
                      chosenEval = checkdown;
                    } else if (!chosenEval && checkdown && (elapsedSinceSnap > 440 || heavyPressure || pocketExpired || rusherDist < 28)) {
                      chosenEval = checkdown;
                    }

                    // If user WR/TE/RB calls for ball in 1-on-1 (NEVER into triple/quadruple coverage!), honor >= 0.16 throws
                    if (
                      !chosenEval &&
                      lockedInst &&
                      (pos === 'WR' || pos === 'TE' || pos === 'RB') &&
                      bridgeState.callForBall &&
                      (lockedInst.x - qb.x) * driveDir >= 6 &&
                      lockedInst.y >= 152 &&
                      lockedInst.y <= 448
                    ) {
                      var uVx = typeof lockedInst.__rbVx === 'number' ? lockedInst.__rbVx : (Number(lockedInst.hspeed) || 0);
                      var uVy = typeof lockedInst.__rbVy === 'number' ? lockedInst.__rbVy : (Number(lockedInst.vspeed) || 0);
                      var uTraj0 = simulateThrowTrajectory(qb.x, qb.y, lockedInst.x, lockedInst.y);
                      var uPred = predictReceiverAlongRoute(lockedInst, uTraj0.flightFrames, uVx, uVy);
                      var uAimX = driveDir === 1
                        ? Math.max(qb.x + 12, Math.min(2365, uPred.x))
                        : Math.min(qb.x - 12, Math.max(235, uPred.x));
                      var uAimY = Math.max(158, Math.min(442, uPred.y));
                      var uTraj = simulateThrowTrajectory(qb.x, qb.y, uAimX, uAimY);
                      var uEval = evaluateThrowCandidate(lockedInst, uAimX, uAimY, uPred, uTraj);
                      if (uEval.crowd75 < 3 && uEval.crowd105 < 4 && uEval.laneMinDist >= 12 && uEval.catchProb >= 0.16) {
                        chosenEval = uEval;
                      }
                    }

                    // Multi-lane scramble check whenever downfield reads are covered (requires >= 50px / 2.5 yds open lane)
                    var scrambleLaneOffsets = [0, -40, 40, -76, 76];
                    var bestScrambleLaneY = null;
                    var bestLaneScore = -999;
                    for (var sli = 0; sli < scrambleLaneOffsets.length; sli++) {
                      var laneY = Math.max(175, Math.min(425, qb.y + scrambleLaneOffsets[sli]));
                      var laneBlocked = false;
                      var laneMinOpp = 999;
                      for (var lj = 0; lj < dfList.length; lj++) {
                        var ld = dfList[lj];
                        var ahead = (ld.x - qb.x) * driveDir;
                        if (ahead > -4 && ahead < 50 && Math.abs(ld.y - laneY) < 18) {
                          laneBlocked = true;
                          break;
                        }
                        var midLaneY = (qb.y + laneY) * 0.5;
                        if (ahead > -4 && ahead < 30 && Math.abs(ld.y - midLaneY) < 16) {
                          laneBlocked = true;
                          break;
                        }
                        if (ahead > -6 && ahead < 90) {
                          laneMinOpp = Math.min(laneMinOpp, Math.hypot(ld.x - (qb.x + 40 * driveDir), ld.y - laneY));
                        }
                      }
                      if (!laneBlocked) {
                        var laneScore = laneMinOpp - Math.abs(scrambleLaneOffsets[sli]) * 0.15;
                        if (laneScore > bestLaneScore) {
                          bestLaneScore = laneScore;
                          bestScrambleLaneY = laneY;
                        }
                      }
                    }
                    var laneClear = bestScrambleLaneY !== null;

                    var firePassToEval = function (targetEval) {
                      var diffProfileQ = cfg && cfg.difficultyProfile ? cfg.difficultyProfile : null;
                      var profScatter = diffProfileQ && typeof diffProfileQ.qbAccuracyErrorPx === 'number'
                        ? diffProfileQ.qbAccuracyErrorPx
                        : (effDiffQ >= 4 ? 1.2 : effDiffQ === 3 ? 2.5 : effDiffQ === 2 ? 4.5 : 8.0);
                      var skillScatter = Math.max(0, (8 - qbSkill) * 0.85);
                      var scatterAmp = profScatter * 0.22 + skillScatter;
                      if (heavyPressure) scatterAmp += qbSkill >= 8 ? 1.8 : 3.6;
                      if (humanOffense && (pos === 'WR' || pos === 'TE' || pos === 'RB')) scatterAmp = Math.min(scatterAmp, 2.5 + Math.max(0, (7 - qbSkill) * 0.55));

                      var tgtX = targetEval.aimX + (Math.random() * 2 - 1) * scatterAmp;
                      if (driveDir === 1) tgtX = Math.max(qb.x + 12, Math.min(2368, tgtX));
                      else tgtX = Math.min(qb.x - 12, Math.max(232, tgtX));
                      var tgtY = Math.max(156, Math.min(444, targetEval.aimY + (Math.random() * 2 - 1) * (scatterAmp * 0.65)));
                      var finalTraj = simulateThrowTrajectory(qb.x, qb.y, tgtX, tgtY);

                      // NOTE: RetroBowl s_update_ball_movement uses +dsin(gmldirec), so screen angle uses atan2(+dy, dx)!
                      bInst.gmldirec = finalTraj.ang;
                      bInst.gmlvelocity = finalTraj.v;
                      bInst.gmlzvel = finalTraj.v * 0.35;
                      bridgeState.callForBall = false;
                      if (Number(_inst.gmlquarter) === 4) {
                        emitBadgeTrigger(cfg, 'CLUTCH', 'CLUTCH', '4TH QUARTER LOCK-IN');
                      }
                      if (typeof gml_Script_s_throw_ball === 'function') {
                        gml_Script_s_throw_ball(bInst, _inst);
                      }
                    };

                    var triggerQbScramble = function (laneTargetY) {
                      bridgeState.qbScramble = true;
                      qb.qbScramble = true;
                      bridgeState.aiQbMode = 'SCRAMBLE';
                      if (typeof gml_Script_s_qb_run === 'function') {
                        gml_Script_s_qb_run(bInst, _inst, true);
                      }
                      var steerY = typeof laneTargetY === 'number' ? laneTargetY : qb.y;
                      qb.gmljdir = ((Math.atan2(-(steerY - qb.y), 60 * driveDir) * 180) / Math.PI + 360) % 360;
                      qb.gmljforce = 1;
                      emitBadgeTrigger(cfg, 'ESCAPE_ARTIST', 'ESCAPE ARTIST', 'POCKET SCRAMBLE');
                    };

                    var canScrambleNow =
                      laneClear &&
                      (elapsedSinceSnap >= 1850 || heavyPressure) &&
                      !bridgeState.scrambleCheckUsed;
                    var allowScrambleRoll = function () {
                      if (!canScrambleNow) return false;
                      bridgeState.scrambleCheckUsed = true;
                      bridgeState.lastScrambleRollAt = now;
                      var scrambleChance = qbSpeed >= 8 ? 0.55 : qbSpeed >= 6 ? 0.35 : 0.18;
                      return Math.random() < scrambleChance;
                    };
                    if (!chosenEval && (elapsedSinceSnap >= 1850 || heavyPressure) && bestAnyEval && bestAnyEval.catchProb >= 0.14) {
                      chosenEval = bestAnyEval;
                    }

                    if (chosenEval) {
                      firePassToEval(chosenEval);
                    } else if (curDown === 4) {
                      // 4th Down Hard Rule: NEVER throw away OOB! Force checkdown / best target / scramble before 2.25s deadline
                      if (pocketExpired || heavyPressure || rusherDist < 22 || elapsedSinceSnap >= 1850) {
                        if (checkdown && typeof gml_Script_s_throw_ball === 'function') {
                          firePassToEval(checkdown);
                        } else if (bestAnyEval && typeof gml_Script_s_throw_ball === 'function') {
                          firePassToEval(bestAnyEval);
                        } else if (laneClear && typeof gml_Script_s_qb_run === 'function') {
                          triggerQbScramble(bestScrambleLaneY);
                        } else if (targets[0] && typeof gml_Script_s_throw_ball === 'function') {
                          var d4Traj = simulateThrowTrajectory(qb.x, qb.y, targets[0].x, targets[0].y);
                          bInst.gmldirec = d4Traj.ang;
                          bInst.gmlvelocity = d4Traj.v;
                          bInst.gmlzvel = d4Traj.v * 0.35;
                          gml_Script_s_throw_ball(bInst, _inst);
                        }
                      }
                    } else if (pocketExpired || heavyPressure || rusherDist <= 22 || elapsedSinceSnap >= 1850) {
                      // Stage 3/4 (1.85s - 2.25s): Checkdown -> Open-Lane Scramble -> 1st-3rd Down Safe OOB Throwaway (NEVER frozen sack!)
                      if (checkdown && typeof gml_Script_s_throw_ball === 'function') {
                        firePassToEval(checkdown);
                      } else if (allowScrambleRoll() && typeof gml_Script_s_qb_run === 'function') {
                        triggerQbScramble(bestScrambleLaneY);
                      } else if (bestAnyEval && bestAnyEval.catchProb >= 0.08 && typeof gml_Script_s_throw_ball === 'function') {
                        firePassToEval(bestAnyEval);
                      } else if (typeof gml_Script_s_throw_ball === 'function') {
                        var oobX = Math.max(200, Math.min(2400, qb.x + 125 * driveDir));
                        var oobY = qb.y < 300 ? 88 : 512;
                        var oobTraj = simulateThrowTrajectory(qb.x, qb.y, oobX, oobY);
                        bInst.gmldirec = oobTraj.ang;
                        bInst.gmlvelocity = oobTraj.v;
                        bInst.gmlzvel = oobTraj.v * 0.35;
                        gml_Script_s_throw_ball(bInst, _inst);
                      }
                    }
                  }
                }
              }
            }

            // Smart Camera Framing: keep locked off-ball / defensive player & ball framed smoothly
            if (lockedInst && pos !== 'QB' && (!bInst.gmlholder || bInst.gmlholder !== lockedInst.id)) {
              var cam = g_pBuiltIn.view_camera && g_pBuiltIn.view_camera[0];
              if (cam !== undefined && typeof camera_get_view_x === 'function') {
                var camW = camera_get_view_width(cam);
                var camH = camera_get_view_height(cam);
                var curX = camera_get_view_x(cam);
                var curY = camera_get_view_y(cam);
                var focusX = bInst.x * 0.42 + lockedInst.x * 0.58;
                var targetCamX = Math.max(0, Math.min(g_pBuiltIn.room_width - camW, focusX - camW * 0.5));
                var targetCamY = Math.max(0, Math.min(g_pBuiltIn.room_height - camH, (bInst.y * 0.4 + lockedInst.y * 0.6) - camH * 0.5));
                camera_set_view_pos(cam, curX + (targetCamX - curX) * 0.16, curY + (targetCamY - curY) * 0.16);
              }
            }
          }

          // Stream Live Telemetry to React BroadcastScorebug & Top-Right Stat Ticker (~80ms in Online Host, ~120ms solo)
          var livePushInterval = cfg && cfg.onlineRole === 'HOST' ? 80 : 120;
          if (now - bridgeState.lastLivePush > livePushInterval) {
            bridgeState.lastLivePush = now;
            var awayS = _inst.gmlteam_score ? Number(_inst.gmlteam_score[0]) || 0 : 0;
            var homeS = _inst.gmlteam_score ? Number(_inst.gmlteam_score[1]) || 0 : 0;
            var mins = Number(_inst.gmlminutes) || 0;
            var secs = Number(_inst.gmlseconds) || 0;
            var humanIdx = Number(_inst.gmlhuman_team) || 0;

            var mt = bridgeState.matchTelemetry;
            var playerStats = {
              passComp: mt.passComp,
              passAtt: mt.passAtt,
              passYds: mt.passYds,
              passTd: mt.passTd,
              ints: mt.ints,
              receptions: mt.receptions,
              targets: mt.targets,
              recYds: mt.recYds,
              recTd: mt.recTd,
              rushAtt: mt.rushAtt,
              rushYds: mt.rushYds,
              rushTd: mt.rushTd,
              tds: mt.passTd + mt.rushTd + mt.recTd,
              tackles: mt.tackles,
              sacks: mt.sacks,
              defInts: mt.defInts,
              blocks: Math.max(bridgeState.liveBlocks, mt.blocks),
              fgMade: mt.fgMade,
              fgAtt: mt.fgAtt,
              fgLong: mt.fgLong,
              xpMade: mt.xpMade,
              xpAtt: mt.xpAtt,
              punts: bridgeState.livePunts,
              puntYds: bridgeState.livePuntYds,
              puntIn20: bridgeState.livePuntIn20,
              retYds: Math.max(bridgeState.liveRetYds, mt.retYds),
              longestPlay: mt.longestPlay,
            };
            try {
              var sitLiveNow = isUserCurrentlySitting(cfg);
              var hRoster = !sitLiveNow && _inst.gmlteam_roster ? _inst.gmlteam_roster[humanIdx] : -4;
              if (hRoster && hRoster !== -4 && ds_exists(hRoster, 2)) {
                var sz = ds_list_size(hRoster);
                var targetLast = String((cfg && cfg.playerLastName) || '').toLowerCase();
                var isNonQbOffEmit = Boolean(
                  cfg && !cfg.playBothSides && isOffensivePosition(cfg.position) && cfg.position !== 'QB'
                );
                for (var ri = 0; ri < sz; ri++) {
                  var pm = ds_list_find_value(hRoster, ri);
                  if (!pm) continue;
                  var pmLast = String(ds_map_find_value(pm, 'lname') || '').toLowerCase();
                  var pmPos = Number(ds_map_find_value(pm, 'position') || 0);
                  var isMatchedUserEntry = targetLast
                    ? pmLast === targetLast && (!cfg || !cfg.gmPos || pmPos === cfg.gmPos)
                    : !isNonQbOffEmit && cfg && pmPos === cfg.gmPos;
                  if (isMatchedUserEntry) {
                    var yds = Math.round(Number(ds_map_find_value(pm, 'stat_yards') || 0) || 0);
                    var rYds = Math.round(Number(ds_map_find_value(pm, 'stat_rush_yards') || 0) || 0);
                    var rAtt = Math.round(Number(ds_map_find_value(pm, 'stat_rush_attempts') || 0) || 0);
                    var rTd = Math.round(Number(ds_map_find_value(pm, 'stat_rush_touchdowns') || 0) || 0);
                    var retY = Math.round(Number(ds_map_find_value(pm, 'stat_return_yards') || 0) || 0);
                    var gmAtt = Math.round(Number(ds_map_find_value(pm, 'stat_attempts') || 0) || 0);
                    var gmComp = Math.round(Number(ds_map_find_value(pm, 'stat_complete') || 0) || 0);
                    var gmTd = Math.round(Number(ds_map_find_value(pm, 'stat_touchdowns') || 0) || 0);
                    var gmLong = Math.round(Number(ds_map_find_value(pm, 'stat_longest') || 0) || 0);
                    var gmXpAtt = Math.round(Number(ds_map_find_value(pm, 'stat_attempts_XP') || 0) || 0);
                    var gmXpMade = Math.round(Number(ds_map_find_value(pm, 'stat_complete_XP') || 0) || 0);
                    playerStats = {
                      passComp: pmPos === 1 ? Math.max(gmComp, mt.passComp) : mt.passComp,
                      passAtt: pmPos === 1 ? Math.max(gmAtt, mt.passAtt) : mt.passAtt,
                      passYds: pmPos === 1 ? Math.max(yds, mt.passYds) : mt.passYds,
                      passTd: pmPos === 1 ? Math.max(gmTd, mt.passTd) : mt.passTd,
                      ints: Math.max(Math.round(Number(ds_map_find_value(pm, 'stat_int') || 0) || 0), mt.ints),
                      receptions: (pmPos === 2 || pmPos === 3 || pmPos === 4) ? Math.max(gmComp, mt.receptions) : mt.receptions,
                      targets: (pmPos === 2 || pmPos === 3 || pmPos === 4) ? Math.max(gmAtt, mt.targets, mt.receptions) : mt.targets,
                      recYds: (pmPos === 2 || pmPos === 3 || pmPos === 4) ? Math.max(yds, mt.recYds) : mt.recYds,
                      recTd: (pmPos === 2 || pmPos === 3 || pmPos === 4) ? Math.max(gmTd, mt.recTd) : mt.recTd,
                      rushAtt: Math.max(rAtt, mt.rushAtt),
                      rushYds: Math.max(rYds, mt.rushYds),
                      rushTd: Math.max(rTd, mt.rushTd),
                      tds: Math.max(
                        mt.passTd + mt.rushTd + mt.recTd,
                        Math.round(
                          gmTd +
                          rTd +
                          (Number(ds_map_find_value(pm, 'stat_return_tds') || 0) || 0)
                        )
                      ),
                      tackles: Math.max(Math.round(Number(ds_map_find_value(pm, 'stat_tackles') || 0) || 0), mt.tackles),
                      sacks: Math.max(Math.round(Number(ds_map_find_value(pm, 'stat_sacks') || 0) || 0), mt.sacks),
                      defInts: mt.defInts,
                      blocks: Math.max(bridgeState.liveBlocks, mt.blocks, Math.round(Number(ds_map_find_value(pm, 'stat_tackles') || 0) || 0)),
                      fgMade: pmPos === 10 ? gmComp : mt.fgMade,
                      fgAtt: pmPos === 10 ? gmAtt : mt.fgAtt,
                      fgLong: pmPos === 10 ? gmLong : mt.fgLong,
                      xpMade: pmPos === 10 ? Math.max(gmXpMade, mt.xpMade) : mt.xpMade,
                      xpAtt: pmPos === 10 ? Math.max(gmXpAtt, mt.xpAtt) : mt.xpAtt,
                      punts: bridgeState.livePunts,
                      puntYds: bridgeState.livePuntYds,
                      puntIn20: bridgeState.livePuntIn20,
                      retYds: Math.max(bridgeState.liveRetYds, retY),
                      longestPlay: Math.max(gmLong, mt.longestPlay),
                    };
                    break;
                  }
                }
              }
            } catch (e) {}

            var liveBInst = hasBall ? yyInst(_inst, _other, ball) : null;
            var preSnapLocked = Boolean(Number(_inst.gmlstate) === 2 && isFieldPreSnap(_inst, liveBInst));
            if (bridgeState.inTwoPtAttempt && Number(_inst.gmldown) === 6 && Number(_inst.gmlstate) === 2 && !preSnapLocked) {
              bridgeState.twoPtSnapSeen = true;
            }
            var bufLeft = bridgeState.simBufferUntil > now ? Math.ceil((bridgeState.simBufferUntil - now) / 1000) : 0;

            var toInfo = getTeamTimeouts(_inst);
            var timeoutsLeft = typeof gml_Script_s_count_timeouts === 'function'
              ? Math.max(0, Math.round(Number(gml_Script_s_count_timeouts(_inst, _other)) || 0))
              : toInfo.human;
            var audiblesLeft = typeof gml_Script_s_count_audibles === 'function'
              ? Math.max(0, Math.round(Number(gml_Script_s_count_audibles(_inst, _other)) || 0))
              : Math.max(0, Math.round(Number(_inst.gmlaudibles) || 0));

            var onlineBallState = null;
            var onlinePlayerPositions = null;
            var onlinePlayOutcome = '';
            if (cfg && cfg.onlineRole === 'HOST') {
              try {
                onlinePlayOutcome = String(_inst.gmlcomm_txt || _inst.gmltap_msg || '').slice(0, 120);
                if (liveBInst) {
                  onlineBallState = {
                    x: Math.round(Number(liveBInst.x) || 1300),
                    y: Math.round(Number(liveBInst.y) || 300),
                    z: Math.round(Number(liveBInst.gmlz) || 0),
                    state: Math.round(Number(liveBInst.gmlstate) || 0),
                    holderId: liveBInst.gmlholder && liveBInst.gmlholder !== -4 ? Number(liveBInst.gmlholder) || 0 : 0,
                  };
                }
                var possTeamIsHome = Number(_inst.gmlpossession) === 1;
                var ofSyncList = collectPlayers(OBJ_PLAYER_OF);
                var dfSyncList = collectPlayers(OBJ_PLAYER_DF);
                onlinePlayerPositions = [];
                for (var oi = 0; oi < ofSyncList.length && onlinePlayerPositions.length < 22; oi++) {
                  var opS = ofSyncList[oi];
                  if (!opS) continue;
                  onlinePlayerPositions.push({
                    id: Number(opS.id) || 0,
                    x: Math.round(Number(opS.x) || 0),
                    y: Math.round(Number(opS.y) || 0),
                    t: possTeamIsHome ? 1 : 0,
                    p: Math.round(Number(opS.gmlposition) || 0),
                    a: Math.round(Number(opS.gmlanim) || 0),
                    f: Number(opS.gmlfacing) === -1 ? -1 : 1,
                    h: liveBInst && liveBInst.gmlholder === opS.id ? 1 : 0,
                  });
                }
                for (var diS = 0; diS < dfSyncList.length && onlinePlayerPositions.length < 22; diS++) {
                  var dpS = dfSyncList[diS];
                  if (!dpS) continue;
                  onlinePlayerPositions.push({
                    id: Number(dpS.id) || 0,
                    x: Math.round(Number(dpS.x) || 0),
                    y: Math.round(Number(dpS.y) || 0),
                    t: possTeamIsHome ? 0 : 1,
                    p: Math.round(Number(dpS.gmlposition) || 0),
                    a: Math.round(Number(dpS.gmlanim) || 0),
                    f: Number(dpS.gmlfacing) === -1 ? -1 : 1,
                    h: liveBInst && liveBInst.gmlholder === dpS.id ? 1 : 0,
                  });
                }
              } catch (eSync) {}
            }

            postToParent({
              type: 'RB_LIVE_STATE',
              awayScore: Math.round(awayS),
              homeScore: Math.round(homeS),
              quarter: Number(_inst.gmlquarter) || 1,
              clockSeconds: Math.max(0, Math.round(mins * 60 + secs)),
              down: Number(_inst.gmldown) || 1,
              yardsToGo: Math.max(1, Math.round(Number(_inst.gmlyards) || 10)),
              scrimmage: Math.round(Number(_inst.gmlscrimmage) || 0),
              possession: Number(_inst.gmlpossession) === 1 ? 'home' : 'away',
              humanTeam: humanIdx === 1 ? 'home' : 'away',
              driveDir: Number(_inst.gmldrivedir) === -1 ? -1 : 1,
              timeoutsLeft: timeoutsLeft,
              awayTimeouts: toInfo.away,
              homeTimeouts: toInfo.home,
              audiblesLeft: audiblesLeft,
              isLivePlay: Number(_inst.gmlstate) === 2 && !preSnapLocked,
              isPreSnapLock: preSnapLocked,
              bufferSeconds: bufLeft,
              bufferLabel: bufLeft > 0 ? bridgeState.simBufferLabel : '',
              kicking: Number(_inst.gmlkicking) || 0,
              defensiveCover: bridgeState.coverageIdx,
              activePlayerPos: bridgeState.activePlayerPosLabel || (cfg ? cfg.position : ''),
              ballState: onlineBallState,
              playerPositions: onlinePlayerPositions,
              playOutcome: onlinePlayOutcome,
              penaltiesCount: bridgeState.penaltiesThisGame,
              defenseAdapted: bridgeState.defenseAdaptedLevel,
              stadiumPulse: cfg && typeof cfg.stadiumPulse === 'number' ? cfg.stadiumPulse : 0,
              redRouteCompletions: mt.redRouteCompletions || 0,
              redRouteInts: mt.redRouteInts || 0,
              playerStats: playerStats,
              ts: now,
            });
          }
      } catch (e) {}

        bridgeState.keys.upPressed = false;
        bridgeState.keys.downPressed = false;
        bridgeState.keys.leftPressed = false;
        bridgeState.keys.rightPressed = false;
        bridgeState.keys.actionPressed = false;
        bridgeState.keys.switchPressed = false;
        return res;
      };
    });

    // 5b. Hook s_do_dive: allow diving on ALL reps during Practice drills (including Rep 1 where gmlpractice_success === 0)
    hookGmlScript('gml_Script_s_do_dive', 'kgml_Script_s_do_dive', function (origDoDive) {
      return function (_inst, _other) {
        var mastDive = yyInst(_inst, _other, OBJ_MASTER);
        var cfgDive = readBridgeConfig();
        if ((cfgDive && cfgDive.practiceMode > 0) || (mastDive && Number(mastDive.gmlgamepractice) > 0)) {
          if (typeof gml_Script_s_set_anim === 'function') {
            gml_Script_s_set_anim(_inst, _other, 5);
          }
          _inst.gmljforce = 0;
          if (typeof path_exists === 'function' && yyGetBool(path_exists(_inst.gmlmy_route))) {
            path_delete(_inst.gmlmy_route);
          }
          return;
        }
        return origDoDive.apply(this, arguments);
      };
    });

    // 6. Hook s_check_human_control: strict Position Lock on ball-carrier handoffs/completions + playBothSides + full Practice juke/dive control
    hookGmlScript('gml_Script_s_check_human_control', 'kgml_Script_s_check_human_control', function (origHumanCtrl) {
      return function (_inst, _other) {
        var cfg = readBridgeConfig();
        var mastHC = yyInst(_inst, _other, OBJ_MASTER);
        var inPracticeHC = Boolean((cfg && cfg.practiceMode > 0) || (mastHC && Number(mastHC.gmlgamepractice) > 0));

        if (!inPracticeHC) {
          if (
            cfg &&
            (cfg.controlMode === 'CPU_VS_CPU' ||
              bridgeState.sidelineWatch ||
              (cfg.careerMode !== 'COACH' && cfg.isUserStarter === false))
          ) {
            return;
          }
          if (cfg && cfg.playBothSides) {
            var ctrlH = yyInst(_inst, _other, OBJ_CONTROLLER);
            var isHumanOffH = ctrlH && Number(ctrlH.gmlpossession) === Number(ctrlH.gmlhuman_team);
            if (!isHumanOffH && _inst.id !== bridgeState.activePlayerId) {
              return;
            }
          } else if (cfg && cfg.position && cfg.position !== 'QB') {
            if (cfg.position === 'RB' && cfg.manualRbControl === false) {
              return;
            }
            var isKr = cfg.position === 'KR' || cfg.position === 'PR';
            var matchUser =
              _inst.id === bridgeState.activePlayerId ||
              (isKr && Number(_inst.gmlposition) === 14);
            if (!matchUser) {
              return;
            }
          } else if (cfg && cfg.position === 'QB' && Number(_inst.gmlposition) !== 1 && !yyGetBool(_inst.gmlqb_rushing)) {
            // Strict QB Lock: receivers/RBs finish YAC automatically via s_received_AI_new!
            return;
          }
        }

        // Inject bridge key presses (handles parent window focus, WASD/Arrows, and Space dive in training)
        try {
          var bObjHC = global.gmlmaster_ball;
          var bInstHC = bObjHC && typeof instance_exists === 'function' && yyGetBool(instance_exists(bObjHC))
            ? yyInst(_inst, _other, bObjHC)
            : null;
          if (bInstHC && bInstHC.gmlholder === _inst.id) {
            var kHC = bridgeState.keys;
            if (kHC.upPressed) {
              global.gmlflickVelY = -2;
              kHC.upPressed = false;
            }
            if (kHC.downPressed) {
              global.gmlflickVelY = 2;
              kHC.downPressed = false;
            }
            if (kHC.leftPressed) {
              global.gmlflickVelX = -2;
              kHC.leftPressed = false;
            }
            if (kHC.rightPressed) {
              global.gmlflickVelX = 2;
              kHC.rightPressed = false;
            }
            if (inPracticeHC && kHC.actionPressed) {
              global.gmlflickVelX = Number(_inst.gmlfacing) === -1 ? -2 : 2;
              kHC.actionPressed = false;
            }
          }
        } catch (eKey) {}

        return origHumanCtrl.apply(this, arguments);
      };
    });

    // 6b. Hook s_received_AI_new: AI WRs/RBs/TEs actively juke, cutback away from traffic & stiff-arm defenders
    hookGmlScript('gml_Script_s_received_AI_new', 'kgml_Script_s_received_AI_new', function (origRecAi) {
      return function (_inst, _other) {
        var res = origRecAi.apply(this, arguments);
        try {
          var cfgAi = readBridgeConfig();
          var allowCpuRb = Boolean(cfgAi && cfgAi.position === 'RB' && cfgAi.manualRbControl === false && !cfgAi.practiceMode);
          var ball = global.gmlmaster_ball;
          var bInst = ball && typeof instance_exists === 'function' && yyGetBool(instance_exists(ball))
            ? yyInst(_inst, _other, ball)
            : null;
          var isKo = typeof gml_Script_s_is_kickoff === 'function' && yyGetBool(gml_Script_s_is_kickoff(_inst, _other, true));
          if (
            bInst &&
            bInst.gmlholder === _inst.id &&
            (_inst.id !== bridgeState.activePlayerId || allowCpuRb) &&
            Number(_inst.gmlposition) !== 1 &&
            !isKo
          ) {
            var nowAi = Date.now();
            var dirAi = Number(_inst.gmlfacing) || 1;
            var dfList = collectPlayers(OBJ_PLAYER_DF);
            var threat = null;
            var threatDist = 999;
            var upPressure = 0;
            var downPressure = 0;
            for (var di = 0; di < dfList.length; di++) {
              var df = dfList[di];
              var ahead = (df.x - _inst.x) * dirAi;
              var dd = Math.hypot(df.x - _inst.x, df.y - _inst.y);
              if (ahead > -10 && ahead < 74) {
                if (dd < threatDist) {
                  threatDist = dd;
                  threat = df;
                }
                if (dd < 78) {
                  if (df.y < _inst.y) upPressure += 1 / Math.max(10, dd);
                  else downPressure += 1 / Math.max(10, dd);
                }
              }
            }
            var cSkill = 6, cStr = 5, cSpd = 6;
            try {
              if (_inst.gmlpmap && typeof ds_map_find_value === 'function') {
                cSkill = Number(ds_map_find_value(_inst.gmlpmap, 'skill') || 6) || 6;
                cStr = Number(ds_map_find_value(_inst.gmlpmap, 'strength') || 5) || 5;
                cSpd = Number(ds_map_find_value(_inst.gmlpmap, 'speed') || 6) || 6;
              }
            } catch (pe) {}
            if (threat && threatDist < 68) {
              if (!(_inst.__rbNextJukeAt > nowAi) && threatDist >= 18 && Math.random() < 0.45 + (cSpd + cSkill) * 0.04) {
                _inst.__rbNextJukeAt = nowAi + 650;
                _inst.__rbJukeUntil = nowAi + 320;
                var cutUp = downPressure > upPressure || (downPressure === upPressure && threat.y >= _inst.y);
                if (_inst.y < 185) cutUp = false;
                else if (_inst.y > 415) cutUp = true;
                var cutAngleOff = threatDist < 34 ? 58 : 42;
                _inst.__rbJukeAngle = dirAi === 1 ? (cutUp ? cutAngleOff : 360 - cutAngleOff) : (cutUp ? 180 - cutAngleOff : 180 + cutAngleOff);
              }
              if (!(_inst.__rbNextStiffAt > nowAi) && threatDist < 28 && cStr >= 3) {
                _inst.__rbNextStiffAt = nowAi + 950;
                _inst.gmlstiff_arm = Math.max(Number(_inst.gmlstiff_arm) || 0, cStr >= 7 ? 2 : 1);
              }
            }
            if (_inst.__rbJukeUntil && nowAi < _inst.__rbJukeUntil && typeof _inst.__rbJukeAngle === 'number') {
              if (typeof path_exists === 'function' && yyGetBool(path_exists(_inst.gmlmy_route))) {
                path_delete(_inst.gmlmy_route);
              }
              _inst.gmljdir = _inst.__rbJukeAngle;
              _inst.gmljforce = 1;
            }
          }
        } catch (e) {}
        return res;
      };
    });

    // 6c. Suppress GameMaker native top black scoreboard in live matches so React BroadcastScorebug renders cleanly
    hookGmlScript('gml_Script_s_draw_scoreboard', 'kgml_Script_s_draw_scoreboard', function (origDrawSb) {
      return function (_inst, _other) {
        try {
          var m = yyInst(_inst, _other, OBJ_MASTER);
          if (m && !yyGetBool(m.gmlgamepractice)) {
            return;
          }
        } catch (e) {}
        return origDrawSb.apply(this, arguments);
      };
    });

    // 7. Hook s_aim_AI_defense: rotate out of disguise shell + custom blitzers + Adaptive Play-Spam CPU shading!
    hookGmlScript('gml_Script_s_aim_AI_defense', 'kgml_Script_s_aim_AI_defense', function (origDefAi) {
      return function (_inst, _other) {
        var cfg = readBridgeConfig();
        var ctrl = yyInst(_inst, _other, OBJ_CONTROLLER);
        if (cfg && ctrl && !isDefenseLiveMode(cfg, ctrl)) {
          // Adaptive CPU Defense against spammed custom offensive plays
          try {
            var bObjA = global.gmlmaster_ball;
            var bInstA = bObjA && typeof instance_exists === 'function' && yyGetBool(instance_exists(bObjA))
              ? yyInst(_inst, _other, bObjA)
              : null;
            if (bridgeState.defenseAdaptedLevel >= 1 && bInstA && !isFieldPreSnap(ctrl, bInstA) && bridgeState.__rbPrimaryWrId && bridgeState.__rbPrimaryWrId !== -4) {
              var dpA = Number(_inst.gmlposition);
              if (dpA === 9 && Number(_inst.gmlinum) === 7) {
                var ofA = collectPlayers(OBJ_PLAYER_OF);
                for (var oai = 0; oai < ofA.length; oai++) {
                  if (ofA[oai].id === bridgeState.__rbPrimaryWrId) {
                    var primWr = ofA[oai];
                    var shadeX = primWr.x + (bridgeState.defenseAdaptedLevel >= 2 ? 22 : 42) * (Number(ctrl.gmldrivedir) || 1);
                    var shadeY = primWr.y;
                    _inst.gmljdir = ((Math.atan2(-(shadeY - _inst.y), shadeX - _inst.x) * 180) / Math.PI + 360) % 360;
                    _inst.gmljforce = 1;
                    return;
                  }
                }
              }
            }
          } catch (eaAd) {}
          return origDefAi.apply(this, arguments);
        }
        if (_inst.id === bridgeState.activePlayerId) {
          return;
        }

        var ctrl = yyInst(_inst, _other, OBJ_CONTROLLER);
        var ball = global.gmlmaster_ball;
        var bInst = ball && typeof instance_exists === 'function' && yyGetBool(instance_exists(ball))
          ? yyInst(_inst, _other, ball)
          : null;
        if (!ctrl || !bInst || isFieldPreSnap(ctrl, bInst)) {
          _inst.gmljforce = 0;
          return;
        }

        var bState = Number(bInst.gmlstate);
        var dp = Number(_inst.gmlposition);
        var dir = Number(ctrl.gmldrivedir) || 1;
        var scrimX = Number(ctrl.gmlx_scrim) || 1300;
        var cov = bridgeState.coverageIdx;
        var now = Date.now();
        var postSnapMs = now - (bridgeState.snapOccurredAt || now);

        // Trick-Play Run Bite (DL/LBs/Safeties step toward mesh/backfield for first 950ms)
        if (
          (bState === 2 || bState === 18) &&
          bridgeState.trickDefBiteUntil > now &&
          (dp === 6 || dp === 7 || dp === 9)
        ) {
          var holderBite = (bInst.gmlholder && bInst.gmlholder !== -4) ? yyInst(_inst, _other, bInst.gmlholder) : null;
          var biteX = holderBite ? holderBite.x : bInst.x;
          var biteY = holderBite ? holderBite.y : bInst.y;
          _inst.gmljdir = ((Math.atan2(-(biteY - _inst.y), biteX - _inst.x) * 180) / Math.PI + 360) % 360;
          _inst.gmljforce = dp === 6 ? 1 : 0.85;
          return;
        }

        // Check Custom Defensive Playbook blitzers
        var customDefPlay = bridgeState.activeDefensivePlay || (cfg && cfg.activeDefensivePlay);
        if (customDefPlay && Array.isArray(customDefPlay.blitzers) && customDefPlay.blitzers.length > 0 && (bState === 2 || bState === 18)) {
          var isBlitzerMatch = false;
          if (dp === 7 && (customDefPlay.blitzers.indexOf('MLB') >= 0 || customDefPlay.blitzers.indexOf('OLB') >= 0)) {
            isBlitzerMatch = true;
          } else if (dp === 9 && customDefPlay.blitzers.indexOf('SS') >= 0 && Number(_inst.gmlinum) === 11) {
            isBlitzerMatch = true;
          } else if (dp === 8 && customDefPlay.blitzers.indexOf('NICKEL_CB') >= 0 && Number(_inst.gmlinum) === 8) {
            isBlitzerMatch = true;
          }
          if (isBlitzerMatch) {
            var ofB0 = collectPlayers(OBJ_PLAYER_OF);
            for (var qbi = 0; qbi < ofB0.length; qbi++) {
              if (Number(ofB0[qbi].gmlposition) === 1) {
                _inst.gmljdir = ((Math.atan2(-(ofB0[qbi].y - _inst.y), ofB0[qbi].x - _inst.x) * 180) / Math.PI + 360) % 360;
                _inst.gmljforce = 1;
                return;
              }
            }
          }
        }

        // AI DL Pass Rush with realistic swim/rip micro-dodges against OL
        if (dp === 6) {
          var holder = (bInst.gmlholder && bInst.gmlholder !== -4) ? yyInst(_inst, _other, bInst.gmlholder) : null;
          var tgtX = holder ? holder.x : bInst.x;
          var tgtY = holder ? holder.y : bInst.y;
          var dxD = tgtX - _inst.x;
          var dyD = tgtY - _inst.y;
          if (_inst.gmltackling && Math.floor(postSnapMs / 550) % 2 === 1) {
            dyD += ((_inst.gmlinum % 2 === 0) ? 18 : -18);
          }
          _inst.gmljdir = ((Math.atan2(-dyD, dxD) * 180) / Math.PI + 360) % 360;
          _inst.gmljforce = 1;
          return;
        }

        // While ball is still in QB pocket (not thrown or past LOS), execute Actual Coverage rotation!
        if ((bState === 2 || bState === 18) && (dp === 7 || dp === 8 || dp === 9)) {
          var ofList = collectPlayers(OBJ_PLAYER_OF);
          var wrs = [];
          for (var wi = 0; wi < ofList.length; wi++) {
            if (Number(ofList[wi].gmlposition) === 4 || Number(ofList[wi].gmlposition) === 3) {
              wrs.push(ofList[wi]);
            }
          }
          wrs.sort(function (a, b) { return a.y - b.y; });

          if (cov === 0) {
            // COVER 0: All-out blitz on LBs/extra S, tight man on CBs
            if (dp === 7 || (dp === 9 && Number(_inst.gmlinum) !== 11)) {
              var qb0 = null;
              for (var qi0 = 0; qi0 < ofList.length; qi0++) {
                if (Number(ofList[qi0].gmlposition) === 1) { qb0 = ofList[qi0]; break; }
              }
              if (qb0) {
                _inst.gmljdir = ((Math.atan2(-(qb0.y - _inst.y), qb0.x - _inst.x) * 180) / Math.PI + 360) % 360;
                _inst.gmljforce = 1;
                return;
              }
            }
          } else if (cov === 2) {
            // COVER 2: Safeties rotate to deep halves, CBs to cloud flats
            if (dp === 9) {
              var halfY = _inst.y < 300 ? 208 : 392;
              var halfX = Math.max(140, Math.min(2460, scrimX + 165 * dir));
              var dH = Math.hypot(halfX - _inst.x, halfY - _inst.y);
              _inst.gmljdir = ((Math.atan2(-(halfY - _inst.y), halfX - _inst.x) * 180) / Math.PI + 360) % 360;
              _inst.gmljforce = dH > 16 ? 0.85 : 0.25;
              return;
            }
            if (dp === 8) {
              var flatY = _inst.y < 300 ? 172 : 428;
              var flatX = Math.max(140, Math.min(2460, scrimX + 55 * dir));
              _inst.gmljdir = ((Math.atan2(-(flatY - _inst.y), flatX - _inst.x) * 180) / Math.PI + 360) % 360;
              _inst.gmljforce = Math.hypot(flatX - _inst.x, flatY - _inst.y) > 14 ? 0.72 : 0.2;
              return;
            }
          } else if (cov === 3) {
            // COVER 3: 1 Deep Middle Safety + 2 Deep Outside CBs + underneath hook/flat LBs
            if (dp === 8) {
              var deepThirdY = _inst.y < 300 ? 182 : 418;
              var deepThirdX = Math.max(140, Math.min(2460, scrimX + 172 * dir));
              _inst.gmljdir = ((Math.atan2(-(deepThirdY - _inst.y), deepThirdX - _inst.x) * 180) / Math.PI + 360) % 360;
              _inst.gmljforce = Math.hypot(deepThirdX - _inst.x, deepThirdY - _inst.y) > 16 ? 0.88 : 0.3;
              return;
            }
            if (dp === 9) {
              var c3Y = Number(_inst.gmlinum) === 7 ? 300 : (_inst.y < 300 ? 235 : 365);
              var c3X = Math.max(140, Math.min(2460, scrimX + (Number(_inst.gmlinum) === 7 ? 185 : 75) * dir));
              _inst.gmljdir = ((Math.atan2(-(c3Y - _inst.y), c3X - _inst.x) * 180) / Math.PI + 360) % 360;
              _inst.gmljforce = Math.hypot(c3X - _inst.x, c3Y - _inst.y) > 16 ? 0.85 : 0.25;
              return;
            }
          } else if (cov === 4 || cov === 5) {
            // COVER 4 (Quarters) / PREVENT (Deep Shell)
            if (dp === 8 || dp === 9) {
              var depthM = cov === 5 ? 245 : 178;
              var qX = Math.max(140, Math.min(2460, scrimX + depthM * dir));
              var qY = dp === 8 ? (_inst.y < 300 ? 174 : 426) : (_inst.y < 300 ? 250 : 350);
              _inst.gmljdir = ((Math.atan2(-(qY - _inst.y), qX - _inst.x) * 180) / Math.PI + 360) % 360;
              _inst.gmljforce = Math.hypot(qX - _inst.x, qY - _inst.y) > 16 ? 0.92 : 0.25;
              return;
            }
          }
        }

        // Ball-in-flight tracking: tighter break-on-ball when CPU defense faces the user's offense on Hard/Extreme
        var defVsUserOff = Boolean(ctrl && Number(ctrl.gmlpossession) === Number(ctrl.gmlhuman_team));
        if (bState === 3 && (dp === 7 || dp === 8 || dp === 9)) {
          try {
            var bounceRef = YYASSET_REF(0x0000005C);
            var bounceInst = bounceRef && typeof instance_exists === 'function' && yyGetBool(instance_exists(bounceRef))
              ? yyInst(_inst, _other, bounceRef)
              : null;
            if (bounceInst) {
              var bdx = bounceInst.gmlbounce_x - _inst.x;
              var bdy = bounceInst.gmlbounce_y - _inst.y;
              var bdist = Math.hypot(bdx, bdy);
              var diffD = cfg && typeof cfg.difficulty === 'number' ? cfg.difficulty : 0;
              var reactMultD = (cfg && cfg.difficultyProfile && typeof cfg.difficultyProfile.defenseReactionMult === 'number')
                ? cfg.difficultyProfile.defenseReactionMult
                : 1.0;
              var baseReact = defVsUserOff
                ? ((diffD === 4 || diffD === 3) ? 185 : 130)
                : ((diffD === 4 || diffD === 3) ? 145 : 115);
              var maxReact = baseReact * Math.min(defVsUserOff ? 1.24 : 1.12, reactMultD);
              if (bdist <= maxReact) {
                _inst.gmljdir = ((Math.atan2(-bdy, bdx) * 180) / Math.PI + 360) % 360;
                var minForceD = defVsUserOff && diffD >= 3 ? 0.65 : 0.48;
                _inst.gmljforce = Math.max(minForceD, Math.min(1.0, (bdist / (defVsUserOff ? 38 : 44)) * reactMultD));
                return;
              }
            }
          } catch (e) {}
        }

        // Apply sharper difficulty-scaled pursuit boost against the user's offense on Hard/Extreme
        if ((bState === 2 || bState === 4 || bState === 18) && cfg && cfg.difficultyProfile) {
          var spdBoostD = Number(cfg.difficultyProfile.defenseSpeedMult) || 1.0;
          var capBoostD = defVsUserOff ? 1.2 : 1.08;
          if (spdBoostD > 1.0 && _inst.gmljforce > 0) {
            _inst.gmljforce = Math.min(1.0, _inst.gmljforce * Math.min(capBoostD, spdBoostD));
          }
        }

        return origDefAi.apply(this, arguments);
      };
    });

    // 7b. Strict Pre-Snap Movement Lock, Pre-Snap Motion Animation & Authentic Event-Driven Penalty Detectors
    hookGmlScript('gml_Script_s_obj_player_step2', 'kgml_Script_s_obj_player_step2', function (origPlayerStep2) {
      return function (_inst, _other) {
        if (bridgeState.enginePaused) {
          _inst.hspeed = 0;
          _inst.vspeed = 0;
          _inst.speed = 0;
          _inst.gmljforce = 0;
          return;
        }
        var ctrl = yyInst(_inst, _other, OBJ_CONTROLLER);
        var ball = global.gmlmaster_ball;
        var bInst = ball && typeof instance_exists === 'function' && yyGetBool(instance_exists(ball))
          ? yyInst(_inst, _other, ball)
          : null;
        if (isFieldPreSnap(ctrl, bInst)) {
          _inst.hspeed = 0;
          _inst.vspeed = 0;
          _inst.speed = 0;
          _inst.gmljforce = 0;
          if (typeof _inst.__rbLockedPreSnapX === 'number' && typeof _inst.__rbLockedPreSnapY === 'number') {
            _inst.x = _inst.__rbLockedPreSnapX;
            _inst.y = _inst.__rbLockedPreSnapY;
          }
          return;
        }
        return origPlayerStep2.apply(this, arguments);
      };
    });

    hookGmlScript('gml_Script_s_obj_player_step', 'kgml_Script_s_obj_player_step', function (origPlayerStep) {
      return function (_inst, _other) {
        if (bridgeState.enginePaused) {
          _inst.hspeed = 0;
          _inst.vspeed = 0;
          _inst.speed = 0;
          _inst.gmljforce = 0;
          return;
        }
        var ctrl = yyInst(_inst, _other, OBJ_CONTROLLER);
        var ball = global.gmlmaster_ball;
        var bInst = ball && typeof instance_exists === 'function' && yyGetBool(instance_exists(ball))
          ? yyInst(_inst, _other, ball)
          : null;

        // Strict Pre-Snap Lock + Motion Interpolation + Authentic Pre-Snap Penalty Detectors (Zero RNG)
        if (isFieldPreSnap(ctrl, bInst)) {
          _inst.hspeed = 0;
          _inst.vspeed = 0;
          _inst.speed = 0;
          _inst.gmljforce = 0;
          var nowStepPre = Date.now();
          // Smooth Pre-Snap Motion receiver shift + Man-coverage DB trailing
          if (
            _inst.id === bridgeState.motionPlayerId &&
            bridgeState.motionActiveUntil > 0 &&
            bridgeState.motionStartedAt > 0
          ) {
            var mFrac = Math.max(0, Math.min(1, (nowStepPre - bridgeState.motionStartedAt) / 750));
            var mx = bridgeState.motionStartX + (bridgeState.motionTargetX - bridgeState.motionStartX) * mFrac;
            var my = bridgeState.motionStartY + (bridgeState.motionTargetY - bridgeState.motionStartY) * mFrac;
            _inst.__rbLockedPreSnapX = mx;
            _inst.__rbLockedPreSnapY = my;
            _inst.gmlmy_route_startx = mx;
            _inst.gmlmy_route_starty = my;
            if (mFrac >= 1) {
              bridgeState.motionActiveUntil = 0;
            }
          } else if (
            !yyGetBool(_inst.gmloffense) &&
            typeof _inst.__rbTrailStartAt === 'number' &&
            typeof _inst.__rbTrailEndAt === 'number' &&
            nowStepPre >= _inst.__rbTrailStartAt
          ) {
            var dFrac = Math.max(0, Math.min(1, (nowStepPre - _inst.__rbTrailStartAt) / Math.max(1, _inst.__rbTrailEndAt - _inst.__rbTrailStartAt)));
            _inst.__rbLockedPreSnapX = _inst.__rbTrailStartX + (_inst.__rbTrailTargetX - _inst.__rbTrailStartX) * dFrac;
            _inst.__rbLockedPreSnapY = _inst.__rbTrailStartY + (_inst.__rbTrailTargetY - _inst.__rbTrailStartY) * dFrac;
            if (dFrac >= 1) {
              _inst.__rbTrailStartAt = undefined;
            }
          }

          if (typeof _inst.__rbLockedPreSnapX === 'number' && typeof _inst.__rbLockedPreSnapY === 'number') {
            _inst.x = _inst.__rbLockedPreSnapX;
            _inst.y = _inst.__rbLockedPreSnapY;
          }
          try {
            var cfgPre = readBridgeConfig();
            if (
              cfgPre &&
              !cfgPre.practiceMode &&
              cfgPre.controlMode !== 'CPU_VS_CPU' &&
              Number(ctrl.gmlstate) === 2 &&
              Number(ctrl.gmldown) >= 1 &&
              Number(ctrl.gmldown) <= 4 &&
              !bridgeState.preSnapViolationChecked &&
              bridgeState.penaltyCooldownPlays <= 0 &&
              bridgeState.penaltiesThisGame < 5 &&
              nowStepPre - (bridgeState.aiPlayInitAt || 0) > 650 &&
              nowStepPre >= bridgeState.snapSafetyUntil
            ) {
              var dirPre = Number(ctrl.gmldrivedir) || 1;
              var losXPre = Number(ctrl.gmlx_scrim) || 1300;
              var isUserCtrlDf = !yyGetBool(_inst.gmloffense) && _inst.id === bridgeState.activePlayerId;
              var isUserCtrlOff = yyGetBool(_inst.gmloffense) && _inst.id === bridgeState.activePlayerId && Number(_inst.gmlposition) !== 1;
              var kPre = bridgeState.keys;
              if (isUserCtrlDf && ((dirPre === 1 && kPre.left) || (dirPre === -1 && kPre.right))) {
                bridgeState.preSnapViolationChecked = true;
                _inst.x = losXPre - 6 * dirPre;
                triggerStrictPenalty(ctrl, {
                  penaltyName: 'OFFSIDES',
                  foulSide: 'DEFENSE',
                  yards: 5,
                  automaticFirstDown: false,
                  description: 'DEFENDER ENCROACHED ACROSS LINE OF SCRIMMAGE (+5 YDS)',
                  isPreSnap: true,
                });
              } else if (isUserCtrlOff && ((dirPre === 1 && kPre.rightPressed) || (dirPre === -1 && kPre.leftPressed))) {
                bridgeState.preSnapViolationChecked = true;
                _inst.x = _inst.x + 6 * dirPre;
                triggerStrictPenalty(ctrl, {
                  penaltyName: 'FALSE START',
                  foulSide: 'OFFENSE',
                  yards: 5,
                  automaticFirstDown: false,
                  description: 'OFFENSIVE PLAYER FLINCHED ACROSS LOS PRIOR TO SNAP (-5 YDS)',
                  isPreSnap: true,
                });
              }
            }
          } catch (epPre) {}
          return;
        }

        var prevX = typeof _inst.__rbPrevX === 'number' ? _inst.__rbPrevX : _inst.x;
        var prevY = typeof _inst.__rbPrevY === 'number' ? _inst.__rbPrevY : _inst.y;

        var res = origPlayerStep.apply(this, arguments);

        _inst.__rbVx = _inst.x - prevX;
        _inst.__rbVy = _inst.y - prevY;
        _inst.__rbPrevX = _inst.x;
        _inst.__rbPrevY = _inst.y;

        // 100% Event-Driven Hitbox Penalty Detectors (Zero RNG Gates)
        try {
          var cfgPen = readBridgeConfig();
          if (
            cfgPen &&
            !cfgPen.practiceMode &&
            cfgPen.controlMode !== 'CPU_VS_CPU' &&
            ctrl &&
            bInst &&
            Number(ctrl.gmlstate) === 2 &&
            !yyGetBool(bInst.gmlis_dead) &&
            !bridgeState.pendingPenalty &&
            bridgeState.penaltyCooldownPlays <= 0 &&
            bridgeState.penaltiesThisGame < 5
          ) {
            var bStPen = Number(bInst.gmlstate);
            // 1) Offensive Holding: OL physically grapples beaten rusher for >= 48 frames (0.8s+)
            if (yyGetBool(_inst.gmloffense) && Number(_inst.gmlposition) === 5 && (bStPen === 2 || bStPen === 19)) {
              var dfH = collectPlayers(OBJ_PLAYER_DF);
              var dirH = Number(ctrl.gmldrivedir) || 1;
              for (var dhi = 0; dhi < dfH.length; dhi++) {
                var rusher = dfH[dhi];
                var dHold = Math.hypot(rusher.x - _inst.x, rusher.y - _inst.y);
                var rusherPastAngle = (rusher.x - _inst.x) * dirH < -3 && Math.abs(rusher.y - _inst.y) > 5;
                if (dHold <= 15 && rusherPastAngle && !yyGetBool(rusher.gmltackling)) {
                  var keyH = String(_inst.id);
                  bridgeState.holdGrappleTicks[keyH] = (bridgeState.holdGrappleTicks[keyH] || 0) + 1;
                  if (bridgeState.holdGrappleTicks[keyH] >= 48) {
                    triggerStrictPenalty(ctrl, {
                      penaltyName: 'OFFENSIVE HOLDING',
                      foulSide: 'OFFENSE',
                      yards: 10,
                      automaticFirstDown: false,
                      description: 'LINEMAN HELD RUSHER PAST OUTSIDE LEVERAGE (-10 YDS)',
                      isPreSnap: false,
                    });
                    break;
                  }
                }
              }
            }
            // 2) Defensive Pass Interference: DB physically impedes targeted receiver near catchable pass (~1 in 20-25 contested plays)
            if (
              !bridgeState.dpiCollisionTriggered &&
              !bridgeState.dpiEvaluatedThisPlay &&
              !yyGetBool(_inst.gmloffense) &&
              (Number(_inst.gmlposition) === 8 || Number(_inst.gmlposition) === 9 || Number(_inst.gmlposition) === 7) &&
              bStPen === 3 &&
              Number(bInst.gmlheight) > 8 &&
              Math.hypot(_inst.x - bInst.x, _inst.y - bInst.y) > 28
            ) {
              var ofDpi = collectPlayers(OBJ_PLAYER_OF);
              var dirDpi = Number(ctrl.gmldrivedir) || 1;
              for (var wdi = 0; wdi < ofDpi.length; wdi++) {
                var wrDpi = ofDpi[wdi];
                var wpDpi = Number(wrDpi.gmlposition);
                if (wpDpi !== 3 && wpDpi !== 4) continue;
                var ballToWrDist = Math.hypot(wrDpi.x - bInst.x, wrDpi.y - bInst.y);
                var defToWrDist = Math.hypot(_inst.x - wrDpi.x, _inst.y - wrDpi.y);
                if (
                  defToWrDist <= 8 &&
                  (_inst.x - wrDpi.x) * dirDpi >= -2 &&
                  ballToWrDist > 28 &&
                  ballToWrDist <= 210
                ) {
                  bridgeState.dpiEvaluatedThisPlay = true;
                  if (Math.random() < 0.042) {
                    bridgeState.dpiCollisionTriggered = true;
                    var spotYdsDpi = Math.max(8, Math.min(35, Math.round(Math.abs(wrDpi.x - Number(ctrl.gmlx_scrim || 1300)) / 20)));
                    var isNflDpi = String(cfgPen.era || '').toUpperCase() === 'NFL';
                    triggerStrictPenalty(ctrl, {
                      penaltyName: 'DEFENSIVE PASS INTERFERENCE',
                      foulSide: 'DEFENSE',
                      yards: isNflDpi ? spotYdsDpi : 15,
                      automaticFirstDown: true,
                      description: isNflDpi
                        ? 'DEFENDER IMPEDED RECEIVER BEFORE BALL ARRIVAL (SPOT FOUL · 1ST DOWN)'
                        : 'DEFENDER IMPEDED RECEIVER BEFORE BALL ARRIVAL (+15 YDS · 1ST DOWN)',
                      isPreSnap: false,
                    });
                  }
                  break;
                }
              }
            }
          }
        } catch (ePenLive) {}

        try {
          var cfg = readBridgeConfig();
          if (!cfg || !cfg.position) return res;

          if (!ctrl || Number(ctrl.gmlstate) !== 2) return res;
          if (!bInst || yyGetBool(bInst.gmlis_dead)) return res;

          // Inject Remote Player 2 movement/tackle input on opposite team during Online Arena HOST match
          if (
            cfg.onlineRole === 'HOST' &&
            _inst.id !== bridgeState.activePlayerId &&
            Date.now() - (bridgeState.remoteP2Input.updatedAt || 0) < 4000
          ) {
            var p2In = bridgeState.remoteP2Input;
            var hostPoss = Number(ctrl.gmlpossession) === Number(ctrl.gmlhuman_team);
            var oppPoolP2 = hostPoss ? collectPlayers(OBJ_PLAYER_DF) : collectPlayers(OBJ_PLAYER_OF);
            var validP2 = null;
            for (var p2i = 0; p2i < oppPoolP2.length; p2i++) {
              if (oppPoolP2[p2i] && oppPoolP2[p2i].id === bridgeState.remoteP2PlayerId) {
                validP2 = oppPoolP2[p2i];
                break;
              }
            }
            if (!validP2 && oppPoolP2.length > 0) {
              var bestP2Dist = 99999;
              for (var p2j = 0; p2j < oppPoolP2.length; p2j++) {
                var cP2 = oppPoolP2[p2j];
                if (!cP2) continue;
                var dP2 = Math.hypot(cP2.x - bInst.x, cP2.y - bInst.y);
                if (dP2 < bestP2Dist) {
                  bestP2Dist = dP2;
                  validP2 = cP2;
                }
              }
              if (validP2) bridgeState.remoteP2PlayerId = validP2.id;
            }
            if (p2In.switchBtn && p2In.seq !== p2In.lastSwitchSeq && oppPoolP2.length > 1) {
              p2In.lastSwitchSeq = p2In.seq;
              var curIdx2 = oppPoolP2.findIndex(function (x) { return x && x.id === bridgeState.remoteP2PlayerId; });
              var nextIdx2 = (curIdx2 + 1) % oppPoolP2.length;
              if (oppPoolP2[nextIdx2]) {
                bridgeState.remoteP2PlayerId = oppPoolP2[nextIdx2].id;
                validP2 = oppPoolP2[nextIdx2];
              }
            }
            if (validP2 && _inst.id === validP2.id) {
              if (Math.abs(p2In.dx) > 0.05 || Math.abs(p2In.dy) > 0.05) {
                _inst.gmljdir = ((Math.atan2(-p2In.dy, p2In.dx) * 180) / Math.PI + 360) % 360;
                _inst.gmljforce = 1;
                if (Number(_inst.gmlanim) === 0 && typeof gml_Script_s_set_anim === 'function') {
                  gml_Script_s_set_anim(_inst, _other, 2);
                }
                if (typeof path_exists === 'function' && yyGetBool(path_exists(_inst.gmlmy_route))) {
                  path_delete(_inst.gmlmy_route);
                }
              }
              if (p2In.action && typeof gml_Script_s_do_dive === 'function') {
                gml_Script_s_do_dive(_inst, _other);
              }
              return res;
            }
          }

          // Sound AI OL pass protection & RB vision when AI teammates are off-ball
          if (_inst.id !== bridgeState.activePlayerId) {
            if (yyGetBool(_inst.gmloffense) && Number(_inst.gmlposition) === 5 && !_inst.gmltackling) {
              var dirOl = Number(ctrl.gmldrivedir) || 1;
              var wallX = (Number(ctrl.gmlx_scrim) || 1300) - 24 * dirOl;
              if ((_inst.x - wallX) * dirOl > 18) {
                _inst.gmljdir = dirOl === 1 ? 180 : 0;
                _inst.gmljforce = 0.45;
              }
            }
            return res;
          }

          if (cfg.controlMode === 'CPU_VS_CPU') return res;
          var pos = cfg.position;
          var k = bridgeState.keys;
          var bsCarrier = Number(bInst.gmlstate);
          var isCarrier = bInst.gmlholder === _inst.id && (bsCarrier === 5 || bsCarrier === 6 || bsCarrier === 9);
          var defLiveNow = isDefenseLiveMode(cfg, ctrl);

          if (!isCarrier && (defLiveNow || isOffenseOffBallPosition(pos) || (cfg.playBothSides && Number(_inst.gmlposition) !== 1))) {
            var dx = (k.right ? 1 : 0) - (k.left ? 1 : 0);
            var dy = (k.down ? 1 : 0) - (k.up ? 1 : 0);

            if (dx !== 0 || dy !== 0) {
              var deg = ((Math.atan2(-dy, dx) * 180) / Math.PI + 360) % 360;
              _inst.gmljdir = deg;
              _inst.gmljforce = 1;
              if (Number(_inst.gmlanim) === 0 && typeof gml_Script_s_set_anim === 'function') {
                gml_Script_s_set_anim(_inst, _other, 2);
              }
              if (typeof path_exists === 'function' && yyGetBool(path_exists(_inst.gmlmy_route))) {
                path_delete(_inst.gmlmy_route);
              }
            }

            if (k.actionPressed && !k.switchPressed) {
              if (defLiveNow && typeof gml_Script_s_do_dive === 'function') {
                if (bInst.gmlholder && bInst.gmlholder !== -4) {
                  var tgt = yyInst(_inst, _other, bInst.gmlholder);
                  if (tgt) {
                    _inst.gmljdir = ((Math.atan2(-(tgt.y - _inst.y), tgt.x - _inst.x) * 180) / Math.PI + 360) % 360;
                  }
                }
                gml_Script_s_do_dive(_inst, _other);
              } else if ((pos === 'WR' || pos === 'TE' || pos === 'RB') && (Number(bInst.gmlstate) === 2 || Number(bInst.gmlstate) === 0)) {
                bridgeState.callForBall = true;
              } else if ((pos === 'WR' || pos === 'TE' || pos === 'RB' || pos === 'OL') && typeof gml_Script_s_do_dive === 'function') {
                gml_Script_s_do_dive(_inst, _other);
                if (pos === 'OL' && !isUserCurrentlySitting(cfg)) bridgeState.liveBlocks += 1;
              }
            }
          }
        } catch (e) {}

        return res;
      };
    });

    // 7c. Hook s_draw_my_route: Hide CPU offensive route arrows/lines when user is playing Defense
    hookGmlScript('gml_Script_s_draw_my_route', 'kgml_Script_s_draw_my_route', function (origDrawRoute) {
      return function (_inst, _other) {
        var cfg = readBridgeConfig();
        var ctrl = yyInst(_inst, _other, OBJ_CONTROLLER);
        if (cfg && ctrl && isDefenseLiveMode(cfg, ctrl)) {
          try {
            if (_inst && typeof path_exists === 'function' && yyGetBool(path_exists(_inst.gmlmy_route))) {
              var gmllastx = _inst.gmlmy_route_startx;
              var gmllasty = _inst.gmlmy_route_starty;
              var gmlnum = path_get_number(_inst.gmlmy_route);
              var ddir = Number(ctrl.gmldrivedir);
              for (var gmlpt = 0; gmlpt < gmlnum; gmlpt++) {
                var gmlnextx = Math.round(_inst.gmlmy_route_startx + path_get_point_x(_inst.gmlmy_route, gmlpt));
                var gmlnexty = Math.round(
                  _inst.gmlmy_route_starty > 300
                    ? _inst.gmlmy_route_starty - path_get_point_y(_inst.gmlmy_route, gmlpt)
                    : _inst.gmlmy_route_starty + path_get_point_y(_inst.gmlmy_route, gmlpt)
                );
                _inst.gmlmy_route_end_dir = 999;
                if (ddir === -1 && gmlnextx <= gmllastx && typeof point_direction === 'function') {
                  _inst.gmlmy_route_end_dir = point_direction(gmllastx, gmllasty, gmlnextx, gmlnexty);
                } else if (ddir === 1 && gmlnextx >= gmllastx && typeof point_direction === 'function') {
                  _inst.gmlmy_route_end_dir = point_direction(gmllastx, gmllasty, gmlnextx, gmlnexty);
                }
                gmllastx = gmlnextx;
                gmllasty = gmlnexty;
              }
              if (_inst.gmlte_blocking) _inst.gmlmy_route_end_dir = 999;
            }
          } catch (e) {}
          return;
        }
        return origDrawRoute.apply(this, arguments);
      };
    });

    // 8. Hook s_obj_controller_draw_begin: Signature/Custom Turf (preserving yard lines & numbers), Custom Endzones, 50/25-yd Logos, Scrimmage, Replay & Red Ring
    hookGmlScript('gml_Script_s_obj_controller_draw_begin', 'kgml_Script_s_obj_controller_draw_begin', function (origDrawBegin) {
      return function (_inst, _other) {
        var res = origDrawBegin.apply(this, arguments);
        try {
          markGmlGraphicsReady();
          if (typeof shader_reset === 'function') shader_reset();
          if (typeof draw_set_alpha === 'function') draw_set_alpha(1);
          if (typeof draw_set_colour === 'function') draw_set_colour(16777215);
          var cfg = readBridgeConfig();
          if (!cfg || Number(_inst.gmlstate) < 0) return res;
          if (!bridgeState.matchFieldReadyPosted) {
            bridgeState.matchFieldReadyPosted = true;
            postToParent({ type: 'RB_MATCH_INITIALIZED', ts: Date.now() });
          }

          var gdField = yyInst(_inst, _other, OBJ_MASTER);
          var isPracticeField =
            (gdField && Number(gdField.gmlgamepractice) > 0 && Number(cfg.practiceMode || 0) !== 4) ||
            (Number(cfg.practiceMode || 0) > 0 && Number(cfg.practiceMode || 0) !== 4);

          if (!isPracticeField) {
            var eraUpper = String(cfg.homeEra || cfg.era || '').toUpperCase();
            var isCoField = eraUpper === 'COLLEGE' || (typeof gml_Script_s_is_co_mode === 'function' && yyGetBool(gml_Script_s_is_co_mode(_inst, _other)));

            // Layer 1: High-Resolution Custom Turf (native 2000x336 1:1 sharpness)
            try {
              var turfSpr = getCustomTurfSprite(cfg, isCoField);
              if (turfSpr && turfSpr.spr >= 0 && typeof draw_sprite_ext === 'function') {
                draw_sprite_ext(_inst, turfSpr.spr, 0, 300, 132, 1, 1, 0, 16777215, 1);
              }
            } catch (eL1) {}

            // Layer 2: Custom Endzones & Field Stamps
            try {
              var leftEzSpr = getCustomEndzoneSprite('L', cfg);
              var rightEzSpr = getCustomEndzoneSprite('R', cfg);
              if (leftEzSpr) drawCachedPixelSprite(_inst, leftEzSpr, 100, 132, 1);
              if (rightEzSpr) drawCachedPixelSprite(_inst, rightEzSpr, 2302, 132, 1);

              var stampVal = cfg.customField ? (cfg.customField.commemorativeStamp || cfg.customField.stamp || 'NONE') : 'NONE';
              var stampSpr = getCommemorativeStampSprite(stampVal);
              if (stampSpr) {
                drawCachedPixelSprite(_inst, stampSpr, 700 - stampSpr.w * 0.5, 300 - stampSpr.h * 0.5, 0.9);
                drawCachedPixelSprite(_inst, stampSpr, 1900 - stampSpr.w * 0.5, 300 - stampSpr.h * 0.5, 0.9);
              }
            } catch (eL2) {}

            // Layer 3: 25-yard Conference Emblems (COLLEGE ONLY)
            if (typeof shader_reset === 'function') shader_reset();
            if (typeof draw_set_alpha === 'function') draw_set_alpha(1);
            if (typeof draw_set_colour === 'function') draw_set_colour(16777215);
            var confSpr = null;
            try {
              confSpr = eraUpper === 'COLLEGE' ? getConferenceEmblemSprite(cfg, false) : null;
              if (confSpr) {
                drawCachedPixelSprite(_inst, confSpr, 800 - confSpr.w * 0.5, 210 - confSpr.h * 0.5, 0.92);
                drawCachedPixelSprite(_inst, confSpr, 1800 - confSpr.w * 0.5, 390 - confSpr.h * 0.5, 0.92);
              }
            } catch (eL3) {}

            // Layer 4: 50-yard Midfield Logo / Pixel Crest / Varsity Block Monogram
            if (typeof shader_reset === 'function') shader_reset();
            if (typeof draw_set_alpha === 'function') draw_set_alpha(1);
            if (typeof draw_set_colour === 'function') draw_set_colour(16777215);
            try {
              var mfType = cfg.customField && cfg.customField.midfieldType ? cfg.customField.midfieldType : 'TEAM_LOGO';
              var midfieldImgUrl =
                cfg.eventLogoUrl ||
                (mfType === 'TEAM_LOGO' || mfType === 'RETRO_CREST' || mfType === 'STATE_OUTLINE' || !cfg.customField
                  ? (cfg.homeLogoUrl || cfg.homePixelCrestUrl || '')
                  : '');
              if (midfieldImgUrl) {
                var logoEntry = ensureMidfieldLogoSprite(midfieldImgUrl);
                if (!logoEntry && cfg.homePixelCrestUrl && cfg.homePixelCrestUrl !== midfieldImgUrl) {
                  logoEntry = ensureMidfieldLogoSprite(cfg.homePixelCrestUrl);
                }
                if (logoEntry && logoEntry.ready && logoEntry.spr >= 0) {
                  drawCachedPixelSprite(_inst, logoEntry, 1300 - logoEntry.w * 0.5, 300 - logoEntry.h * 0.5, 0.92);
                } else {
                  var fallbackMono = getMidfieldMonogramSprite(cfg);
                  if (fallbackMono) drawCachedPixelSprite(_inst, fallbackMono, 1300 - fallbackMono.w * 0.5, 300 - fallbackMono.h * 0.5, 0.92);
                }
              } else if (mfType === 'CONF_BADGE') {
                var centerConfSpr = confSpr || getConferenceEmblemSprite(cfg, true);
                if (centerConfSpr && centerConfSpr.spr >= 0 && isCachedSpriteValid(centerConfSpr.spr)) {
                  draw_sprite_ext(_inst, centerConfSpr.spr, 0, 1300 - centerConfSpr.w * 0.85, 300 - centerConfSpr.h * 0.85, 1.7, 1.7, 0, 16777215, 0.92);
                }
              } else {
                var letterSpr = getMidfieldMonogramSprite(cfg);
                if (letterSpr) drawCachedPixelSprite(_inst, letterSpr, 1300 - letterSpr.w * 0.5, 300 - letterSpr.h * 0.5, 0.92);
              }
            } catch (eL4) {}

            // Layer 5: Directional Ground Shadows + Weather Visuals + Animated Sideline Crowd + Lighting Scrim
            try {
              var tod = String(cfg.timeOfDay || 'DAY').toUpperCase();
              var rawWeatherVis = String(cfg.rawWeather || (cfg.weatherType === 2 ? 'SNOW' : cfg.weatherType === 1 ? 'RAIN' : 'CLEAR')).toUpperCase();
              var shadowDx = tod === 'SUNSET' ? 5 : tod === 'NIGHT' ? 2 : 1;
              var shadowDy = tod === 'SUNSET' ? 7 : 5;
              var camV = g_pBuiltIn.view_camera && g_pBuiltIn.view_camera[0];
              var vx0 = camV !== undefined && typeof camera_get_view_x === 'function' ? camera_get_view_x(camV) : 950;
              var vy0 = camV !== undefined && typeof camera_get_view_y === 'function' ? camera_get_view_y(camV) : 100;
              var vw0 = camV !== undefined && typeof camera_get_view_width === 'function' ? camera_get_view_width(camV) : 720;
              var vh0 = camV !== undefined && typeof camera_get_view_height === 'function' ? camera_get_view_height(camV) : 400;

              if (typeof draw_ellipse_colour === 'function' && Number(_inst.gmlstate) !== 1) {
                draw_set_alpha(tod === 'SUNSET' ? 0.36 : 0.28);
                var allSh = collectPlayers(OBJ_PLAYER_OF).concat(collectPlayers(OBJ_PLAYER_DF));
                for (var shi = 0; shi < allSh.length; shi++) {
                  var shP = allSh[shi];
                  if (!shP || !Number.isFinite(shP.x) || !Number.isFinite(shP.y)) continue;
                  draw_ellipse_colour(shP.x - 8 + shadowDx, shP.y + 3 + shadowDy, shP.x + 8 + shadowDx, shP.y + 8 + shadowDy, 0, 0, false);
                }
                draw_set_alpha(1);
              }

              if (rawWeatherVis === 'SNOW' && typeof draw_rectangle_colour === 'function') {
                if (!bridgeState.snowPatches) {
                  bridgeState.snowPatches = [];
                  for (var spi = 0; spi < 18; spi++) {
                    bridgeState.snowPatches.push({
                      x: 340 + ((spi * 113) % 1920),
                      y: 144 + ((spi * 71) % 305),
                      w: 16 + (spi % 4) * 8,
                      h: 5 + (spi % 3) * 3,
                    });
                  }
                }
                var snowCol = hexToGmColor('#f1f5f9');
                draw_set_alpha(0.32);
                for (var spj = 0; spj < bridgeState.snowPatches.length; spj++) {
                  var sp = bridgeState.snowPatches[spj];
                  draw_rectangle_colour(sp.x, sp.y, sp.x + sp.w, sp.y + sp.h, snowCol, snowCol, snowCol, snowCol, false);
                }
                draw_set_alpha(1);
              }

              if (typeof draw_line_colour === 'function' && typeof draw_rectangle_colour === 'function') {
                var wForceDraw = rawWeatherVis === 'HEAVY_WIND' ? 9 : rawWeatherVis === 'SNOW' ? 5 : rawWeatherVis === 'RAIN' ? 4 : 2;
                var flagFlutter = Math.sin(Date.now() * (0.008 + wForceDraw * 0.0015)) * (3 + wForceDraw * 0.6);
                var flagCol = hexToGmColor('#f97316');
                var postXs = [100, 2500];
                for (var pxi = 0; pxi < postXs.length; pxi++) {
                  var pxG = postXs[pxi];
                  draw_rectangle_colour(pxG - 1, 266, pxG + 1 + Math.round(wForceDraw * 1.4), 270 + Math.round(flagFlutter * 0.3), flagCol, flagCol, flagCol, flagCol, false);
                }
              }

              if (typeof draw_rectangle_colour === 'function' && Number.isFinite(vx0) && Number.isFinite(vw0)) {
                var isCheer = Date.now() < (bridgeState.crowdCheerUntil || 0) || (cfg.stadiumPulse || 0) >= 75;
                var pulseTick = Date.now() * (isCheer ? 0.018 : 0.005);
                var crowdCol1 = hexToGmColor(cfg.homeKit ? cfg.homeKit.shirt : '#2563eb');
                var crowdCol2 = hexToGmColor('#e8c14b');
                for (var cxi = Math.max(260, Math.floor(vx0 / 28) * 28); cxi < Math.min(2340, vx0 + vw0 + 28); cxi += 28) {
                  var bounceTop = Math.round(Math.abs(Math.sin(pulseTick + cxi * 0.13)) * (isCheer ? 4 : 1));
                  var bounceBot = Math.round(Math.abs(Math.cos(pulseTick + cxi * 0.17)) * (isCheer ? 4 : 1));
                  var cUse = ((cxi / 28) % 3 === 0) ? crowdCol2 : crowdCol1;
                  draw_rectangle_colour(cxi - 3, 105 - bounceTop, cxi + 3, 112 - bounceTop, cUse, cUse, cUse, cUse, false);
                  draw_rectangle_colour(cxi - 3, 485 + bounceBot, cxi + 3, 492 + bounceBot, cUse, cUse, cUse, cUse, false);
                }
              }

              if ((rawWeatherVis === 'RAIN' || rawWeatherVis === 'SNOW') && typeof draw_line_colour === 'function') {
                var pNow = Date.now() * 0.08;
                var pCol = rawWeatherVis === 'SNOW' ? hexToGmColor('#ffffff') : hexToGmColor('#93c5fd');
                draw_set_alpha(rawWeatherVis === 'SNOW' ? 0.78 : 0.48);
                for (var pti = 0; pti < 48; pti++) {
                  var rx = vx0 + ((pti * 97 + Math.round(pNow * (rawWeatherVis === 'SNOW' ? 0.5 : 1.1))) % Math.max(200, Math.round(vw0)));
                  var ry = vy0 + ((pti * 59 + Math.round(pNow * (rawWeatherVis === 'SNOW' ? 1.1 : 3.2))) % Math.max(160, Math.round(vh0)));
                  if (rawWeatherVis === 'SNOW') {
                    draw_rectangle_colour(rx, ry, rx + 2, ry + 2, pCol, pCol, pCol, pCol, false);
                  } else {
                    draw_line_colour(rx, ry, rx - 3, ry + 8, pCol, pCol);
                  }
                }
                draw_set_alpha(1);
              }

              if (typeof draw_rectangle_colour === 'function') {
                var standsScrim = hexToGmColor('#04070e');
                draw_set_alpha(tod === 'NIGHT' ? 0.44 : 0.32);
                draw_rectangle_colour(vx0 - 20, Math.min(vy0, 0), vx0 + vw0 + 20, 122, standsScrim, standsScrim, standsScrim, standsScrim, false);
                draw_rectangle_colour(vx0 - 20, 478, vx0 + vw0 + 20, Math.max(vy0 + vh0 + 20, 620), standsScrim, standsScrim, standsScrim, standsScrim, false);
                // Soft sideline apron shadow framing the field
                draw_set_alpha(tod === 'NIGHT' ? 0.24 : 0.14);
                draw_rectangle_colour(vx0 - 20, 122, vx0 + vw0 + 20, 132, standsScrim, standsScrim, standsScrim, standsScrim, false);
                draw_rectangle_colour(vx0 - 20, 468, vx0 + vw0 + 20, 478, standsScrim, standsScrim, standsScrim, standsScrim, false);
                if (tod === 'SUNSET' || tod === 'NIGHT') {
                  var ambCol = tod === 'SUNSET' ? hexToGmColor('#ea580c') : hexToGmColor('#020617');
                  draw_set_alpha(tod === 'SUNSET' ? 0.12 : 0.15);
                  draw_rectangle_colour(vx0 - 20, vy0 - 20, vx0 + vw0 + 20, vy0 + vh0 + 20, ambCol, ambCol, ambCol, ambCol, false);
                  if (tod === 'NIGHT') {
                    var beamCol = hexToGmColor('#fef9c3');
                    draw_set_alpha(0.055);
                    draw_rectangle_colour(vx0 + vw0 * 0.12, vy0 + 18, vx0 + vw0 * 0.46, vy0 + vh0 - 18, beamCol, beamCol, beamCol, beamCol, false);
                    draw_rectangle_colour(vx0 + vw0 * 0.54, vy0 + 18, vx0 + vw0 * 0.88, vy0 + vh0 - 18, beamCol, beamCol, beamCol, beamCol, false);
                  } else if (tod === 'SUNSET') {
                    var sunCol = hexToGmColor('#fde68a');
                    draw_set_alpha(0.05);
                    draw_rectangle_colour(vx0 - 10, vy0 + 10, vx0 + vw0 * 0.52, vy0 + vh0 - 10, sunCol, sunCol, sunCol, sunCol, false);
                  }
                }
                draw_set_alpha(1);
              }
            } catch (eL5) {}

            // Layer 6: Scrimmage / 1st-down / Kick Cone & Dead Ball Target
            try {
              var ctrlSt = Number(_inst.gmlstate);
              if (
                ctrlSt === 2 ||
                (ctrlSt === 3 && Number(_inst.gmllast_play) !== 1 && Number(global.gmlreplay_end) !== 6 && Number(global.gmlreplay_end) !== 7)
              ) {
                if (ctrlSt === 2 && yyGetBool(_inst.gmlkicking)) {
                  if (typeof gml_Script_s_draw_kick_cone === 'function') gml_Script_s_draw_kick_cone(_inst, _other);
                } else if (typeof gml_Script_s_draw_scrimmage === 'function') {
                  gml_Script_s_draw_scrimmage(_inst, _other);
                }
                if (ctrlSt === 2 && typeof global.gmlmaster_ball !== 'undefined') {
                  var ballsArr = GetWithArray(global.gmlmaster_ball);
                  for (var biF = 0; biF < ballsArr.length; biF++) {
                    var bF = ballsArr[biF];
                    if (bF && Number(bF.gmlxdead) > 0 && Number.isFinite(bF.gmlydead) && typeof draw_sprite_ext === 'function') {
                      var deadCol = Number(bF.gmlstate) === 14 ? 65280 : 255;
                      draw_sprite_ext(bF, YYASSET_REF(0x0100002F), 0, bF.gmlxdead, bF.gmlydead, 2, 2, 0, deadCol, 1);
                    }
                  }
                }
              }
            } catch (eL6) {}
          }

          // Layer 7: Instant Replay Frame Renderer
          try {
            if (bridgeState.replayPlaying && Array.isArray(bridgeState.replayClip) && bridgeState.replayClip.length > 0) {
              var rfIdx = Math.max(0, Math.min(bridgeState.replayClip.length - 1, Math.floor(bridgeState.replayIndex)));
              var rf = bridgeState.replayClip[rfIdx];
              if (rf) {
                var camRep = g_pBuiltIn.view_camera && g_pBuiltIn.view_camera[0];
                if (camRep !== undefined && typeof camera_set_view_pos === 'function') {
                  camera_set_view_pos(camRep, rf.camX, rf.camY);
                }
                if (Array.isArray(rf.players) && typeof draw_sprite_ext === 'function') {
                  for (var piR = 0; piR < rf.players.length; piR++) {
                    var rpD = rf.players[piR];
                    if (!rpD || !Number.isFinite(rpD.x) || !Number.isFinite(rpD.y)) continue;
                    try {
                      if (rpD.inst && typeof gml_Script_s_shader_set_uniforms === 'function') {
                        gml_Script_s_shader_set_uniforms(rpD.inst, _other);
                      }
                      draw_sprite_ext(_inst, rpD.spr, rpD.img, rpD.x, rpD.y - (rpD.z || 0), rpD.xs || 1, rpD.ys || 1, 0, 16777215, 0.92);
                      if (typeof shader_reset === 'function') shader_reset();
                    } catch (reDraw) {}
                  }
                }
                if (typeof draw_circle_color === 'function' && Number.isFinite(rf.bx) && Number.isFinite(rf.by)) {
                  var ballColR = hexToGmColor('#b45309');
                  var ballBorderR = hexToGmColor('#fde68a');
                  draw_set_alpha(0.35);
                  draw_circle_color(rf.bx, rf.by + 2, 4, 0, 0, false);
                  draw_set_alpha(1);
                  draw_circle_color(rf.bx, rf.by - (rf.bh || 0), 4, ballColR, ballBorderR, false);
                }
              }
            }
          } catch (eL7) {}

          // Layer 8: Crisp RED Circle draws cleanly inside s_obj_player_draw_begin beneath player sprite
        } catch (e) {}
        return res;
      };
    });

    // 8b. Shrink overhead player position initials slightly (from 1.5 down to ~0.95) for cleaner field visibility
    hookGmlScript('gml_Script_draw_hd_text_transformed_color', 'kgml_Script_draw_hd_text_transformed_color', function (origDrawHdText) {
      return function (_inst, _other, _x, _y, _str, _xscale, _yscale, _rot, _c1, _c2, _c3, _c4, _alpha) {
        if (
          _inst &&
          typeof _inst.gmlpos_name3 === 'string' &&
          _inst.gmlpos_name3 !== '' &&
          String(_str) === _inst.gmlpos_name3 &&
          Number(_xscale) >= 1.2 &&
          Number(_yscale) >= 1.2
        ) {
          var compactArgs = Array.prototype.slice.call(arguments);
          compactArgs[5] = 0.95;
          compactArgs[6] = 0.95;
          return origDrawHdText.apply(this, compactArgs);
        }
        return origDrawHdText.apply(this, arguments);
      };
    });

    // 9. Hook s_end_match: capture final score & player stats cleanly from Retro Bowl memory
    hookGmlScript('gml_Script_s_end_match', 'kgml_Script_s_end_match', function (origEndMatch) {
      return function (_inst, _other, _arg0) {
        var payload = null;
        try {
          var ctrl = yyInst(_inst, _other, OBJ_CONTROLLER);
          if (ctrl && ctrl.gmlteam_score) {
            var awayScore = Number(ctrl.gmlteam_score[0]) || 0;
            var homeScore = Number(ctrl.gmlteam_score[1]) || 0;
            var humanIdx = Number(ctrl.gmlhuman_team) || 0;
            var myScore = humanIdx === 1 ? homeScore : awayScore;
            var oppScore = humanIdx === 1 ? awayScore : homeScore;

            var rosterEntries = [];
            var activeRoster = ctrl.gmlteam_roster ? ctrl.gmlteam_roster[humanIdx] : -4;
            if (activeRoster && activeRoster !== -4 && ds_exists(activeRoster, 2)) {
              var sz = ds_list_size(activeRoster);
              for (var i = 0; i < sz; i++) {
                var p = ds_list_find_value(activeRoster, i);
                if (!p) continue;
                rosterEntries.push({
                  lname: String(ds_map_find_value(p, 'lname') || ''),
                  pos: Number(ds_map_find_value(p, 'position') || 0) || 0,
                  statAttempts: Math.round(Number(ds_map_find_value(p, 'stat_attempts') || 0) || 0),
                  statComplete: Math.round(Number(ds_map_find_value(p, 'stat_complete') || 0) || 0),
                  statYards: Math.round(Number(ds_map_find_value(p, 'stat_yards') || 0) || 0),
                  statLongest: Math.round(Number(ds_map_find_value(p, 'stat_longest') || 0) || 0),
                  statTouchdowns: Math.round(Number(ds_map_find_value(p, 'stat_touchdowns') || 0) || 0),
                  statFumbles: Math.round(Number(ds_map_find_value(p, 'stat_fumbles') || 0) || 0),
                  statInt: Math.round(Number(ds_map_find_value(p, 'stat_int') || 0) || 0),
                  statSacks: Math.round(Number(ds_map_find_value(p, 'stat_sacks') || 0) || 0),
                  statTackles: Math.round(Number(ds_map_find_value(p, 'stat_tackles') || 0) || 0),
                  statRushAttempts: Math.round(Number(ds_map_find_value(p, 'stat_rush_attempts') || 0) || 0),
                  statRushYards: Math.round(Number(ds_map_find_value(p, 'stat_rush_yards') || 0) || 0),
                  statRushLongest: Math.round(Number(ds_map_find_value(p, 'stat_rush_longest') || 0) || 0),
                  statRushTouchdowns: Math.round(Number(ds_map_find_value(p, 'stat_rush_touchdowns') || 0) || 0),
                  statReturnYards: Math.round(Number(ds_map_find_value(p, 'stat_return_yards') || 0) || 0),
                  statReturnLongest: Math.round(Number(ds_map_find_value(p, 'stat_return_longest') || 0) || 0),
                  statReturnTds: Math.round(Number(ds_map_find_value(p, 'stat_return_tds') || 0) || 0),
                  statReturnAttempts: Math.round(Number(ds_map_find_value(p, 'stat_return_attempts') || 0) || 0),
                  seasonGames: Math.round(Number(ds_map_find_value(p, 'season_games') || 0) || 0),
                });
              }
            }
            var cfgEnd = readBridgeConfig();
            var sitEndNow = isUserCurrentlySitting(cfgEnd);
            var wasBenchedEnd = Boolean(
              bridgeState.performanceBenchApplied ||
              (bridgeState.blowoutRotationApplied && cfgEnd && cfgEnd.isUserStarter !== false) ||
              sitEndNow
            );
            var didNotPlayEnd = Boolean(
              cfgEnd &&
              cfgEnd.careerMode !== 'COACH' &&
              cfgEnd.isUserStarter === false &&
              !bridgeState.garbageTimeSubbedIn
            );
            payload = {
              type: 'RB_MATCH_FINISHED',
              myScore: myScore,
              oppScore: oppScore,
              rosterEntries: rosterEntries,
              telemetry: Object.assign({}, bridgeState.matchTelemetry, {
                userWasSitting: sitEndNow,
                userDidNotPlay: didNotPlayEnd,
                blockSimProjection: wasBenchedEnd || didNotPlayEnd,
              }),
              ts: Date.now(),
            };
          }
        } catch (e) {}

        var res = origEndMatch.apply(this, arguments);

        if (payload && !bridgeState.postedFinish) {
          bridgeState.postedFinish = true;
          postToParent(payload);
        }
        return res;
      };
    });
  }

  window.__RB_BOOT_BRIDGE__ = function () {
    if (window.__RB_ENGINE_STARTED__) return;
    if (typeof GameMaker_Init === 'function') {
      window.__RB_ENGINE_STARTED__ = true;
      try {
        installBridgeHooks();
      } catch (err) {
        console.warn('[RB Bridge] Hook installation warning:', err);
      }
      try {
        GameMaker_Init();
      } catch (err) {
        console.error('[RB Bridge] GameMaker_Init error:', err);
        postToParent({ type: 'RB_ENGINE_ERROR', error: String((err && err.message) || err) });
      }
      postToParent({ type: 'RB_ENGINE_READY', ts: Date.now() });
    }
  };

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    window.__RB_BOOT_BRIDGE__();
  } else {
    window.addEventListener('DOMContentLoaded', window.__RB_BOOT_BRIDGE__);
    window.addEventListener('load', window.__RB_BOOT_BRIDGE__);
  }
})();
