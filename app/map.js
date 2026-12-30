(function () {
  "use strict";

  const logic = globalThis.UtilityLens;
  const SVG_NS = "http://www.w3.org/2000/svg";
  const mapBase = document.getElementById("map-base");
  const mapMarks = document.getElementById("map-marks");
  const mapDots = document.getElementById("map-dots");
  const mapLabels = document.getElementById("map-labels");
  const utilityDots = document.getElementById("utility-dots");
  const operatorDots = document.getElementById("operator-dots");
  const heatCanvas = document.getElementById("map-heat");
  const heatContext = heatCanvas.getContext("2d");

  function element(name, attributes = {}) {
    const node = document.createElementNS(SVG_NS, name);
    Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
    return node;
  }

  function path(parent, d, className) {
    parent.appendChild(element("path", { d, class: className }));
  }

  function rect(parent, x, y, width, height, className, extra = {}) {
    parent.appendChild(element("rect", { x, y, width, height, class: className, ...extra }));
  }

  function line(parent, x1, y1, x2, y2, className) {
    parent.appendChild(element("line", { x1, y1, x2, y2, class: className }));
  }

  function text(parent, x, y, value, className, extra = {}) {
    const node = element("text", { x, y, class: className, ...extra });
    node.textContent = value;
    parent.appendChild(node);
  }

  function drawBase(mapName) {
    mapBase.replaceChildren();
    mapLabels.replaceChildren();
    const layout = logic.MAPS[mapName] || logic.MAPS.Harborline;
    const frame = element("g");
    mapBase.appendChild(frame);
    rect(frame, 18, 18, 764, 364, "map-floor", { rx: 8 });
    path(frame, "M18 76H782 M18 324H782 M72 18V382 M728 18V382", "map-walkway");
    path(frame, "M47 58 178 42 257 76 365 42 484 73 598 42 752 64 M47 343 181 362 301 332 442 359 575 330 752 350", "map-linework");
    path(frame, "M55 112 128 66 220 74 258 137 235 224 173 248 92 223 48 174Z M742 107 668 61 579 78 548 143 579 228 665 250 744 211Z", "map-wall");
    path(frame, "M55 285 143 266 225 286 257 337 167 361 80 340Z M743 283 672 261 575 285 555 337 661 362 746 339Z", "map-wall");
    rect(frame, 65, 121, 46, 22, "map-obstacle", { rx: 3 });
    rect(frame, 686, 119, 49, 21, "map-obstacle", { rx: 3 });
    path(frame, "M75 164H218M578 164H730M91 304H235M566 304H721", "map-linework");
    const patterns = {
      Harborline: [
        ["M282 73 354 100 340 154 285 177 247 130Z", "map-zone-floor"],
        ["M283 221 354 193 385 229 352 296 282 281Z", "map-zone-floor"],
        ["M399 88 477 72 528 123 502 186 418 177Z", "map-zone-floor"],
        ["M402 215 476 192 533 247 491 318 411 301Z", "map-zone-floor"],
        ["M347 145 436 145 464 206 426 252 344 235 325 187Z", "map-zone-floor"],
      ],
      Foundry: [
        ["M79 153 174 105 230 132 226 203 161 241 83 211Z", "map-zone-floor"],
        ["M253 66 351 60 382 113 349 178 266 166 228 115Z", "map-zone-floor"],
        ["M269 204 350 178 434 208 447 285 374 334 293 291Z", "map-zone-floor"],
        ["M456 74 536 61 586 121 560 184 478 175 434 125Z", "map-zone-floor"],
        ["M513 217 591 182 700 217 715 299 635 336 549 303Z", "map-zone-floor"],
      ],
      Observatory: [
        ["M74 111 155 73 236 111 231 194 164 229 87 192Z", "map-zone-floor"],
        ["M132 252 202 211 284 235 300 319 226 357 145 327Z", "map-zone-floor"],
        ["M309 91 405 61 496 100 509 184 446 236 346 217 297 162Z", "map-zone-floor"],
        ["M529 66 616 61 683 112 656 179 576 178 511 126Z", "map-zone-floor"],
        ["M549 216 644 185 726 240 702 327 604 341 546 291Z", "map-zone-floor"],
      ],
    };
    for (const [shape, className] of patterns[mapName] || patterns.Harborline) path(frame, shape, className);
    const mapDetails = {
      Harborline: ["M110 93 160 113 185 180 143 218", "M638 91 609 126 621 211 681 237", "M309 92 347 130 335 180", "M469 274 499 236 481 193"],
      Foundry: ["M102 195 158 161 202 174", "M281 109 322 121 362 101", "M319 265 363 230 424 260", "M488 102 530 134 556 100", "M584 259 645 238 690 270"],
      Observatory: ["M112 141 151 164 184 122", "M174 283 218 262 263 291", "M351 156 402 119 460 158", "M556 116 598 137 645 104", "M587 268 641 240 692 277"],
    };
    for (const detail of mapDetails[mapName] || []) path(frame, detail, "map-linework");
    for (const zone of layout.zones) {
      const labelGroup = element("g", { class: "map-zone-label" });
      const width = zone.name.length * 6.7 + 13;
      labelGroup.appendChild(element("rect", { x: zone.labelX - width / 2, y: zone.labelY - 13, width, height: 18, rx: 3 }));
      text(labelGroup, zone.labelX, zone.labelY, zone.name.toUpperCase(), "", { "text-anchor": "middle" });
      mapLabels.appendChild(labelGroup);
    }
    text(mapLabels, 35, 40, layout.terrain, "map-annotation");
    text(mapLabels, 765, 40, `LAYOUT ${layout.code}`, "map-annotation", { "text-anchor": "end" });
    text(mapLabels, 35, 370, "N", "map-annotation-lite");
    text(mapLabels, 765, 370, "ORIGINAL ABSTRACT LAYOUT", "map-annotation-lite", { "text-anchor": "end" });
  }

  function drawDots(events) {
    utilityDots.replaceChildren();
    operatorDots.replaceChildren();
    for (const event of events) {
      const x = event.x * logic.MAP_WIDTH / 100;
      const y = event.y * logic.MAP_HEIGHT / 100;
      if (event.type === "operator") {
        operatorDots.appendChild(element("rect", { x: x - 4, y: y - 4, width: 8, height: 8, rx: 1, transform: `rotate(45 ${x} ${y})`, "data-event": event.type }));
      } else {
        utilityDots.appendChild(element("circle", { cx: x, cy: y, r: 3.6, "data-event": event.type }));
      }
    }
  }

  function drawHeat(events) {
    heatContext.clearRect(0, 0, heatCanvas.width, heatCanvas.height);
    const utility = events.filter((event) => event.type !== "operator");
    const scaleX = heatCanvas.width / 100;
    const scaleY = heatCanvas.height / 100;
    for (const event of utility) {
      const x = event.x * scaleX;
      const y = event.y * scaleY;
      const radius = 24;
      const gradient = heatContext.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, "rgba(211, 70, 48, .30)");
      gradient.addColorStop(.45, "rgba(235, 111, 62, .16)");
      gradient.addColorStop(1, "rgba(255, 204, 109, 0)");
      heatContext.fillStyle = gradient;
      heatContext.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
  }

  function render(mapName, events, mode) {
    drawBase(mapName);
    drawDots(events);
    drawHeat(events);
    heatCanvas.style.opacity = mode === "dots" ? "0" : mode === "both" ? ".86" : "1";
    mapDots.style.opacity = mode === "heat" ? "0" : "1";
  }

  globalThis.UtilityLensMap = { render };
})();
