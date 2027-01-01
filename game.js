
const canvas = document.getElementById("gameCanvas");
const engine = new BABYLON.Engine(canvas, true, {
  preserveDrawingBuffer: false,
  stencil: true,
  antialias: true
});

let scene;
let ball;
let goalkeeper;
let kicker;
let kickingLeg;
let keeperArms = [];
let shooting = false;

let goals = 0;
let saves = 0;
let gameOver = false;

const lanes = {
  left: -2.5,
  center: 0,
  right: 2.5
};

function material(name, color, options = {}) {
  const mat = new BABYLON.StandardMaterial(name, scene);
  mat.diffuseColor = color;
  if (options.emissive) mat.emissiveColor = options.emissive;
  if (options.specular) mat.specularColor = options.specular;
  return mat;
}

function makeBox(name, parent, size, position, mat) {
  const mesh = BABYLON.MeshBuilder.CreateBox(name, {
    width: size[0],
    height: size[1],
    depth: size[2]
  }, scene);

  mesh.parent = parent || null;
  mesh.position.set(position[0], position[1], position[2]);
  mesh.material = mat;
  return mesh;
}

function makeCapsule(name, parent, height, radius, position, mat) {
  const mesh = BABYLON.MeshBuilder.CreateCapsule(name, {
    height,
    radius
  }, scene);

  mesh.parent = parent || null;
  mesh.position.set(position[0], position[1], position[2]);
  mesh.material = mat;
  return mesh;
}

function makeSphere(name, parent, diameter, position, mat) {
  const mesh = BABYLON.MeshBuilder.CreateSphere(name, {
    diameter,
    segments: 16
  }, scene);

  mesh.parent = parent || null;
  mesh.position.set(position[0], position[1], position[2]);
  mesh.material = mat;
  return mesh;
}

function createGame() {
  scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.45, 0.68, 0.85, 1);

  // ------------------------------------------------
  // CAMERA
  // ------------------------------------------------

  const camera = new BABYLON.ArcRotateCamera(
    "camera",
    -Math.PI / 2,
    1.15,
    19,
    new BABYLON.Vector3(0, 1.3, 5),
    scene
  );

  camera.detachControl();
  camera.lowerRadiusLimit = 19;
  camera.upperRadiusLimit = 19;

  // ------------------------------------------------
  // LIGHTING
  // ------------------------------------------------

  const light = new BABYLON.HemisphericLight(
    "mainLight",
    new BABYLON.Vector3(0, 1, 0),
    scene
  );
  light.intensity = 0.95;

  const sun = new BABYLON.DirectionalLight(
    "stadiumLight",
    new BABYLON.Vector3(-0.3, -1, 0.4),
    scene
  );
  sun.position.set(0, 12, -5);
  sun.intensity = 0.65;

  // ------------------------------------------------
  // MATERIALS
  // ------------------------------------------------

  const grass = material(
    "grass",
    new BABYLON.Color3(0.055, 0.29, 0.11)
  );

  const white = material(
    "white",
    new BABYLON.Color3(0.96, 0.97, 1)
  );

  const netMaterial = material(
    "netMaterial",
    new BABYLON.Color3(0.75, 0.85, 0.9)
  );

  const dark = material(
    "keeperKit",
    new BABYLON.Color3(0.025, 0.035, 0.045)
  );

  const keeperGloves = material(
    "keeperGloves",
    new BABYLON.Color3(0.9, 0.75, 0.1)
  );

  const skin = material(
    "skin",
    new BABYLON.Color3(0.52, 0.29, 0.18)
  );

  const hair = material(
    "hair",
    new BABYLON.Color3(0.055, 0.035, 0.02)
  );

  const playerKit = material(
    "playerKit",
    new BABYLON.Color3(0.035, 0.13, 0.85)
  );

  const shortsMaterial = material(
    "playerShorts",
    new BABYLON.Color3(0.025, 0.07, 0.42)
  );

  const socksMaterial = material(
    "playerSocks",
    new BABYLON.Color3(0.94, 0.95, 1)
  );

  const boots = material(
    "playerBoots",
    new BABYLON.Color3(0.018, 0.022, 0.035)
  );

  const stripeMaterial = material(
    "stripeMaterial",
    new BABYLON.Color3(0.95, 0.97, 1)
  );

  // ------------------------------------------------
  // FOOTBALL PITCH
  // ------------------------------------------------

  const pitch = BABYLON.MeshBuilder.CreateGround(
    "pitch",
    { width: 24, height: 34 },
    scene
  );
  pitch.material = grass;

  // Grass mowing stripes
  for (let z = -14; z < 14; z += 4) {
    const stripe = BABYLON.MeshBuilder.CreateGround(
      "grassStripe",
      { width: 23.8, height: 2 },
      scene
    );
    stripe.position.z = z;
    stripe.position.y = 0.012;

    stripe.material = material(
      "grassShade" + z,
      new BABYLON.Color3(0.065, 0.32, 0.13)
    );
  }

  function pitchLine(name, points) {
    const mesh = BABYLON.MeshBuilder.CreateLines(name, {
      points: points.map(p =>
        new BABYLON.Vector3(p[0], 0.045, p[1])
      )
    }, scene);

    mesh.color = BABYLON.Color3.White();
    return mesh;
  }

  pitchLine("goalLine", [[-11, 12], [11, 12]]);
  pitchLine("boxLeft", [[-6, 12], [-6, 5]]);
  pitchLine("boxRight", [[6, 12], [6, 5]]);
  pitchLine("boxFront", [[-6, 5], [6, 5]]);

  pitchLine("smallBoxLeft", [[-3.3, 12], [-3.3, 9]]);
  pitchLine("smallBoxRight", [[3.3, 12], [3.3, 9]]);
  pitchLine("smallBoxFront", [[-3.3, 9], [3.3, 9]]);

  // ------------------------------------------------
  // PROFESSIONAL GOAL FRAME AND NET
  // ------------------------------------------------

  const goalWidth = 7.3;
  const goalHeight = 2.5;
  const goalDepth = 1.8;
  const goalZ = 12;

  const postMaterial = material(
    "goalPostMaterial",
    new BABYLON.Color3(0.92, 0.95, 1),
    { specular: new BABYLON.Color3(0.8, 0.8, 0.8) }
  );

  makeBox(
    "leftPost",
    null,
    [0.17, goalHeight, 0.18],
    [-goalWidth / 2, goalHeight / 2, goalZ],
    postMaterial
  );

  makeBox(
    "rightPost",
    null,
    [0.17, goalHeight, 0.18],
    [goalWidth / 2, goalHeight / 2, goalZ],
    postMaterial
  );

  makeBox(
    "crossbar",
    null,
    [goalWidth + 0.17, 0.17, 0.18],
    [0, goalHeight, goalZ],
    postMaterial
  );

  // Back of the net
  const netBack = goalZ + goalDepth;

  // Vertical net strings
  for (let x = -goalWidth / 2; x <= goalWidth / 2 + 0.01; x += 0.4) {
    const vertical = BABYLON.MeshBuilder.CreateLines(
      "verticalNet",
      {
        points: [
          new BABYLON.Vector3(x, 0.08, goalZ),
          new BABYLON.Vector3(x, goalHeight, goalZ),
          new BABYLON.Vector3(x, goalHeight, netBack),
          new BABYLON.Vector3(x, 0.08, netBack)
        ]
      },
      scene
    );
    vertical.color = new BABYLON.Color3(0.8, 0.9, 0.95);
  }

  // Horizontal net strings
  for (let y = 0.25; y <= goalHeight; y += 0.35) {
    const horizontal = BABYLON.MeshBuilder.CreateLines(
      "horizontalNet",
      {
        points: [
          new BABYLON.Vector3(-goalWidth / 2, y, goalZ),
          new BABYLON.Vector3(goalWidth / 2, y, goalZ),
          new BABYLON.Vector3(goalWidth / 2, y, netBack),
          new BABYLON.Vector3(-goalWidth / 2, y, netBack)
        ]
      },
      scene
    );
    horizontal.color = new BABYLON.Color3(0.8, 0.9, 0.95);
  }

  // Side net supports
  for (const side of [-1, 1]) {
    BABYLON.MeshBuilder.CreateLines("goalSideNet", {
      points: [
        new BABYLON.Vector3(side * goalWidth / 2, 0, goalZ),
        new BABYLON.Vector3(side * goalWidth / 2, 0, netBack),
        new BABYLON.Vector3(side * goalWidth / 2, goalHeight, netBack)
      ]
    }, scene).color = BABYLON.Color3.White();
  }

  // ------------------------------------------------
  // STADIUM STANDS AND FANS
  // ------------------------------------------------

  const standMaterial = material(
    "standMaterial",
    new BABYLON.Color3(0.09, 0.12, 0.19)
  );

  const seatMaterial = material(
    "seatMaterial",
    new BABYLON.Color3(0.12, 0.19, 0.29)
  );

  // Raised stand behind the goal
  for (let row = 0; row < 3; row++) {
    makeBox(
      "stadiumStand",
      null,
      [19, 0.65, 1.1],
      [0, 0.5 + row * 0.65, 15 + row * 1.05],
      row % 2 === 0 ? standMaterial : seatMaterial
    );
  }

  // Side stands
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      makeBox(
        "sideStand",
        null,
        [1.2, 0.55, 12],
        [side * (9 + row * 0.7), 0.45 + row * 0.5, 7.5],
        standMaterial
      );
    }
  }

  // Spectators
  const fanColors = [
    new BABYLON.Color3(0.8, 0.12, 0.1),
    new BABYLON.Color3(0.1, 0.25, 0.85),
    new BABYLON.Color3(0.9, 0.75, 0.1),
    new BABYLON.Color3(0.1, 0.55, 0.25),
    new BABYLON.Color3(0.8, 0.8, 0.85),
    new BABYLON.Color3(0.35, 0.12, 0.55)
  ];

  let fanIndex = 0;

  for (let row = 0; row < 3; row++) {
    for (let x = -8.5; x <= 8.5; x += 0.85) {
      const fanRoot = new BABYLON.TransformNode(
        "stadiumFan" + fanIndex,
        scene
      );

      fanRoot.position.set(
        x,
        1.15 + row * 0.58,
        15.0 + row * 1.05
      );

      const fanMat = material(
        "fanShirt" + fanIndex,
        fanColors[fanIndex % fanColors.length]
      );

      makeCapsule(
        "fanBody",
        fanRoot,
        0.75,
        0.19,
        [0, 0, 0],
        fanMat
      );

      makeSphere(
        "fanHead",
        fanRoot,
        0.38,
        [0, 0.52, 0],
        skin
      );

      fanIndex++;
    }
  }

  // ------------------------------------------------
  // STADIUM FLOODLIGHTS
  // ------------------------------------------------

  const poleMaterial = material(
    "floodlightPole",
    new BABYLON.Color3(0.12, 0.15, 0.18)
  );

  const lampMaterial = material(
    "floodlightLamp",
    new BABYLON.Color3(1, 0.95, 0.75),
    { emissive: new BABYLON.Color3(0.9, 0.8, 0.5) }
  );

  for (const x of [-10, 10]) {
    makeBox(
      "floodlightPole",
      null,
      [0.18, 8, 0.18],
      [x, 4, 14],
      poleMaterial
    );

    makeBox(
      "floodlightHead",
      null,
      [1.4, 0.3, 0.45],
      [x, 8, 14],
      lampMaterial
    );
  }

  // ------------------------------------------------
  // GOALKEEPER
  // ------------------------------------------------

  goalkeeper = new BABYLON.TransformNode("goalkeeper", scene);

  makeCapsule(
    "keeperBody",
    goalkeeper,
    1.35,
    0.34,
    [0, 0.95, 0],
    dark
  );

  makeSphere(
    "keeperHead",
    goalkeeper,
    0.48,
    [0, 1.9, 0],
    skin
  );

  makeSphere(
    "keeperHair",
    goalkeeper,
    0.46,
    [0, 2.06, 0],
    hair
  );

  // Neck
  makeCapsule(
    "keeperNeck",
    goalkeeper,
    0.3,
    0.13,
    [0, 1.63, 0],
    skin
  );

  // Goalkeeper arms and gloves
  keeperArms = [];

  for (const side of [-1, 1]) {
    const armPivot = new BABYLON.TransformNode(
      "keeperArmPivot",
      scene
    );

    armPivot.parent = goalkeeper;
    armPivot.position.set(side * 0.36, 1.45, 0);

    makeCapsule(
      "keeperArm",
      armPivot,
      0.85,
      0.13,
      [side * 0.22, -0.25, 0],
      dark
    );

    makeSphere(
      "keeperGlove",
      armPivot,
      0.27,
      [side * 0.43, -0.55, 0],
      keeperGloves
    );

    keeperArms.push(armPivot);
  }

  // Goalkeeper legs
  for (const side of [-1, 1]) {
    makeCapsule(
      "keeperLeg",
      goalkeeper,
      0.8,
      0.16,
      [side * 0.19, 0.32, 0],
      dark
    );
  }

  goalkeeper.position.set(0, 0, 10.8);

  // ------------------------------------------------
  // FOOTBALL
  // ------------------------------------------------

  const ballMaterial = material(
    "footballMaterial",
    new BABYLON.Color3(0.96, 0.96, 0.96)
  );

  ball = BABYLON.MeshBuilder.CreateSphere(
    "football",
    { diameter: 0.45, segments: 24 },
    scene
  );

  ball.position.set(0, 0.23, 0);
  ball.material = ballMaterial;

  // Black football markings
  const patchMaterial = material(
    "footballPatch",
    new BABYLON.Color3(0.025, 0.025, 0.03)
  );

  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * 2 / 5;

    const patch = makeSphere(
      "footballPatch",
      ball,
      0.105,
      [
        Math.cos(angle) * 0.19,
        Math.sin(angle) * 0.19,
        0
      ],
      patchMaterial
    );
  }

  // ------------------------------------------------
  // PENALTY TAKER
  // ------------------------------------------------

  kicker = new BABYLON.TransformNode("penaltyTaker", scene);

  // Shirt
  makeCapsule(
    "playerShirt",
    kicker,
    1.35,
    0.35,
    [0, 1.25, 0],
    playerKit
  );

  // Neck
  makeCapsule(
    "playerNeck",
    kicker,
    0.25,
    0.13,
    [0, 1.91, 0],
    playerSkin
  );

  // Head
  makeSphere(
    "playerHead",
    kicker,
    0.5,
    [0, 2.16, 0],
    playerSkin
  );

  // Hair
  makeSphere(
    "playerHair",
    kicker,
    0.49,
    [0, 2.31, 0],
    hair
  );

  // Shorts
  makeBox(
    "footballShorts",
    kicker,
    [0.78, 0.43, 0.46],
    [0, 0.67, 0],
    shortsMaterial
  );

  // Shoulder stripes
  for (const side of [-1, 1]) {
    makeBox(
      "shoulderStripe",
      kicker,
      [0.07, 0.35, 0.035],
      [side * 0.25, 1.68, -0.31],
      stripeMaterial
    );

    makeBox(
      "shortsStripe",
      kicker,
      [0.045, 0.25, 0.04],
      [side * 0.37, 0.68, -0.02],
      stripeMaterial
    );
  }

  // Shirt number texture
  const numberTexture = new BABYLON.DynamicTexture(
    "playerNumberTexture",
    { width: 256, height: 256 },
    scene,
    false
  );

  numberTexture.hasAlpha = true;

  numberTexture.drawText(
    "10",
    55,
    185,
    "bold 145px Arial",
    "white",
    "transparent",
    true
  );

  // IMPORTANT: Do not flip the texture.
  // The plane faces the camera from the player's back.
  const numberMaterial = new BABYLON.StandardMaterial(
    "playerNumberMaterial",
    scene
  );

  numberMaterial.diffuseTexture = numberTexture;
  numberMaterial.useAlphaFromDiffuseTexture = true;
  numberMaterial.emissiveColor = new BABYLON.Color3(1, 1, 1);
  numberMaterial.backFaceCulling = false;
  numberMaterial.disableLighting = true;

  const shirtNumber = BABYLON.MeshBuilder.CreatePlane(
    "shirtNumber",
    { width: 0.48, height: 0.48 },
    scene
  );

  shirtNumber.parent = kicker;
  shirtNumber.position.set(0, 1.3, -0.355);
  shirtNumber.rotation.y = Math.PI;
  shirtNumber.material = numberMaterial;

  // Arms
  for (const side of [-1, 1]) {
    const armPivot = new BABYLON.TransformNode(
      "playerArmPivot",
      scene
    );

    armPivot.parent = kicker;
    armPivot.position.set(side * 0.36, 1.55, 0);

    makeCapsule(
      "playerArm",
      armPivot,
      0.85,
      0.12,
      [side * 0.1, -0.3, 0],
      playerKit
    );

    makeSphere(
      "playerHand",
      armPivot,
      0.23,
      [side * 0.17, -0.7, 0],
      playerSkin
    );
  }

  // Supporting leg
  makeCapsule(
    "supportLeg",
    kicker,
    0.85,
    0.15,
    [-0.2, 0.25, 0],
    socksMaterial
  );

  makeBox(
    "supportBoot",
    kicker,
    [0.3, 0.16, 0.43],
    [-0.2, -0.2, 0.08],
    boots
  );

  // Kicking leg pivot
  kickingLeg = new BABYLON.TransformNode(
    "kickingLeg",
    scene
  );

  kickingLeg.parent = kicker;
  kickingLeg.position.set(0.2, 0.7, 0);

  makeCapsule(
    "kickingLegMesh",
    kickingLeg,
    0.85,
    0.15,
    [0, -0.4, 0],
    socksMaterial
  );

  makeBox(
    "kickingBoot",
    kickingLeg,
    [0.3, 0.16, 0.43],
    [0, -0.85, 0.08],
    boots
  );

  kicker.position.set(0, 0, -2.5);

  return scene;
}

// ------------------------------------------------
// SCOREBOARD
// ------------------------------------------------

function updateScoreboard() {
  document.getElementById("goals").textContent = goals;
  document.getElementById("saves").textContent = saves;

  const completedShots = goals + saves;

  document.getElementById("attempt").textContent =
    gameOver ? "FINISHED" : (completedShots + 1) + " / 5";
}

// ------------------------------------------------
// PLAYER KICK ANIMATION
// ------------------------------------------------

function animatePlayerKick() {
  const kickStart = performance.now();
  const duration = 450;

  function animate() {
    const progress = Math.min(
      (performance.now() - kickStart) / duration,
      1
    );

    kickingLeg.rotation.x =
      -1.05 * Math.sin(progress * Math.PI);

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      kickingLeg.rotation.x = 0;
    }
  }

  animate();
}

// ------------------------------------------------
// SHOOTING SYSTEM
// ------------------------------------------------

function shoot(direction) {
  if (shooting || gameOver) return;
  if (!Object.prototype.hasOwnProperty.call(lanes, direction)) return;

  shooting = true;

  animatePlayerKick();

  document.getElementById("message").textContent =
    "The goalkeeper is preparing...";

  const shotX = lanes[direction];

  const keeperDirection = [
    "left",
    "center",
    "right"
  ][Math.floor(Math.random() * 3)];

  const keeperX = lanes[keeperDirection];
  const saved = direction === keeperDirection;

  const start = performance.now();
  const duration = 1150;

  const startBall = ball.position.clone();
  const startKeeper = goalkeeper.position.clone();

  const diveRotation =
    keeperDirection === "left" ? -0.8 :
    keeperDirection === "right" ? 0.8 : 0;

  const keeperEndX = keeperX * 0.85;

  document.getElementById("message").textContent =
    "SHOT! Can the goalkeeper save it?";

  function animate() {
    const progress = Math.min(
      (performance.now() - start) / duration,
      1
    );

    const eased = 1 - Math.pow(1 - progress, 3);

    ball.position.x =
      startBall.x + (shotX - startBall.x) * eased;

    ball.position.z =
      startBall.z + (11.7 - startBall.z) * eased;

    ball.position.y =
      0.23 + progress * 1.1 +
      Math.sin(progress * Math.PI) * 1.2;

    ball.rotation.x += 0.18;
    ball.rotation.z += 0.12;

    goalkeeper.position.x =
      startKeeper.x + (keeperEndX - startKeeper.x) * eased;

    goalkeeper.position.y =
      Math.sin(progress * Math.PI) * 0.35;

    goalkeeper.rotation.z =
      diveRotation * Math.sin(progress * Math.PI);

    keeperArms.forEach((arm, index) => {
      const side = index === 0 ? -1 : 1;
      arm.rotation.z =
        side * 0.45 * Math.sin(progress * Math.PI);
    });

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      finishShot(saved);
    }
  }

  requestAnimationFrame(animate);
}

// ------------------------------------------------
// FINISH SHOT
// ------------------------------------------------

function finishShot(saved) {
  shooting = false;

  if (saved) {
    saves++;

    document.getElementById("message").textContent =
      "SAVED! Incredible goalkeeping!";
  } else {
    goals++;

    document.getElementById("message").textContent =
      "GOOOAL! Brilliant finish!";
  }

  const completedShots = goals + saves;

  if (completedShots >= 5) {
    gameOver = true;
    updateScoreboard();

    document.getElementById("message").textContent =
      "FULL TIME! You scored " + goals +
      " goals and the goalkeeper made " + saves +
      " saves from 5 penalties.";

    return;
  }

  updateScoreboard();

  setTimeout(() => {
    if (gameOver) return;

    ball.position.set(0, 0.23, 0);
    ball.rotation.set(0, 0, 0);

    kickingLeg.rotation.set(0, 0, 0);

    goalkeeper.position.set(0, 0, 10.8);
    goalkeeper.rotation.set(0, 0, 0);

    keeperArms.forEach(arm => {
      arm.rotation.set(0, 0, 0);
    });

    document.getElementById("message").textContent =
      "Next penalty! Choose your direction.";
  }, 1000);
}

// ------------------------------------------------
// RESET MATCH
// ------------------------------------------------

function resetGame() {
  goals = 0;
  saves = 0;
  gameOver = false;
  shooting = false;

  ball.position.set(0, 0.23, 0);
  ball.rotation.set(0, 0, 0);

  goalkeeper.position.set(0, 0, 10.8);
  goalkeeper.rotation.set(0, 0, 0);

  keeperArms.forEach(arm => {
    arm.rotation.set(0, 0, 0);
  });

  kickingLeg.rotation.set(0, 0, 0);

  updateScoreboard();

  document.getElementById("message").textContent =
    "New match! Take your first penalty.";
}

// ------------------------------------------------
// START GAME
// ------------------------------------------------

createGame();

document.getElementById("loading").style.display = "none";

updateScoreboard();

engine.runRenderLoop(() => {
  scene.render();
});

window.addEventListener("resize", () => {
  engine.resize();
});
