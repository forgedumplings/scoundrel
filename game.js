(() => {
  const root = document.getElementById("scoundrel-card-table");
  if (!root || root.dataset.ready) return;
  root.dataset.ready = "true";
  const find = selector => root.querySelector(selector);
  const faces = new Map();
  const stats = new Map();
  const labels = {health:"Health",power:"Weapon power",limit:"Weapon limit",potion:"Healing"};
  const court = {11:"Jack",12:"Queen",13:"King",14:"Ace",15:"Joker"};
  const saveKey = "scoundrel-web.run.v1";
  const recovered = load();
  let game = recovered?.game ?? null;
  if (game) RunLedger.start(game,recovered.runId,true);
  // Rules return new states, so the real room can stay intact while we try moves.
  let realRoom = null;
  let gesture = null;
  const verdict = document.querySelector("[data-run-verdict]");
  const tableContent = find(".table-content");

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
    if (hp) add("health",signed(hp),after.health === 0 ? "HP " + before.health + " → 0" : "HP " + signed(hp),hp > 0 ? "gain" : "loss");
    else if (card.kind !== "Weapon") {
      const heal = card.kind === "Potion";
      add("health",heal ? "+0" : "±0",heal ? "HP +0" : result.blocked + " blocked","steady");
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
  function available(id) { return game?.status === "playing" && game.hand.includes(id) && Boolean(id); }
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
      if (key === "power") Guardian.mount(cell);
      if (key === "health") cell.append(meter);
      if (key === "potion") cell.append(note);
      find(".stat-rail").append(cell); stats.set(key,{number,delta,note,meter});
    }
  }
  function preview(player = game.player) {
    const selected = GameMenu.tipsEnabled() && gesture?.held && available(gesture.id) ? gesture.id : null;
    const marks = selected ? changes(game.player,DeckGame.cards[selected]) : [];
    const forecast = selected ? DeckGame.project(player,DeckGame.cards[selected]).next : player;
    for (const [key,view] of stats) {
      view.number.textContent = value(player,key);
      if (key === "health") view.number.append(node("small",""," /20"));
      const mark = marks.find(m => m.key === key);
      view.delta.className = "stat-delta " + (mark?.tone || "");
      view.delta.textContent = mark?.text || "";
      view.delta.hidden = !mark;
      if (key === "health") {
        view.meter.style.setProperty("--hp", player.health * 5 + "%");
        view.meter.style.setProperty("--lower", Math.min(player.health,forecast.health) * 5 + "%");
        view.meter.style.setProperty("--diff", Math.abs(player.health-forecast.health) * 5 + "%");
        view.meter.dataset.direction = forecast.health > player.health ? "gain" : "loss";
      }
      if (key === "potion") {
        const hint = player.health === 20 ? "Health is full" : !player.potion ? "Play an enemy or weapon first" : "";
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
  function paintFace(face,c,art) {
    const body = node("span"); body.setAttribute("aria-hidden","true");
    for (const className of ["corner","corner flip"]) {
      const index = node("span",className);
      index.append(node("span","card-rank",c.suit === "joker" ? "Jk" : c.face),node("small","corner-suit",c.symbol));
      if (c.rank > 10) index.append(node("span","court-strength",c.rank));
      body.append(index);
    }
    if (c.kind === "Enemy") {
      EnemyArt.paint(face,body,art);
      body.append(node("span","threat-cue"));
    } else {
      ItemArt.paint(face,body,c,art);
    }
    if (c.rank <= 10) {
      for (const [side,count] of [["left",Math.ceil(c.rank / 2)],["right",Math.floor(c.rank / 2)]]) {
        const rail = node("span","suit-rail " + side);
        if (c.kind === "Enemy") rail.classList.add("enemy-suit-rail");
        for (let i = 0; i < count; i++) rail.append(node("span","",c.symbol));
        body.append(rail);
      }
    }
    face.append(body);
  }
  function buildCard(id,slot) {
    const c = DeckGame.cards[id];
    const place = node("div","slot");
    const face = button("playing-face " + c.suit + (c.kind === "Enemy" ? "" : " red"));
    face.dataset.card = id; face.dataset.slot = slot;
    face.disabled = game.status !== "playing";
    const role = c.kind === "Potion" ? "Healing" : c.kind;
    const fighter = EnemyArt.get(c);
    const art = fighter || ItemArt.get(c);
    const identity = art.name + (fighter ? ", " + fighter.weapon : "");
    face.setAttribute("aria-label","Play " + cardName(c) + ", " + role + " " + c.rank + ", " + identity);
    paintFace(face,c,art);
    const caption = node("div","caption art-caption");
    caption.append(node("span","role-label",art.name));
    if (fighter) {
      caption.classList.add("enemy-caption");
      const strength = c.rank > 10 ? " " + c.rank : "";
      caption.append(node("span","art-detail enemy-weapon","Enemy" + strength + " · " + fighter.weapon));
    } else {
      caption.append(node("span","art-detail",role + " " + c.rank));
    }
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
    return place;
  }
  function progressLabel() {
    if (game.status === "quit") return "Run ended · Quit";
    if (game.status === "lost") return "Out of health";
    if (game.status === "won") return "Dungeon cleared";
    if (game.status === "room-complete") return "Room complete";
    if (game.deck.length === 0) return game.hand.filter(Boolean).length + " left on table";
    return game.picks + " of 3 played";
  }
  function render() {
    const simulating = realRoom !== null;
    root.toggleAttribute("data-no-run",!game);
    GameMenu.refresh(realRoom || game,simulating);
    if (!game) return;
    Guardian.update(root,game.player.power);
    Guardian.update(find(".encounter-cast"),game.player.power);
    find("[data-room]").textContent = "Room " + game.room;
    find("[data-deck]").textContent = game.deck.length;
    root.toggleAttribute("data-simulating",simulating);
    const simulate = find("[data-simulate]");
    simulate.hidden = !GameMenu.simulationEnabled();
    simulate.setAttribute("aria-pressed",String(simulating));
    simulate.disabled = !simulating && game.status !== "playing";
    const simStatus = find("[data-simulation-status]");
    simStatus.hidden = !simulating;
    simStatus.textContent = "";
    if (simulating) {
      simStatus.textContent = game.status === "playing" ? "Practising this room · Your real run is paused." :
        "Practice finished. Press Practice again to return to your real room.";
    }
    const reason = simulating ? "Practice stays in the current room." : DeckGame.skipReason(game);
    find("[data-skip]").disabled = Boolean(reason);
    find("#scoundrel-skip-detail").textContent = reason;
    find("#scoundrel-card-keys").textContent = GameMenu.tipsEnabled() ?
      "Tap or press Enter to play. Hold the card or the Space key to preview until release." :
      "Tap or press Enter to play.";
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
    cancel();
    face.setPointerCapture?.(event.pointerId);
    startPress({id,face,x:event.clientX,y:event.clientY,pointer:event.pointerId,time:event.timeStamp});
  }
  function startPress(g) {
    g.held = false;
    gesture = g;
    if (!GameMenu.tipsEnabled()) return;
    g.timer = setTimeout(() => {
      if (gesture !== g || !available(g.id)) return;
      g.held = true;
      preview(); announceCard(g.id);
    },400);
  }
  function release(event,invalid) {
    const g = gesture;
    const shouldPlay = !invalid && !g.held && (!GameMenu.tipsEnabled() || event.timeStamp - g.time < 400);
    cancel();
    if (shouldPlay) play(g.id,g.pointer === null);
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
  root.addEventListener("scoundrel:menu",cancel);
  root.addEventListener("scoundrel:tips",() => { cancel(); render(); });
  document.addEventListener("visibilitychange",() => { if (document.hidden) cancel(); });
  document.addEventListener("keydown",e => { if (e.key === "Escape" && gesture) { e.preventDefault(); cancel(); } });
  function newFaces(previous) {
    return game.hand.flatMap((id,slot) => id && id !== previous[slot] ? [faces.get(id).face] : []);
  }
  function focusNext() {
    (find(".slot:not([data-in-flight]) .playing-face:enabled") || find(realRoom ? "[data-simulate]" : "[data-open-menu]")).focus({preventScroll:true});
  }
  function play(id,keyboard) {
    if (!available(id)) return;
    const previous = game, c = DeckGame.cards[id], source = faces.get(id).face;
    const sourceRect = source.getBoundingClientRect();
    const result = DeckGame.project(game.player,c);
    const description = changes(game.player,c).map(m => m.chip).join(", ");
    cancel(); TableMotion.finishPlay(root);
    game = DeckGame.play(previous,id,{dealNextRoom: realRoom === null}); render(); save();
    const action = realRoom ? "Practised " : "Played ";
    const nextStep = realRoom && game.status !== "playing" ? ". Press Practice again to play for real." : "";
    announce(action + cardName(c) + ". " + description + ". " + find("[data-progress]").textContent + nextStep);
    const scene = {root,source,sourceRect,card:c,before:previous.player,result,status:game.status};
    if (!realRoom && (game.status === "won" || game.status === "lost")) {
      finishRun(game,scene);
      return;
    }
    TableMotion.play(scene);
    if (game.room !== previous.room) TableMotion.deal({root,faces:newFaces(previous.hand)});
    if (keyboard) focusNext();
  }
  async function finishRun(played,scene) {
    tableContent.inert = true;
    try {
      await TableMotion.play({...scene,holdFinalPose:true});
    } catch (error) {
      console.warn("The final animation could not finish.",error);
      TableMotion.clear(root);
    }
    if (game !== played) return;
    verdict.dataset.outcome = played.status;
    verdict.firstElementChild.textContent = played.status === "lost" ? "Defeat" : "Victory";
    verdict.hidden = false;
    window.setTimeout(() => { if (game === played) showResult(); },1000);
  }
  function skip() {
    if (!game || realRoom || DeckGame.skipReason(game)) return;
    cancel(); TableMotion.clear(root);
    game = DeckGame.skip(game); RunLedger.skipped(game); render(); save();
    TableMotion.deal({root,faces:[...find(".room-cards").querySelectorAll(".playing-face")]});
    announce("Room skipped. Room " + game.room + ". " + game.deck.length + " in deck.");
  }
  function load(serialized) {
    try {
      const record = JSON.parse(serialized === undefined ? window.localStorage.getItem(saveKey) : serialized);
      const restored = record?.version === 1 && DeckGame.restore(record.game);
      return restored ? {game:restored,runId:record.runId,resultSeen:record.resultSeen === true} : null;
    } catch {
      return null;
    }
  }
  function save() {
    if (!game || realRoom) return;
    RunLedger.update(game);
    try {
      window.localStorage.setItem(saveKey, JSON.stringify({version:1,game,runId:RunLedger.id()}));
    } catch {
      // The current run remains playable when storage is unavailable.
    }
  }
  function showResult() {
    GameMenu.result(RunLedger.result(game));
    verdict.hidden = true;
    tableContent.inert = false;
    try {
      const record = JSON.parse(localStorage.getItem(saveKey));
      if (record?.runId === RunLedger.id() && record.game.status === game.status) {
        record.resultSeen = true;
        localStorage.setItem(saveKey,JSON.stringify(record));
      }
    } catch { /* The result is still available in this session. */ }
  }
  function acceptFinishedRun(record) {
    if ((realRoom || game)?.status !== "playing" || !record || record.runId !== RunLedger.id() ||
        record.game.status === "playing") return;
    cancel();
    TableMotion.clear(root);
    realRoom = null;
    game = record.game;
    RunLedger.start(game,record.runId,true);
    render();
    showResult();
  }
  // Another tab may have finished the same deal while this table was open
  // or suspended. Its terminal save also settles this copy of the run.
  window.addEventListener("storage",event => {
    if (event.key === saveKey && event.newValue) acceptFinishedRun(load(event.newValue));
  });
  window.addEventListener("pageshow",() => acceptFinishedRun(load()));
  function setSimulation(on) {
    if (!game || on === Boolean(realRoom)) return;
    if (on && (!GameMenu.simulationEnabled() || game.status !== "playing")) return;
    cancel();
    TableMotion.clear(root);
    if (realRoom) {
      game = realRoom;
      realRoom = null;
      announce("Practice off. Your real room is ready to play.");
    } else {
      realRoom = game;
      announce("Practice on. Try cards in this room. Your real run is paused.");
    }
    RunLedger.pause("simulation",Boolean(realRoom));
    render();
  }
  find("[data-simulate]").addEventListener("click",() => setSimulation(!realRoom));
  root.addEventListener("scoundrel:simulation-feature",event => {
    if (!event.detail && realRoom) setSimulation(false);
    else render();
  });
  find("[data-skip]").addEventListener("click",skip);
  function retireRun() {
    if (realRoom) setSimulation(false);
    if (game?.status !== "playing") return;
    cancel(); TableMotion.clear(root);
    game = DeckGame.quit(game);
    save();
  }
  root.addEventListener("scoundrel:quit",() => {
    retireRun(); render(); showResult();
    announce("Run ended. Your score and plays are ready.");
  });
  function newRun() {
    if (realRoom) setSimulation(false);
    if (game?.status === "playing" && !DeckGame.hasProgress(game)) RunLedger.discard();
    else retireRun();
    cancel(); TableMotion.clear(root);
    verdict.hidden = true;
    tableContent.inert = false;
    game = DeckGame.start(); RunLedger.start(game); save(); render(); focusNext();
    TableMotion.deal({root,faces:[...find(".room-cards").querySelectorAll(".playing-face")],onFirst:face=>{
      if(document.activeElement===document.body && !root.hasAttribute("data-menu-open")) face.focus({preventScroll:true});
    }});
    announce("New run. 44 in deck.");
  }
  root.addEventListener("scoundrel:new-run",newRun);
  TableMotion.prepare(root);
  Guardian.mount(find(".encounter-cast"));
  buildStats();
  render();
  if (recovered && recovered.runId !== RunLedger.id()) save();
  if (recovered && game.status !== "playing" && !recovered.resultSeen) showResult();
  else GameMenu.home();
})();
