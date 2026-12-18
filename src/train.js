// RER A double-deck unit (MI2N style) in the white / blue / grey Île-de-France Mobilités livery.
// 5 cars, 112 m. Each car is built along local +Z; car 0 carries the cab at +Z, car 4 at -Z.
export function buildTrain(THREE, { toon, hullGeo, outline, canvasTex }) {
  const CAR = 22.2, GAP = 0.25, WID = 2.8, Y0 = 0.45, Y1 = 4.32, NOSE = 1.5, PX = 64;
  const group = new THREE.Group();
  const cars = [], outlines = [], doorways = [], lamps = [], destBoards = [];

  const BLUE = '#3b9ae8', GREY = '#a1a6ad', WHITE = '#eef1f4', DARK = '#2b2d33';
  // ---- side livery (colour + night-time emissive interior lights)
  function side(len, cab /* 'L' | 'R' | null */, number) {
    const W = Math.round(len * PX), H = Math.round((Y1 - Y0) * PX);
    const doorsAt = cab ? [0.27, 0.56, 0.84] : [0.17, 0.5, 0.83];
    const pos = f => cab === 'L' ? (1 - f) * W : f * W; // cab end is at u = 0 when 'L'
    const layout = (c, emissive) => {
      const y = f => f * H, m = PX;
      if (!emissive) {
        c.fillStyle = WHITE; c.fillRect(0, 0, W, H);
        c.fillStyle = '#3b3d45'; c.fillRect(0, 0, W, y(.05));
        c.fillStyle = BLUE; c.fillRect(0, y(.395), W, y(.035));
        c.fillStyle = GREY; c.fillRect(0, y(.43), W, y(.13));
        c.fillStyle = DARK; c.fillRect(0, y(.91), W, H - y(.91));
      } else { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); }
      const glass = emissive ? '#ffe2a8' : '#2c3442', frame = '#7c838f';
      // windows between doors
      const doorPx = doorsAt.map(f => pos(f)), dw = 1.95 * m;
      const free = x0 => doorPx.every(d => Math.abs(d - x0) > dw / 2 + 0.25 * m) && x0 > (cab === 'L' ? 3.2 * m : 0.4 * m) && x0 < W - (cab === 'R' ? 3.2 * m : 0.4 * m);
      for (let x = 0.6 * m; x < W - 0.6 * m; x += 1.7 * m) {
        if (!free(x) || !free(x + 1.35 * m)) continue;
        if (!emissive) { c.fillStyle = frame; c.beginPath(); c.roundRect(x - 3, y(.11) - 3, 1.35 * m + 6, y(.25) + 6, 8); c.fill(); }
        c.fillStyle = glass; c.beginPath(); c.roundRect(x, y(.11), 1.35 * m, y(.25), 6); c.fill();
        if (!emissive) { c.fillStyle = frame; c.beginPath(); c.roundRect(x - 3, y(.6) - 3, 1.35 * m + 6, y(.27) + 6, 6); c.fill(); }
        c.fillStyle = glass; c.beginPath(); c.roundRect(x, y(.6), 1.35 * m, y(.27), 4); c.fill();
      }
      // doors: white leaves, blue column, small leaf windows
      for (const d of doorPx) {
        if (!emissive) {
          c.fillStyle = BLUE; c.fillRect(d - 0.24 * m, 0, 0.48 * m, y(.93));
          c.fillStyle = '#f7f8fa'; c.fillRect(d - dw / 2, y(.2), dw / 2 - 0.12 * m, y(.73)); c.fillRect(d + 0.12 * m, y(.2), dw / 2 - 0.12 * m, y(.73));
          c.strokeStyle = '#9097a3'; c.lineWidth = 2; c.strokeRect(d - dw / 2, y(.2), dw, y(.73));
          c.fillStyle = '#ffd400'; c.fillRect(d - dw / 2, y(.9), dw, y(.02));
        }
        c.fillStyle = glass;
        c.beginPath(); c.roundRect(d - dw / 2 + 0.22 * m, y(.33), 0.55 * m, y(.3), 6); c.fill();
        c.beginPath(); c.roundRect(d + dw / 2 - 0.77 * m, y(.33), 0.55 * m, y(.3), 6); c.fill();
      }
      if (emissive) return;
      // "îledeFrance mobilités" lettering on the grey band
      c.font = `italic bold ${Math.round(y(.09))}px Verdana, Arial`; c.textBaseline = 'middle';
      const free2 = [0.07, 0.36, 0.67].map(pos);
      free2.slice(cab ? 1 : 0, 2 + (cab ? 1 : 0)).forEach(x => { c.fillStyle = BLUE; c.fillText('îledeFrance', x, y(.495)); c.fillStyle = '#334'; c.font = `bold ${Math.round(y(.06))}px Verdana`; c.fillText(' mobilités', x + c.measureText('îledeFrance').width * 1.45, y(.51)); c.font = `italic bold ${Math.round(y(.09))}px Verdana, Arial`; });
      if (cab) {
        // cab door + big IDFM logo + unit number
        const cx = cab === 'L' ? 1.1 * m : W - 1.1 * m;
        c.strokeStyle = '#9aa0aa'; c.lineWidth = 3; c.strokeRect(cx - 0.4 * m, y(.14), 0.8 * m, y(.76));
        c.fillStyle = '#20242c'; c.beginPath(); c.roundRect(cx - 0.18 * m, y(.2), 0.36 * m, y(.4), 8); c.fill();
        const lx = cab === 'L' ? 2.0 * m : W - 3.6 * m, ly = y(.45), ls = 1.55 * m;
        c.fillStyle = BLUE; c.beginPath(); c.roundRect(lx, ly - ls * .1, ls, ls * .95, ls * .2); c.fill();
        c.strokeStyle = '#fff'; c.lineWidth = ls * .09; c.lineCap = 'round';
        c.beginPath(); c.arc(lx + ls * .52, ly + ls * .12, ls * .07, 0, 7); c.fillStyle = '#fff'; c.fill();
        c.beginPath(); c.moveTo(lx + ls * .2, ly + ls * .5); c.quadraticCurveTo(lx + ls * .5, ly + ls * .25, lx + ls * .82, ly + ls * .32); c.stroke();
        c.beginPath(); c.moveTo(lx + ls * .5, ly + ls * .36); c.quadraticCurveTo(lx + ls * .44, ly + ls * .6, lx + ls * .3, ly + ls * .76); c.stroke();
        c.beginPath(); c.moveTo(lx + ls * .5, ly + ls * .45); c.quadraticCurveTo(lx + ls * .62, ly + ls * .58, lx + ls * .74, ly + ls * .74); c.stroke();
        c.fillStyle = '#111'; c.font = `bold ${Math.round(y(.12))}px Arial`; c.fillText(number, cab === 'L' ? 0.25 * m : W - 2.2 * m, y(.84));
      }
    };
    const map = canvasTex(W, H, c => layout(c, false));
    const em = canvasTex(W, H, c => layout(c, true));
    return { map, em, doorsAt };
  }
  const roofMat = toon('#5a5d68'), darkMat = toon('#1b1d24'), skirtMat = toon('#2b2d33'), whiteMat = toon(WHITE), blueMat = toon(BLUE);
  const sideMat = s => toon('#ffffff', { map: s.map, emissiveMap: s.em, emissive: new THREE.Color(.62, .55, .42) });

  function destTex(text) {
    return canvasTex(512, 256, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0b1228'); g.addColorStop(.55, '#16234a'); g.addColorStop(.6, '#5fb7ff'); g.addColorStop(.66, '#16234a'); g.addColorStop(1, '#0a0f22');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#05070d'; c.fillRect(30, 12, w - 60, 52);
      c.fillStyle = '#ff9d1c'; c.font = 'bold 40px "Courier New", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.shadowColor = '#ff7a00'; c.shadowBlur = 10; c.fillText(text, w / 2, 40);
      c.fillStyle = 'rgba(0,0,0,.35)'; for (let x = 30; x < w - 30; x += 4) c.fillRect(x, 12, 1, 52); for (let y = 12; y < 64; y += 4) c.fillRect(30, y, w - 60, 1);
    });
  }
  const DEST = { 1: destTex('A  HOUILLES'), '-1': destTex('A  LA DÉFENSE') };

  function nose(car, sgn) {
    const sh = new THREE.Shape([[0, Y0], [1.25, Y0], [1.5, .95], [1.5, 1.72], [1.2, 3.25], [.6, 4.12], [0, Y1]].map(([a, b]) => new THREE.Vector2(a, b)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: WID, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(WID / 2, 0, 0);
    const n = new THREE.Group(); n.position.z = sgn * (CAR / 2 - NOSE); if (sgn < 0) n.rotation.y = Math.PI; car.add(n);
    n.add(new THREE.Mesh(g, [whiteMat, darkMat]));
    const o = new THREE.Mesh(hullGeo(g), outline); n.add(o); outlines.push({ o, lead: true });
    // blue border lines
    const edge = [[1.25, Y0], [1.5, .95], [1.5, 1.72], [1.2, 3.25], [.6, 4.12]];
    for (const x of [-WID / 2 - .01, WID / 2 + .01]) for (let k = 0; k < edge.length - 1; k++) {
      const [z0, y0] = edge[k], [z1, y1] = edge[k + 1], L = Math.hypot(z1 - z0, y1 - y0);
      const b = new THREE.Mesh(new THREE.BoxGeometry(.03, .16, L), blueMat); b.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2 - .07); b.rotation.x = -Math.atan2(y1 - y0, z1 - z0); n.add(b);
    }
    // windscreen with LED destination
    { const [z0, y0] = [1.505, 1.78], [z1, y1] = [1.21, 3.22], L = Math.hypot(z1 - z0, y1 - y0);
      const ws = new THREE.Mesh(new THREE.PlaneGeometry(WID - .35, L), new THREE.MeshBasicMaterial({ map: DEST[1] }));
      ws.position.set(0, (y0 + y1) / 2, (z0 + z1) / 2 + .02); ws.rotation.x = -Math.atan2(z0 - z1, y1 - y0); n.add(ws); destBoards.push(ws); }
    // lamps
    const lampSet = [];
    for (const x of [-.95, .95]) for (const dx of [-.16, .16]) { const l = new THREE.Mesh(new THREE.CircleGeometry(.12, 12), new THREE.MeshBasicMaterial({ color: '#fff' })); l.position.set(x + dx, 1.2, 1.51); n.add(l); lampSet.push(l); }
    lamps.push({ set: lampSet, sgn });
    // unit number on the front side panels
    const num = canvasTex(256, 96, c => { c.fillStyle = '#111'; c.font = 'bold 80px Arial'; c.textBaseline = 'middle'; c.fillText('1538', 10, 52); });
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.9, .34), new THREE.MeshBasicMaterial({ map: num, transparent: true })); p.position.set(s * (WID / 2 + .015), .78, .62); p.rotation.y = s * Math.PI / 2; n.add(p); }
    // logos on the black mask
    const lg = canvasTex(256, 128, c => { c.fillStyle = BLUE; c.font = 'italic bold 52px Verdana'; c.fillText('îledeFrance', 0, 60); c.fillStyle = '#fff'; c.font = 'bold 30px Verdana'; c.fillText('mobilités', 70, 100); });
    const lp = new THREE.Mesh(new THREE.PlaneGeometry(.9, .45), new THREE.MeshBasicMaterial({ map: lg, transparent: true })); lp.position.set(-.55, 1.5, 1.505); n.add(lp);
    // driver's desk (seen from the cab camera)
    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.3, .5, .55), toon('#2a2d3a')); desk.position.set(0, 2.35, .9); desk.rotation.x = -.35; n.add(desk);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(.5, .22), new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 1.6, 2) })); scr.position.set(-.45, 2.63, .82); scr.rotation.x = -1.2; n.add(scr);
    const scr2 = scr.clone(); scr2.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(2, .5, 1.4) }); scr2.position.x = .45; n.add(scr2);
  }

  for (let k = 0; k < 5; k++) {
    const car = new THREE.Group(); group.add(car); cars.push(car);
    const cab = k === 0 ? 1 : k === 4 ? -1 : 0;
    const len = cab ? CAR - NOSE : CAR, zc = cab * -NOSE / 2;
    // +x face sees the +Z end on the left, -x face on the right
    const sPos = side(len, cab === 1 ? 'L' : cab === -1 ? 'R' : null, '1538');
    const sNeg = side(len, cab === 1 ? 'R' : cab === -1 ? 'L' : null, '1538');
    const bg = new THREE.BoxGeometry(WID, Y1 - Y0, len); bg.translate(0, (Y0 + Y1) / 2, zc);
    const body = new THREE.Mesh(bg, [sideMat(sPos), sideMat(sNeg), roofMat, skirtMat, whiteMat, whiteMat]); car.add(body);
    const o = new THREE.Mesh(hullGeo(bg, true), outline); car.add(o); outlines.push({ o, lead: !!cab });
    // roof: rounded edges + equipment
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, len, 8, 1, false, 0, Math.PI / 2), roofMat); e.rotation.x = Math.PI / 2; e.rotation.y = s > 0 ? 0 : -Math.PI / 2; e.position.set(s * (WID / 2 - .22), Y1 - .22, zc); car.add(e); }
    const hv = new THREE.Mesh(new THREE.BoxGeometry(1.6, .35, 3.2), roofMat); hv.position.set(0, Y1 + .17, zc + 3); car.add(hv);
    if (k === 1 || k === 3) {
      const pm = toon('#8a8fa0');
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, .2, 1.2), pm); base.position.set(0, Y1 + .1, -4); car.add(base);
      for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(.06, .06, 1.9), pm); arm.position.set(0, Y1 + .75, -4 + s * .45); arm.rotation.x = s * .75; car.add(arm); }
      const pan = new THREE.Mesh(new THREE.BoxGeometry(1.8, .06, .12), pm); pan.position.set(0, Y1 + 1.4, -4); car.add(pan);
    }
    // bogies
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.3, .7, 3.2), darkMat); b.position.set(0, .4, s * (CAR / 2 - 3.5)); car.add(b);
      for (const w of [-1, 1]) for (const x of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .15, 12), toon('#3c3f4a')); wh.rotation.z = Math.PI / 2; wh.position.set(x * .72, .42, s * (CAR / 2 - 3.5) + w * 1.1); car.add(wh); } }
    // gangway bellows to the next car
    if (k < 4) { const gw = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.3, GAP + .2), darkMat); gw.position.set(0, 2.3, -CAR / 2 - GAP / 2); car.add(gw); }
    if (cab) nose(car, cab);
    // open doorways (shown at stations): warm interior light
    for (const [sx, s] of [[1, sPos], [-1, sNeg]]) for (const f of s.doorsAt) {
      const zLocal = zc + (sx > 0 ? (0.5 - f) : (f - 0.5)) * len;
      const d = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 1.2), side: THREE.DoubleSide }));
      d.position.set(sx * (WID / 2 + .02), Y0 + .75 + 1.25 - .2, zLocal); d.rotation.y = Math.PI / 2; d.visible = false; car.add(d); doorways.push(d);
    }
  }

  return {
    group, cars, carLen: CAR, gap: GAP,
    setDirection(dir) {
      for (const l of lamps) { const lead = l.sgn === dir; for (const m of l.set) m.material.color.setRGB(lead ? 2.6 : 2.4, lead ? 2.6 : .1, lead ? 2.4 : .15); }
      destBoards.forEach(b => { b.material.map = DEST[dir]; });
    },
    setDoors(open) { doorways.forEach(d => { d.visible = open; }); },
    showLeadOutline(show) { outlines.forEach(o => { if (o.lead) o.o.visible = show; }); },
    update() {}
  };
}
