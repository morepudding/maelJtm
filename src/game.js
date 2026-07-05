import planetHomeSvg from "./assets/planet-home.svg?raw";
import planetGasSvg from "./assets/planet-gas.svg?raw";
import planetMineralSvg from "./assets/planet-mineral.svg?raw";
import planetIceSvg from "./assets/planet-ice.svg?raw";
import planetUrbanSvg from "./assets/planet-urban.svg?raw";
import buildingBaseSvg from "./assets/building-base.svg?raw";
import buildingMineSvg from "./assets/building-mine.svg?raw";
import buildingGasSvg from "./assets/building-gas.svg?raw";
import buildingColonySvg from "./assets/building-colony.svg?raw";
import buildingNavigatorSvg from "./assets/building-navigator.svg?raw";
import buildingCivicSvg from "./assets/building-civic.svg?raw";
import buildingMarketSvg from "./assets/building-market.svg?raw";
import buildingYardSvg from "./assets/building-yard.svg?raw";
import workerShipSvg from "./assets/ship-worker.svg?raw";

const SAVE_KEY = "frontiere-stellaire-v1";
const PROFILE_KEY = "frontiere-stellaire-profile-v1";
const SETTINGS_KEY = "frontiere-stellaire-settings-v1";
const TICK_MS = 1000;

function svgAssetUrl(source) {
  return URL.createObjectURL(new Blob([source], { type: "image/svg+xml" }));
}
const RESOURCE_CYCLE_SECONDS = 25;
const WORKER_GAS_NEED_PER_CYCLE = 2;
const WORKER_GAS_UPKEEP = WORKER_GAS_NEED_PER_CYCLE / RESOURCE_CYCLE_SECONDS;
const NAVIGATOR_GAS_UPKEEP = 1.5 / RESOURCE_CYCLE_SECONDS;
const MILITARY_GAS_UPKEEP = 2.5 / RESOURCE_CYCLE_SECONDS;
const IDLE_WORKER_MINERAL_RATE = 0.012;
const MINERAL_MAINTENANCE_PER_POP = 0.006;
const GAS_CRISIS_SECONDS = 45;
const GAS_WARNING_SECONDS = 75;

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

const WORKER_POSTS = {
  base: {
    capacity: 2,
    label: "Maintenance",
    output: () => ({ minerals: 0.055, credits: 0.008 }),
  },
  mine: {
    capacity: 2,
    label: "Extraction",
    output: (planet) => ({ minerals: planet.traits.includes("mineral") ? 0.38 : 0.24 }),
  },
  gasHarvester: {
    capacity: 3,
    label: "Raffinage",
    output: (planet) => ({ gas: planet.traits.includes("gas") ? 0.62 : 0.28 }),
  },
  colony: {
    capacity: 1,
    label: "Accueil",
    output: () => ({ growth: 0.12 }),
  },
  navigator: {
    capacity: 1,
    label: "Cartographie",
    output: () => ({ expedition: 6 }),
  },
  civic: {
    capacity: 1,
    label: "Stabilite",
    output: () => ({ happiness: 10 }),
  },
  market: {
    capacity: 2,
    label: "Commerce",
    output: (planet) => ({ credits: planet.traits.includes("urban") ? 0.26 : 0.17 }),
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

const PLANET_TEXTURES = {
  home: { texture: "planet-home", url: svgAssetUrl(planetHomeSvg) },
  gas: { texture: "planet-gas", url: svgAssetUrl(planetGasSvg) },
  mineral: { texture: "planet-mineral", url: svgAssetUrl(planetMineralSvg) },
  ice: { texture: "planet-ice", url: svgAssetUrl(planetIceSvg) },
  urban: { texture: "planet-urban", url: svgAssetUrl(planetUrbanSvg) },
};

const BUILDING_SURFACE_ASSETS = {
  base: {
    texture: "building-surface-base",
    url: svgAssetUrl(buildingBaseSvg),
    widthFactor: 0.56,
    originY: 0.82,
  },
  mine: {
    texture: "building-surface-mine",
    url: svgAssetUrl(buildingMineSvg),
    widthFactor: 0.58,
    originY: 0.82,
  },
  gasHarvester: {
    texture: "building-surface-gas",
    url: svgAssetUrl(buildingGasSvg),
    widthFactor: 0.56,
    originY: 0.82,
  },
  colony: {
    texture: "building-surface-colony",
    url: svgAssetUrl(buildingColonySvg),
    widthFactor: 0.62,
    originY: 0.82,
  },
  navigator: {
    texture: "building-surface-navigator",
    url: svgAssetUrl(buildingNavigatorSvg),
    widthFactor: 0.55,
    originY: 0.82,
  },
  civic: {
    texture: "building-surface-civic",
    url: svgAssetUrl(buildingCivicSvg),
    widthFactor: 0.6,
    originY: 0.82,
  },
  market: {
    texture: "building-surface-market",
    url: svgAssetUrl(buildingMarketSvg),
    widthFactor: 0.58,
    originY: 0.82,
  },
  militaryYard: {
    texture: "building-surface-yard",
    url: svgAssetUrl(buildingYardSvg),
    widthFactor: 0.58,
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

const EDGE_SIGNAL_LIMIT = 2;
const EDGE_SIGNAL_EDGES = ["top", "right", "bottom", "left"];
const EDGE_SIGNAL_LABELS = {
  top: "Nord",
  right: "Est",
  bottom: "Sud",
  left: "Ouest",
};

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
    Object.values(PLANET_TEXTURES).forEach((asset) => {
      this.load.image(asset.texture, asset.url);
    });
    Object.values(BUILDING_SURFACE_ASSETS).forEach((asset) => {
      this.load.image(asset.texture, asset.url);
    });
    this.load.image("worker-ship", svgAssetUrl(workerShipSvg));
  }

  create() {
    spaceScene = this;
    this.backgroundLayer = this.add.graphics().setDepth(0);
    this.sceneLayer = this.add.graphics().setDepth(1);
    this.planetImageMask = this.make.graphics({ add: false });
    this.planetImage = this.add.image(0, 0, "planet-home").setDepth(1.08).setVisible(false);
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
    graphics.fillStyle(0x05080c, 1);
    graphics.fillRect(0, 0, width, height);

    graphics.lineStyle(1, 0x9bccdc, 0.04);
    const grid = width <= 920 ? 42 : 56;
    for (let x = 0; x <= width; x += grid) graphics.lineBetween(x, 0, x, height);
    for (let y = 0; y <= height; y += grid) graphics.lineBetween(0, y, width, y);

    const starCount = PhaserRef.Math.Clamp(Math.floor((width * height) / 12000), 58, 150);
    for (let index = 0; index < starCount; index += 1) {
      const x = (Math.sin(index * 73.21) * 0.5 + 0.5) * width;
      const y = (Math.cos(index * 41.17) * 0.5 + 0.5) * height;
      const size = 1 + ((index * 19) % 9) / 8;
      const alpha = 0.12 + ((index * 11) % 8) / 24;
      graphics.fillStyle(index % 5 === 0 ? 0xf6d55f : 0xeef5f7, alpha);
      if (index % 4 === 0) graphics.fillRect(x, y, size * 1.4, size * 1.4);
      else graphics.fillCircle(x, y, size);
    }

    graphics.lineStyle(2, 0x39d6ff, 0.08);
    graphics.strokeTriangle(width * 0.1, height * 0.72, width * 0.31, height * 0.62, width * 0.23, height * 0.84);
    graphics.lineStyle(2, 0xf6d55f, 0.08);
    graphics.strokeTriangle(width * 0.64, height * 0.2, width * 0.91, height * 0.12, width * 0.82, height * 0.38);
    graphics.lineStyle(1, 0x5ff4a8, 0.1);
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
    graphics.lineStyle(1, 0x39d6ff, 0.18);
    graphics.strokeCircle(centerX, centerY, planetRadius * 1.34);
    graphics.lineStyle(1, 0xbfc7d1, 0.12);
    graphics.strokeCircle(centerX, centerY, planetRadius * 1.86);
    graphics.lineStyle(1, 0xf6d55f, 0.14);
    graphics.strokeCircle(centerX, centerY, planetRadius * 0.58);

    for (let index = 0; index < 8; index += 1) {
      const angle = (Math.PI * 2 * index) / 8;
      const inner = planetRadius * 1.15;
      const outer = planetRadius * 1.9;
      graphics.lineStyle(1, index % 2 ? 0x39d6ff : 0xf6d55f, 0.08);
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

    graphics.fillStyle(0x020509, 0.96);
    graphics.fillCircle(centerX, centerY, planetRadius * 1.06);
    graphics.lineStyle(1, palette.base, 0.24);
    graphics.strokeCircle(centerX, centerY, planetRadius * 1.08);
    graphics.lineStyle(1, palette.detail, 0.12);
    graphics.strokeCircle(centerX, centerY, planetRadius * 0.72);
    graphics.strokeCircle(centerX, centerY, planetRadius * 0.42);

    for (let index = 0; index < 6; index += 1) {
      const angle = -Math.PI / 2 + (Math.PI * 2 * index) / 6;
      graphics.lineStyle(1, index % 2 ? palette.base : palette.accent, 0.11);
      graphics.lineBetween(
        centerX + Math.cos(angle) * planetRadius * 0.2,
        centerY + Math.sin(angle) * planetRadius * 0.2,
        centerX + Math.cos(angle) * planetRadius * 0.96,
        centerY + Math.sin(angle) * planetRadius * 0.96,
      );
    }

    graphics.fillStyle(palette.shadow, 0.38);
    graphics.fillCircle(centerX + planetRadius * 0.24, centerY + planetRadius * 0.26, planetRadius * 0.78);
    graphics.fillStyle(palette.base, 0.1);
    graphics.fillCircle(centerX, centerY, planetRadius * 0.88);

    if (planet.visual === "gas") {
      [-0.38, -0.16, 0.08, 0.3].forEach((offset, index) => {
        const y = centerY + planetRadius * offset;
        const halfWidth = Math.sqrt(Math.max(0, planetRadius * planetRadius * 0.72 - (y - centerY) ** 2));
        graphics.lineStyle(planetRadius * 0.045, index % 2 ? palette.base : palette.accent, 0.72);
        graphics.lineBetween(centerX - halfWidth, y, centerX + halfWidth, y);
      });
      graphics.lineStyle(4, palette.detail, 0.42);
      const diamond = [
        { x: centerX - planetRadius * 0.34, y: centerY - planetRadius * 0.02 },
        { x: centerX - planetRadius * 0.08, y: centerY - planetRadius * 0.18 },
        { x: centerX + planetRadius * 0.18, y: centerY - planetRadius * 0.02 },
        { x: centerX - planetRadius * 0.08, y: centerY + planetRadius * 0.14 },
      ];
      graphics.strokePoints([...diamond, diamond[0]]);
    } else if (planet.visual === "mineral") {
      graphics.fillStyle(palette.detail, 0.74);
      graphics.fillTriangle(centerX - planetRadius * 0.48, centerY + planetRadius * 0.42, centerX - planetRadius * 0.1, centerY - planetRadius * 0.46, centerX + planetRadius * 0.12, centerY + planetRadius * 0.42);
      graphics.fillStyle(palette.base, 0.48);
      graphics.fillTriangle(centerX - planetRadius * 0.04, centerY + planetRadius * 0.42, centerX + planetRadius * 0.28, centerY - planetRadius * 0.28, centerX + planetRadius * 0.54, centerY + planetRadius * 0.42);
      graphics.lineStyle(3, palette.accent, 0.58);
      graphics.lineBetween(centerX - planetRadius * 0.1, centerY - planetRadius * 0.46, centerX + planetRadius * 0.12, centerY + planetRadius * 0.42);
      graphics.lineBetween(centerX + planetRadius * 0.28, centerY - planetRadius * 0.28, centerX + planetRadius * 0.54, centerY + planetRadius * 0.42);
    } else if (planet.visual === "ice") {
      graphics.lineStyle(5, palette.base, 0.72);
      graphics.strokePoints([
        { x: centerX, y: centerY - planetRadius * 0.58 },
        { x: centerX + planetRadius * 0.56, y: centerY },
        { x: centerX, y: centerY + planetRadius * 0.58 },
        { x: centerX - planetRadius * 0.56, y: centerY },
        { x: centerX, y: centerY - planetRadius * 0.58 },
      ]);
      graphics.lineStyle(3, palette.detail, 0.58);
      graphics.lineBetween(centerX - planetRadius * 0.62, centerY, centerX + planetRadius * 0.62, centerY);
      graphics.lineBetween(centerX, centerY - planetRadius * 0.62, centerX, centerY + planetRadius * 0.62);
    } else if (planet.visual === "urban") {
      graphics.lineStyle(3, palette.accent, 0.56);
      for (let offset = -0.44; offset <= 0.44; offset += 0.22) {
        graphics.lineBetween(centerX - planetRadius * 0.58, centerY + planetRadius * offset, centerX + planetRadius * 0.58, centerY + planetRadius * offset);
        graphics.lineBetween(centerX + planetRadius * offset, centerY - planetRadius * 0.58, centerX + planetRadius * offset, centerY + planetRadius * 0.58);
      }
      graphics.fillStyle(palette.detail, 0.84);
      graphics.fillRect(centerX - planetRadius * 0.13, centerY - planetRadius * 0.13, planetRadius * 0.26, planetRadius * 0.26);
    } else {
      const hex = Array.from({ length: 6 }, (_, index) => {
        const angle = -Math.PI / 2 + (Math.PI * 2 * index) / 6;
        return { x: centerX + Math.cos(angle) * planetRadius * 0.58, y: centerY + Math.sin(angle) * planetRadius * 0.58 };
      });
      graphics.lineStyle(5, palette.accent, 0.8);
      graphics.strokePoints([...hex, hex[0]]);
      graphics.lineStyle(2, palette.detail, 0.54);
      hex.forEach((point) => graphics.lineBetween(centerX, centerY, point.x, point.y));
      graphics.fillStyle(palette.detail, 0.92);
      hex.forEach((point) => graphics.fillRect(point.x - planetRadius * 0.025, point.y - planetRadius * 0.025, planetRadius * 0.05, planetRadius * 0.05));
      graphics.fillStyle(palette.base, 0.92);
      graphics.fillRect(centerX - planetRadius * 0.14, centerY - planetRadius * 0.14, planetRadius * 0.28, planetRadius * 0.28);
    }

    graphics.fillStyle(0x000000, 0.28);
    graphics.fillEllipse(centerX, centerY + planetRadius * 1.12, planetRadius * 1.28, planetRadius * 0.2);
  }

  updatePlanetTexture(planet, layout) {
    const asset = planetTexture(planet.visual);
    if (!this.planetImage || !this.planetImageMask || !asset) {
      if (this.planetImage) this.planetImage.setVisible(false);
      return;
    }

    const { centerX, centerY, planetRadius } = layout;
    const displaySize = planetRadius * 2.08;
    if (this.planetImage.texture?.key !== asset.texture) {
      this.planetImage.setTexture(asset.texture);
    }
    this.planetImage
      .setVisible(true)
      .setPosition(centerX, centerY)
      .setDisplaySize(displaySize, displaySize)
      .setAlpha(0.98);

    this.planetImageMask.clear();
    this.planetImageMask.fillStyle(0xffffff, 1);
    this.planetImageMask.fillCircle(centerX, centerY, planetRadius * 1.04);
  }

  drawPlanetFrame(graphics, planet, layout) {
    const { centerX, centerY, planetRadius } = layout;
    const palette = planetPalette(planet.visual);

    graphics.lineStyle(2, 0xffffff, 0.12);
    graphics.strokeCircle(centerX, centerY, planetRadius * 1.02);
    graphics.lineStyle(3, palette.accent, planet.visual === "home" ? 0.46 : 0.24);
    graphics.strokeCircle(centerX, centerY, planetRadius * 1.07);
    graphics.fillStyle(0x000000, 0.3);
    graphics.fillEllipse(centerX, centerY + planetRadius * 1.12, planetRadius * 1.3, planetRadius * 0.2);

    graphics.lineStyle(2, palette.accent, 0.34);
    graphics.strokeEllipse(centerX, centerY, planetRadius * 2.12, planetRadius * 0.42);
    graphics.lineStyle(1, palette.detail, 0.2);
    graphics.strokeEllipse(centerX, centerY, planetRadius * 1.55, planetRadius * 1.92);
    graphics.lineStyle(1, 0x5ff4a8, 0.2);
    graphics.lineBetween(centerX - planetRadius * 0.9, centerY, centerX + planetRadius * 0.9, centerY);
    graphics.lineBetween(centerX, centerY - planetRadius * 0.92, centerX, centerY + planetRadius * 0.92);

    for (let index = 0; index < 6; index += 1) {
      const angle = -Math.PI / 2 + (Math.PI * 2 * index) / 6;
      const x = centerX + Math.cos(angle) * planetRadius * 1.02;
      const y = centerY + Math.sin(angle) * planetRadius * 1.02;
      graphics.fillStyle(index % 2 ? 0x39d6ff : 0xf6d55f, 0.86);
      graphics.fillRect(x - planetRadius * 0.018, y - planetRadius * 0.018, planetRadius * 0.036, planetRadius * 0.036);
    }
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
      graphics.lineStyle(1, isJob ? 0xf6d55f : 0x5ff4a8, isJob ? 0.62 : 0.34);
      graphics.strokeEllipse(baseX, baseY + targetWidth * 0.04, targetWidth * 0.76, targetWidth * 0.2);

      sprite
        .setTexture(asset.texture)
        .setVisible(true)
        .setPosition(baseX, baseY)
        .setOrigin(0.5, asset.originY)
        .setScale(scale)
        .setAlpha(isJob ? 0.22 + progress * 0.18 : 0.28)
        .setDepth(1.34 + index * 0.01);

      drawBuildingSilhouette(
        graphics,
        baseX,
        baseY - targetWidth * 0.1,
        node.buildingId,
        targetWidth / 86,
        isJob,
        progress,
      );

      if (isJob) {
        const scaffoldTop = baseY - displayHeight * 0.64;
        const scaffoldBottom = baseY - displayHeight * 0.1;
        const scaffoldHalf = targetWidth * 0.34;
        graphics.lineStyle(1.4, 0xf6d55f, 0.7);
        graphics.lineBetween(baseX - scaffoldHalf, scaffoldBottom, baseX - scaffoldHalf * 0.55, scaffoldTop);
        graphics.lineBetween(baseX + scaffoldHalf, scaffoldBottom, baseX + scaffoldHalf * 0.55, scaffoldTop);
        graphics.lineBetween(baseX - scaffoldHalf * 0.55, scaffoldTop, baseX + scaffoldHalf * 0.55, scaffoldTop);
        graphics.fillStyle(0x0a1018, 0.84);
        graphics.fillRoundedRect(baseX - targetWidth * 0.42, baseY + targetWidth * 0.18, targetWidth * 0.84, 5, 2);
        graphics.fillStyle(0xf6d55f, 0.92);
        graphics.fillRoundedRect(baseX - targetWidth * 0.42, baseY + targetWidth * 0.18, targetWidth * 0.84 * progress, 5, 2);
        this.addSceneText(baseX, baseY + targetWidth * 0.34, `${node.remaining}s`, compactLandscape ? 9 : 10, "#f6d55f");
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

      graphics.lineStyle(1, 0xf6d55f, isJob ? 0.44 : 0.2);
      graphics.lineBetween(
        centerX + Math.cos(angle) * planetRadius * 1.08,
        centerY + Math.sin(angle) * planetRadius * 1.08,
        x,
        y,
      );

      drawBuildingSilhouette(graphics, x, y, node.buildingId, compactLandscape ? 0.78 : 1, isJob, progress);

      const label = compactLandscape ? buildingInitial(node.buildingId) : buildingShortName(node.buildingId, isJob ? node.remaining : null);
      this.addSceneText(x, y + nodeHeight * 0.58, label, compactLandscape ? 10 : 11, isJob ? "#f6d55f" : "#eefbff");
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
      graphics.lineStyle(1, 0xbfc7d1, 0.16);
      graphics.strokeCircle(x, y, 12);
    });
  }

  drawShips(time) {
    if (!this.shipLayer || !this.snapshot || !this.lastLayout) return;

    const graphics = this.shipLayer;
    const { centerX, centerY, orbitRadius } = this.lastLayout;
    const reducedMotion = Boolean(this.currentSettings.reducedMotion);
    const count = Math.min(this.snapshot.units?.workers || 0, 12);
    const useWorkerSprite = this.textures.exists("worker-ship");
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
      graphics.lineStyle(1, 0xf6d55f, 0.22);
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
        this.add.image(0, 0, "worker-ship").setDepth(3.2).setOrigin(0.5).setVisible(false),
      );
    }

    this.workerSprites.forEach((sprite, index) => {
      sprite.setVisible(index < count);
    });
  }

  ensureBuildingSprites(count) {
    while (this.buildingSprites.length < count) {
      this.buildingSprites.push(
        this.add.image(0, 0, "building-surface-base").setDepth(1.34).setOrigin(0.5).setVisible(false),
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
  gasCard: document.querySelector(".gas-card"),
  mineralValue: document.querySelector("#mineralValue"),
  mineralRate: document.querySelector("#mineralRate"),
  mineralCard: document.querySelector(".mineral-card"),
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
  navigatorCommand: document.querySelector("#navigatorCommand"),
  navigatorModeLabel: document.querySelector("#navigatorModeLabel"),
  buildingSlots: document.querySelector("#buildingSlots"),
  commandSheet: document.querySelector("#commandSheet"),
  buildOptions: document.querySelector("#buildOptions"),
  fleetActions: document.querySelector("#fleetActions"),
  workerTimer: document.querySelector("#workerTimer"),
  workerProgress: document.querySelector("#workerProgress"),
  mapGrid: document.querySelector("#mapGrid"),
  explorationList: document.querySelector("#explorationList"),
  planetRail: document.querySelector("#planetRail"),
  planetEdgeAlerts: document.querySelector("#planetEdgeAlerts"),
  idleWorkerOrbit: document.querySelector("#idleWorkerOrbit"),
  crisisHud: document.querySelector("#crisisHud"),
  gameOverOverlay: document.querySelector("#gameOverOverlay"),
  gameOverTitle: document.querySelector("#gameOverTitle"),
  gameOverReason: document.querySelector("#gameOverReason"),
  restartAfterDefeat: document.querySelector("#restartAfterDefeat"),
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
    gasCrisis: 0,
    mineralStall: 0,
    gameOver: null,
    currentPlanetId: "p0",
    selectedTab: "build",
    selectedBuildId: "mine",
    selectedBuildCategory: "economy",
    buildMenuOpen: false,
    selectedFleetAction: "trainNavigator",
    explorationMode: false,
    nextPlanetIndex: 0,
    buildJobs: [],
    trainingJobs: [],
    expeditions: [],
    assignments: {},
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
  const snapshot = {
    ...base,
    ...parsed,
    resources: { ...base.resources, ...(parsed.resources || {}) },
    units: { ...base.units, ...(parsed.units || {}) },
    planets: Array.isArray(parsed.planets) && parsed.planets.length ? parsed.planets : base.planets,
    buildJobs: Array.isArray(parsed.buildJobs) ? parsed.buildJobs : base.buildJobs,
    trainingJobs: Array.isArray(parsed.trainingJobs) ? parsed.trainingJobs : base.trainingJobs,
    expeditions: Array.isArray(parsed.expeditions) ? parsed.expeditions : base.expeditions,
    assignments: parsed.assignments && typeof parsed.assignments === "object" ? parsed.assignments : base.assignments,
    gasCrisis: Number.isFinite(parsed.gasCrisis) ? parsed.gasCrisis : base.gasCrisis,
    mineralStall: Number.isFinite(parsed.mineralStall) ? parsed.mineralStall : base.mineralStall,
    gameOver: parsed.gameOver || base.gameOver,
  };
  snapshot.assignments = normalizeAssignmentsFor(snapshot, snapshot.assignments);
  return snapshot;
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
    home: { base: 0x33d6ff, detail: 0x5ff4a8, accent: 0xf6d55f, shadow: 0x071116 },
    gas: { base: 0xffcf5a, detail: 0x39d6ff, accent: 0xff5d73, shadow: 0x111319 },
    mineral: { base: 0xbfc7d1, detail: 0xd0d35b, accent: 0x39d6ff, shadow: 0x101319 },
    ice: { base: 0xb9f4ff, detail: 0x7fd7ff, accent: 0x4cb6e8, shadow: 0x0d151c },
    urban: { base: 0xa891ff, detail: 0xf6d55f, accent: 0x5ff4a8, shadow: 0x0c1118 },
  }[visual] || { base: 0x39d6ff, detail: 0x5ff4a8, accent: 0xf6d55f, shadow: 0x0b1118 };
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

function planetTexture(visual) {
  return PLANET_TEXTURES[visual] || PLANET_TEXTURES.home;
}

function buildingVisualSpec(buildingId) {
  return {
    base: { primary: 0xf6d55f, secondary: 0x39d6ff, accent: 0x5ff4a8 },
    mine: { primary: 0xd0d35b, secondary: 0xbfc7d1, accent: 0x39d6ff },
    gasHarvester: { primary: 0x5ff4a8, secondary: 0x39d6ff, accent: 0xf6d55f },
    colony: { primary: 0xbfc7d1, secondary: 0x5ff4a8, accent: 0x39d6ff },
    navigator: { primary: 0x39d6ff, secondary: 0x5ff4a8, accent: 0xf6d55f },
    civic: { primary: 0xf6d55f, secondary: 0xbfc7d1, accent: 0x5ff4a8 },
    market: { primary: 0xf6d55f, secondary: 0x39d6ff, accent: 0x5ff4a8 },
    militaryYard: { primary: 0xff5d73, secondary: 0xbfc7d1, accent: 0x39d6ff },
  }[buildingId] || { primary: 0xf6d55f, secondary: 0x39d6ff, accent: 0x5ff4a8 };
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
  graphics.lineStyle(1, isJob ? 0xf6d55f : spec.secondary, isJob ? 0.78 : 0.42);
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

  graphics.lineStyle(1, 0xeefbff, 0.22);
  graphics.lineBetween(left + width * 0.14, top + height * 0.78, left + width * 0.86, top + height * 0.78);

  if (isJob) {
    graphics.fillStyle(0xf6d55f, 0.9);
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

  graphics.fillStyle(0xeefbff, 0.95);
  graphics.fillTriangle(nose.x, nose.y, left.x, left.y, right.x, right.y);
  graphics.lineStyle(2, 0x39d6ff, 0.7);
  graphics.strokeTriangle(nose.x, nose.y, left.x, left.y, right.x, right.y);
  graphics.fillStyle(0x0d151b, 0.86);
  graphics.fillTriangle(left.x, left.y, tail.x, tail.y, leftFlag.x, leftFlag.y);
  graphics.fillTriangle(right.x, right.y, tail.x, tail.y, rightFlag.x, rightFlag.y);
  graphics.fillStyle(0x5ff4a8, 0.95);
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

function assignmentKey(planetId, slotIndex) {
  return `${planetId}:${slotIndex}`;
}

function workerPostConfig(buildingId) {
  return WORKER_POSTS[buildingId] || null;
}

function workerPostCapacity(buildingId) {
  return workerPostConfig(buildingId)?.capacity || 0;
}

function normalizeAssignmentsFor(snapshot, rawAssignments = {}) {
  const next = {};
  (snapshot.planets || []).forEach((planet) => {
    (planet.buildings || []).forEach((buildingId, slotIndex) => {
      const capacity = workerPostCapacity(buildingId);
      if (!capacity) return;
      const key = assignmentKey(planet.id, slotIndex);
      const value = Math.floor(Number(rawAssignments[key]) || 0);
      const assigned = clamp(value, 0, capacity);
      if (assigned > 0) next[key] = assigned;
    });
  });
  return next;
}

function assignedWorkersOn(planetId, slotIndex) {
  const key = assignmentKey(planetId, slotIndex);
  return Math.max(0, Math.floor(Number(state.assignments?.[key]) || 0));
}

function assignedWorkers() {
  return Object.values(state.assignments || {}).reduce((total, value) => total + Math.max(0, Math.floor(Number(value) || 0)), 0);
}

function assignedWorkersForBuilding(buildingId) {
  return state.planets.reduce((total, planet) => {
    return total + planet.buildings.reduce((planetTotal, id, slotIndex) => {
      return planetTotal + (id === buildingId ? assignedWorkersOn(planet.id, slotIndex) : 0);
    }, 0);
  }, 0);
}

function totalWorkerShips() {
  return state.units.workers + state.units.busyWorkers + assignedWorkers();
}

function gasUpkeepRate() {
  return (
    totalWorkerShips() * WORKER_GAS_UPKEEP +
    (state.units.navigators + state.units.busyNavigators) * NAVIGATOR_GAS_UPKEEP +
    state.units.military * MILITARY_GAS_UPKEEP
  );
}

function mineralMaintenanceRate() {
  return usedPopulation() * MINERAL_MAINTENANCE_PER_POP;
}

function workerPostOutput(planet, buildingId) {
  return workerPostConfig(buildingId)?.output?.(planet) || {};
}

function workerPosts() {
  const posts = [];
  state.planets.forEach((planet) => {
    planet.buildings.forEach((buildingId, slotIndex) => {
      const config = workerPostConfig(buildingId);
      if (!config) return;
      const assigned = assignedWorkersOn(planet.id, slotIndex);
      posts.push({
        key: assignmentKey(planet.id, slotIndex),
        planet,
        buildingId,
        slotIndex,
        config,
        assigned,
        capacity: config.capacity,
        output: workerPostOutput(planet, buildingId),
      });
    });
  });
  return posts;
}

function totalPopulationMax() {
  return 6 + countBuilding("colony") * 4;
}

function usedPopulation() {
  return totalWorkerShips() + state.units.navigators + state.units.busyNavigators + state.units.military;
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

function directionForDelta(deltaQ, deltaR) {
  return DIRECTIONS.find((direction) => direction.q === deltaQ && direction.r === deltaR);
}

function frontierTargets(planet = currentPlanet()) {
  return DIRECTIONS.map((direction) => {
    const q = planet.q + direction.q;
    const r = planet.r + direction.r;
    return {
      ...direction,
      q,
      r,
      known: planetAt(q, r),
      expedition: expeditionAt(q, r),
    };
  }).filter((target) => !target.known && !target.expedition);
}

function hasFrontierTargets(planet = currentPlanet()) {
  return frontierTargets(planet).length > 0;
}

function canCommandNavigator(planet = currentPlanet()) {
  return !state.gameOver && hasBuilding("navigator") && idleNavigators() > 0 && hasFrontierTargets(planet);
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
  let gasProduced = 0;
  let mineralsProduced = state.units.workers * IDLE_WORKER_MINERAL_RATE;
  let credits = 0.012;

  state.planets.forEach((planet) => {
    planet.buildings.forEach((buildingId, slotIndex) => {
      const workers = assignedWorkersOn(planet.id, slotIndex);
      if (workers <= 0) return;
      const output = workerPostOutput(planet, buildingId);
      gasProduced += (output.gas || 0) * workers;
      mineralsProduced += (output.minerals || 0) * workers;
      credits += (output.credits || 0) * workers;
    });
  });

  const gasNeed = gasUpkeepRate();
  const mineralNeed = mineralMaintenanceRate();
  return {
    gas: gasProduced - gasNeed,
    minerals: mineralsProduced - mineralNeed,
    credits,
    gasProduced,
    mineralsProduced,
    gasNeed,
    mineralNeed,
  };
}

function targetHappiness(rates) {
  let score = 54;
  if (rates.gas >= 0) score += 12;
  else score -= 20 + Math.min(30, Math.abs(rates.gas) * 70);
  if (state.resources.gas <= 0 && rates.gas < 0) score -= 28;
  if (rates.minerals >= 0) score += 6;
  else score -= 8 + Math.min(12, Math.abs(rates.minerals) * 40);
  score += countBuilding("civic") * 14;
  score += assignedWorkersForBuilding("civic") * 10;
  score += countBuilding("colony") * 4;
  score += countBuilding("market") * 3;
  score -= Math.max(0, usedPopulation() - totalPopulationMax()) * 12;
  return clamp(score, 4, 100);
}

function workerDelaySeconds() {
  const happyFactor = 1 - state.happiness / 100;
  const gasPenalty = state.gasCrisis > 0 ? Math.min(54, state.gasCrisis * 1.2) : 0;
  const colonySupport = Math.min(0.3, assignedWorkersForBuilding("colony") * 0.12);
  return (38 + happyFactor * 82 + gasPenalty) * (1 - colonySupport);
}

function applyResourcePressure(rates) {
  if (state.resources.gas <= 0 && rates.gas < 0) {
    state.gasCrisis = Math.min(GAS_CRISIS_SECONDS, (state.gasCrisis || 0) + 1);
    if (state.gasCrisis >= GAS_CRISIS_SECONDS) {
      triggerDefeat("La colonie n'a plus de gaz.");
    }
  } else {
    state.gasCrisis = Math.max(0, (state.gasCrisis || 0) - 2);
  }

  if (state.resources.minerals <= 0 && rates.minerals < 0) {
    state.mineralStall = (state.mineralStall || 0) + 1;
  } else {
    state.mineralStall = Math.max(0, (state.mineralStall || 0) - 1);
  }
}

function triggerDefeat(reason) {
  if (state.gameOver) return;
  state.gameOver = {
    reason,
    at: new Date().toISOString(),
  };
  gameActive = false;
  showToast("Colonie perdue: gaz epuise.");
}

function tick() {
  if (!gameActive || state.gameOver) return;
  const rates = productionRates();
  state.resources.gas = Math.max(0, state.resources.gas + rates.gas);
  state.resources.minerals = Math.max(0, state.resources.minerals + rates.minerals);
  state.resources.credits = Math.max(0, state.resources.credits + rates.credits);

  applyResourcePressure(rates);
  if (state.gameOver) {
    saveGame();
    render();
    return;
  }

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
  const hasKnownGas = state.planets.some((planet) => planet.traits.includes("gas"));
  const archetypeIndex = !hasKnownGas && state.nextPlanetIndex === 0
    ? 0
    : Math.abs(q * 3 + r * 5 + state.nextPlanetIndex) % PLANET_ARCHETYPES.length;
  const archetype = PLANET_ARCHETYPES[archetypeIndex];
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
  if (state.gameOver) return;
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

function changeAssignment(key, delta) {
  if (state.gameOver) return;
  const post = workerPosts().find((item) => item.key === key);
  if (!post) return;

  if (delta > 0) {
    if (post.assigned >= post.capacity) {
      showToast("Poste deja complet.");
      return;
    }
    if (idleWorkers() <= 0) {
      showToast("Aucun ouvrier libre a affecter.");
      return;
    }
    state.units.workers -= 1;
    state.assignments[key] = post.assigned + 1;
  } else {
    if (post.assigned <= 0) {
      showToast("Aucun ouvrier a retirer.");
      return;
    }
    const next = post.assigned - 1;
    if (next > 0) state.assignments[key] = next;
    else delete state.assignments[key];
    state.units.workers += 1;
  }

  saveGame();
  render();
}

function trainNavigator() {
  if (state.gameOver) return;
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
  if (state.gameOver) return;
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
  if (state.gameOver) return;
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
  const duration = Math.max(14, 26 - assignedWorkersForBuilding("navigator") * 6);
  state.expeditions.push({
    q,
    r,
    label: direction.label,
    origin: base.name,
    remaining: duration,
    total: duration,
  });
  showToast(`Expedition envoyee vers ${direction.label}.`);
  state.explorationMode = state.units.navigators > 0 && hasFrontierTargets(base);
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

function toggleNavigatorCommand() {
  const planet = currentPlanet();
  if (!canCommandNavigator(planet)) {
    if (!hasBuilding("navigator")) {
      showToast("Construisez une ecole de navigation.");
    } else if (idleNavigators() <= 0) {
      showToast(state.units.busyNavigators > 0 ? "Navigateur deja en expedition." : "Aucun navigateur disponible.");
    } else {
      showToast("Aucun secteur inconnu autour de cette planete.");
    }
    return;
  }

  state.explorationMode = !state.explorationMode;
  if (state.explorationMode) {
    state.buildMenuOpen = false;
    showToast("Navigateur selectionne: choisissez un signal inconnu.");
  }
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
  gameActive = !state.gameOver;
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
  renderResourceState(rates);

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
  renderNavigatorCommand(planet);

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
  renderPlanetEdgeAlerts();
  renderCrisisHud(rates);
  renderGameOver();
  syncPhaserScene();
  refreshIcons();
}

function renderResourceState(rates) {
  const gasAutonomy = autonomySeconds(state.resources.gas, rates.gas);
  const mineralAutonomy = autonomySeconds(state.resources.minerals, rates.minerals);
  els.gasCard?.classList.toggle("critical", state.gasCrisis > 0 || state.resources.gas <= 0 || gasAutonomy <= GAS_WARNING_SECONDS);
  els.gasCard?.classList.toggle("warning", rates.gas < 0 && gasAutonomy > GAS_WARNING_SECONDS);
  els.mineralCard?.classList.toggle("critical", state.mineralStall > 15);
  els.mineralCard?.classList.toggle(
    "warning",
    rates.minerals < 0 || (state.resources.minerals < BUILDINGS.mine.cost.minerals && mineralAutonomy < Infinity),
  );
  els.gasRate.title = `Production ${formatRate(rates.gasProduced)} / consommation ${formatRate(-rates.gasNeed)}`;
  els.mineralRate.title = `Production ${formatRate(rates.mineralsProduced)} / entretien ${formatRate(-rates.mineralNeed)}`;
}

function renderNavigatorCommand(planet) {
  if (!els.navigatorCommand || !els.navigatorModeLabel) return;

  const canCommand = canCommandNavigator(planet);
  const hasSchool = hasBuilding("navigator");
  const hasTraining = state.trainingJobs.length > 0;
  const hasBusy = state.units.busyNavigators > 0;
  const selected = Boolean(state.explorationMode && canCommand);
  let label = "Aucun";
  let detail = "Construisez une ecole de navigation.";

  if (selected) {
    label = "Cible";
    detail = "Navigateur selectionne: choisissez un secteur inconnu.";
  } else if (canCommand) {
    label = "Libre";
    detail = "Selectionner un navigateur pour explorer depuis la vue principale.";
  } else if (hasBusy) {
    label = "En route";
    detail = "Une expedition est en cours.";
  } else if (hasTraining) {
    const soonest = state.trainingJobs.slice().sort((a, b) => a.remaining - b.remaining)[0];
    label = soonest ? `${soonest.remaining}s` : "Formation";
    detail = "Un navigateur est en formation.";
  } else if (hasSchool) {
    label = "Former";
    detail = hasFrontierTargets(planet) ? "Aucun navigateur libre." : "Aucun secteur inconnu limitrophe.";
  }

  els.navigatorModeLabel.textContent = label;
  els.navigatorCommand.title = detail;
  els.navigatorCommand.setAttribute("aria-label", detail);
  els.navigatorCommand.classList.toggle("ready", canCommand);
  els.navigatorCommand.classList.toggle("active", selected);
  els.navigatorCommand.classList.toggle("busy", hasBusy && !canCommand);
}

function renderCrisisHud(rates) {
  if (!els.crisisHud) return;
  const items = [];
  const gasAutonomy = autonomySeconds(state.resources.gas, rates.gas);
  const mineCost = BUILDINGS.mine.cost.minerals;

  if (state.gasCrisis > 0) {
    items.push(alertMarkup(
      "critical",
      "flame",
      "Crise gaz",
      `${Math.max(0, GAS_CRISIS_SECONDS - state.gasCrisis)}s avant perte`,
    ));
  } else if (rates.gas < 0) {
    items.push(alertMarkup("warning", "flame", "Gaz", `${formatRate(rates.gas)} / autonomie ${formatDuration(gasAutonomy)}`));
  }

  if (!state.planets.some((planet) => planet.traits.includes("gas"))) {
    items.push(alertMarkup("info", "radar", "Gaz exploitable", "aucune planete connue"));
  }

  if (state.resources.minerals < mineCost && !hasBuilding("mine")) {
    items.push(alertMarkup("warning", "gem", "Minerai", `mine requise: ${mineCost}`));
  } else if (rates.minerals < 0) {
    items.push(alertMarkup("info", "gem", "Minerai", formatRate(rates.minerals)));
  }

  els.crisisHud.innerHTML = items.join("");
  els.crisisHud.classList.toggle("active", items.length > 0 && !state.gameOver);
}

function alertMarkup(kind, icon, title, detail) {
  return `
    <article class="crisis-item ${kind}">
      ${iconMarkup(icon)}
      <span>
        <strong>${title}</strong>
        <small>${detail}</small>
      </span>
    </article>
  `;
}

function renderGameOver() {
  if (!els.gameOverOverlay) return;
  const active = Boolean(state.gameOver);
  els.gameOverOverlay.classList.toggle("active", active);
  if (!active) return;
  els.gameOverTitle.textContent = "Colonie perdue";
  els.gameOverReason.textContent = state.gameOver.reason || "La colonie n'a plus de gaz.";
}

function syncPhaserScene() {
  if (spaceScene) {
    spaceScene.setSnapshot(state, settings);
  }
}

function setRate(element, rate) {
  element.textContent = formatRate(rate);
  element.classList.toggle("negative", rate < 0);
  element.classList.toggle("positive", rate > 0);
}

function formatRate(rate) {
  const sign = rate >= 0 ? "+" : "";
  return `${sign}${rate.toFixed(2)}/s`;
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds)) return "stable";
  const rounded = Math.max(0, Math.ceil(seconds));
  if (rounded < 60) return `${rounded}s`;
  const minutes = Math.floor(rounded / 60);
  const rest = rounded % 60;
  return rest ? `${minutes}m${String(rest).padStart(2, "0")}` : `${minutes}m`;
}

function autonomySeconds(value, rate) {
  if (rate >= 0) return Infinity;
  return value / Math.abs(rate);
}

function formatPostOutput(output, workers = 1) {
  const parts = [];
  if (output.gas) parts.push(`${formatRate(output.gas * workers)} gaz`);
  if (output.minerals) parts.push(`${formatRate(output.minerals * workers)} minerai`);
  if (output.credits) parts.push(`${formatRate(output.credits * workers)} argent`);
  if (output.happiness) parts.push(`+${output.happiness * workers} stabilite`);
  if (output.growth) parts.push(`+${Math.round(output.growth * workers * 100)}% renforts`);
  if (output.expedition) parts.push(`-${output.expedition * workers}s exploration`);
  return parts.join(" / ") || "poste de soutien";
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
      const canBuild = !state.gameOver && !full && allowed && affordable && idleWorkers() > 0;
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

function renderAssignmentPanel() {
  const posts = workerPosts();
  const idle = idleWorkers();
  const rows = posts.map((post) => {
    const building = BUILDINGS[post.buildingId];
    const active = post.assigned > 0 ? "active" : "";
    const local = post.planet.id === state.currentPlanetId ? "local" : "";
    const output = formatPostOutput(post.output, Math.max(1, post.assigned));
    const canAdd = idle > 0 && post.assigned < post.capacity && !state.gameOver;
    const canRemove = post.assigned > 0 && !state.gameOver;
    return `
      <article class="assignment-row ${active} ${local}">
        <div class="assignment-icon">${iconMarkup(buildingIcon(post.buildingId))}</div>
        <div class="assignment-copy">
          <strong>${building.name}</strong>
          <span>${post.planet.name} / ${post.config.label} / ${output}</span>
        </div>
        <div class="assignment-stepper">
          <button type="button" data-assign-worker="${post.key}" data-assign-delta="-1" aria-label="Retirer un ouvrier" ${canRemove ? "" : "disabled"}>
            ${iconMarkup("minus")}
          </button>
          <strong>${post.assigned}/${post.capacity}</strong>
          <button type="button" data-assign-worker="${post.key}" data-assign-delta="1" aria-label="Affecter un ouvrier" ${canAdd ? "" : "disabled"}>
            ${iconMarkup("plus")}
          </button>
        </div>
      </article>
    `;
  }).join("");

  return `
    <section class="assignment-panel" aria-label="Affectations des ouvriers">
      <div class="assignment-heading">
        <strong>Affectations</strong>
        <span>${idle} libre${idle > 1 ? "s" : ""} / ${WORKER_GAS_NEED_PER_CYCLE} gaz par cycle</span>
      </div>
      <div class="assignment-list">${rows}</div>
    </section>
  `;
}

function renderFleetActions() {
  const training = state.trainingJobs
    .map((job) => `Formation navigateur: ${job.remaining}s`)
    .join("");
  const hasNavigator = hasBuilding("navigator");
  const hasYard = hasBuilding("militaryYard");
  const populationFull = usedPopulation() >= totalPopulationMax();
  const canTrain = !state.gameOver && hasNavigator && idleWorkers() > 0;
  const canRecruit = !state.gameOver && hasYard && !populationFull && canAfford({ gas: 22, credits: 55 });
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
      ${contextStat("bot", `${state.units.workers}/${assignedWorkers()}/${state.units.busyWorkers}`, "Ouvriers libres/affectes/occupes")}
      ${contextStat("send", state.units.busyNavigators ? `${state.units.navigators}/${state.units.busyNavigators}` : state.units.navigators, "Navigateurs")}
    </div>
    ${renderAssignmentPanel()}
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
  els.fleetActions.querySelectorAll("[data-assign-worker]").forEach((button) => {
    button.addEventListener("click", () => changeAssignment(button.dataset.assignWorker, Number(button.dataset.assignDelta)));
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
    const canExplore = !state.gameOver && !known && !expedition && hasBuilding("navigator") && idleNavigators() > 0;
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

function renderPlanetEdgeAlerts() {
  if (!els.planetEdgeAlerts) return;

  const groups = Object.fromEntries(EDGE_SIGNAL_EDGES.map((edge) => [edge, []]));
  empireSignalItems().forEach((item) => {
    groups[item.edge].push(item);
  });

  els.planetEdgeAlerts.innerHTML = EDGE_SIGNAL_EDGES.map((edge) => {
    const items = groups[edge];
    if (!items.length) return "";

    const visibleItems = items.slice(0, EDGE_SIGNAL_LIMIT);
    const overflow = items.length - visibleItems.length;
    const overflowMarkup = overflow > 0
      ? `<span class="edge-signal edge-signal-more" title="${overflow} autres signaux ${EDGE_SIGNAL_LABELS[edge]}">+${overflow}</span>`
      : "";

    return `
      <div class="edge-lane edge-${edge}" aria-label="Signaux ${EDGE_SIGNAL_LABELS[edge]}">
        ${visibleItems.map(edgeSignalMarkup).join("")}
        ${overflowMarkup}
      </div>
    `;
  }).join("");

  els.planetEdgeAlerts.querySelectorAll("[data-edge-planet]").forEach((button) => {
    button.addEventListener("click", () => selectPlanet(button.dataset.edgePlanet));
  });
  els.planetEdgeAlerts.querySelectorAll("[data-edge-map]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedTab = "map";
      state.buildMenuOpen = false;
      render();
      showToast(button.dataset.edgeMap);
    });
  });
  els.planetEdgeAlerts.querySelectorAll("[data-edge-explore]").forEach((button) => {
    const direction = DIRECTIONS.find((item) => item.label === button.dataset.edgeExplore);
    button.addEventListener("click", () => {
      if (direction) startExpedition(direction);
    });
  });
}

function empireSignalItems() {
  const planet = currentPlanet();
  const frontierSignals = state.explorationMode && canCommandNavigator(planet)
    ? frontierSignalItems(planet)
    : [];
  const planetSignals = state.planets
    .filter((item) => item.id !== planet.id)
    .map((item) => planetSignalItem(item, planet));
  const expeditionSignals = state.expeditions.map((item) => expeditionSignalItem(item, planet));

  return [...frontierSignals, ...planetSignals, ...expeditionSignals].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return a.distance - b.distance;
  });
}

function frontierSignalItems(planet) {
  return frontierTargets(planet).map((target) => ({
    id: `frontier-${target.q}-${target.r}`,
    type: "frontier",
    kind: "frontier",
    icon: "send",
    detail: `Explorer ${target.label}`,
    count: "?",
    visual: "",
    directionLabel: target.label,
    edge: edgeForDelta(target.q - planet.q, target.r - planet.r),
    distance: 1,
    priority: 5,
  }));
}

function planetSignalItem(planet, origin) {
  const status = planetSignalStatus(planet);
  const deltaQ = planet.q - origin.q;
  const deltaR = planet.r - origin.r;
  return {
    ...status,
    id: planet.id,
    type: "planet",
    planetId: planet.id,
    name: planet.name,
    visual: planet.visual,
    edge: edgeForDelta(deltaQ, deltaR),
    distance: hexDistance(deltaQ, deltaR),
  };
}

function planetSignalStatus(planet) {
  const job = soonestBuildJob(planet.id);
  const usedSlots = planet.buildings.length + jobsOnPlanet(planet.id);
  const freeSlots = Math.max(0, planet.slots - usedSlots);

  if (job) {
    const building = BUILDINGS[job.buildingId];
    return {
      kind: "busy",
      icon: "timer",
      detail: `${planet.name}: ${building?.name || "Construction"} ${job.remaining}s`,
      count: `${job.remaining}s`,
      priority: 4,
    };
  }

  if (freeSlots > 0 && idleWorkers() > 0) {
    return {
      kind: "ready",
      icon: "plus",
      detail: `${planet.name}: ${freeSlots} emplacement${freeSlots > 1 ? "s" : ""} libre${freeSlots > 1 ? "s" : ""}`,
      count: String(freeSlots),
      priority: 2,
    };
  }

  if (planet.buildings.length > 0) {
    return {
      kind: "controlled",
      icon: "orbit",
      detail: `${planet.name}: planete controlee`,
      count: "",
      priority: 1,
    };
  }

  return {
    kind: "known",
    icon: "scan-line",
    detail: `${planet.name}: planete decouverte`,
    count: "",
    priority: 1,
  };
}

function expeditionSignalItem(expedition, origin) {
  const deltaQ = expedition.q - origin.q;
  const deltaR = expedition.r - origin.r;
  return {
    id: `expedition-${expedition.q}-${expedition.r}`,
    type: "expedition",
    kind: "expedition",
    icon: "radar",
    detail: `Expedition ${expedition.label}: ${expedition.remaining}s`,
    count: `${expedition.remaining}s`,
    visual: "",
    edge: edgeForDelta(deltaQ, deltaR),
    distance: hexDistance(deltaQ, deltaR),
    priority: 3,
  };
}

function edgeSignalMarkup(item) {
  const target = item.type === "planet"
    ? `data-edge-planet="${item.planetId}"`
    : item.type === "frontier"
      ? `data-edge-explore="${item.directionLabel}"`
      : `data-edge-map="${item.detail}"`;
  const count = item.count ? `<small>${item.count}</small>` : "";
  const orb = item.visual
    ? `<span class="edge-orb" style="background:${chipColor(item.visual)}" aria-hidden="true"></span>`
    : "";

  return `
    <button class="edge-signal edge-signal-${item.kind}" type="button" ${target} aria-label="${item.detail}" title="${item.detail}">
      ${orb}
      ${iconMarkup(item.icon)}
      ${count}
    </button>
  `;
}

function soonestBuildJob(planetId) {
  return state.buildJobs
    .filter((job) => job.planetId === planetId)
    .sort((a, b) => a.remaining - b.remaining)[0];
}

function edgeForDelta(deltaQ, deltaR) {
  const x = deltaQ + deltaR * 0.5;
  const y = deltaR * 0.86;
  if (Math.abs(x) > Math.abs(y) * 0.92) {
    return x >= 0 ? "right" : "left";
  }
  return y >= 0 ? "bottom" : "top";
}

function hexDistance(deltaQ, deltaR) {
  return (Math.abs(deltaQ) + Math.abs(deltaR) + Math.abs(deltaQ + deltaR)) / 2;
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
    home: "#33d6ff",
    gas: "#ffcf5a",
    mineral: "#d0d35b",
    ice: "#b9f4ff",
    urban: "#a891ff",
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
els.navigatorCommand?.addEventListener("click", toggleNavigatorCommand);
els.resetGame.addEventListener("click", resetGame);
els.restartAfterDefeat?.addEventListener("click", resetGame);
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
