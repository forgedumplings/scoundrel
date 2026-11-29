(() => {
  const root = document.getElementById("scoundrel-card-table");
  if (!root || root.dataset.ready) return;
  root.dataset.ready = "true";
  const find = selector => root.querySelector(selector);
  const faces = new Map();
  const stats = new Map();
  const labels = {health:"Health",power:"Weapon power",limit:"Weapon limit",potion:"Healing"};
  const court = {11:"Jack",12:"Queen",13:"King",14:"Ace",15:"Joker"};
  const layouts = {
    2:[[50,23],[50,77]],
    3:[[50,19],[50,50],[50,81]],
    4:[[32,23],[68,23],[32,77],[68,77]],
    5:[[32,23],[68,23],[50,50],[32,77],[68,77]],
    6:[[32,20],[68,20],[32,50],[68,50],[32,80],[68,80]],
    7:[[32,20],[68,20],[50,35],[32,50],[68,50],[32,80],[68,80]],
    8:[[32,20],[68,20],[50,35],[32,50],[68,50],[50,65],[32,80],[68,80]],
    9:[[32,18],[68,18],[32,39],[68,39],[50,50],[32,61],[68,61],[32,82],[68,82]],
    10:[[32,18],[68,18],[50,29],[32,39],[68,39],[32,61],[68,61],[50,71],[32,82],[68,82]]
  };
  const saveKey = "scoundrel-web.run.v1";
  const recovered = load();
  let game = recovered ?? DeckGame.start();
  // Rules return new states, so the real room can stay intact while we try moves.
  let realRoom = null;
  let gesture = null;
  let recentDeal = null;

  function node(tag, className, content) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (content !== undefined) el.textContent = content;
    return el;
  }
  function button(className, content) {
    const el = node("button",className,content);
    el.type = "button";
    return el;
  }
  function cardName(c) {
    return c.suit === "joker" ? c.name : (court[c.rank] || c.face) + " of " + c.suit + "s";
  }
  function value(player,key) {
    if (key === "limit") return player.power ? (player.limit ?? "Any") : "—";
    if (key === "potion") return player.potion && player.health < 20 ? "Allowed" : "Blocked";
    if (key === "power") return player.power || "Unarmed";
    return player.health;
  }
  function signed(n) { return n < 0 ? "−" + Math.abs(n) : "+" + n; }
  function changes(before,card) {
    const result = DeckGame.project(before,card), after = result.next, marks = [];
    function add(key,text,chip,tone) { marks.push({key,text,chip,tone}); }
    const hp = after.health - before.health;
    if (hp) add("health",signed(hp),"HP " + signed(hp),hp > 0 ? "gain" : "loss");
    else if (card.kind !== "Weapon") {
      const heal = card.kind === "Potion";
      add("health",heal ? "+0" : "±0",heal ? "HP +0" : "HP ±0","steady");
    }
    if (before.power !== after.power) {
      const n = after.power - before.power;
      add("power",signed(n),"Weapon " + signed(n) + (result.breaks ? " · breaks" : ""),n > 0 ? "gain" : "loss");
    }
    if (before.power !== 0 && after.power === 0) {
      add("limit","→ —","Limit → —","loss");
    } else if (value(before,"limit") !== value(after,"limit")) {
      const improved = !before.power || after.limit === null || (before.limit !== null && after.limit > before.limit);
      const next = "→ " + value(after,"limit");
      add("limit",next,"Limit " + next,improved ? "gain" : "loss");
    }
    if (value(before,"potion") !== value(after,"potion")) {
      const healing = value(after,"potion");
      add("potion","→ " + healing,"Healing → " + healing,healing === "Allowed" ? "gain" : "loss");
    }
    if (after.health === 0) add("end","Ends run","Ends run","loss");
    return marks;
  }
  function available(id) { return game.status === "playing" && game.hand.includes(id) && Boolean(id); }
  function announce(text) { find("[data-live]").textContent = text; }
  function announceCard(id) {
    const c = DeckGame.cards[id];
    const lines = changes(game.player,c).map(m => m.chip).join(", ");
    announce(cardName(c) + ". " + (lines || "Stats unchanged."));
  }
  function buildStats() {
    for (const [key,label] of Object.entries(labels)) {
      const cell = node("div","stat");
      cell.dataset.stat = key;
      const name = node("span","stat-name",label);
      const values = node("div","stat-values");
      const number = node("strong","stat-value");
      const delta = node("span","stat-delta");
      const note = node("small","stat-note");
      const meter = node("span","health-meter");
      meter.setAttribute("aria-hidden","true"); meter.append(node("i"),node("b"));
      values.append(number,delta); cell.append(name,values);
      if (key === "health") cell.append(meter);
      if (key === "potion") cell.append(note);
      find(".stat-rail").append(cell); stats.set(key,{number,delta,note,meter});
    }
  }
  function preview() {
    const selected = gesture?.held && available(gesture.id) ? gesture.id : null;
    const marks = selected ? changes(game.player,DeckGame.cards[selected]) : [];
    const forecast = selected ? DeckGame.project(game.player,DeckGame.cards[selected]).next : game.player;
    for (const [key,view] of stats) {
      view.number.textContent = value(game.player,key);
      if (key === "health") view.number.append(node("small",""," /20"));
      const mark = marks.find(m => m.key === key);
      view.delta.className = "stat-delta " + (mark?.tone || "");
      view.delta.textContent = mark?.text || "";
      view.delta.hidden = !mark;
      if (key === "health") {
        view.meter.style.setProperty("--hp", game.player.health * 5 + "%");
        view.meter.style.setProperty("--lower", Math.min(game.player.health,forecast.health) * 5 + "%");
        view.meter.style.setProperty("--diff", Math.abs(game.player.health-forecast.health) * 5 + "%");
        view.meter.dataset.direction = forecast.health > game.player.health ? "gain" : "loss";
      }
      if (key === "potion") {
        const hint = game.player.health === 20 ? "Health is full" : !game.player.potion ? "Play an enemy or weapon first" : "";
        if (view.note.textContent !== hint) view.note.textContent = hint;
        view.note.hidden = !hint;
      }
    }
    for (const [id,view] of faces) {
      const show = id === selected;
      view.face.classList.toggle("is-inspected",show);
      // Reserve room under every face so a press never shifts the neighbouring cards.
      view.chips.hidden = !available(id);
      view.chips.style.visibility = show ? "visible" : "hidden";
      view.chips.setAttribute("aria-hidden",String(!show));
      view.face.setAttribute("aria-describedby",show ? "scoundrel-card-keys " + view.chips.id : "scoundrel-card-keys");
      view.chips.replaceChildren();
      if (view.chips.hidden) continue;
      const cardMarks = changes(game.player,DeckGame.cards[id]);
      for (const m of cardMarks) view.chips.append(node("span",m.tone,m.chip));
      if (!cardMarks.length) view.chips.append(node("span","steady","±0"));
    }
  }
  function paintFace(face,c) {
    const body = node("span"); body.setAttribute("aria-hidden","true");
    for (const className of ["corner","corner flip"]) {
      const index = node("span",className,c.suit === "joker" ? "★" : c.face);
      index.append(node("small","",c.suit === "joker" ? "15" : c.symbol)); body.append(index);
    }
    if (c.kind === "Enemy") body.append(node("span","threat-cue"));
    if (c.suit === "joker") {
      body.append(node("span","joker-window"),node("span","joker-plate intent-pip"),node("span","joker-name","Joker"));
      face.append(body); return;
    }
    const positions = layouts[c.rank] || [[50,44]];
    const activePip = positions.findIndex(([x,y]) => x === 50 && y <= 50);
    if (c.rank > 10) body.append(node("span","court-frame"));
    for (const [index,[x,y]] of positions.entries()) {
      const actor = c.kind === "Enemy" && index === Math.max(0,activePip);
      const pip = node("span","pip " + c.suit + (y > 50 ? " flip" : "") + (actor ? " intent-pip" : ""));
      pip.dataset.symbol = c.symbol; pip.style.left = x + "%"; pip.style.top = y + "%";
      if (c.rank > 10) pip.style.width = "43%";
      body.append(pip);
    }
    if (c.rank > 10) body.append(node("span","court-rank",court[c.rank] + " · " + c.rank));
    face.append(body);
  }
  function buildCard(id,slot) {
    const c = DeckGame.cards[id];
    const place = node("div","slot");
    const face = button("playing-face " + c.suit + (c.kind === "Enemy" ? "" : " red"));
    face.dataset.card = id; face.dataset.slot = slot;
    face.disabled = game.status !== "playing";
    const role = c.kind === "Potion" ? "Healing" : c.kind;
    face.setAttribute("aria-label","Play " + cardName(c) + ", " + role + " " + c.rank);
    paintFace(face,c);
    const caption = node("div","caption");
    caption.append(node("span","role-label",role));
    const chips = node("div","chip-row"); chips.id = "scoundrel-changes-" + id; chips.hidden = true;
    place.append(face,caption,chips); faces.set(id,{face,chips});
    face.addEventListener("pointerdown",event => begin(event,id,face));
    face.addEventListener("contextmenu",event => event.preventDefault());
    face.addEventListener("click",event => {
      if (event.detail === 0 && !event.pointerType) play(id,true);
    });
    face.addEventListener("keydown",event => {
      if (event.key === "Enter" && event.repeat) event.preventDefault();
      if (event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat && !gesture && available(id)) startPress({id,face,time:event.timeStamp,pointer:null});
    });
    face.addEventListener("keyup",event => {
      if (event.key !== " ") return;
      event.preventDefault();
      if (gesture?.pointer === null && gesture.face === face) release(event,false);
    });
    face.addEventListener("blur",() => { if (gesture?.pointer === null && gesture.face === face) cancel(); });
    if (c.kind === "Enemy") {face.dataset.ambientEnter = ""; face.dataset.threat = "enemy";}
    return place;
  }
  function progressLabel() {
    if (game.status === "lost") return "Out of health";
    if (game.status === "won") return "Dungeon cleared";
    if (game.status === "room-complete") return "Room complete";
    if (game.deck.length === 0) return game.hand.filter(Boolean).length + " left on table";
    return game.picks + " of 3 played";
  }
  function render() {
    const simulating = realRoom !== null;
    find("[data-room]").textContent = "Room " + game.room;
    find("[data-deck]").textContent = game.deck.length;
    root.toggleAttribute("data-simulating",simulating);
    const simulate = find("[data-simulate]");
    simulate.setAttribute("aria-pressed",String(simulating));
    simulate.disabled = !simulating && game.status !== "playing";
    const simStatus = find("[data-simulation-status]");
    simStatus.hidden = !simulating;
    simStatus.textContent = "";
    if (simulating) {
      simStatus.textContent = game.status === "playing" ? "Try cards in this room. Your real run is paused." :
        "Turn off Simulate room to play for real.";
    }
    const reason = simulating ? "Simulation stays in the current room." : DeckGame.skipReason(game);
    find("[data-skip]").disabled = Boolean(reason);
    find("#scoundrel-skip-detail").textContent = reason;
    find("[data-new]").hidden = simulating || game.status === "playing";
    find(".play-help").hidden = game.status !== "playing";
    find("[data-progress]").textContent = progressLabel();
    const room = find(".room-cards");
    for (const [slot,id] of game.hand.entries()) {
      const previous = room.children[slot];
      const previousId = previous?.dataset.cardId;
      if (!previous || previousId !== (id || "")) {
        if (previousId && faces.get(previousId)?.face.parentElement === previous) faces.delete(previousId);
        const place = id ? buildCard(id,slot) : node("div","slot");
        place.dataset.cardId = id || "";
        if (!id) place.append(node("div","empty-face",game.deck.length === 0 ? "—" : "Played"));
        if (previous) previous.replaceWith(place);
        else room.append(place);
      }
      if (id) {
        const view = faces.get(id);
        view.face.disabled = game.status !== "playing";
        if (DeckGame.cards[id].kind === "Enemy") {
          const move = DeckGame.project(game.player,DeckGame.cards[id]);
          view.face.dataset.threat = move.next.health === 0 ? "lethal" : move.breaks ? "break" : "enemy";
        }
      }
    }
    preview();
  }
  function cancel() {
    if (!gesture) return;
    const g = gesture; gesture = null;
    clearTimeout(g.timer);
    if (g.pointer !== null && g.face.hasPointerCapture?.(g.pointer)) g.face.releasePointerCapture(g.pointer);
    if (g.held) { preview(); announce(""); }
  }
  function begin(event,id,face) {
    if (!event.isPrimary || event.button !== 0 || !available(id)) return;
    if (recentDeal?.slot === face.dataset.slot && performance.now() < recentDeal.until) return;
    cancel();
    face.setPointerCapture?.(event.pointerId);
    startPress({id,face,x:event.clientX,y:event.clientY,pointer:event.pointerId,time:event.timeStamp});
  }
  function startPress(g) {
    g.face.removeAttribute("data-ambient-enter");
    g.held = false;
    gesture = g;
    g.timer = setTimeout(() => {
      if (gesture !== g || !available(g.id)) return;
      g.held = true;
      preview(); announceCard(g.id);
    },400);
  }
  function release(event,invalid) {
    const g = gesture;
    const quick = !invalid && !g.held && event.timeStamp - g.time < 400;
    cancel();
    if (quick) play(g.id,g.pointer === null);
  }
  function outside(e,g) {
    const b = g.face.getBoundingClientRect();
    return Math.hypot(e.clientX-g.x,e.clientY-g.y) > 10 || e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom;
  }
  document.addEventListener("pointerdown",e => { if (gesture && e.pointerId !== gesture.pointer) cancel(); },true);
  document.addEventListener("pointermove",e => { if (gesture?.pointer === e.pointerId && outside(e,gesture)) cancel(); });
  document.addEventListener("pointerup",e => {
    const g = gesture;
    if (!g || e.pointerId !== g.pointer) return;
    release(e,outside(e,g));
  });
  document.addEventListener("pointercancel",e => { if (gesture?.pointer === e.pointerId) cancel(); });
  root.addEventListener("lostpointercapture",e => { if (gesture?.pointer === e.pointerId) cancel(); });
  window.addEventListener("scroll",cancel,{capture:true,passive:true});
  window.addEventListener("blur",cancel);
  document.addEventListener("visibilitychange",() => { if (document.hidden) cancel(); });
  document.addEventListener("keydown",e => { if (e.key === "Escape" && gesture) { e.preventDefault(); cancel(); } });
  function newFaces(previous) {
    return game.hand.flatMap((id,slot) => id && id !== previous[slot] ? [faces.get(id).face] : []);
  }
  function focusNext() {
    (find(".playing-face:enabled") || find(realRoom ? "[data-simulate]" : "[data-new]")).focus({preventScroll:true});
  }
  function play(id,keyboard) {
    if (!available(id)) return;
    const previous = game, c = DeckGame.cards[id], source = faces.get(id).face;
    const sourceRect = source.getBoundingClientRect(), slot = source.dataset.slot;
    const result = DeckGame.project(game.player,c);
    const description = changes(game.player,c).map(m => m.chip).join(", ");
    cancel(); game = DeckGame.play(previous,id,{dealNextRoom: realRoom === null}); render(); save();
    if (keyboard) focusNext();
    const action = realRoom ? "Simulated " : "Played ";
    const nextStep = realRoom && game.status !== "playing" ? ". Turn off Simulate room to play for real." : "";
    announce(action + cardName(c) + ". " + description + ". " + find("[data-progress]").textContent + nextStep);
    TableMotion.play({root,source,sourceRect,card:c,before:previous.player,result});
    if (game.room !== previous.room) {
      recentDeal = {slot,until:performance.now()+240};
      for (const [index,id] of game.hand.entries()) {
        if (id && id === previous.hand[index]) faces.get(id).face.removeAttribute("data-ambient-enter");
      }
      TableMotion.deal({root,faces:newFaces(previous.hand),skipped:false});
    }
  }
  function skip() {
    if (realRoom || DeckGame.skipReason(game)) return;
    cancel(); game = DeckGame.skip(game); render(); save();
    TableMotion.deal({root,faces:[...faces.values()].map(v=>v.face),skipped:true});
    announce("Room skipped. Room " + game.room + ". " + game.deck.length + " in deck.");
  }
  function load() {
    try {
      const record = JSON.parse(window.localStorage.getItem(saveKey));
      return record?.version === 1 ? DeckGame.restore(record.game) : null;
    } catch {
      return null;
    }
  }
  function save() {
    if (realRoom) return;
    try {
      window.localStorage.setItem(saveKey, JSON.stringify({version:1,game}));
    } catch {
      // The current run remains playable when storage is unavailable.
    }
  }
  find("[data-simulate]").addEventListener("click",() => {
    if (!realRoom && game.status !== "playing") return;
    cancel();
    recentDeal = null;
    TableMotion.clear(root);
    if (realRoom) {
      game = realRoom;
      realRoom = null;
      announce("Simulation off. Your real room is ready to play.");
    } else {
      realRoom = game;
      announce("Simulation on. Try cards in this room. Your real run is paused.");
    }
    render();
  });
  find("[data-skip]").addEventListener("click",skip);
  find("[data-new]").addEventListener("click",() => {
    if (realRoom || game.status === "playing") return;
    cancel(); game = DeckGame.start(); recentDeal = null; render(); save(); focusNext();
    TableMotion.deal({root,faces:[...faces.values()].map(v=>v.face),skipped:false}); announce("New run. 44 in deck.");
  });
  TableMotion.prepare(root);
  buildStats();
  render();
  if (!recovered) {
    save();
    TableMotion.deal({root,faces:[...faces.values()].map(v=>v.face),skipped:false});
  }
})();
