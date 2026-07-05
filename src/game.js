import asterionPlanetUrl from "./assets/asterion-planet-concept.png";
import asterionMineSurfaceUrl from "./assets/asterion-mine-surface.png";
import imperialWorkerShipUrl from "./assets/imperial-worker-ship.png";

const SAVE_KEY = "frontiere-stellaire-v1";
const PROFILE_KEY = "frontiere-stellaire-profile-v1";
const SETTINGS_KEY = "frontiere-stellaire-settings-v1";
const TICK_MS = 1000;

const BUILDINGS = {
  base: {
    name: "Base orbitale",
    description: "Attire de nouveaux vaisseaux ouvriers.",
    fixed: true,
    effects: "Production passive d'ouvriers",
  },
  mine: {
    name: "Mine orbitale",
    description: "Collecte du minerai sur n'importe quelle planete.",
    cost: { minerals: 45, gas: 10 },
    workerTime: 12,
    allowed: () => true,
    effects: "+0.18 minerai/s",
  },
  gasHarvester: {
    name: "Raffinerie de gaz",
    description: "Exploite les mondes gazeux et les poches de nebuleuse.",
    cost: { minerals: 65, gas: 18 },
    workerTime: 16,
    allowed: (planet) => planet.traits.includes("gas"),
    effects: "+0.34 gaz/s",
  },
  colony: {
    name: "Colonie spatiale",
    description: "Augmente la population maximale de l'empire.",
    cost: { minerals: 80, gas: 32 },
    workerTime: 18,
    allowed: () => true,
    effects: "+4 population max",
  },
  navigator: {
    name: "Ecole de navigation",
    description: "Convertit des ouvriers en navigateurs pour explorer.",
    cost: { minerals: 70, gas: 26 },
    workerTime: 18,
    allowed: () => true,
    effects: "Formation des navigateurs",
  },
  civic: {
    name: "Forum civil",
    description: "Stabilise la colonie et augmente le bonheur.",
    cost: { minerals: 95, gas: 35, credits: 25 },
    workerTime: 20,
    allowed: () => true,
    effects: "+14 bonheur",
  },
  market: {
    name: "Comptoir marchand",
    description: "Genere de l'argent, surtout sur les mondes urbains.",
    cost: { minerals: 120, gas: 45, credits: 30 },
    workerTime: 22,
    allowed: (planet) => planet.traits.includes("urban") || planet.traits.includes("home"),
    effects: "+0.16 argent/s",
  },
  militaryYard: {
    name: "Chantier militaire",
    description: "Recrute des escadrons de defense.",
    cost: { minerals: 150, gas: 70, credits: 70 },
    workerTime: 26,
    allowed: () => true,
    effects: "Recrutement militaire",
  },
};

const COMMAND_ASSETS = {
  mine: "minerals",
  gasHarvester: "network",
  colony: "colony",
  navigator: "flag",
  civic: "target",
  market: "factory",
  militaryYard: "shield",
  trainNavigator: "flag",
  recruitMilitary: "shield",
};

const BUILDING_SURFACE_ASSETS = {
  mine: {
    texture: "building-mine-surface",
    url: asterionMineSurfaceUrl,
    widthFactor: 0.64,
    originY: 0.82,
  },
};

const BUILDING_CATEGORIES = [
  {
    id: "economy",
    name: "Economie",
    icon: "coins",
    description: "Production et revenus",
    buildings: ["mine", "gasHarvester", "market"],
  },
  {
    id: "civil",
    name: "Civil",
    icon: "heart",
    description: "Population et stabilite",
    buildings: ["colony", "civic"],
  },
  {
    id: "exploration",
    name: "Exploration",
    icon: "send",
    description: "Navigation et expansion",
    buildings: ["navigator"],
  },
  {
    id: "military",
    name: "Militaire",
    icon: "shield",
    description: "Defense et recrutement",
    buildings: ["militaryYard"],
  },
];

const PLANET_ARCHETYPES = [
  {
    type: "Geante gazeuse",
    visual: "gas",
    traits: ["gas"],
    traitLabel: "Gaz abondant",
    slots: 3,
    gasBonus: 0.08,
    mineralBonus: 0.01,
  },
  {
    type: "Monde minerai",
    visual: "mineral",
    traits: ["mineral"],
    traitLabel: "Minerai riche",
    slots: 4,
    gasBonus: 0.01,
    mineralBonus: 0.09,
  },
  {
    type: "Planete glacee",
    visual: "ice",
    traits: ["ice"],
    traitLabel: "Eau et cryo-abris",
    slots: 3,
    gasBonus: 0.02,
    mineralBonus: 0.04,
  },
  {
    type: "Relais urbain",
    visual: "urban",
    traits: ["urban"],
    traitLabel: "Commerce local",
    slots: 4,
    gasBonus: 0.01,
    mineralBonus: 0.03,
  },
];

const DIRECTIONS = [
  { label: "Nord", q: 0, r: -1 },
  { label: "Nord-Est", q: 1, r: -1 },
  { label: "Sud-Est", q: 1, r: 0 },
  { label: "Sud", q: 0, r: 1 },
  { label: "Sud-Ouest", q: -1, r: 1 },
  { label: "Nord-Ouest", q: -1, r: 0 },
];

const CAMPAIGNS = [
  {
    id: "asterion",
    name: "Campagne d'Asterion",
    label: "Campagne initiale",
    description: "Reprendre la capitale, ouvrir les routes et trouver une seconde planete viable.",
    missions: [
      {
        id: "awakening",
        number: "01",
        title: "Reveiller Asterion",
        summary: "Relancer la base et poser la premiere economie orbitale.",
        objective: "Construire une mine orbitale.",
        isComplete: (snapshot) => hasBuildingInState(snapshot, "mine"),
      },
      {
        id: "routes",
        number: "02",
        title: "Ouvrir les routes",
        summary: "Transformer la colonie en point de depart pour l'exploration.",
        objective: "Construire une ecole de navigation.",
        setup: (snapshot) => {
          ensureHomeBuilding(snapshot, "mine");
          snapshot.resources.minerals = Math.max(snapshot.resources.minerals, 85);
          snapshot.resources.gas = Math.max(snapshot.resources.gas, 35);
        },
        isComplete: (snapshot) => hasBuildingInState(snapshot, "navigator"),
      },
      {
        id: "first-expansion",
        number: "03",
        title: "Premier saut",
        summary: "Envoyer un navigateur au-dela du brouillard local.",
        objective: "Decouvrir une deuxieme planete.",
        setup: (snapshot) => {
          ensureHomeBuilding(snapshot, "mine");
          ensureHomeBuilding(snapshot, "navigator");
          snapshot.units.navigators = Math.max(snapshot.units.navigators, 1);
          snapshot.resources.minerals = Math.max(snapshot.resources.minerals, 120);
          snapshot.resources.gas = Math.max(snapshot.resources.gas, 70);
        },
        isComplete: (snapshot) => (snapshot.planets || []).length >= 2,
      },
    ],
  },
];

const PLANET_NAMES = [
  "Borealis",
  "Nacre",
  "Erebos",
  "Helion",
  "Vesper",
  "Karsis",
  "Mire",
  "Orthus",
  "Silex",
  "Caldera",
  "Nadir",
  "Lumen",
];

let spaceScene = null;
let phaserGame = null;

function createSpaceScene(PhaserRef) {
  return class SpaceScene extends PhaserRef.Scene {
  constructor() {
    super("SpaceScene");
    this.snapshot = null;
    this.currentSettings = {};
    this.textObjects = [];
    this.lastLayout = null;
    this.buildingSprites = [];
    this.workerSprites = [];
  }

  preload() {
    this.load.image("asterionPlanetConcept", asterionPlanetUrl);
    Object.values(BUILDING_SURFACE_ASSETS).forEach((asset) => {
      this.load.image(asset.texture, asset.url);
    });
    this.load.image("imperialWorkerShip", imperialWorkerShipUrl);
  }

  create() {
    spaceScene = this;
    this.backgroundLayer = this.add.graphics().setDepth(0);
    this.sceneLayer = this.add.graphics().setDepth(1);
    this.planetImageMask = this.make.graphics({ add: false });
    this.planetImage = this.add.image(0, 0, "asterionPlanetConcept").setDepth(1.08).setVisible(false);
    this.planetImage.setMask(this.planetImageMask.createGeometryMask());
    this.detailLayer = this.add.graphics().setDepth(1.22);
    this.shipLayer = this.add.graphics().setDepth(3);
    this.scale.on("resize", this.handleResize, this);
    this.input.on("pointerdown", () => requestLandscapeMode(false));
    this.time.addEvent({ delay: TICK_MS, loop: true, callback: tick });
    this.handleResize();
    this.setSnapshot(state, settings);
  }

  handleResize() {
    this.drawBackground();
    this.redrawStatic();
  }

  setSnapshot(snapshot, currentSettings) {
    this.snapshot = snapshot;
    this.currentSettings = currentSettings || {};
    this.redrawStatic();
  }

  update(time) {
    this.drawShips(time);
  }

  canvasWidth() {
    return this.scale.width || window.innerWidth;
  }

  canvasHeight() {
    return this.scale.height || window.innerHeight;
  }

  layout() {
    const width = this.canvasWidth();
    const height = this.canvasHeight();
    const compactLandscape = width <= 920 && width > height;
    const smallPortrait = width <= 640 && height >= width;
    const centerX = compactLandscape ? width * 0.36 : width * 0.5;
    const centerY = compactLandscape ? height * 0.52 : smallPortrait ? height * 0.47 : height * 0.52;
    const rawRadius = compactLandscape ? Math.min(height * 0.33, width * 0.2) : Math.min(width, height) * 0.22;
    const planetRadius = PhaserRef.Math.Clamp(rawRadius, compactLandscape ? 86 : 118, compactLandscape ? 190 : 265);
    return {
      width,
      height,
      compactLandscape,
      centerX,
      centerY,
      planetRadius,
      orbitRadius: planetRadius * 1.45,
      nodeRadius: planetRadius * (compactLandscape ? 1.22 : 1.72),
    };
  }

  drawBackground() {
    const width = this.canvasWidth();
    const height = this.canvasHeight();
    const graphics = this.backgroundLayer;
    graphics.clear();
    graphics.fillStyle(0x080d14, 1);
    graphics.fillRect(0, 0, width, height);

    graphics.lineStyle(1, 0x9bccdc, 0.045);
    const grid = width <= 920 ? 42 : 56;
    for (let x = 0; x <= width; x += grid) graphics.lineBetween(x, 0, x, height);
    for (let y = 0; y <= height; y += grid) graphics.lineBetween(0, y, width, y);

    const starCount = PhaserRef.Math.Clamp(Math.floor((width * height) / 8200), 90, 230);
    for (let index = 0; index < starCount; index += 1) {
      const x = (Math.sin(index * 73.21) * 0.5 + 0.5) * width;
      const y = (Math.cos(index * 41.17) * 0.5 + 0.5) * height;
      const radius = 0.45 + ((index * 19) % 14) / 12;
      const alpha = 0.16 + ((index * 11) % 8) / 18;
      graphics.fillStyle(0xeef5f7, alpha);
      graphics.fillCircle(x, y, radius);
    }

    graphics.lineStyle(2, 0xf6ca64, 0.07);
    graphics.lineBetween(width * 0.08, height * 0.74, width * 0.42, height * 0.58);
    graphics.lineBetween(width * 0.58, height * 0.22, width * 0.9, height * 0.1);
    graphics.lineStyle(1, 0x7ef0d1, 0.08);
    graphics.lineBetween(width * 0.12, height * 0.32, width * 0.34, height * 0.18);
    graphics.lineBetween(width * 0.66, height * 0.82, width * 0.88, height * 0.66);
  }

  redrawStatic() {
    if (!this.sceneLayer || !this.snapshot) return;

    const planet = scenePlanet(this.snapshot);
    if (!planet) return;

    const layout = this.layout();
    this.lastLayout = layout;
    const graphics = this.sceneLayer;
    const details = this.detailLayer;
    graphics.clear();
    details.clear();
    this.clearTexts();
    this.ensureBuildingSprites(0);

    const buildingNodes = this.buildingNodesForPlanet(planet);
    this.drawScanner(graphics, layout);
    this.drawPlanet(graphics, planet, layout);
    this.updatePlanetTexture(planet, layout);
    this.drawPlanetFrame(details, planet, layout);
    this.drawSurfaceBuildings(details, planet, layout, buildingNodes);
    this.drawBuildingNodes(details, planet, layout, buildingNodes);
    this.drawDiscoveredPlanets(details, planet, layout);
  }

  drawScanner(graphics, layout) {
    const { centerX, centerY, planetRadius } = layout;
    graphics.lineStyle(1, 0x59deee, 0.18);
    graphics.strokeCircle(centerX, centerY, planetRadius * 1.34);
    graphics.lineStyle(1, 0xd8e5ec, 0.12);
    graphics.strokeCircle(centerX, centerY, planetRadius * 1.86);
    graphics.lineStyle(1, 0xff9a57, 0.14);
    graphics.strokeCircle(centerX, centerY, planetRadius * 0.58);

    for (let index = 0; index < 8; index += 1) {
      const angle = (Math.PI * 2 * index) / 8;
      const inner = planetRadius * 1.15;
      const outer = planetRadius * 1.9;
      graphics.lineStyle(1, index % 2 ? 0x39c5d6 : 0xff9a57, 0.08);
      graphics.lineBetween(
        centerX + Math.cos(angle) * inner,
        centerY + Math.sin(angle) * inner,
        centerX + Math.cos(angle) * outer,
        centerY + Math.sin(angle) * outer,
      );
    }
  }

  drawPlanet(graphics, planet, layout) {
    const { centerX, centerY, planetRadius } = layout;
    const palette = planetPalette(planet.visual);

    graphics.fillStyle(palette.base, 1);
    graphics.fillCircle(centerX, centerY, planetRadius);
    graphics.fillStyle(palette.shadow, 0.38);
    graphics.fillCircle(centerX + planetRadius * 0.25, centerY + planetRadius * 0.24, planetRadius * 0.92);
    graphics.fillStyle(0xffffff, 0.14);
    graphics.fillCircle(centerX - planetRadius * 0.32, centerY - planetRadius * 0.34, planetRadius * 0.22);

    if (planet.visual === "gas") {
      const bands = [-0.46, -0.26, -0.06, 0.16, 0.36];
      bands.forEach((offset, index) => {
        const y = centerY + planetRadius * offset;
        const halfWidth = Math.sqrt(Math.max(0, planetRadius * planetRadius - (y - centerY) ** 2));
        graphics.fillStyle(index % 2 ? palette.detail : palette.accent, 0.42);
        graphics.fillRoundedRect(centerX - halfWidth, y - planetRadius * 0.045, halfWidth * 2, planetRadius * 0.09, planetRadius * 0.04);
      });
    } else if (planet.visual === "urban") {
      graphics.lineStyle(1, 0xf7c565, 0.22);
      for (let offset = -0.5; offset <= 0.5; offset += 0.24) {
        graphics.lineBetween(centerX - planetRadius * 0.64, centerY + planetRadius * offset, centerX + planetRadius * 0.64, centerY + planetRadius * offset);
        graphics.lineBetween(centerX + planetRadius * offset, centerY - planetRadius * 0.64, centerX + planetRadius * offset, centerY + planetRadius * 0.64);
      }
    } else {
      graphics.fillStyle(palette.detail, 0.58);
      graphics.fillCircle(centerX - planetRadius * 0.24, centerY + planetRadius * 0.2, planetRadius * 0.24);
      graphics.fillStyle(palette.accent, 0.52);
      graphics.fillCircle(centerX + planetRadius * 0.28, centerY - planetRadius * 0.08, planetRadius * 0.18);
      graphics.fillCircle(centerX + planetRadius * 0.04, centerY + planetRadius * 0.42, planetRadius * 0.14);
    }

    graphics.lineStyle(2, 0xffffff, 0.16);
    graphics.strokeCircle(centerX, centerY, planetRadius);
    graphics.fillStyle(0x000000, 0.28);
    graphics.fillEllipse(centerX, centerY + planetRadius * 1.12, planetRadius * 1.28, planetRadius * 0.2);
  }

  updatePlanetTexture(planet, layout) {
    if (!this.planetImage || !this.planetImageMask || planet.visual !== "home") {
      if (this.planetImage) this.planetImage.setVisible(false);
      return;
    }

    const { centerX, centerY, planetRadius } = layout;
    const displaySize = planetRadius * 2.42;
    this.planetImage
      .setVisible(true)
      .setPosition(centerX, centerY)
      .setDisplaySize(displaySize, displaySize)
      .setAlpha(0.92);

    this.planetImageMask.clear();
    this.planetImageMask.fillStyle(0xffffff, 1);
    this.planetImageMask.fillCircle(centerX, centerY, planetRadius * 1.03);
  }

  drawPlanetFrame(graphics, planet, layout) {
    const { centerX, centerY, planetRadius } = layout;
    const palette = planetPalette(planet.visual);

    graphics.lineStyle(2, 0xffffff, 0.18);
    graphics.strokeCircle(centerX, centerY, planetRadius);
    graphics.lineStyle(3, palette.accent, planet.visual === "home" ? 0.5 : 0.2);
    graphics.strokeCircle(centerX, centerY, planetRadius * 1.025);
    graphics.fillStyle(0x000000, 0.3);
    graphics.fillEllipse(centerX, centerY + planetRadius * 1.12, planetRadius * 1.3, planetRadius * 0.2);

    if (planet.visual !== "home") return;

    graphics.lineStyle(2, 0xf6ca64, 0.42);
    graphics.strokeEllipse(centerX, centerY, planetRadius * 2.12, planetRadius * 0.42);
    graphics.lineStyle(1, 0xfff2c6, 0.26);
    graphics.strokeEllipse(centerX, centerY, planetRadius * 1.55, planetRadius * 2.02);
    graphics.lineStyle(1, 0x7ef0d1, 0.22);
    graphics.lineBetween(centerX - planetRadius * 0.9, centerY, centerX + planetRadius * 0.9, centerY);
    graphics.lineBetween(centerX, centerY - planetRadius * 0.92, centerX, centerY + planetRadius * 0.92);

    const bannerOffsets = [-0.62, 0.62];
    bannerOffsets.forEach((offset) => {
      const x = centerX + planetRadius * offset;
      const y = centerY - planetRadius * 0.1;
      graphics.fillStyle(0xb32635, 0.92);
      graphics.fillTriangle(x, y, x + planetRadius * 0.045, y + planetRadius * 0.26, x - planetRadius * 0.045, y + planetRadius * 0.26);
      graphics.lineStyle(1, 0xf6ca64, 0.62);
      graphics.strokeTriangle(x, y, x + planetRadius * 0.045, y + planetRadius * 0.26, x - planetRadius * 0.045, y + planetRadius * 0.26);
    });

    graphics.fillStyle(0xf6ca64, 0.92);
    graphics.fillCircle(centerX, centerY - planetRadius * 0.98, planetRadius * 0.025);
    graphics.fillCircle(centerX, centerY + planetRadius * 0.98, planetRadius * 0.025);
    graphics.fillStyle(0x7ef0d1, 0.7);
    graphics.fillCircle(centerX - planetRadius * 0.98, centerY, planetRadius * 0.022);
    graphics.fillCircle(centerX + planetRadius * 0.98, centerY, planetRadius * 0.022);
  }

  buildingNodesForPlanet(planet) {
    const jobs = (this.snapshot.buildJobs || []).filter((job) => job.planetId === planet.id);
    return [
      ...planet.buildings.map((buildingId, slotIndex) => ({ type: "building", buildingId, slotIndex })),
      ...jobs.map((job, jobIndex) => ({
        type: "job",
        buildingId: job.buildingId,
        remaining: job.remaining,
        total: job.total,
        slotIndex: planet.buildings.length + jobIndex,
      })),
    ];
  }

  drawSurfaceBuildings(graphics, planet, layout, nodes) {
    const { centerX, centerY, planetRadius, compactLandscape } = layout;
    const surfaceNodes = nodes.filter((node) => buildingSurfaceAsset(node.buildingId));
    this.ensureBuildingSprites(surfaceNodes.length);

    surfaceNodes.forEach((node, index) => {
      const asset = buildingSurfaceAsset(node.buildingId);
      const angle = -Math.PI / 2 + (Math.PI * 2 * node.slotIndex) / Math.max(planet.slots, nodes.length, 1);
      const baseX = centerX + Math.cos(angle) * planetRadius * 0.47;
      const baseY = centerY + Math.sin(angle) * planetRadius * 0.43;
      const targetWidth = PhaserRef.Math.Clamp(
        planetRadius * asset.widthFactor * (compactLandscape ? 0.82 : 1),
        compactLandscape ? 46 : 62,
        compactLandscape ? 92 : 148,
      );
      const texture = this.textures.get(asset.texture);
      const source = texture?.getSourceImage?.();
      const sourceWidth = source?.width || 640;
      const sourceHeight = source?.height || sourceWidth;
      const scale = targetWidth / sourceWidth;
      const displayHeight = sourceHeight * scale;
      const isJob = node.type === "job";
      const progress = isJob ? PhaserRef.Math.Clamp(1 - node.remaining / node.total, 0, 1) : 1;
      const sprite = this.buildingSprites[index];

      graphics.fillStyle(0x02070b, isJob ? 0.58 : 0.44);
      graphics.fillEllipse(baseX, baseY + targetWidth * 0.04, targetWidth * 0.72, targetWidth * 0.18);
      graphics.lineStyle(1, isJob ? 0xf6ca64 : 0x7ef0d1, isJob ? 0.62 : 0.34);
      graphics.strokeEllipse(baseX, baseY + targetWidth * 0.04, targetWidth * 0.76, targetWidth * 0.2);

      sprite
        .setTexture(asset.texture)
        .setVisible(true)
        .setPosition(baseX, baseY)
        .setOrigin(0.5, asset.originY)
        .setScale(scale)
        .setAlpha(isJob ? 0.58 + progress * 0.28 : 0.98)
        .setDepth(1.34 + index * 0.01);

      if (isJob) {
        const scaffoldTop = baseY - displayHeight * 0.64;
        const scaffoldBottom = baseY - displayHeight * 0.1;
        const scaffoldHalf = targetWidth * 0.34;
        graphics.lineStyle(1.4, 0xf6ca64, 0.7);
        graphics.lineBetween(baseX - scaffoldHalf, scaffoldBottom, baseX - scaffoldHalf * 0.55, scaffoldTop);
        graphics.lineBetween(baseX + scaffoldHalf, scaffoldBottom, baseX + scaffoldHalf * 0.55, scaffoldTop);
        graphics.lineBetween(baseX - scaffoldHalf * 0.55, scaffoldTop, baseX + scaffoldHalf * 0.55, scaffoldTop);
        graphics.fillStyle(0x0a1018, 0.84);
        graphics.fillRoundedRect(baseX - targetWidth * 0.42, baseY + targetWidth * 0.18, targetWidth * 0.84, 5, 2);
        graphics.fillStyle(0xf6ca64, 0.92);
        graphics.fillRoundedRect(baseX - targetWidth * 0.42, baseY + targetWidth * 0.18, targetWidth * 0.84 * progress, 5, 2);
        this.addSceneText(baseX, baseY + targetWidth * 0.34, `${node.remaining}s`, compactLandscape ? 9 : 10, "#f6ca64");
      }
    });
  }

  drawBuildingNodes(graphics, planet, layout, nodes) {
    const { centerX, centerY, planetRadius, nodeRadius, compactLandscape } = layout;
    const orbitalNodes = nodes.filter((node) => !buildingSurfaceAsset(node.buildingId));
    const nodeWidth = compactLandscape ? 48 : 68;
    const nodeHeight = compactLandscape ? 42 : 54;

    orbitalNodes.forEach((node) => {
      const startAngle = compactLandscape ? -Math.PI / 2 - 0.72 : -Math.PI / 2;
      const angle = startAngle + (Math.PI * 2 * node.slotIndex) / Math.max(planet.slots, nodes.length, 1);
      const x = centerX + Math.cos(angle) * nodeRadius;
      const y = centerY + Math.sin(angle) * nodeRadius;
      const isJob = node.type === "job";
      const progress = isJob ? PhaserRef.Math.Clamp(1 - node.remaining / node.total, 0, 1) : 1;

      graphics.lineStyle(1, isJob ? 0xf6ca64 : 0xf6ca64, isJob ? 0.44 : 0.2);
      graphics.lineBetween(
        centerX + Math.cos(angle) * planetRadius * 1.08,
        centerY + Math.sin(angle) * planetRadius * 1.08,
        x,
        y,
      );

      drawBuildingSilhouette(graphics, x, y, node.buildingId, compactLandscape ? 0.78 : 1, isJob, progress);

      const label = compactLandscape ? buildingInitial(node.buildingId) : buildingShortName(node.buildingId, isJob ? node.remaining : null);
      this.addSceneText(x, y + nodeHeight * 0.58, label, compactLandscape ? 10 : 11, isJob ? "#f6ca64" : "#fff4e8");
    });

    const emptyCount = Math.max(0, planet.slots - nodes.length);
    if (!compactLandscape && emptyCount > 0) {
      this.addSceneText(centerX, centerY + planetRadius * 1.18, `${emptyCount} slot${emptyCount > 1 ? "s" : ""} libre${emptyCount > 1 ? "s" : ""}`, 12, "#9dadb9");
    }
  }

  drawDiscoveredPlanets(graphics, current, layout) {
    const { centerX, centerY, planetRadius } = layout;
    const others = (this.snapshot.planets || []).filter((planet) => planet.id !== current.id).slice(0, 8);
    if (!others.length) return;

    const radius = planetRadius * 2.14;
    others.forEach((planet, index) => {
      const angle = -Math.PI / 2 + (Math.PI * 2 * index) / Math.max(others.length, 1);
      const x = centerX + Math.cos(angle) * radius;
      const y = centerY + Math.sin(angle) * radius;
      graphics.fillStyle(planetPalette(planet.visual).base, 0.86);
      graphics.fillCircle(x, y, 8);
      graphics.lineStyle(1, 0xd8e5ec, 0.16);
      graphics.strokeCircle(x, y, 12);
    });
  }

  drawShips(time) {
    if (!this.shipLayer || !this.snapshot || !this.lastLayout) return;

    const graphics = this.shipLayer;
    const { centerX, centerY, orbitRadius } = this.lastLayout;
    const reducedMotion = Boolean(this.currentSettings.reducedMotion);
    const count = Math.min(this.snapshot.units?.workers || 0, 12);
    const useWorkerSprite = this.textures.exists("imperialWorkerShip");
    this.ensureWorkerSprites(useWorkerSprite ? count : 0);
    graphics.clear();

    for (let index = 0; index < count; index += 1) {
      const drift = reducedMotion ? 0 : time * 0.00045 * (1 + (index % 4) * 0.08);
      const angle = -Math.PI / 2 + (Math.PI * 2 * index) / Math.max(count, 1) + drift;
      const x = centerX + Math.cos(angle) * orbitRadius;
      const y = centerY + Math.sin(angle) * orbitRadius;
      const shipAngle = angle + Math.PI / 2;
      const shipSize = PhaserRef.Math.Clamp(orbitRadius * 0.2, 46, 82);
      const exhaust = pointFromAngle(x, y, shipAngle + Math.PI, shipSize * 0.28);
      const core = pointFromAngle(x, y, shipAngle + Math.PI, shipSize * 0.18);

      graphics.lineStyle(Math.max(2, shipSize * 0.045), 0x4cecff, 0.28);
      graphics.lineBetween(core.x, core.y, exhaust.x, exhaust.y);
      graphics.lineStyle(1, 0xf6ca64, 0.22);
      graphics.strokeCircle(x, y, shipSize * 0.18);

      if (useWorkerSprite) {
        const sprite = this.workerSprites[index];
        sprite
          .setVisible(true)
          .setPosition(x, y)
          .setDisplaySize(shipSize, shipSize)
          .setRotation(shipAngle + Math.PI / 2)
          .setAlpha(index % 2 ? 0.9 : 1);
      } else {
        drawShip(graphics, x, y, shipAngle, index);
      }
    }
  }

  ensureWorkerSprites(count) {
    while (this.workerSprites.length < count) {
      this.workerSprites.push(
        this.add.image(0, 0, "imperialWorkerShip").setDepth(3.2).setOrigin(0.5).setVisible(false),
      );
    }

    this.workerSprites.forEach((sprite, index) => {
      sprite.setVisible(index < count);
    });
  }

  ensureBuildingSprites(count) {
    while (this.buildingSprites.length < count) {
      this.buildingSprites.push(
        this.add.image(0, 0, "building-mine-surface").setDepth(1.34).setOrigin(0.5).setVisible(false),
      );
    }

    this.buildingSprites.forEach((sprite, index) => {
      sprite.setVisible(index < count);
    });
  }

  addSceneText(x, y, text, size, color) {
    const node = this.add
      .text(x, y, text, {
        fontFamily: "Inter, Segoe UI, Arial, sans-serif",
        fontSize: `${size}px`,
        fontStyle: "700",
        color,
        align: "center",
      })
      .setOrigin(0.5)
      .setDepth(2);
    this.textObjects.push(node);
  }

  clearTexts() {
    this.textObjects.forEach((text) => text.destroy());
    this.textObjects = [];
  }
  };
}

const els = {
  gasValue: document.querySelector("#gasValue"),
  gasRate: document.querySelector("#gasRate"),
  mineralValue: document.querySelector("#mineralValue"),
  mineralRate: document.querySelector("#mineralRate"),
  creditValue: document.querySelector("#creditValue"),
  creditRate: document.querySelector("#creditRate"),
  planetName: document.querySelector("#planetName"),
  planetType: document.querySelector("#planetType"),
  planetVisual: document.querySelector("#planetVisual"),
  slotReadout: document.querySelector("#slotReadout"),
  traitReadout: document.querySelector("#traitReadout"),
  populationReadout: document.querySelector("#populationReadout"),
  happinessReadout: document.querySelector("#happinessReadout"),
  workerReadout: document.querySelector("#workerReadout"),
  navigatorReadout: document.querySelector("#navigatorReadout"),
  buildingSlots: document.querySelector("#buildingSlots"),
  commandSheet: document.querySelector("#commandSheet"),
  buildOptions: document.querySelector("#buildOptions"),
  fleetActions: document.querySelector("#fleetActions"),
  workerTimer: document.querySelector("#workerTimer"),
  workerProgress: document.querySelector("#workerProgress"),
  mapGrid: document.querySelector("#mapGrid"),
  explorationList: document.querySelector("#explorationList"),
  planetRail: document.querySelector("#planetRail"),
  idleWorkerOrbit: document.querySelector("#idleWorkerOrbit"),
  prevPlanet: document.querySelector("#prevPlanet"),
  nextPlanet: document.querySelector("#nextPlanet"),
  resetGame: document.querySelector("#resetGame"),
  landscapeButton: document.querySelector("#landscapeButton"),
  toast: document.querySelector("#toast"),
  tabs: [...document.querySelectorAll(".tab")],
  panels: [...document.querySelectorAll(".tab-panel")],
  menuOverlay: document.querySelector("#menuOverlay"),
  menuScreens: [...document.querySelectorAll(".menu-screen")],
  newGameButton: document.querySelector("#newGameButton"),
  loadGameButton: document.querySelector("#loadGameButton"),
  settingsButton: document.querySelector("#settingsButton"),
  saveSummary: document.querySelector("#saveSummary"),
  campaignList: document.querySelector("#campaignList"),
  missionCampaignIntro: document.querySelector("#missionCampaignIntro"),
  missionList: document.querySelector("#missionList"),
  motionToggle: document.querySelector("#motionToggle"),
  landscapeToggle: document.querySelector("#landscapeToggle"),
  clearSaveButton: document.querySelector("#clearSaveButton"),
  menuBackButtons: [...document.querySelectorAll("[data-menu-back]")],
};

let state = loadGame();
let profile = loadProfile();
let settings = loadSettings();
let activeCampaignId = state.campaignId || CAMPAIGNS[0].id;
let gameActive = false;
let toastTimer = 0;
let orientationAttempted = false;

function newGame(campaignId = CAMPAIGNS[0].id, missionId = firstMissionId(campaignId)) {
  const snapshot = {
    campaignId,
    activeMissionId: missionId,
    savedAt: null,
    resources: {
      gas: 90,
      minerals: 120,
      credits: 35,
    },
    units: {
      workers: 3,
      busyWorkers: 0,
      navigators: 0,
      busyNavigators: 0,
      military: 0,
    },
    happiness: 62,
    workerProgress: 0,
    currentPlanetId: "p0",
    selectedTab: "build",
    selectedBuildId: "mine",
    selectedBuildCategory: "economy",
    buildMenuOpen: false,
    selectedFleetAction: "trainNavigator",
    nextPlanetIndex: 0,
    buildJobs: [],
    trainingJobs: [],
    expeditions: [],
    planets: [
      {
        id: "p0",
        name: "Asterion",
        type: "Monde capital",
        visual: "home",
        traits: ["home", "mineral"],
        traitLabel: "Capitale fertile",
        slots: 4,
        q: 0,
        r: 0,
        buildings: ["base"],
        gasBonus: 0.03,
        mineralBonus: 0.04,
      },
    ],
  };
  const mission = getMission(campaignId, missionId);
  if (mission?.setup) mission.setup(snapshot);
  return snapshot;
}

function loadGame() {
  const saved = readSavedGame();
  return saved || newGame();
}

function readSavedGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return normalizeGame(parsed);
  } catch {
    return null;
  }
}

function normalizeGame(parsed = {}) {
  const base = newGame(parsed.campaignId || CAMPAIGNS[0].id, parsed.activeMissionId || firstMissionId(parsed.campaignId));
  return {
    ...base,
    ...parsed,
    resources: { ...base.resources, ...(parsed.resources || {}) },
    units: { ...base.units, ...(parsed.units || {}) },
    planets: Array.isArray(parsed.planets) && parsed.planets.length ? parsed.planets : base.planets,
    buildJobs: Array.isArray(parsed.buildJobs) ? parsed.buildJobs : base.buildJobs,
    trainingJobs: Array.isArray(parsed.trainingJobs) ? parsed.trainingJobs : base.trainingJobs,
    expeditions: Array.isArray(parsed.expeditions) ? parsed.expeditions : base.expeditions,
  };
}

function saveGame() {
  state.savedAt = new Date().toISOString();
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

function defaultProfile() {
  return {
    campaigns: Object.fromEntries(
      CAMPAIGNS.map((campaign) => [
        campaign.id,
        {
          unlockedMissions: [firstMissionId(campaign.id)],
          completedMissions: [],
        },
      ]),
    ),
  };
}

function loadProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return defaultProfile();
    const parsed = JSON.parse(raw);
    return {
      ...defaultProfile(),
      ...parsed,
      campaigns: {
        ...defaultProfile().campaigns,
        ...(parsed.campaigns || {}),
      },
    };
  } catch {
    return defaultProfile();
  }
}

function saveProfile() {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      reducedMotion: false,
      autoLandscape: true,
      ...parsed,
    };
  } catch {
    return {
      reducedMotion: false,
      autoLandscape: true,
    };
  }
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function applySettings() {
  document.body.classList.toggle("reduce-motion", settings.reducedMotion);
  els.motionToggle.checked = settings.reducedMotion;
  els.landscapeToggle.checked = settings.autoLandscape;
}

function getCampaign(campaignId) {
  return CAMPAIGNS.find((campaign) => campaign.id === campaignId) || CAMPAIGNS[0];
}

function firstMissionId(campaignId) {
  return getCampaign(campaignId).missions[0].id;
}

function getMission(campaignId, missionId) {
  const campaign = getCampaign(campaignId);
  return campaign.missions.find((mission) => mission.id === missionId) || campaign.missions[0];
}

function ensureCampaignProgress(campaignId) {
  profile.campaigns = profile.campaigns || {};
  if (!profile.campaigns[campaignId]) {
    profile.campaigns[campaignId] = {
      unlockedMissions: [firstMissionId(campaignId)],
      completedMissions: [],
    };
  }
  const progress = profile.campaigns[campaignId];
  progress.unlockedMissions = Array.isArray(progress.unlockedMissions) ? progress.unlockedMissions : [firstMissionId(campaignId)];
  progress.completedMissions = Array.isArray(progress.completedMissions) ? progress.completedMissions : [];
  if (!progress.unlockedMissions.includes(firstMissionId(campaignId))) {
    progress.unlockedMissions.unshift(firstMissionId(campaignId));
  }
  return progress;
}

function updateProfileFromState(snapshot = state) {
  const campaignId = snapshot.campaignId || CAMPAIGNS[0].id;
  const campaign = getCampaign(campaignId);
  const progress = ensureCampaignProgress(campaignId);
  let changed = false;

  campaign.missions.forEach((mission, index) => {
    const completed = mission.isComplete?.(snapshot) || progress.completedMissions.includes(mission.id);
    if (completed && !progress.completedMissions.includes(mission.id)) {
      progress.completedMissions.push(mission.id);
      changed = true;
    }
    if (completed && campaign.missions[index + 1] && !progress.unlockedMissions.includes(campaign.missions[index + 1].id)) {
      progress.unlockedMissions.push(campaign.missions[index + 1].id);
      changed = true;
    }
  });

  if (changed) saveProfile();
}

function missionStatus(campaignId, missionId) {
  const progress = ensureCampaignProgress(campaignId);
  const completed = progress.completedMissions.includes(missionId);
  return {
    completed,
    unlocked: completed || progress.unlockedMissions.includes(missionId),
  };
}

function syncProfileFromSave() {
  const saved = readSavedGame();
  if (saved) updateProfileFromState(saved);
}

function savedGameExists() {
  return Boolean(localStorage.getItem(SAVE_KEY));
}

function hasBuildingInState(snapshot, buildingId) {
  return (snapshot.planets || []).some((planet) => (planet.buildings || []).includes(buildingId));
}

function ensureHomeBuilding(snapshot, buildingId) {
  const home = (snapshot.planets || [])[0];
  if (!home) return;
  home.buildings = home.buildings || [];
  if (!home.buildings.includes(buildingId) && home.buildings.length < home.slots) {
    home.buildings.push(buildingId);
  }
}

function currentPlanet() {
  return state.planets.find((planet) => planet.id === state.currentPlanetId) || state.planets[0];
}

function scenePlanet(snapshot) {
  return (snapshot.planets || []).find((planet) => planet.id === snapshot.currentPlanetId) || (snapshot.planets || [])[0];
}

function planetPalette(visual) {
  return {
    home: { base: 0x2db6c2, detail: 0xfff2c6, accent: 0xf6ca64, shadow: 0x0b2630 },
    gas: { base: 0xd77956, detail: 0xf6ca64, accent: 0x73465f, shadow: 0x3a2331 },
    mineral: { base: 0xb8a284, detail: 0x5b6470, accent: 0xf6d995, shadow: 0x2f3136 },
    ice: { base: 0x8ec6db, detail: 0xf4fbff, accent: 0x5087ad, shadow: 0x243a63 },
    urban: { base: 0x39556f, detail: 0xf7c565, accent: 0x39c5d6, shadow: 0x172434 },
  }[visual] || { base: 0x41b7cc, detail: 0x6ef3b5, accent: 0x8bb5ff, shadow: 0x102833 };
}

function buildingInitial(buildingId) {
  return {
    base: "B",
    mine: "M",
    gasHarvester: "G",
    colony: "C",
    navigator: "N",
    civic: "F",
    market: "$",
    militaryYard: "D",
  }[buildingId] || "?";
}

function buildingShortName(buildingId, remaining = null) {
  const labels = {
    base: "Base",
    mine: "Mine",
    gasHarvester: "Gaz",
    colony: "Colonie",
    navigator: "Nav",
    civic: "Forum",
    market: "Marche",
    militaryYard: "Defense",
  };
  return remaining === null ? labels[buildingId] || "Slot" : `${remaining}s`;
}

function buildingSurfaceAsset(buildingId) {
  return BUILDING_SURFACE_ASSETS[buildingId] || null;
}

function buildingVisualSpec(buildingId) {
  return {
    base: { primary: 0xf6ca64, secondary: 0xfff2c6, accent: 0xb32635 },
    mine: { primary: 0xd8a95f, secondary: 0x6d7b84, accent: 0xf6ca64 },
    gasHarvester: { primary: 0x7ef0d1, secondary: 0x39c5d6, accent: 0xf6ca64 },
    colony: { primary: 0xfff2c6, secondary: 0x7ef0d1, accent: 0xb32635 },
    navigator: { primary: 0x8bb5ff, secondary: 0x7ef0d1, accent: 0xf6ca64 },
    civic: { primary: 0xf6ca64, secondary: 0xfff2c6, accent: 0xb32635 },
    market: { primary: 0xf6ca64, secondary: 0xffa861, accent: 0x7ef0d1 },
    militaryYard: { primary: 0xb32635, secondary: 0xf6ca64, accent: 0xfff2c6 },
  }[buildingId] || { primary: 0xf6ca64, secondary: 0xfff2c6, accent: 0x7ef0d1 };
}

function drawBuildingSilhouette(graphics, x, y, buildingId, scale = 1, isJob = false, progress = 1) {
  const spec = buildingVisualSpec(buildingId);
  const width = 66 * scale;
  const height = 46 * scale;
  const left = x - width / 2;
  const top = y - height / 2;
  const baseY = y + height * 0.22;
  const radius = 7 * scale;

  graphics.fillStyle(0x061018, 0.78);
  graphics.fillRoundedRect(left, top, width, height, radius);
  graphics.lineStyle(1, isJob ? 0xf6ca64 : spec.secondary, isJob ? 0.78 : 0.42);
  graphics.strokeRoundedRect(left, top, width, height, radius);

  graphics.fillStyle(spec.primary, 0.18);
  graphics.fillRoundedRect(left + width * 0.08, top + height * 0.1, width * 0.84, height * 0.8, radius * 0.7);
  graphics.fillStyle(spec.secondary, 0.9);
  graphics.fillRoundedRect(x - width * 0.36, baseY, width * 0.72, height * 0.18, 3 * scale);
  graphics.fillStyle(spec.primary, 0.98);

  if (buildingId === "mine") {
    graphics.fillTriangle(x - width * 0.26, baseY, x - width * 0.08, top + height * 0.18, x + width * 0.1, baseY);
    graphics.fillStyle(spec.accent, 0.96);
    graphics.fillTriangle(x + width * 0.05, baseY, x + width * 0.24, top + height * 0.3, x + width * 0.3, baseY);
  } else if (buildingId === "gasHarvester") {
    graphics.fillEllipse(x - width * 0.14, y - height * 0.08, width * 0.28, height * 0.34);
    graphics.fillEllipse(x + width * 0.16, y - height * 0.04, width * 0.22, height * 0.42);
    graphics.fillStyle(spec.accent, 0.9);
    graphics.fillCircle(x + width * 0.28, top + height * 0.3, width * 0.06);
  } else if (buildingId === "colony") {
    graphics.fillCircle(x, y - height * 0.02, width * 0.17);
    graphics.fillCircle(x - width * 0.22, y + height * 0.02, width * 0.12);
    graphics.fillCircle(x + width * 0.22, y + height * 0.02, width * 0.12);
  } else if (buildingId === "navigator") {
    graphics.fillTriangle(x, top + height * 0.08, x - width * 0.15, baseY, x + width * 0.15, baseY);
    graphics.lineStyle(2 * scale, spec.accent, 0.8);
    graphics.lineBetween(x, top + height * 0.06, x, top - height * 0.12);
    graphics.strokeCircle(x, top + height * 0.02, width * 0.18);
  } else if (buildingId === "civic") {
    graphics.fillCircle(x, y - height * 0.1, width * 0.17);
    graphics.fillRoundedRect(x - width * 0.28, y - height * 0.05, width * 0.56, height * 0.28, 3 * scale);
    graphics.fillStyle(spec.accent, 0.9);
    graphics.fillRect(x - width * 0.18, y - height * 0.02, width * 0.06, height * 0.25);
    graphics.fillRect(x + width * 0.12, y - height * 0.02, width * 0.06, height * 0.25);
  } else if (buildingId === "market") {
    graphics.fillRoundedRect(x - width * 0.24, y - height * 0.08, width * 0.48, height * 0.32, 5 * scale);
    graphics.fillStyle(spec.accent, 0.88);
    graphics.fillCircle(x - width * 0.1, y - height * 0.12, width * 0.065);
    graphics.fillCircle(x + width * 0.1, y - height * 0.12, width * 0.065);
  } else if (buildingId === "militaryYard") {
    graphics.fillTriangle(x, top + height * 0.15, x - width * 0.25, y + height * 0.1, x, baseY + height * 0.12);
    graphics.fillTriangle(x, top + height * 0.15, x + width * 0.25, y + height * 0.1, x, baseY + height * 0.12);
    graphics.fillStyle(spec.secondary, 0.9);
    graphics.fillRect(x - width * 0.04, top + height * 0.22, width * 0.08, height * 0.48);
  } else {
    graphics.fillCircle(x, y - height * 0.1, width * 0.18);
    graphics.fillRoundedRect(x - width * 0.2, y - height * 0.02, width * 0.4, height * 0.34, 4 * scale);
    graphics.fillStyle(spec.accent, 0.88);
    graphics.fillTriangle(x - width * 0.36, top + height * 0.34, x - width * 0.22, top + height * 0.48, x - width * 0.36, top + height * 0.62);
    graphics.fillTriangle(x + width * 0.36, top + height * 0.34, x + width * 0.22, top + height * 0.48, x + width * 0.36, top + height * 0.62);
  }

  graphics.lineStyle(1, 0xfff2c6, 0.22);
  graphics.lineBetween(left + width * 0.14, top + height * 0.78, left + width * 0.86, top + height * 0.78);

  if (isJob) {
    graphics.fillStyle(0xf6ca64, 0.9);
    graphics.fillRoundedRect(left + width * 0.13, top + height * 0.86, width * 0.74 * progress, height * 0.045, 2 * scale);
  }
}

function drawShip(graphics, x, y, angle, index) {
  const size = 11 + (index % 3);
  const nose = pointFromAngle(x, y, angle, size * 1.35);
  const tail = pointFromAngle(x, y, angle + Math.PI, size * 1.05);
  const left = pointFromAngle(x, y, angle + 2.45, size * 0.78);
  const right = pointFromAngle(x, y, angle - 2.45, size * 0.78);
  const leftFlag = pointFromAngle(x, y, angle + 2.85, size * 1.02);
  const rightFlag = pointFromAngle(x, y, angle - 2.85, size * 1.02);
  const flame = pointFromAngle(x, y, angle + Math.PI, size * 1.55);

  graphics.fillStyle(0xfff2c6, 0.95);
  graphics.fillTriangle(nose.x, nose.y, left.x, left.y, right.x, right.y);
  graphics.lineStyle(2, 0xf6ca64, 0.7);
  graphics.strokeTriangle(nose.x, nose.y, left.x, left.y, right.x, right.y);
  graphics.fillStyle(0xb32635, 0.86);
  graphics.fillTriangle(left.x, left.y, tail.x, tail.y, leftFlag.x, leftFlag.y);
  graphics.fillTriangle(right.x, right.y, tail.x, tail.y, rightFlag.x, rightFlag.y);
  graphics.fillStyle(0x7ef0d1, 0.95);
  graphics.fillCircle(x, y, size * 0.26);
  graphics.lineStyle(2, 0x4cecff, 0.46);
  graphics.lineBetween(tail.x, tail.y, flame.x, flame.y);
}

function pointFromAngle(x, y, angle, distance) {
  return {
    x: x + Math.cos(angle) * distance,
    y: y + Math.sin(angle) * distance,
  };
}

function totalPopulationMax() {
  return 6 + countBuilding("colony") * 4;
}

function usedPopulation() {
  return state.units.workers + state.units.busyWorkers + state.units.navigators + state.units.busyNavigators + state.units.military;
}

function idleWorkers() {
  return state.units.workers;
}

function idleNavigators() {
  return state.units.navigators;
}

function countBuilding(buildingId) {
  return state.planets.reduce((total, planet) => {
    return total + planet.buildings.filter((id) => id === buildingId).length;
  }, 0);
}

function planetAt(q, r) {
  return state.planets.find((planet) => planet.q === q && planet.r === r);
}

function expeditionAt(q, r) {
  return state.expeditions.find((expedition) => expedition.q === q && expedition.r === r);
}

function hasBuilding(buildingId) {
  return state.planets.some((planet) => planet.buildings.includes(buildingId));
}

function canAfford(cost = {}) {
  return Object.entries(cost).every(([key, value]) => state.resources[key] >= value);
}

function spend(cost = {}) {
  Object.entries(cost).forEach(([key, value]) => {
    state.resources[key] -= value;
  });
}

function formatCost(cost = {}) {
  const parts = [];
  if (cost.gas) parts.push(`${cost.gas} gaz`);
  if (cost.minerals) parts.push(`${cost.minerals} minerai`);
  if (cost.credits) parts.push(`${cost.credits} argent`);
  return parts.join(" / ") || "Gratuit";
}

function iconMarkup(name) {
  return `<i data-lucide="${name}" aria-hidden="true"></i>`;
}

function refreshIcons() {
  if (window.lucide?.createIcons) {
    window.lucide.createIcons();
  }
}

function buildingIcon(buildingId) {
  return {
    base: "orbit",
    mine: "pickaxe",
    gasHarvester: "flame",
    colony: "warehouse",
    navigator: "send",
    civic: "heart",
    market: "coins",
    militaryYard: "shield",
  }[buildingId] || "blocks";
}

function commandAssetClass(asset) {
  return `asset-${asset || "factory"}`;
}

function commandIconPlate(asset, icon) {
  return `
    <span class="command-asset ${commandAssetClass(asset)}" aria-hidden="true">
      <span class="command-sigil">${iconMarkup(icon)}</span>
    </span>
  `;
}

function commandSlot(action, selectAttr) {
  const locked = action.canRun ? "" : "locked";
  const selected = action.selected ? "selected" : "";
  return `
    <button class="command-slot ${selected} ${locked}" type="button" ${selectAttr}="${action.id}" aria-label="${action.name}" aria-pressed="${String(action.selected)}" title="${action.name}">
      ${commandIconPlate(action.asset, action.icon)}
      <span class="command-slot-state" aria-hidden="true">${action.canRun ? "" : iconMarkup("lock")}</span>
    </button>
  `;
}

function commandDetail(action, confirmAttr) {
  const locked = action.canRun ? "" : "locked";
  const secondary = action.secondary ? "secondary" : "";
  const note = action.note ? `<small>${action.note}</small>` : "";
  return `
    <article class="command-detail ${locked} ${secondary}">
      <div class="command-detail-icon">${commandIconPlate(action.asset, action.icon)}</div>
      <div class="command-detail-copy">
        <strong>${action.name}</strong>
        <span>${action.reason}</span>
        ${costPills(action.cost, action.seconds)}
        ${note}
      </div>
      <button class="${action.secondary ? "secondary" : ""}" type="button" ${confirmAttr}="${action.id}" aria-label="${action.buttonLabel}" ${action.canRun ? "" : "disabled"}>
        ${iconMarkup(action.buttonIcon)}
        <span>${action.buttonLabel}</span>
      </button>
    </article>
  `;
}

function costPills(cost = {}, seconds = 0) {
  const pills = [];
  if (cost.gas) pills.push(`<span class="cost-pill">${iconMarkup("flame")}${cost.gas}</span>`);
  if (cost.minerals) pills.push(`<span class="cost-pill">${iconMarkup("gem")}${cost.minerals}</span>`);
  if (cost.credits) pills.push(`<span class="cost-pill">${iconMarkup("coins")}${cost.credits}</span>`);
  if (seconds) pills.push(`<span class="cost-pill">${iconMarkup("timer")}${seconds}s</span>`);
  return `<div class="cost-row">${pills.join("") || `<span class="cost-pill">Gratuit</span>`}</div>`;
}

function contextStat(icon, value, label) {
  return `
    <span class="context-stat" title="${label}">
      ${iconMarkup(icon)}
      <strong>${value}</strong>
    </span>
  `;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function productionRates() {
  let gas = 0.05 + (state.units.workers + state.units.busyWorkers) * 0.035;
  let minerals = 0.035 + state.planets.length * 0.01;
  let credits = 0.012;

  state.planets.forEach((planet) => {
    gas += planet.gasBonus || 0;
    minerals += planet.mineralBonus || 0;
    planet.buildings.forEach((buildingId) => {
      if (buildingId === "mine") minerals += planet.traits.includes("mineral") ? 0.27 : 0.18;
      if (buildingId === "gasHarvester") gas += planet.traits.includes("gas") ? 0.42 : 0.18;
      if (buildingId === "market") credits += planet.traits.includes("urban") ? 0.25 : 0.16;
    });
  });

  const population = usedPopulation();
  const gasNeed = 0.018 * population;
  const mineralNeed = 0.011 * population;
  return {
    gas: gas - gasNeed,
    minerals: minerals - mineralNeed,
    credits,
    gasNeed,
    mineralNeed,
  };
}

function targetHappiness(rates) {
  let score = 54;
  if (rates.gas >= 0) score += 12;
  else score -= 22;
  if (rates.minerals >= 0) score += 10;
  else score -= 16;
  score += countBuilding("civic") * 14;
  score += countBuilding("colony") * 4;
  score += countBuilding("market") * 3;
  score -= Math.max(0, usedPopulation() - totalPopulationMax()) * 12;
  return clamp(score, 4, 100);
}

function workerDelaySeconds() {
  const happyFactor = 1 - state.happiness / 100;
  return 34 + happyFactor * 78;
}

function tick() {
  if (!gameActive) return;
  const rates = productionRates();
  state.resources.gas = Math.max(0, state.resources.gas + rates.gas);
  state.resources.minerals = Math.max(0, state.resources.minerals + rates.minerals);
  state.resources.credits = Math.max(0, state.resources.credits + rates.credits);

  const target = targetHappiness(rates);
  state.happiness += (target - state.happiness) * 0.05;

  advanceWorkerArrival();
  advanceJobs();
  advanceExpeditions();
  updateProfileFromState();
  saveGame();
  render();
}

function advanceWorkerArrival() {
  if (usedPopulation() >= totalPopulationMax()) return;
  const delay = workerDelaySeconds();
  state.workerProgress += 1 / delay;
  if (state.workerProgress >= 1) {
    state.workerProgress = 0;
    state.units.workers += 1;
    showToast("Un nouveau vaisseau ouvrier rejoint l'empire.");
  }
}

function advanceJobs() {
  state.buildJobs.forEach((job) => {
    job.remaining -= 1;
  });

  const finishedBuilds = state.buildJobs.filter((job) => job.remaining <= 0);
  state.buildJobs = state.buildJobs.filter((job) => job.remaining > 0);
  finishedBuilds.forEach((job) => {
    const planet = state.planets.find((item) => item.id === job.planetId);
    if (planet && planet.buildings.length < planet.slots) {
      planet.buildings.push(job.buildingId);
      showToast(`${BUILDINGS[job.buildingId].name} termine sur ${planet.name}.`);
    }
    state.units.busyWorkers = Math.max(0, state.units.busyWorkers - 1);
    state.units.workers += 1;
  });

  state.trainingJobs.forEach((job) => {
    job.remaining -= 1;
  });

  const finishedTraining = state.trainingJobs.filter((job) => job.remaining <= 0);
  state.trainingJobs = state.trainingJobs.filter((job) => job.remaining > 0);
  finishedTraining.forEach(() => {
    state.units.busyWorkers = Math.max(0, state.units.busyWorkers - 1);
    state.units.navigators += 1;
    showToast("Un ouvrier est devenu navigateur.");
  });
}

function advanceExpeditions() {
  state.expeditions.forEach((expedition) => {
    expedition.remaining -= 1;
  });

  const finished = state.expeditions.filter((expedition) => expedition.remaining <= 0);
  state.expeditions = state.expeditions.filter((expedition) => expedition.remaining > 0);
  finished.forEach((expedition) => {
    discoverPlanet(expedition.q, expedition.r);
    state.units.busyNavigators = Math.max(0, state.units.busyNavigators - 1);
    state.units.navigators += 1;
  });
}

function discoverPlanet(q, r) {
  if (planetAt(q, r)) return;
  const archetype = PLANET_ARCHETYPES[(Math.abs(q * 3 + r * 5 + state.nextPlanetIndex) % PLANET_ARCHETYPES.length)];
  state.nextPlanetIndex += 1;
  const name = PLANET_NAMES[(state.nextPlanetIndex + Math.abs(q * 7 + r * 11)) % PLANET_NAMES.length];
  const planet = {
    id: `p${Date.now()}-${state.nextPlanetIndex}`,
    name,
    q,
    r,
    buildings: [],
    ...archetype,
  };
  state.planets.push(planet);
  state.currentPlanetId = planet.id;
  showToast(`${planet.name} decouverte : ${planet.traitLabel}.`);
}

function startBuild(buildingId) {
  const planet = currentPlanet();
  const building = BUILDINGS[buildingId];
  if (!building || building.fixed) return;
  if (planet.buildings.length + jobsOnPlanet(planet.id) >= planet.slots) {
    showToast("Tous les emplacements de cette planete sont occupes.");
    return;
  }
  if (!building.allowed(planet)) {
    showToast("Ce batiment n'est pas compatible avec cette planete.");
    return;
  }
  if (!canAfford(building.cost)) {
    showToast("Ressources insuffisantes.");
    return;
  }
  if (idleWorkers() <= 0) {
    showToast("Aucun ouvrier disponible pour construire.");
    return;
  }
  spend(building.cost);
  state.units.workers -= 1;
  state.units.busyWorkers += 1;
  state.buildJobs.push({
    planetId: planet.id,
    buildingId,
    remaining: building.workerTime,
    total: building.workerTime,
  });
  showToast(`${building.name} en construction sur ${planet.name}.`);
  saveGame();
  render();
}

function jobsOnPlanet(planetId) {
  return state.buildJobs.filter((job) => job.planetId === planetId).length;
}

function trainNavigator() {
  if (!hasBuilding("navigator")) {
    showToast("Construisez une ecole de navigation.");
    return;
  }
  if (idleWorkers() <= 0) {
    showToast("Aucun ouvrier disponible pour la formation.");
    return;
  }
  state.units.workers -= 1;
  state.units.busyWorkers += 1;
  state.trainingJobs.push({ remaining: 16, total: 16 });
  showToast("Formation d'un navigateur lancee.");
  saveGame();
  render();
}

function recruitMilitary() {
  const cost = { gas: 22, credits: 55 };
  if (!hasBuilding("militaryYard")) {
    showToast("Il faut un chantier militaire.");
    return;
  }
  if (usedPopulation() >= totalPopulationMax()) {
    showToast("Population maximale atteinte.");
    return;
  }
  if (!canAfford(cost)) {
    showToast("Pas assez de gaz ou d'argent.");
    return;
  }
  spend(cost);
  state.units.military += 1;
  showToast("Un escadron militaire est recrute.");
  saveGame();
  render();
}

function startExpedition(direction) {
  const base = currentPlanet();
  const q = base.q + direction.q;
  const r = base.r + direction.r;
  if (planetAt(q, r)) {
    showToast("Ce secteur est deja connu.");
    return;
  }
  if (expeditionAt(q, r)) {
    showToast("Une expedition est deja en route.");
    return;
  }
  if (!hasBuilding("navigator")) {
    showToast("Il faut une ecole de navigation pour explorer.");
    return;
  }
  if (idleNavigators() <= 0) {
    showToast("Aucun navigateur disponible.");
    return;
  }
  state.units.navigators -= 1;
  state.units.busyNavigators += 1;
  state.expeditions.push({
    q,
    r,
    label: direction.label,
    origin: base.name,
    remaining: 26,
    total: 26,
  });
  showToast(`Expedition envoyee vers ${direction.label}.`);
  saveGame();
  render();
}

function changePlanet(offset) {
  const index = state.planets.findIndex((planet) => planet.id === currentPlanet().id);
  const next = (index + offset + state.planets.length) % state.planets.length;
  state.currentPlanetId = state.planets[next].id;
  saveGame();
  render();
}

function selectPlanet(id) {
  state.currentPlanetId = id;
  saveGame();
  render();
}

function setTab(tab) {
  if (tab === "build") {
    state.buildMenuOpen = state.selectedTab !== "build" || !state.buildMenuOpen;
    state.selectedTab = "build";
    render();
    return;
  }
  state.selectedTab = tab;
  state.buildMenuOpen = false;
  render();
}

function resetGame() {
  localStorage.removeItem(SAVE_KEY);
  state = newGame(state.campaignId || activeCampaignId, state.activeMissionId || firstMissionId(activeCampaignId));
  gameActive = true;
  saveGame();
  showToast("Mission relancee.");
  render();
}

function showMenuScreen(screenName) {
  gameActive = false;
  els.menuOverlay.classList.add("active");
  document.body.classList.add("menu-open");
  els.menuScreens.forEach((screen) => {
    screen.classList.toggle("active", screen.dataset.menuScreen === screenName);
  });
  renderMenu();
}

function closeMenu() {
  els.menuOverlay.classList.remove("active");
  document.body.classList.remove("menu-open");
  gameActive = true;
  render();
}

function renderMenu() {
  syncProfileFromSave();
  const saved = readSavedGame();
  els.loadGameButton.disabled = !saved;
  els.saveSummary.textContent = saved ? saveSummaryText(saved) : "Aucune sauvegarde locale.";
  renderCampaignList();
  renderMissionList();
  applySettings();
  refreshIcons();
}

function saveSummaryText(snapshot) {
  const campaign = getCampaign(snapshot.campaignId);
  const mission = getMission(snapshot.campaignId, snapshot.activeMissionId);
  const planetCount = (snapshot.planets || []).length;
  const savedAt = snapshot.savedAt
    ? new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(snapshot.savedAt))
    : "sauvegarde locale";
  return `${campaign.name} / ${mission.title} / ${planetCount} planete${planetCount > 1 ? "s" : ""} / ${savedAt}`;
}

function renderCampaignList() {
  els.campaignList.innerHTML = CAMPAIGNS.map((campaign) => {
    const progress = ensureCampaignProgress(campaign.id);
    const completed = campaign.missions.filter((mission) => progress.completedMissions.includes(mission.id)).length;
    const unlocked = campaign.missions.filter((mission) => {
      const status = missionStatus(campaign.id, mission.id);
      return status.unlocked;
    }).length;
    return `
      <article class="campaign-card ${campaign.id === activeCampaignId ? "active" : ""}">
        <div class="campaign-mark">${iconMarkup("orbit")}</div>
        <div>
          <span>${campaign.label}</span>
          <strong>${campaign.name}</strong>
          <p>${campaign.description}</p>
          <small>${completed}/${campaign.missions.length} terminees / ${unlocked} debloquees</small>
        </div>
        <button type="button" data-campaign="${campaign.id}" aria-label="Choisir ${campaign.name}">
          ${iconMarkup("chevron-right")}
        </button>
      </article>
    `;
  }).join("");

  els.campaignList.querySelectorAll("[data-campaign]").forEach((button) => {
    button.addEventListener("click", () => {
      activeCampaignId = button.dataset.campaign;
      renderMissionList();
      showMenuScreen("missions");
    });
  });
}

function renderMissionList() {
  const campaign = getCampaign(activeCampaignId);
  els.missionCampaignIntro.innerHTML = `
    <span class="menu-kicker">${campaign.label}</span>
    <h2>${campaign.name}</h2>
  `;
  els.missionList.innerHTML = campaign.missions.map((mission) => {
    const status = missionStatus(campaign.id, mission.id);
    const statusClass = status.completed ? "complete" : status.unlocked ? "unlocked" : "locked";
    const label = status.completed ? "Terminee" : status.unlocked ? "Debloquee" : "Verrouillee";
    const action = status.completed ? "Rejouer" : status.unlocked ? "Jouer" : "Verrouillee";
    return `
      <article class="mission-card ${statusClass}">
        <div class="mission-number">${mission.number}</div>
        <div>
          <span>${label}</span>
          <strong>${mission.title}</strong>
          <p>${mission.summary}</p>
          <small>${mission.objective}</small>
        </div>
        <button type="button" data-mission="${mission.id}" ${status.unlocked ? "" : "disabled"} aria-label="${action} ${mission.title}">
          ${status.unlocked ? iconMarkup("play") : iconMarkup("lock")}
          <span>${action}</span>
        </button>
      </article>
    `;
  }).join("");

  els.missionList.querySelectorAll("[data-mission]").forEach((button) => {
    button.addEventListener("click", () => startMission(button.dataset.mission));
  });
}

function startMission(missionId) {
  const status = missionStatus(activeCampaignId, missionId);
  if (!status.unlocked) return;
  const mission = getMission(activeCampaignId, missionId);
  state = newGame(activeCampaignId, missionId);
  saveGame();
  closeMenu();
  showToast(`${mission.title} lancee.`);
}

function continueSavedGame() {
  const saved = readSavedGame();
  if (!saved) {
    renderMenu();
    return;
  }
  state = saved;
  activeCampaignId = state.campaignId || CAMPAIGNS[0].id;
  updateProfileFromState();
  closeMenu();
  showToast("Partie chargee.");
}

function clearSave() {
  localStorage.removeItem(SAVE_KEY);
  state = newGame(activeCampaignId, firstMissionId(activeCampaignId));
  gameActive = false;
  render();
  renderMenu();
  showToast("Sauvegarde effacee.");
}

function render() {
  const planet = currentPlanet();
  const rates = productionRates();
  const maxPopulation = totalPopulationMax();
  const buildingCount = planet.buildings.length + jobsOnPlanet(planet.id);

  els.gasValue.textContent = Math.floor(state.resources.gas);
  els.mineralValue.textContent = Math.floor(state.resources.minerals);
  els.creditValue.textContent = Math.floor(state.resources.credits);
  setRate(els.gasRate, rates.gas);
  setRate(els.mineralRate, rates.minerals);
  setRate(els.creditRate, rates.credits);

  els.planetName.textContent = planet.name;
  els.planetType.textContent = planet.type;
  els.slotReadout.textContent = `${buildingCount}/${planet.slots}`;
  els.traitReadout.textContent = planet.traitLabel;
  els.populationReadout.textContent = `${usedPopulation()}/${maxPopulation}`;
  els.happinessReadout.textContent = `${Math.round(state.happiness)}%`;
  els.workerReadout.textContent = state.units.busyWorkers
    ? `${state.units.workers}/${state.units.busyWorkers}`
    : `${state.units.workers}`;
  els.navigatorReadout.textContent = state.units.busyNavigators
    ? `${state.units.navigators}/${state.units.busyNavigators}`
    : `${state.units.navigators}`;

  const delay = workerDelaySeconds();
  const remaining = Math.max(0, Math.ceil((1 - state.workerProgress) * delay));
  els.workerTimer.textContent = usedPopulation() >= maxPopulation ? "population max" : `${remaining}s`;
  els.workerProgress.value = usedPopulation() >= maxPopulation ? 1 : state.workerProgress;

  els.prevPlanet.disabled = state.planets.length <= 1;
  els.nextPlanet.disabled = state.planets.length <= 1;

  renderTabs();
  renderBuildOptions(planet);
  renderFleetActions();
  renderMap(planet);
  renderPlanetRail();
  syncPhaserScene();
  refreshIcons();
}

function syncPhaserScene() {
  if (spaceScene) {
    spaceScene.setSnapshot(state, settings);
  }
}

function setRate(element, rate) {
  const sign = rate >= 0 ? "+" : "";
  element.textContent = `${sign}${rate.toFixed(2)}/s`;
  element.classList.toggle("negative", rate < 0);
  element.classList.toggle("positive", rate > 0);
}

function renderTabs() {
  const buildClosed = state.selectedTab === "build" && !state.buildMenuOpen;
  els.commandSheet.classList.toggle("construction-closed", buildClosed);
  els.commandSheet.classList.toggle("construction-open", state.selectedTab === "build" && state.buildMenuOpen);
  els.commandSheet.setAttribute("aria-hidden", String(buildClosed));
  els.tabs.forEach((tab) => {
    const active = tab.dataset.tab === state.selectedTab && (tab.dataset.tab !== "build" || state.buildMenuOpen);
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  els.panels.forEach((panel) => {
    panel.classList.toggle("active", panel.id === `${state.selectedTab}Tab`);
  });
}

function renderBuildings(planet) {
  const items = [];
  let slotIndex = 0;
  const slotAngle = (index) => `${Math.round((360 / planet.slots) * index + 45)}deg`;

  planet.buildings.forEach((buildingId) => {
    const building = BUILDINGS[buildingId];
    const angle = slotAngle(slotIndex);
    slotIndex += 1;
    items.push(`
      <article class="building-node building" style="--slot-angle: ${angle}" title="${building.name}">
        ${iconMarkup(buildingIcon(buildingId))}
        <span>${building.name}</span>
      </article>
    `);
  });

  state.buildJobs
    .filter((job) => job.planetId === planet.id)
    .forEach((job) => {
      const building = BUILDINGS[job.buildingId];
      const angle = slotAngle(slotIndex);
      const progress = Math.max(0, Math.min(1, 1 - job.remaining / job.total));
      slotIndex += 1;
      items.push(`
        <article class="building-node job" style="--slot-angle: ${angle}; --progress: ${progress}" title="${building.name}: ${job.remaining}s">
          ${iconMarkup("timer")}
          <span>${job.remaining}s</span>
        </article>
      `);
    });

  while (items.length < planet.slots) {
    const angle = slotAngle(slotIndex);
    slotIndex += 1;
    items.push(`
      <article class="building-node empty" style="--slot-angle: ${angle}" title="Emplacement libre">
        ${iconMarkup("plus")}
        <span>Libre</span>
      </article>
    `);
  }

  els.buildingSlots.innerHTML = items.join("");
}

function renderBuildOptions(planet) {
  if (!state.buildMenuOpen) {
    els.buildOptions.innerHTML = "";
    return;
  }

  const full = planet.buildings.length + jobsOnPlanet(planet.id) >= planet.slots;
  const buildingCount = planet.buildings.length + jobsOnPlanet(planet.id);
  const buildContext = `
    <div class="context-strip build-context">
      ${contextStat("blocks", `${buildingCount}/${planet.slots}`, "Slots")}
      ${contextStat("scan-line", planet.traitLabel, "Specialite")}
    </div>
  `;
  const actions = Object.entries(BUILDINGS)
    .filter(([, building]) => !building.fixed)
    .map(([id, building]) => {
      const allowed = building.allowed(planet);
      const affordable = canAfford(building.cost);
      const canBuild = !full && allowed && affordable && idleWorkers() > 0;
      let reason = building.description;
      if (!allowed) reason = "Incompatible avec cette planete.";
      else if (full) reason = "Aucun emplacement libre.";
      else if (idleWorkers() <= 0) reason = "Aucun ouvrier libre.";
      else if (!affordable) reason = "Ressources insuffisantes.";

      return {
        id,
        name: building.name,
        icon: buildingIcon(id),
        asset: COMMAND_ASSETS[id],
        reason,
        cost: building.cost,
        seconds: building.workerTime,
        canRun: canBuild,
        buttonIcon: "hammer",
        buttonLabel: "Construire",
      };
    });

  const actionsById = Object.fromEntries(actions.map((action) => [action.id, action]));
  let selectedCategory =
    BUILDING_CATEGORIES.find((category) => category.id === state.selectedBuildCategory) || BUILDING_CATEGORIES[0];
  let categoryActions = selectedCategory.buildings.map((id) => actionsById[id]).filter(Boolean);

  if (!categoryActions.length) {
    selectedCategory = BUILDING_CATEGORIES.find((category) => category.buildings.some((id) => actionsById[id])) || selectedCategory;
    categoryActions = selectedCategory.buildings.map((id) => actionsById[id]).filter(Boolean);
  }

  state.selectedBuildCategory = selectedCategory.id;
  if (!categoryActions.some((action) => action.id === state.selectedBuildId)) {
    state.selectedBuildId = categoryActions[0]?.id;
  }
  const selectedAction = categoryActions.find((action) => action.id === state.selectedBuildId) || categoryActions[0];
  const categoryButtons = BUILDING_CATEGORIES.map((category) => {
    const categoryItems = category.buildings.map((id) => actionsById[id]).filter(Boolean);
    const readyCount = categoryItems.filter((action) => action.canRun).length;
    const active = category.id === selectedCategory.id;
    return `
      <button class="build-category ${active ? "active" : ""}" type="button" data-build-category="${category.id}" aria-label="${category.name}" aria-selected="${String(active)}" title="${category.name}">
        ${iconMarkup(category.icon)}
        <span>${category.name}</span>
        <small>${readyCount}/${categoryItems.length}</small>
      </button>
    `;
  }).join("");
  const slots = categoryActions
    .map((action) => commandSlot({ ...action, selected: action.id === selectedAction.id }, "data-select-build"))
    .join("");

  els.buildOptions.innerHTML = `
    <div class="build-menu-top">
      ${buildContext}
      <button class="icon-button build-menu-close" type="button" data-close-build aria-label="Fermer les constructions" title="Fermer">
        ${iconMarkup("x")}
      </button>
    </div>
    <div class="build-category-grid" role="tablist" aria-label="Categories de batiments">${categoryButtons}</div>
    <section class="build-category-panel" aria-label="${selectedCategory.name}">
      <div class="build-category-heading">
        <strong>${selectedCategory.name}</strong>
        <span>${selectedCategory.description}</span>
      </div>
      <div class="command-grid">${slots}</div>
    </section>
    ${selectedAction ? commandDetail(selectedAction, "data-build-confirm") : ""}
  `;

  els.buildOptions.querySelectorAll("[data-close-build]").forEach((button) => {
    button.addEventListener("click", () => {
      state.buildMenuOpen = false;
      render();
    });
  });
  els.buildOptions.querySelectorAll("[data-build-category]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedBuildCategory = button.dataset.buildCategory;
      const category = BUILDING_CATEGORIES.find((item) => item.id === state.selectedBuildCategory);
      const firstAction = category?.buildings.map((id) => actionsById[id]).find(Boolean);
      if (firstAction) state.selectedBuildId = firstAction.id;
      renderBuildOptions(planet);
      refreshIcons();
    });
  });
  els.buildOptions.querySelectorAll("[data-select-build]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedBuildId = button.dataset.selectBuild;
      renderBuildOptions(planet);
      refreshIcons();
    });
  });
  els.buildOptions.querySelectorAll("[data-build-confirm]").forEach((button) => {
    button.addEventListener("click", () => startBuild(button.dataset.buildConfirm));
  });
}

function renderFleetActions() {
  const training = state.trainingJobs
    .map((job) => `Formation navigateur: ${job.remaining}s`)
    .join("");
  const hasNavigator = hasBuilding("navigator");
  const hasYard = hasBuilding("militaryYard");
  const populationFull = usedPopulation() >= totalPopulationMax();
  const canTrain = hasNavigator && idleWorkers() > 0;
  const canRecruit = hasYard && !populationFull && canAfford({ gas: 22, credits: 55 });
  const actions = [
    {
      id: "trainNavigator",
      name: "Former navigateur",
      icon: "send",
      asset: COMMAND_ASSETS.trainNavigator,
      reason: hasNavigator ? "Convertit un ouvrier en unite d'exploration." : "Requiert une ecole de navigation.",
      cost: {},
      seconds: 16,
      canRun: canTrain,
      buttonIcon: "send",
      buttonLabel: "Former",
      secondary: true,
      note: training,
    },
    {
      id: "recruitMilitary",
      name: "Recruter escadron",
      icon: "shield",
      asset: COMMAND_ASSETS.recruitMilitary,
      reason: hasYard ? "Defense militaire pour la prochaine version de conflit." : "Requiert un chantier militaire.",
      cost: { gas: 22, credits: 55 },
      seconds: 0,
      canRun: canRecruit,
      buttonIcon: "shield",
      buttonLabel: "Recruter",
    },
  ];

  if (!actions.some((action) => action.id === state.selectedFleetAction)) {
    state.selectedFleetAction = actions[0]?.id;
  }
  const selectedAction = actions.find((action) => action.id === state.selectedFleetAction) || actions[0];
  const slots = actions
    .map((action) => commandSlot({ ...action, selected: action.id === selectedAction.id }, "data-select-fleet"))
    .join("");

  els.fleetActions.innerHTML = `
    <div class="context-strip fleet-context">
      ${contextStat("users", `${usedPopulation()}/${totalPopulationMax()}`, "Population")}
      ${contextStat("heart", `${Math.round(state.happiness)}%`, "Bonheur")}
      ${contextStat("bot", state.units.busyWorkers ? `${state.units.workers}/${state.units.busyWorkers}` : state.units.workers, "Ouvriers")}
      ${contextStat("send", state.units.busyNavigators ? `${state.units.navigators}/${state.units.busyNavigators}` : state.units.navigators, "Navigateurs")}
    </div>
    <div class="command-grid fleet-command-grid">${slots}</div>
    ${selectedAction ? commandDetail(selectedAction, "data-fleet-confirm") : ""}
  `;

  els.fleetActions.querySelectorAll("[data-select-fleet]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedFleetAction = button.dataset.selectFleet;
      renderFleetActions();
      refreshIcons();
    });
  });
  els.fleetActions.querySelectorAll("[data-fleet-confirm]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.fleetConfirm === "trainNavigator") trainNavigator();
      if (button.dataset.fleetConfirm === "recruitMilitary") recruitMilitary();
    });
  });
}

function renderMap(planet) {
  const qs = [planet.q - 2, planet.q - 1, planet.q, planet.q + 1, planet.q + 2];
  const rs = [planet.r - 2, planet.r - 1, planet.r, planet.r + 1, planet.r + 2];
  const sectors = [];
  rs.forEach((r) => {
    qs.forEach((q) => {
      const known = planetAt(q, r);
      const expedition = expeditionAt(q, r);
      const isCurrent = q === planet.q && r === planet.r;
      let label = "Brouillard";
      if (known) label = known.name.slice(0, 3).toUpperCase();
      if (expedition) label = `${expedition.remaining}s`;
      sectors.push(`
        <div class="sector ${known ? "known" : ""} ${isCurrent ? "current" : ""} ${expedition ? "expedition" : ""}">
          ${label}
        </div>
      `);
    });
  });
  els.mapGrid.innerHTML = sectors.join("");

  els.explorationList.innerHTML = DIRECTIONS.map((direction) => {
    const q = planet.q + direction.q;
    const r = planet.r + direction.r;
    const known = planetAt(q, r);
    const expedition = expeditionAt(q, r);
    const canExplore = !known && !expedition && hasBuilding("navigator") && idleNavigators() > 0;
    let detail = "Secteur inconnu limitrophe.";
    if (known) detail = `${known.name} deja decouverte.`;
    else if (expedition) detail = `Expedition en cours: ${expedition.remaining}s.`;
    else if (!hasBuilding("navigator")) detail = "Construisez une ecole de navigation.";
    else if (idleNavigators() <= 0) detail = "Aucun navigateur libre.";
    return `
      <article class="action-card ${canExplore ? "" : "locked"}" title="Explorer ${direction.label}">
        <div class="action-icon">${iconMarkup("radar")}</div>
        <div>
          <strong>${direction.label}</strong>
          <span>${detail}</span>
          ${costPills({}, 26)}
        </div>
        <button class="secondary" type="button" data-explore="${direction.label}" aria-label="Explorer ${direction.label}" ${canExplore ? "" : "disabled"}>
          ${iconMarkup("radar")}
        </button>
      </article>
    `;
  }).join("");

  els.explorationList.querySelectorAll("[data-explore]").forEach((button) => {
    const direction = DIRECTIONS.find((item) => item.label === button.dataset.explore);
    button.addEventListener("click", () => startExpedition(direction));
  });
}

function renderPlanetRail() {
  els.planetRail.innerHTML = state.planets.map((planet) => `
    <button class="planet-chip ${planet.id === state.currentPlanetId ? "active" : ""}" type="button" data-planet="${planet.id}">
      <span class="chip-orb" style="background:${chipColor(planet.visual)}" aria-hidden="true"></span>
      <span>${planet.name}</span>
    </button>
  `).join("");
  els.planetRail.querySelectorAll("[data-planet]").forEach((button) => {
    button.addEventListener("click", () => selectPlanet(button.dataset.planet));
  });
}

function renderOrbiters() {
  const total = Math.min(state.units.workers, 12);
  if (total <= 0) {
    els.idleWorkerOrbit.innerHTML = "";
    return;
  }

  els.idleWorkerOrbit.innerHTML = Array.from({ length: total }, (_, index) => {
    const angle = Math.round((360 / total) * index);
    const delay = (index * -0.8).toFixed(2);
    const speed = 16 + (index % 4) * 2;
    return `<span class="worker-ship" style="--angle: ${angle}deg; --delay: ${delay}s; --speed: ${speed}s"></span>`;
  }).join("");
}

function chipColor(visual) {
  return {
    home: "#41b7cc",
    gas: "#d77956",
    mineral: "#b8a284",
    ice: "#8ec6db",
    urban: "#f7c565",
  }[visual] || "#9eafba";
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.classList.add("show");
  toastTimer = window.setTimeout(() => els.toast.classList.remove("show"), 2400);
}

function drawStars() {
  const canvas = document.querySelector("#starfield");
  const ctx = canvas.getContext("2d");
  const ratio = window.devicePixelRatio || 1;
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#10151f";
  ctx.fillRect(0, 0, width, height);

  for (let index = 0; index < 160; index += 1) {
    const x = (Math.sin(index * 73.21) * 0.5 + 0.5) * width;
    const y = (Math.cos(index * 41.17) * 0.5 + 0.5) * height;
    const radius = 0.5 + ((index * 19) % 14) / 10;
    const alpha = 0.18 + ((index * 11) % 8) / 16;
    ctx.beginPath();
    ctx.fillStyle = `rgba(238, 245, 247, ${alpha})`;
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

async function requestLandscapeMode(force = false) {
  if (!settings.autoLandscape && !force) return;
  const isSmallTouch = window.matchMedia("(max-width: 820px)").matches;
  if (!force && (!isSmallTouch || orientationAttempted)) return;
  orientationAttempted = true;

  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    }
    if (screen.orientation?.lock) {
      await screen.orientation.lock("landscape");
    }
  } catch {
    // Some mobile browsers only allow visual blocking; CSS handles that fallback.
  }
}

async function startPhaser() {
  if (phaserGame) return;
  const { default: PhaserRef } = await import("phaser");
  const SpaceScene = createSpaceScene(PhaserRef);
  phaserGame = new PhaserRef.Game({
    type: PhaserRef.AUTO,
    parent: "phaserStage",
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: "#080d14",
    render: {
      antialias: true,
      pixelArt: false,
      powerPreference: "high-performance",
    },
    scale: {
      mode: PhaserRef.Scale.RESIZE,
      parent: "phaserStage",
    },
    scene: [SpaceScene],
  });
}

els.prevPlanet.addEventListener("click", () => changePlanet(-1));
els.nextPlanet.addEventListener("click", () => changePlanet(1));
els.resetGame.addEventListener("click", resetGame);
els.tabs.forEach((tab) => tab.addEventListener("click", () => setTab(tab.dataset.tab)));
els.landscapeButton.addEventListener("click", () => requestLandscapeMode(true));
els.newGameButton.addEventListener("click", () => showMenuScreen("campaigns"));
els.loadGameButton.addEventListener("click", continueSavedGame);
els.settingsButton.addEventListener("click", () => showMenuScreen("settings"));
els.menuBackButtons.forEach((button) => {
  button.addEventListener("click", () => showMenuScreen(button.dataset.menuBack));
});
els.motionToggle.addEventListener("change", () => {
  settings.reducedMotion = els.motionToggle.checked;
  saveSettings();
  applySettings();
  syncPhaserScene();
});
els.landscapeToggle.addEventListener("change", () => {
  settings.autoLandscape = els.landscapeToggle.checked;
  saveSettings();
  applySettings();
});
els.clearSaveButton.addEventListener("click", clearSave);
window.addEventListener("pointerdown", () => requestLandscapeMode(false), { once: true });

startPhaser();
applySettings();
showMenuScreen("main");
render();
