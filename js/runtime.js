/*!
 * Pixel World — offline player runtime for pixel-art office scenes.
 *
 * Zero dependencies. Consumes 112x96 sprite sheets (7 columns x 3 rows of
 * 16x32 frames) produced by the EzyFast Pixel Art Editor / pixel-agents build.
 *
 * Scene format: ezyfast-pixel-world-scene-v1 (see README.md in this folder).
 *
 * Character art derived from pixel-agents (MIT, (c) 2026 Pablo De Luca).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
  if (typeof window !== 'undefined') {
    window.PixelWorld = api;
    if (window.PIXEL_WORLD && window.PIXEL_WORLD.scene) {
      var boot = function () {
        var el = document.getElementById('pixel-world-root');
        if (!el) { el = document.body; }
        api.mount(el, window.PIXEL_WORLD);
      };
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
      } else {
        boot();
      }
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var VERSION = '1.0.0';
  var TILE = 16;
  var FRAME_W = 16;
  var FRAME_H = 32;
  var ROW = { down: 0, up: 1, right: 2 };
  var WALK_SPEED = 4.4;          /* tiles per second */
  var WALK_FPS = 7;
  var WALK_SEQ = [0, 1, 2, 1];
  var TYPE_SEQ = [3, 4];
  var READ_SEQ = [5, 6];

  var PALETTE = {
    floorA: '#d8cbb4',
    floorB: '#d1c3aa',
    floorLine: '#c3b49a',
    wall: '#2c3850',
    wallTop: '#42536f',
    wallBottom: '#1d2638',
    window: '#7dd3fc',
    windowGlow: '#bae6fd',
    wood: '#9a6435',
    woodDark: '#74491f',
    woodLight: '#b97c46',
    metal: '#94a3b8',
    metalDark: '#64748b',
    monitor: '#28303c',
    screen: '#5eead4',
    screenAlt: '#38bdf8',
    leaf: '#22c55e',
    leafDark: '#15803d',
    pot: '#a16207',
    sofa: '#475569',
    sofaLight: '#64748b',
    paper: '#f8fafc',
    rug: '#5b3fa8',
    rugLine: '#7c5cd6',
    white: '#f1f5f9',
    ink: '#334155'
  };

  var BLOCKED_TYPES = {
    wall: 1, window: 1, desk: 1, chair: 1, table: 1, counter: 1,
    plant: 1, sofa: 1, whiteboard: 1, cooler: 1
  };
  var FLOOR_TYPES = { rug: 1 };

  /* ======================================================================
   * Maps
   * ==================================================================== */

  var MAPS = {
    'office-a': {
      label: 'Kantor Startup',
      cols: 26,
      rows: 15,
      features: [
        /* shell */
        { type: 'wall', x: 0, y: 0, w: 26, h: 1 },
        { type: 'wall', x: 0, y: 14, w: 26, h: 1 },
        { type: 'wall', x: 0, y: 0, w: 1, h: 15 },
        { type: 'wall', x: 25, y: 0, w: 1, h: 15 },
        { type: 'window', x: 5, y: 0, w: 3, h: 1, z: 2 },
        { type: 'window', x: 16, y: 0, w: 3, h: 1, z: 2 },
        { type: 'door', x: 11, y: 14, w: 3, h: 1, z: 2 },

        /* dev pod (top-left) */
        { type: 'desk', x: 3, y: 2, w: 3, h: 2 },
        { type: 'desk', x: 9, y: 2, w: 3, h: 2 },
        { type: 'chair', x: 4, y: 4, w: 1, h: 1 },
        { type: 'chair', x: 10, y: 4, w: 1, h: 1 },

        /* whiteboard + meeting (top-right) */
        { type: 'whiteboard', x: 14, y: 2, w: 3, h: 1 },
        { type: 'table', x: 18, y: 3, w: 4, h: 2 },
        { type: 'chair', x: 18, y: 2, w: 1, h: 1 },
        { type: 'chair', x: 19, y: 2, w: 1, h: 1 },
        { type: 'chair', x: 20, y: 2, w: 1, h: 1 },
        { type: 'chair', x: 21, y: 2, w: 1, h: 1 },
        { type: 'chair', x: 18, y: 5, w: 1, h: 1 },
        { type: 'chair', x: 19, y: 5, w: 1, h: 1 },
        { type: 'chair', x: 20, y: 5, w: 1, h: 1 },
        { type: 'chair', x: 21, y: 5, w: 1, h: 1 },
        { type: 'plant', x: 23, y: 6, w: 1, h: 1 },

        /* design pod (middle-left) */
        { type: 'desk', x: 3, y: 7, w: 3, h: 2 },
        { type: 'desk', x: 9, y: 7, w: 3, h: 2 },
        { type: 'chair', x: 4, y: 9, w: 1, h: 1 },
        { type: 'chair', x: 10, y: 9, w: 1, h: 1 },

        /* lounge (middle-right) */
        { type: 'rug', x: 15, y: 8, w: 6, h: 3 },
        { type: 'sofa', x: 16, y: 8, w: 4, h: 1 },
        { type: 'plant', x: 13, y: 12, w: 1, h: 1 },

        /* pantry (bottom-left) */
        { type: 'counter', x: 3, y: 11, w: 4, h: 1 },
        { type: 'cooler', x: 8, y: 11, w: 1, h: 1 },
        { type: 'plant', x: 21, y: 11, w: 1, h: 1 },
        { type: 'plant', x: 23, y: 12, w: 1, h: 1 }
      ],
      spots: {
        'dev-1': [4, 5],
        'dev-chat': [5, 5],
        'dev-2': [10, 5],
        'design-1': [4, 10],
        'design-chat': [5, 10],
        'design-2': [10, 10],
        'meeting-n': [19, 1],
        'meeting-s': [19, 6],
        'meeting-w': [17, 4],
        'meeting-e': [22, 4],
        'whiteboard': [15, 4],
        'pantry': [4, 12],
        'pantry-2': [5, 12],
        'pantry-3': [6, 12],
        'cooler': [9, 12],
        'lounge-1': [17, 10],
        'lounge-2': [19, 10],
        'lounge-3': [18, 11],
        'center': [13, 7],
        'entrance': [12, 13]
      }
    }
  };

  /* ======================================================================
   * Helpers
   * ==================================================================== */

  function clamp(value, min, max) {
    return value < min ? min : (value > max ? max : value);
  }

  function buildMap(def) {
    var grid = [];
    var x;
    var y;
    for (y = 0; y < def.rows; y++) {
      grid[y] = [];
      for (x = 0; x < def.cols; x++) { grid[y][x] = 0; }
    }
    (def.features || []).forEach(function (f) {
      if (!BLOCKED_TYPES[f.type]) { return; }
      for (var fy = f.y; fy < f.y + f.h; fy++) {
        for (var fx = f.x; fx < f.x + f.w; fx++) {
          if (grid[fy] && grid[fy][fx] !== undefined) { grid[fy][fx] = 1; }
        }
      }
    });
    return {
      def: def,
      cols: def.cols,
      rows: def.rows,
      blocked: grid,
      spots: def.spots || {},
      width: def.cols * TILE,
      height: def.rows * TILE
    };
  }

  function isWalkable(map, x, y) {
    if (x < 0 || y < 0 || x >= map.cols || y >= map.rows) { return false; }
    return map.blocked[y][x] === 0;
  }

  function nearestWalkable(map, x, y) {
    if (isWalkable(map, x, y)) { return [x, y]; }
    var best = null;
    var bestDist = Infinity;
    for (var yy = 0; yy < map.rows; yy++) {
      for (var xx = 0; xx < map.cols; xx++) {
        if (!isWalkable(map, xx, yy)) { continue; }
        var d = Math.abs(xx - x) + Math.abs(yy - y);
        if (d < bestDist) { bestDist = d; best = [xx, yy]; }
      }
    }
    return best;
  }

  function keyOf(x, y) { return x + ',' + y; }

  /* A* on a 4-neighbour grid. Returns tiles excluding the start tile. */
  function findPath(map, from, to) {
    var sx = Math.floor(from[0]);
    var sy = Math.floor(from[1]);
    var tx = Math.floor(to[0]);
    var ty = Math.floor(to[1]);
    if (!isWalkable(map, tx, ty)) {
      var near = nearestWalkable(map, tx, ty);
      if (!near) { return []; }
      tx = near[0];
      ty = near[1];
    }
    if (sx === tx && sy === ty) { return []; }

    var open = [{ x: sx, y: sy, g: 0, f: Math.abs(tx - sx) + Math.abs(ty - sy) }];
    var openKeys = {};
    openKeys[keyOf(sx, sy)] = true;
    var came = {};
    var gScore = {};
    gScore[keyOf(sx, sy)] = 0;
    var guard = 0;
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    while (open.length && guard < 4000) {
      guard++;
      var bestIndex = 0;
      for (var i = 1; i < open.length; i++) {
        if (open[i].f < open[bestIndex].f) { bestIndex = i; }
      }
      var current = open.splice(bestIndex, 1)[0];
      var ck = keyOf(current.x, current.y);
      openKeys[ck] = false;

      if (current.x === tx && current.y === ty) {
        var path = [];
        var node = ck;
        while (node && node !== keyOf(sx, sy)) {
          var parts = node.split(',');
          path.unshift([Number(parts[0]), Number(parts[1])]);
          node = came[node];
        }
        return path;
      }

      for (var d = 0; d < dirs.length; d++) {
        var nx = current.x + dirs[d][0];
        var ny = current.y + dirs[d][1];
        if (!isWalkable(map, nx, ny)) { continue; }
        var nk = keyOf(nx, ny);
        var tentative = gScore[ck] + 1;
        if (gScore[nk] === undefined || tentative < gScore[nk]) {
          gScore[nk] = tentative;
          came[nk] = ck;
          var f = tentative + Math.abs(tx - nx) + Math.abs(ty - ny);
          if (!openKeys[nk]) {
            open.push({ x: nx, y: ny, g: tentative, f: f });
            openKeys[nk] = true;
          }
        }
      }
    }
    return [];
  }

  /* ======================================================================
   * Drawing
   * ==================================================================== */

  function px(value) { return Math.round(value); }

  function drawFloor(ctx, map) {
    var def = map.def;
    for (var y = 0; y < map.rows; y++) {
      for (var x = 0; x < map.cols; x++) {
        ctx.fillStyle = ((x + y) % 2 === 0) ? PALETTE.floorA : PALETTE.floorB;
        ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      }
    }
    ctx.fillStyle = PALETTE.floorLine;
    for (var gy = 1; gy < map.rows; gy++) {
      ctx.fillRect(0, gy * TILE, map.width, 1);
    }
    (def.features || []).forEach(function (f) {
      if (!FLOOR_TYPES[f.type]) { return; }
      var x = f.x * TILE;
      var y = f.y * TILE;
      var w = f.w * TILE;
      var h = f.h * TILE;
      ctx.fillStyle = PALETTE.rug;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = PALETTE.rugLine;
      ctx.fillRect(x + 2, y + 2, w - 4, 2);
      ctx.fillRect(x + 2, y + h - 4, w - 4, 2);
      ctx.fillRect(x + 2, y + 2, 2, h - 4);
      ctx.fillRect(x + w - 4, y + 2, 2, h - 4);
      for (var dy = 8; dy < h - 6; dy += 8) {
        for (var dx = 8; dx < w - 6; dx += 8) {
          ctx.fillRect(x + dx, y + dy, 2, 2);
        }
      }
    });
  }

  function drawShadow(ctx, cx, cy, rx, ry) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawDesk(ctx, f) {
    var x = f.x * TILE;
    var y = f.y * TILE;
    var w = f.w * TILE;
    var h = f.h * TILE;

    drawShadow(ctx, x + w / 2, y + h - 1, w / 2 - 2, 3);

    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(x + 1, y + 4, w - 2, h - 6);
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(x + 1, y + 3, w - 2, h - 8);
    ctx.fillStyle = PALETTE.woodLight;
    ctx.fillRect(x + 1, y + 3, w - 2, 2);

    for (var i = 0; i < f.w; i++) {
      var mx = x + i * TILE + 4;
      var my = y + 5;
      ctx.fillStyle = PALETTE.monitor;
      ctx.fillRect(mx, my, 8, 6);
      ctx.fillStyle = PALETTE.screen;
      ctx.fillRect(mx + 1, my + 1, 6, 4);
      ctx.fillStyle = PALETTE.monitor;
      ctx.fillRect(mx + 3, my + 6, 2, 2);
      ctx.fillStyle = PALETTE.paper;
      ctx.fillRect(mx + 1, y + 13, 6, 2);
    }
  }

  function drawTable(ctx, f) {
    var x = f.x * TILE;
    var y = f.y * TILE;
    var w = f.w * TILE;
    var h = f.h * TILE;
    drawShadow(ctx, x + w / 2, y + h - 1, w / 2 - 2, 3);
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(x, y + 4, w, h - 8);
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(x, y + 2, w, h - 8);
    ctx.fillStyle = PALETTE.woodLight;
    ctx.fillRect(x, y + 2, w, 2);
    /* laptop + papers */
    ctx.fillStyle = PALETTE.monitor;
    ctx.fillRect(x + 10, y + 6, 10, 7);
    ctx.fillStyle = PALETTE.screenAlt;
    ctx.fillRect(x + 11, y + 7, 8, 5);
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(x + 34, y + 8, 8, 5);
    ctx.fillRect(x + 46, y + 10, 6, 3);
  }

  function drawChair(ctx, f) {
    var x = f.x * TILE;
    var y = f.y * TILE;
    ctx.fillStyle = 'rgba(15,23,42,0.20)';
    ctx.fillRect(x + 3, y + 12, 10, 3);
    ctx.fillStyle = PALETTE.sofa;
    ctx.fillRect(x + 4, y + 5, 8, 7);
    ctx.fillStyle = PALETTE.sofaLight;
    ctx.fillRect(x + 4, y + 4, 8, 2);
    ctx.fillStyle = PALETTE.sofa;
    ctx.fillRect(x + 7, y + 12, 2, 3);
  }

  function drawCounter(ctx, f) {
    var x = f.x * TILE;
    var y = f.y * TILE;
    var w = f.w * TILE;
    var h = f.h * TILE;
    drawShadow(ctx, x + w / 2, y + h - 1, w / 2, 2);
    ctx.fillStyle = PALETTE.metalDark;
    ctx.fillRect(x, y + 5, w, h - 7);
    ctx.fillStyle = PALETTE.metal;
    ctx.fillRect(x, y + 3, w, 4);
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(x, y + 3, w, 1);
    /* coffee machine */
    ctx.fillStyle = PALETTE.monitor;
    ctx.fillRect(x + 4, y + 7, 12, 8);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(x + 7, y + 9, 3, 2);
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(x + 7, y + 13, 6, 2);
    /* cups */
    ctx.fillStyle = PALETTE.white;
    for (var i = 0; i < 3; i++) {
      ctx.fillRect(x + 22 + i * 5, y + 8, 3, 3);
    }
  }

  function drawPlant(ctx, f) {
    var x = f.x * TILE;
    var y = f.y * TILE;
    drawShadow(ctx, x + 8, y + 14, 6, 2);
    ctx.fillStyle = PALETTE.pot;
    ctx.fillRect(x + 5, y + 10, 6, 5);
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(x + 6, y + 10, 4, 1);
    ctx.fillStyle = PALETTE.leafDark;
    ctx.fillRect(x + 7, y + 2, 2, 8);
    ctx.fillStyle = PALETTE.leaf;
    ctx.fillRect(x + 3, y + 4, 5, 3);
    ctx.fillRect(x + 8, y + 3, 5, 3);
    ctx.fillRect(x + 5, y + 1, 3, 3);
    ctx.fillRect(x + 9, y + 6, 3, 3);
  }

  function drawSofa(ctx, f) {
    var x = f.x * TILE;
    var y = f.y * TILE;
    var w = f.w * TILE;
    var h = f.h * TILE;
    drawShadow(ctx, x + w / 2, y + h - 2, w / 2 - 2, 3);
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 1, y + 4, w - 2, h - 5);
    ctx.fillStyle = PALETTE.sofa;
    ctx.fillRect(x + 1, y + 2, w - 2, 7);
    ctx.fillStyle = PALETTE.sofaLight;
    ctx.fillRect(x + 3, y + 2, w - 6, 2);
    for (var i = 1; i < f.w; i++) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + i * TILE - 1, y + 4, 2, 4);
    }
  }

  function drawWhiteboard(ctx, f) {
    var x = f.x * TILE;
    var y = f.y * TILE;
    var w = f.w * TILE;
    var h = f.h * TILE;
    ctx.fillStyle = PALETTE.metalDark;
    ctx.fillRect(x + 2, y + 12, 2, 4);
    ctx.fillRect(x + w - 4, y + 12, 2, 4);
    ctx.fillStyle = PALETTE.metal;
    ctx.fillRect(x + 1, y + 2, w - 2, h - 3);
    ctx.fillStyle = PALETTE.white;
    ctx.fillRect(x + 2, y + 3, w - 4, h - 5);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(x + 5, y + 6, 10, 1);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(x + 5, y + 9, 18, 1);
    ctx.fillRect(x + 5, y + 12, 12, 1);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(x + 28, y + 6, 8, 1);
  }

  function drawCooler(ctx, f) {
    var x = f.x * TILE;
    var y = f.y * TILE;
    drawShadow(ctx, x + 8, y + 14, 5, 2);
    ctx.fillStyle = PALETTE.metal;
    ctx.fillRect(x + 4, y + 7, 8, 8);
    ctx.fillStyle = PALETTE.metalDark;
    ctx.fillRect(x + 4, y + 7, 8, 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(x + 5, y + 2, 6, 6);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(x + 6, y + 3, 2, 4);
  }

  function drawWall(ctx, f) {
    var x = f.x * TILE;
    var y = f.y * TILE;
    var w = f.w * TILE;
    var h = f.h * TILE;
    ctx.fillStyle = PALETTE.wall;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = PALETTE.wallTop;
    ctx.fillRect(x, y, w, 2);
    ctx.fillStyle = PALETTE.wallBottom;
    ctx.fillRect(x, y + h - 2, w, 2);
    /* panel seams */
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    for (var sx = x + TILE; sx < x + w; sx += TILE) {
      ctx.fillRect(sx, y + 3, 1, h - 5);
    }
  }

  function drawWindow(ctx, f) {
    var x = f.x * TILE;
    var y = f.y * TILE;
    var w = f.w * TILE;
    ctx.fillStyle = PALETTE.window;
    ctx.fillRect(x + 1, y + 3, w - 2, 9);
    ctx.fillStyle = PALETTE.windowGlow;
    ctx.fillRect(x + 2, y + 4, w - 4, 2);
    ctx.fillStyle = PALETTE.wallBottom;
    ctx.fillRect(x + Math.floor(w / 2) - 1, y + 3, 2, 9);
  }

  function drawDoor(ctx, f) {
    var x = f.x * TILE;
    var y = f.y * TILE;
    var w = f.w * TILE;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 1, y + 3, w - 2, 11);
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 2, y + 4, Math.floor(w / 2) - 3, 9);
    ctx.fillRect(x + Math.floor(w / 2) + 1, y + 4, Math.floor(w / 2) - 3, 9);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x + Math.floor(w / 2) - 1, y + 8, 2, 2);
  }

  var FEATURE_DRAW = {
    desk: drawDesk,
    table: drawTable,
    chair: drawChair,
    counter: drawCounter,
    plant: drawPlant,
    sofa: drawSofa,
    whiteboard: drawWhiteboard,
    cooler: drawCooler,
    wall: drawWall,
    window: drawWindow,
    door: drawDoor
  };

  function drawFeature(ctx, f) {
    var fn = FEATURE_DRAW[f.type];
    if (fn) { fn(ctx, f); }
  }

  /* ======================================================================
   * Actors
   * ==================================================================== */

  function actorScreenPos(actor) {
    return { x: actor.x * TILE, y: actor.y * TILE };
  }

  function Actor(def, map, index) {
    this.id = String(def.id);
    this.name = String(def.name || def.id);
    this.role = def.role || '';
    this.preset = def.preset || def.id;
    var spot = def.spot ? map.spots[def.spot] : null;
    var start = Array.isArray(def.start) ? def.start : (spot || [2, 3]);
    this.x = start[0] + 0.5;
    this.y = start[1] + 0.5;
    this.facing = def.facing || 'down';
    this.state = 'idle';
    this.path = null;
    this.onArrive = null;
    this.tint = def.tint || '';
    this.index = index;
    this.bob = 0;
  }

  Actor.prototype.frameIndex = function (now) {
    if (this.state === 'walk') {
      return WALK_SEQ[Math.floor(now / 1000 * WALK_FPS) % WALK_SEQ.length];
    }
    if (this.state === 'type') {
      return TYPE_SEQ[Math.floor(now / 1000 * 6) % TYPE_SEQ.length];
    }
    if (this.state === 'read') {
      return READ_SEQ[Math.floor(now / 1000 * 5) % READ_SEQ.length];
    }
    return 1;
  };

  Actor.prototype.faceToward = function (other) {
    if (!other) { return; }
    var dx = other.x - this.x;
    var dy = other.y - this.y;
    if (Math.abs(dx) > Math.abs(dy)) {
      this.facing = dx > 0 ? 'right' : 'left';
    } else {
      this.facing = dy > 0 ? 'down' : 'up';
    }
  };

  Actor.prototype.update = function (dt) {
    if (this.state !== 'walk' || !this.path || !this.path.length) { return false; }
    var target = this.path[0];
    var tx = target[0] + 0.5;
    var ty = target[1] + 0.5;
    var dx = tx - this.x;
    var dy = ty - this.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var step = WALK_SPEED * (dt / 1000);
    if (dist <= step || dist === 0) {
      this.x = tx;
      this.y = ty;
      this.path.shift();
      if (!this.path.length) {
        this.state = 'idle';
        this.path = null;
        if (this.onArrive) {
          var cb = this.onArrive;
          this.onArrive = null;
          cb();
        }
        return true;
      }
    } else {
      this.x += dx / dist * step;
      this.y += dy / dist * step;
    }
    if (Math.abs(dx) > Math.abs(dy)) {
      this.facing = dx > 0 ? 'right' : 'left';
    } else {
      this.facing = dy > 0 ? 'down' : 'up';
    }
    return false;
  };

  function drawFallbackActor(ctx, actor, topX, topY) {
    ctx.fillStyle = 'rgba(15,23,42,0.25)';
    ctx.beginPath();
    ctx.ellipse(topX + 8, topY + 33, 6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.fillRect(topX + 4, topY + 16, 8, 14);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(topX + 5, topY + 8, 6, 7);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(topX + 6, topY + 10, 1, 1);
    ctx.fillRect(topX + 9, topY + 10, 1, 1);
  }

  function drawActor(ctx, actor, sprite) {
    var pos = actorScreenPos(actor);
    var topX = Math.round(pos.x - FRAME_W / 2);
    var bob = actor.state === 'talk' ? Math.round(Math.sin((actor._now || 0) / 130)) : 0;
    var topY = Math.round(pos.y + 8 - FRAME_H) + bob;
    drawShadow(ctx, pos.x, pos.y + 8, 6, 2.4);
    if (!sprite) {
      drawFallbackActor(ctx, actor, topX, topY);
      return;
    }
    var frame = actor.frameIndex(actor._now || 0);
    var sx = frame * FRAME_W;
    var sy = (ROW[actor.facing] === undefined ? 0 : ROW[actor.facing]) * FRAME_H;
    if (actor.facing === 'left') {
      sx = frame * FRAME_W;
      sy = ROW.right * FRAME_H;
      ctx.save();
      ctx.translate(topX + FRAME_W, topY);
      ctx.scale(-1, 1);
      ctx.drawImage(sprite, sx, sy, FRAME_W, FRAME_H, 0, 0, FRAME_W, FRAME_H);
      ctx.restore();
    } else {
      ctx.drawImage(sprite, sx, sy, FRAME_W, FRAME_H, topX, topY, FRAME_W, FRAME_H);
    }
  }

  /* ======================================================================
   * Styles
   * ==================================================================== */

  var CSS = [
    '.pw-shell{--pw-accent:#6366f1;--pw-ink:#0f172a;--pw-card:#ffffff;',
    '  width:100%;max-width:1248px;margin:0 auto;',
    '  font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;',
    '  color:var(--pw-ink);}',
    '.pw-frame{position:relative;width:100%;margin:0 auto;border-radius:14px;overflow:hidden;',
    '  background:#0b1220;box-shadow:0 22px 60px -28px rgba(15,23,42,.75),0 0 0 1px rgba(15,23,42,.18);}',
    '.pw-canvas{display:block;width:100%;height:auto;image-rendering:pixelated;',
    '  image-rendering:-moz-crisp-edges;image-rendering:crisp-edges;}',
    '.pw-layer{position:absolute;inset:0;pointer-events:none;overflow:visible;}',
    '.pw-bubble{position:absolute;transform:translate(-50%,-100%);max-width:min(46%,260px);',
    '  background:var(--pw-card);color:var(--pw-ink);border-radius:12px;padding:7px 10px 8px;',
    '  box-shadow:0 10px 24px -10px rgba(15,23,42,.55),0 0 0 1px rgba(15,23,42,.08);',
    '  opacity:0;transition:opacity .16s ease;z-index:3;}',
    '.pw-bubble.is-on{opacity:1;}',
    '.pw-bubble.is-below{transform:translate(-50%,0);}',
    '.pw-bubble::after{content:"";position:absolute;left:50%;bottom:-7px;width:12px;height:12px;',
    '  background:var(--pw-card);transform:translateX(-50%) rotate(45deg);border-radius:2px;',
    '  box-shadow:2px 2px 0 0 rgba(15,23,42,.06);}',
    '.pw-bubble.is-below::after{bottom:auto;top:-7px;box-shadow:-2px -2px 0 0 rgba(15,23,42,.06);}',
    '.pw-bubble-name{display:block;font-size:10px;font-weight:700;letter-spacing:.04em;',
    '  text-transform:uppercase;color:var(--pw-accent);margin-bottom:2px;}',
    '.pw-bubble-text{display:block;font-size:12.5px;line-height:1.35;font-weight:500;}',
    '.pw-emote{position:absolute;transform:translate(-50%,-100%);font-size:20px;line-height:1;',
    '  filter:drop-shadow(0 3px 4px rgba(15,23,42,.35));opacity:0;transition:opacity .15s ease,transform .15s ease;z-index:4;}',
    '.pw-emote.is-on{opacity:1;transform:translate(-50%,-115%);}',
    '.pw-subtitle{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);',
    '  width:min(92%,760px);background:rgba(8,15,30,.82);color:#e2e8f0;border-radius:10px;',
    '  padding:8px 12px;font-size:13px;line-height:1.35;backdrop-filter:blur(6px);',
    '  opacity:0;transition:opacity .2s ease;z-index:5;text-align:center;}',
    '.pw-subtitle.is-on{opacity:1;}',
    '.pw-subtitle b{color:#a5b4fc;font-weight:700;}',
    '.pw-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 4px 0;}',
    '.pw-title{font-size:14px;font-weight:700;letter-spacing:.01em;flex:1 1 auto;min-width:160px;}',
    '.pw-title small{display:block;font-size:11px;font-weight:500;opacity:.55;margin-top:1px;}',
    '.pw-btn{border:1px solid rgba(15,23,42,.16);background:#fff;color:#0f172a;border-radius:9px;',
    '  padding:7px 12px;font-size:12px;font-weight:600;cursor:pointer;transition:background .15s ease,transform .1s ease;}',
    '.pw-btn:hover{background:#f1f5f9;}',
    '.pw-btn:active{transform:translateY(1px);}',
    '.pw-btn[data-primary="1"]{background:var(--pw-accent);border-color:transparent;color:#fff;}',
    '.pw-btn[data-primary="1"]:hover{background:#4f46e5;}',
    '.pw-speed{display:inline-flex;border:1px solid rgba(15,23,42,.16);border-radius:9px;overflow:hidden;}',
    '.pw-speed button{border:0;background:#fff;color:#334155;padding:7px 10px;font-size:12px;',
    '  font-weight:600;cursor:pointer;}',
    '.pw-speed button[aria-pressed="true"]{background:var(--pw-accent);color:#fff;}',
    '.pw-progress{flex:1 1 100%;height:4px;border-radius:99px;background:rgba(15,23,42,.10);overflow:hidden;}',
    '.pw-progress i{display:block;height:100%;width:0%;background:var(--pw-accent);',
    '  border-radius:99px;transition:width .18s linear;}',
    '.pw-credit{flex:1 1 100%;font-size:10.5px;opacity:.5;}',
    '@media (max-width:640px){',
    '  .pw-bubble{max-width:58%;padding:6px 8px;}',
    '  .pw-bubble-text{font-size:11.5px;}',
    '  .pw-subtitle{font-size:11.5px;bottom:8px;padding:6px 9px;}',
    '  .pw-bar{gap:8px;}',
    '  .pw-title{font-size:13px;}',
    '}'
  ].join('\n');

  function injectStyle(doc) {
    if (doc.getElementById('pw-style')) { return; }
    var style = doc.createElement('style');
    style.id = 'pw-style';
    style.textContent = CSS;
    doc.head.appendChild(style);
  }

  /* ======================================================================
   * Player
   * ==================================================================== */

  function autoTalkDuration(text) {
    var len = String(text || '').length;
    return clamp(650 + len * 52, 1500, 5600);
  }

  function mount(mountEl, config) {
    var doc = mountEl.ownerDocument || document;
    var scene = config.scene || {};
    var sprites = config.sprites || {};
    var mapDef = MAPS[scene.map] || MAPS['office-a'];
    var map = buildMap(mapDef);
    var beats = Array.isArray(scene.beats) ? scene.beats : [];
    var cast = Array.isArray(scene.cast) ? scene.cast : [];

    injectStyle(doc);

    /* ---- DOM ---- */
    var shell = doc.createElement('div');
    shell.className = 'pw-shell';

    var frame = doc.createElement('div');
    frame.className = 'pw-frame';
    frame.style.maxWidth = (map.width * 3) + 'px';

    var canvas = doc.createElement('canvas');
    canvas.className = 'pw-canvas';
    canvas.width = map.width;
    canvas.height = map.height;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', scene.title || 'Simulasi kantor pixel art');

    var layer = doc.createElement('div');
    layer.className = 'pw-layer';

    var bubble = doc.createElement('div');
    bubble.className = 'pw-bubble';
    var bubbleName = doc.createElement('span');
    bubbleName.className = 'pw-bubble-name';
    var bubbleText = doc.createElement('span');
    bubbleText.className = 'pw-bubble-text';
    bubble.appendChild(bubbleName);
    bubble.appendChild(bubbleText);

    var emote = doc.createElement('div');
    emote.className = 'pw-emote';

    var subtitle = doc.createElement('div');
    subtitle.className = 'pw-subtitle';
    subtitle.setAttribute('aria-live', 'polite');

    layer.appendChild(bubble);
    layer.appendChild(emote);
    layer.appendChild(subtitle);
    frame.appendChild(canvas);
    frame.appendChild(layer);

    var bar = doc.createElement('div');
    bar.className = 'pw-bar';

    var title = doc.createElement('div');
    title.className = 'pw-title';
    title.textContent = scene.title || 'Pixel World';
    if (scene.subtitle) {
      var sub = doc.createElement('small');
      sub.textContent = scene.subtitle;
      title.appendChild(sub);
    }

    var btnPlay = doc.createElement('button');
    btnPlay.className = 'pw-btn';
    btnPlay.type = 'button';
    btnPlay.textContent = 'Jeda';

    var btnRestart = doc.createElement('button');
    btnRestart.className = 'pw-btn';
    btnRestart.type = 'button';
    btnRestart.textContent = 'Ulang';

    var speedWrap = doc.createElement('div');
    speedWrap.className = 'pw-speed';
    var speeds = [1, 1.5, 2];
    var speedButtons = speeds.map(function (value) {
      var b = doc.createElement('button');
      b.type = 'button';
      b.textContent = value + '\u00d7';
      b.setAttribute('aria-pressed', value === 1 ? 'true' : 'false');
      b.addEventListener('click', function () { setSpeed(value); });
      speedWrap.appendChild(b);
      return { value: value, el: b };
    });

    var progress = doc.createElement('div');
    progress.className = 'pw-progress';
    var progressBar = doc.createElement('i');
    progress.appendChild(progressBar);

    var credit = doc.createElement('div');
    credit.className = 'pw-credit';
    credit.textContent = 'Karakter: pixel-agents (MIT, \u00a9 2026 Pablo De Luca) \u00b7 EzyFast Pixel World';

    bar.appendChild(title);
    bar.appendChild(btnPlay);
    bar.appendChild(btnRestart);
    bar.appendChild(speedWrap);
    bar.appendChild(progress);
    bar.appendChild(credit);
    shell.appendChild(frame);
    shell.appendChild(bar);
    mountEl.innerHTML = '';
    mountEl.appendChild(shell);

    var ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    /* ---- sprites ---- */
    var spriteImages = {};
    var loaded = 0;
    var spriteTotal = 0;
    Object.keys(sprites).forEach(function (id) {
      spriteTotal++;
      var img = new Image();
      img.onload = function () {
        loaded++;
        spriteImages[id] = img;
        if (loaded >= spriteTotal) { start(); }
      };
      img.onerror = function () {
        loaded++;
        spriteImages[id] = null;
        if (loaded >= spriteTotal) { start(); }
      };
      img.src = sprites[id];
    });

    /* ---- state ---- */
    var actors = [];
    var actorById = {};
    var cursor = 0;
    var clock = 0;
    var animClock = 0;   /* advances only while playing, so pause freezes frames */
    var playing = true;
    var speed = 1;
    var active = null;
    var lastSpeakerId = '';
    var finishedAt = 0;
    var restartTimer = 0;
    var raf = 0;
    var lastTs = 0;
    var started = false;
    var loop = scene.loop !== false;

    function buildActors() {
      actors = cast.map(function (def, index) {
        var actor = new Actor(def, map, index);
        actorById[actor.id] = actor;
        return actor;
      });
    }

    function resolveDestination(to, actor) {
      var target = null;
      if (Array.isArray(to)) {
        target = [Number(to[0]), Number(to[1])];
      } else if (typeof to === 'string' && map.spots[to]) {
        target = map.spots[to].slice();
      }
      if (!target) { target = [Math.floor(actor.x), Math.floor(actor.y)]; }
      if (!isWalkable(map, target[0], target[1])) {
        var near = nearestWalkable(map, target[0], target[1]);
        if (near) { target = near; }
      }
      /* Avoid stacking exactly on another actor when possible. */
      var occupied = function (tx, ty) {
        return actors.some(function (other) {
          return other !== actor &&
            Math.floor(other.x) === tx && Math.floor(other.y) === ty;
        });
      };
      if (occupied(target[0], target[1])) {
        var ring = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
        for (var i = 0; i < ring.length; i++) {
          var nx = target[0] + ring[i][0];
          var ny = target[1] + ring[i][1];
          if (isWalkable(map, nx, ny) && !occupied(nx, ny)) {
            target = [nx, ny];
            break;
          }
        }
      }
      return target;
    }

    function showBubble(actor, text, mood) {
      bubbleName.textContent = actor.name;
      if (mood) {
        bubbleName.textContent = actor.name + ' \u00b7 ' + mood;
      }
      bubbleText.textContent = text;

      var pos = actorScreenPos(actor);
      var frameW = frame.clientWidth || canvas.clientWidth || map.width;
      var frameH = frame.clientHeight || canvas.clientHeight || map.height;
      var margin = 8;

      /* actorScreenPos is in canvas pixels; the frame is CSS pixels. */
      var scaleX = frameW / map.width;
      var scaleY = frameH / map.height;

      /* Measure while pinned to the left edge: an absolutely positioned box
         shrinks against the space left of it, so measuring at the final offset
         can report a taller/wrapped box than the one actually rendered. */
      bubble.style.left = '0%';
      bubble.style.top = '0%';
      var measured = bubble.getBoundingClientRect();
      var bubbleW = measured.width;
      var bubbleH = measured.height;
      var halfW = bubbleW / 2;

      var anchorX = clamp(
        pos.x * scaleX,
        halfW + margin,
        Math.max(halfW + margin, frameW - halfW - margin)
      );

      /* Preferred: float above the head. Fall back to below when there is no
         room, so lines never get cut off at the top of the map. */
      var feetY = (pos.y + 8) * scaleY;
      var headY = feetY - 26 * scaleY;
      var below = (headY - bubbleH) < margin;
      var anchorY;
      if (below) {
        anchorY = clamp(feetY + 10 * scaleY, margin, Math.max(margin, frameH - bubbleH - margin));
      } else {
        anchorY = clamp(headY, bubbleH + margin, frameH - margin);
      }

      bubble.classList.toggle('is-below', below);
      bubble.style.left = (anchorX / frameW * 100) + '%';
      bubble.style.top = (anchorY / frameH * 100) + '%';
      bubble.classList.add('is-on');

      /* Nudge with the real rendered box as a last resort (font metrics and
         media-query max-widths can disagree with the first measurement). */
      var br = bubble.getBoundingClientRect();
      var fr = frame.getBoundingClientRect();
      var dx = 0;
      var dy = 0;
      if (br.left < fr.left + margin) { dx = fr.left + margin - br.left; }
      else if (br.right > fr.right - margin) { dx = fr.right - margin - br.right; }
      if (br.top < fr.top + margin) { dy = fr.top + margin - br.top; }
      else if (br.bottom > fr.bottom - margin) { dy = fr.bottom - margin - br.bottom; }
      if (dx || dy) {
        bubble.style.left = ((anchorX + dx) / frameW * 100) + '%';
        bubble.style.top = ((anchorY + dy) / frameH * 100) + '%';
      }
      subtitle.innerHTML = '';
      var b = doc.createElement('b');
      b.textContent = actor.name + ': ';
      subtitle.appendChild(b);
      subtitle.appendChild(doc.createTextNode(text));
      subtitle.classList.add('is-on');
    }

    function hideBubble() {
      bubble.classList.remove('is-on');
      window.setTimeout(function () {
        if (!bubble.classList.contains('is-on')) {
          subtitle.classList.remove('is-on');
        }
      }, 700);
    }

    function showEmote(actor, icon) {
      var pos = actorScreenPos(actor);
      emote.textContent = icon || '\ud83d\udca1';
      emote.style.left = clamp(pos.x / map.width * 100, 8, 92) + '%';
      emote.style.top = clamp((pos.y + 8 - 38) / map.height * 100, 4, 96) + '%';
      emote.classList.add('is-on');

      var er = emote.getBoundingClientRect();
      var fr = frame.getBoundingClientRect();
      var margin = 4;
      var dx = 0;
      var dy = 0;
      if (er.left < fr.left + margin) { dx = fr.left + margin - er.left; }
      else if (er.right > fr.right - margin) { dx = fr.right - margin - er.right; }
      if (er.top < fr.top + margin) { dy = fr.top + margin - er.top; }
      else if (er.bottom > fr.bottom - margin) { dy = fr.bottom - margin - er.bottom; }
      if (dx || dy) {
        emote.style.left = (clamp(pos.x / map.width * 100, 8, 92) + dx / fr.width * 100) + '%';
        emote.style.top = (clamp((pos.y + 8 - 38) / map.height * 100, 4, 96) + dy / fr.height * 100) + '%';
      }
    }

    function hideEmote() {
      emote.classList.remove('is-on');
    }

    function startBeat(index) {
      var beat = beats[index];
      if (!beat) {
        active = null;
        finishedAt = clock;
        cursor = beats.length;
        if (loop) {
          restartTimer = window.setTimeout(function () {
            restartTimer = 0;
            restart();
          }, 1800);
        }
        return;
      }
      var actor = beat.actor ? actorById[beat.actor] : null;
      if (beat.actor && !actor) {
        cursor++;
        startBeat(cursor);
        return;
      }
      active = { index: index, beat: beat, startedAt: clock, duration: 0, waiting: false };

      var action = beat.action || 'idle';
      if (action === 'walk') {
        var dest = resolveDestination(beat.to, actor);
        var from = [Math.floor(actor.x), Math.floor(actor.y)];
        var path = findPath(map, from, dest);
        if (!path.length) {
          active = null;
          cursor++;
          startBeat(cursor);
          return;
        }
        actor.state = 'walk';
        actor.path = path;
        actor.onArrive = function () {
          if (active && active.beat === beat) {
            active.waiting = false;
            endBeat();
          }
        };
        active.waiting = true;
        return;
      }

      if (action === 'talk') {
        actor.state = 'talk';
        var target = lastSpeakerId && lastSpeakerId !== actor.id ? actorById[lastSpeakerId] : null;
        if (!target || (Math.abs(target.x - actor.x) + Math.abs(target.y - actor.y)) > 12) {
          target = null;
          for (var ai = 0; ai < actors.length; ai++) {
            var other = actors[ai];
            if (other === actor) { continue; }
            var ad = Math.abs(other.x - actor.x) + Math.abs(other.y - actor.y);
            if (ad <= 10 && (!target || ad < Math.abs(target.x - actor.x) + Math.abs(target.y - actor.y))) {
              target = other;
            }
          }
        }
        if (target) {
          actor.faceToward(target);
        } else if (beat.face && beat.face !== 'auto') {
          actor.facing = beat.face;
        }
        /* Nearby actors turn toward whoever is speaking. */
        for (var li = 0; li < actors.length; li++) {
          var listener = actors[li];
          if (listener === actor) { continue; }
          if ((Math.abs(listener.x - actor.x) + Math.abs(listener.y - actor.y)) <= 8) {
            listener.faceToward(actor);
          }
        }
        showBubble(actor, beat.text || '...', beat.mood || '');
        lastSpeakerId = actor.id;
        active.duration = Number(beat.dur) > 0 ? Number(beat.dur) : autoTalkDuration(beat.text);
        return;
      }

      if (action === 'type' || action === 'read' || action === 'idle') {
        actor.state = action;
        active.duration = Number(beat.dur) > 0 ? Number(beat.dur)
          : (action === 'type' ? 2400 : (action === 'read' ? 2000 : 1200));
        return;
      }

      if (action === 'emote') {
        actor.state = 'idle';
        if (beat.face) { actor.facing = beat.face; }
        showEmote(actor, beat.icon);
        active.duration = Number(beat.dur) > 0 ? Number(beat.dur) : 1300;
        return;
      }

      if (action === 'wait') {
        active.duration = Number(beat.dur) > 0 ? Number(beat.dur) : 900;
        return;
      }

      active.duration = Number(beat.dur) > 0 ? Number(beat.dur) : 900;
    }

    function endBeat() {
      if (!active) { return; }
      var beat = active.beat;
      active = null;
      if (beat.action === 'talk') { hideBubble(); }
      if (beat.action === 'emote') { hideEmote(); }
      cursor++;
      startBeat(cursor);
    }

    function restart() {
      if (restartTimer) {
        window.clearTimeout(restartTimer);
        restartTimer = 0;
      }
      buildActors();
      cursor = 0;
      clock = 0;
      animClock = 0;
      lastSpeakerId = '';
      active = null;
      finishedAt = 0;
      bubble.classList.remove('is-on');
      emote.classList.remove('is-on');
      subtitle.classList.remove('is-on');
      playing = true;
      btnPlay.textContent = 'Jeda';
      startBeat(0);
    }

    function setSpeed(value) {
      speed = value;
      speedButtons.forEach(function (item) {
        item.el.setAttribute('aria-pressed', item.value === value ? 'true' : 'false');
      });
    }

    function update(dt) {
      if (!playing) { return; }
      clock += dt;
      animClock += dt;
      for (var i = 0; i < actors.length; i++) {
        actors[i].update(dt);
      }
      if (!active) {
        if (cursor < beats.length) { startBeat(cursor); }
        return;
      }
      if (active.waiting) { return; }
      if (clock - active.startedAt >= active.duration) {
        endBeat();
      }
    }

    function draw() {
      ctx.clearRect(0, 0, map.width, map.height);
      drawFloor(ctx, map);

      var items = [];
      var features = map.def.features || [];
      for (var f = 0; f < features.length; f++) {
        var feature = features[f];
        if (FLOOR_TYPES[feature.type]) { continue; }
        items.push({
          kind: 'feature',
          feature: feature,
          y: (feature.y + feature.h) * TILE,
          z: feature.z || 0
        });
      }
      for (var a = 0; a < actors.length; a++) {
        var actor = actors[a];
        actor._now = animClock;
        items.push({
          kind: 'actor',
          actor: actor,
          sprite: spriteImages[actor.preset] || null,
          y: actor.y * TILE + 8,
          z: 0
        });
      }
      items.sort(function (p, q) {
        if (p.y !== q.y) { return p.y - q.y; }
        if (p.z !== q.z) { return p.z - q.z; }
        if (p.kind === q.kind) { return 0; }
        return p.kind === 'feature' ? -1 : 1;
      });
      for (var i = 0; i < items.length; i++) {
        var item = items[i];
        if (item.kind === 'feature') {
          drawFeature(ctx, item.feature);
        } else {
          drawActor(ctx, item.actor, item.sprite);
        }
      }
      progressBar.style.width = (beats.length ? Math.min(100, cursor / beats.length * 100) : 0) + '%';
    }

    function loopFrame(ts) {
      if (!started) { return; }
      if (!lastTs) { lastTs = ts; }
      var dt = Math.min(64, ts - lastTs);
      lastTs = ts;
      update(dt * speed);
      draw();
      raf = window.requestAnimationFrame(loopFrame);
    }

    function start() {
      if (started) { return; }
      started = true;
      restart();
      raf = window.requestAnimationFrame(loopFrame);
    }

    btnPlay.addEventListener('click', function () {
      playing = !playing;
      btnPlay.textContent = playing ? 'Jeda' : 'Main';
    });
    btnRestart.addEventListener('click', function () { restart(); });

    doc.addEventListener('keydown', function (event) {
      if (event.key === ' ' && (event.target === doc.body || event.target === canvas)) {
        event.preventDefault();
        playing = !playing;
        btnPlay.textContent = playing ? 'Jeda' : 'Main';
      }
    });

    /* If no sprites were supplied, start immediately with fallbacks. */
    if (spriteTotal === 0) { start(); }
    /* Safety net: never let a stuck image keep the scene frozen. */
    window.setTimeout(function () { if (!started) { start(); } }, 2500);

    function debug() {
      return {
        started: started,
        spriteTotal: spriteTotal,
        spritesLoaded: loaded,
        playing: playing,
        cursor: cursor,
        clock: Math.round(clock),
        animClock: Math.round(animClock),
        beats: beats.length,
        active: active ? { action: active.beat.action, waiting: active.waiting, duration: active.duration } : null,
        actors: actors.map(function (a) {
          return {
            id: a.id, preset: a.preset, state: a.state, facing: a.facing,
            frame: a.frameIndex(animClock),
            x: Math.round(a.x * 100) / 100, y: Math.round(a.y * 100) / 100
          };
        })
      };
    }

    var instance = {
      restart: restart,
      pause: function () { playing = false; btnPlay.textContent = 'Main'; },
      play: function () { playing = true; btnPlay.textContent = 'Jeda'; },
      destroy: function () {
        started = false;
        if (raf) { window.cancelAnimationFrame(raf); }
        if (restartTimer) { window.clearTimeout(restartTimer); }
        mountEl.innerHTML = '';
      },
      debug: debug,
      map: map,
      scene: scene
    };
    if (typeof window !== 'undefined') { window.__pixelWorld = instance; }
    return instance;
  }

  return {
    version: VERSION,
    mount: mount,
    MAPS: MAPS,
    buildMap: buildMap,
    findPath: findPath,
    isWalkable: isWalkable
  };
});
