// Canvas-only controls. Messages never cross the studio origin.
export function changeOrder(blocks, { block, index, to, step, action }) {
  const b = blocks.find((x) => x.id === block);
  if (!b) return;
  const tile = Number.isInteger(index);
  const list = tile ? b.items.slice() : blocks.slice();
  const from = tile ? index : list.indexOf(b);
  if (!list[from]) return;
  if (action === "copy") {
    const item = tile
      ? [...list[from]]
      : {
          ...b,
          id: crypto.randomUUID(),
          items: b.items.map((row) => row.slice()),
        };
    list.splice(from + 1, 0, item);
  } else if (action === "remove") {
    list.splice(from, 1);
  } else {
    const available = tile
      ? list.map((_, i) => i)
      : list
          .map((x, i) =>
            !x.hidden && (x.page || "") === (b.page || "") ? i : -1,
          )
          .filter((i) => i >= 0);
    const end = step
      ? available[available.indexOf(from) + step]
      : tile
        ? to
        : list.findIndex((x) => x.id === to);
    if (end === from || !available.includes(end)) return;
    list.splice(end, 0, ...list.splice(from, 1));
  }
  return tile ? blocks.map((x) => (x === b ? { ...b, items: list } : x)) : list;
}
export function installTools(site, data) {
  const send = (type, info) =>
    parent.postMessage({ site, type, ...info }, location.origin);
  function button(label, caption, run) {
    const el = document.createElement("button");
    el.type = "button";
    el.title = label;
    el.setAttribute("aria-label", label);
    el.textContent = caption;
    el.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      run?.();
    };
    return el;
  }

  function attach(node, block, index, picture) {
    if (!node || node.querySelector(":scope > .direct-tools")) return;
    const bar = document.createElement("div");
    bar.className = "direct-tools";
    const item = { block, index },
      tile = Number.isInteger(index),
      noun = tile ? "card" : "section";
    if (block) {
      const grip = button("Drag " + noun, tile ? "⠿" : "⠿ Section");
      grip.className = "reorder";
      grip.onpointerdown = (e) => {
        if (e.button !== 0 || !e.isPrimary) return;
        e.preventDefault();
        grip.setPointerCapture(e.pointerId);
        let target,
          frame,
          x = e.clientX,
          y = e.clientY;
        function locate() {
          target?.classList.remove("move-here");
          target = document
            .elementFromPoint(x, y)
            ?.closest(
              tile ? ".tiles > article,.tiles > figure" : "section[id^=block-]",
            );
          if (
            node === target ||
            (tile && target?.parentElement !== node.parentElement)
          )
            target = null;
          target?.classList.add("move-here");
        }
        function scroll() {
          if (!grip.isConnected) return;
          if (y < 50 || y > innerHeight - 50) {
            window.scrollBy({ top: y < 50 ? -10 : 10, behavior: "instant" });
            locate();
          }
          frame = requestAnimationFrame(scroll);
        }
        grip.onpointermove = (ev) => {
          x = ev.clientX;
          y = ev.clientY;
          locate();
          if (!frame) scroll();
        };
        grip.onlostpointercapture = () => {
          cancelAnimationFrame(frame);
          target?.classList.remove("move-here");
          grip.onpointermove = grip.onpointerup = null;
        };
        grip.onpointerup = (ev) => {
          x = ev.clientX;
          y = ev.clientY;
          locate();
          if (target)
            send("arrange", {
              ...item,
              to: tile
                ? [...node.parentElement.children].indexOf(target)
                : target.id.slice(6),
            });
        };
      };
      const move = (step) => send("arrange", { ...item, step });
      bar.append(
        grip,
        button("Move " + noun + " earlier", "↑", () => move(-1)),
        button("Move " + noun + " later", "↓", () => move(1)),
        button("Duplicate " + noun, "+", () =>
          send("arrange", { ...item, action: "copy" }),
        ),
        button("Remove " + noun, "×", () => {
          if (confirm("Remove this " + noun + " from the draft?"))
            send("arrange", { ...item, action: "remove" });
        }),
      );
    }
    if (picture)
      bar.append(
        button(
          block ? "Change card photo" : "Change cover photo",
          "Photo",
          () => {
            const input = document.createElement("input");
            input.type = "file";
            input.accept = "image/jpeg,image/png,image/webp";
            input.onchange = () => {
              if (input.files[0])
                send("photo-drop", { ...item, file: input.files[0] });
            };
            input.click();
          },
        ),
      );
    node.prepend(bar);
  }
  attach(
    document.querySelector(":is(.client,.signature) #home>div:first-child"),
    null,
    undefined,
    true,
  );
  for (const b of data.blocks || []) {
    const node = document.getElementById("block-" + b.id);
    if (!node) continue;
    attach(node, b.id);
    node
      .querySelectorAll(":scope > .tiles > :is(article,figure)")
      .forEach((el, i) => attach(el, b.id, i, true));
  }
}
