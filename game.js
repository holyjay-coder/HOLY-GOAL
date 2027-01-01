
const canvas = document.getElementById("gameCanvas");
const engine = new BABYLON.Engine(canvas, true);

let scene;
let ball;
let goalkeeper;
let kicker;
let kickingLeg;
let shooting = false;

let goals = 0;
let saves = 0;
let attempt = 1;
let gameOver = false;

const lanes = {
  left: -2.5,
  center: 0,
  right: 2.5
};

function material(name, color) {
  const mat = new BABYLON.StandardMaterial(name, scene);
  mat.diffuseColor = color;
  return mat;
}

function createGame() {
  scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.45, 0.68, 0.85, 1);

  const camera = new BABYLON.ArcRotateCamera(
    "camera",
    -Math.PI / 2,
    1.15,
    19,
    new BABYLON.Vector3(0, 1.3, 5),
    scene
  );

  // Fixed professional penalty camera
  camera.detachControl();
  camera.lowerRadiusLimit = 15;
  camera.upperRadiusLimit = 22;
  camera.lowerBetaLimit = 0.9;
  camera.upperBetaLimit = 1.35;

  const light = new BABYLON.HemisphericLight(
    "light",
    new BABYLON.Vector3(0, 1, 0),
    scene
  );
  light.intensity = 1;

  const grass = material(
    "grass",
    new BABYLON.Color3(0.08, 0.34, 0.14)
  );

  const white = material(
    "white",
    new BABYLON.Color3(1, 1, 1)
  );

  const dark = material(
    "keeperKit",
    new BABYLON.Color3(0.035, 0.045, 0.04)
  );

  const skin = material(
    "skin",
    new BABYLON.Color3(0.65, 0.38, 0.23)
  );

  const pitch = BABYLON.MeshBuilder.CreateGround(
    "pitch",
    { width: 24, height: 32 },
    scene
  );
  pitch.material = grass;

  function line(name, points) {
    const mesh = BABYLON.MeshBuilder.CreateLines(name, {
      points: points.map(p =>
        new BABYLON.Vector3(p[0], 0.04, p[1])
      )
    }, scene);

    mesh.color = BABYLON.Color3.White();
  }

  line("goalLine", [[-11,12],[11,12]]);
  line("boxLeft", [[-6,12],[-6,5]]);
  line("boxRight", [[6,12],[6,5]]);
  line("boxFront", [[-6,5],[6,5]]);

  // Goal posts
  function goalPost(name, x, y, z, w, h, d) {
    const post = BABYLON.MeshBuilder.CreateBox(name, {
      width: w,
      height: h,
      depth: d
    }, scene);

    post.position.set(x,y,z);
    post.material = white;
    return post;
  }

  goalPost("leftPost",-3.66,1.25,12,0.18,2.5,0.18);
  goalPost("rightPost",3.66,1.25,12,0.18,2.5,0.18);
  goalPost("crossbar",0,2.5,12,7.5,0.18,0.18);

  // Goal net
  for (let x = -3.5; x <= 3.5; x += 0.7) {
    BABYLON.MeshBuilder.CreateLines("net", {
      points: [
        new BABYLON.Vector3(x,0.1,12.1),
        new BABYLON.Vector3(x,2.4,12.1)
      ]
    }, scene).color = BABYLON.Color3.White();
  }

  // Goalkeeper group
  goalkeeper = new BABYLON.TransformNode("goalkeeper", scene);

  const body = BABYLON.MeshBuilder.CreateCapsule(
    "keeperBody",
    { height: 1.65, radius: 0.38 },
    scene
  );
  body.parent = goalkeeper;
  body.position.y = 0.95;
  body.material = dark;

  const head = BABYLON.MeshBuilder.CreateSphere(
    "keeperHead",
    { diameter: 0.5 },
    scene
  );
  head.parent = goalkeeper;
  head.position.y = 1.95;
  head.material = skin;

  // Arms
  const armLeft = BABYLON.MeshBuilder.CreateCapsule(
    "leftArm",
    { height: 0.95, radius: 0.13 },
    scene
  );
  armLeft.parent = goalkeeper;
  armLeft.position.set(-0.48,1.1,0);
  armLeft.rotation.z = -0.5;
  armLeft.material = dark;

  const armRight = armLeft.clone("rightArm");
  armRight.parent = goalkeeper;
  armRight.position.x = 0.48;
  armRight.rotation.z = 0.5;

  goalkeeper.position.set(0,0,10.8);

  // Football
  ball = BABYLON.MeshBuilder.CreateSphere(
    "football",
    { diameter: 0.45, segments: 24 },
    scene
  );

  ball.position.set(0,0.23,0);
  ball.material = white;

  const patch = BABYLON.MeshBuilder.CreateSphere(
    "ballPatch",
    { diameter: 0.15 },
    scene
  );
  patch.parent = ball;
  patch.position.set(0.12,0.08,-0.15);
  patch.material = dark;

  
  // HOLY GOAL PENALTY TAKER
  kicker = new BABYLON.TransformNode("penaltyTaker", scene);

  const playerKit = material(
    "playerKit",
    new BABYLON.Color3(0.08, 0.18, 0.75)
  );

  const playerSkin = material(
    "playerSkin",
    new BABYLON.Color3(0.55, 0.32, 0.20)
  );

  const boots = material(
    "playerBoots",
    new BABYLON.Color3(0.03, 0.03, 0.03)
  );
  // Professional football kit materials
const shortsMaterial = material(
  "playerShorts",
  new BABYLON.Color3(0.03, 0.08, 0.45)
);

const socksMaterial = material(
  "playerSocks",
  new BABYLON.Color3(0.92, 0.94, 1)
);

  // Body
  const playerBody = BABYLON.MeshBuilder.CreateCapsule(
    "playerBody",
    { height: 1.5, radius: 0.34 },
    scene
  );
  playerBody.parent = kicker;
  playerBody.position.y = 1.15;
  playerBody.material = playerKit;
  // Football shorts
const shorts = BABYLON.MeshBuilder.CreateBox(
  "footballShorts",
  {
    width: 0.72,
    height: 0.42,
    depth: 0.42
  },
  scene
);

shorts.parent = kicker;
shorts.position.set(0, 0.65, 0);
shorts.material = shortsMaterial;

  // Head
  const playerHead = BABYLON.MeshBuilder.CreateSphere(
    "playerHead",
    { diameter: 0.48 },
    scene
  );
  playerHead.parent = kicker;
  playerHead.position.y = 2.05;
  playerHead.material = playerSkin;

  // Support leg
  const supportLeg = BABYLON.MeshBuilder.CreateCapsule(
    "supportLeg",
    { height: 0.95, radius: 0.15 },
    scene
  );
  supportLeg.parent = kicker;
  supportLeg.position.set(-0.2, 0.38, 0);
  supportLeg.material = playerKit;
  // White sock on supporting leg
const supportSock = BABYLON.MeshBuilder.CreateCapsule(
  "supportSock",
  {
    height: 0.48,
    radius: 0.155
  },
  scene
);

supportSock.parent = kicker;
supportSock.position.set(-0.2, 0.12, 0);
supportSock.material = socksMaterial;

  // Kicking leg pivot
  kickingLeg = new BABYLON.TransformNode(
    "kickingLeg",
    scene
  );
  kickingLeg.parent = kicker;
  kickingLeg.position.set(0.2, 0.75, 0);

  const legMesh = BABYLON.MeshBuilder.CreateCapsule(
    "kickingLegMesh",
    { height: 0.95, radius: 0.15 },
    scene
  );
  legMesh.parent = kickingLeg;
  legMesh.position.y = -0.43;
  legMesh.material = playerKit;
  // White sock on kicking leg
const kickingSock = BABYLON.MeshBuilder.CreateCapsule(
  "kickingSock",
  {
    height: 0.42,
    radius: 0.155
  },
  scene
);

kickingSock.parent = kickingLeg;
kickingSock.position.set(0, -0.68, 0);
kickingSock.material = socksMaterial;

  // Football boots
  const boot = BABYLON.MeshBuilder.CreateBox(
    "footballBoot",
    { width: 0.28, height: 0.16, depth: 0.42 },
    scene
  );
  boot.parent = kickingLeg;
  boot.position.set(0, -0.87, 0.08);
  boot.material = boots;

  // Arms
  const arm = BABYLON.MeshBuilder.CreateCapsule(
    "playerArm",
    { height: 0.85, radius: 0.11 },
    scene
  );
  arm.parent = kicker;
  arm.position.set(-0.43, 1.25, 0);
  arm.rotation.z = -0.35;
  arm.material = playerKit;

  const otherArm = arm.clone("otherArm");
  otherArm.parent = kicker;
  otherArm.position.x = 0.43;
  otherArm.rotation.z = 0.35;
  
// Professional shirt number on the player's back
const numberTexture = new BABYLON.DynamicTexture(
  "playerNumberTexture",
  { width: 256, height: 256 },
  scene,
  false
);

numberTexture.drawText(
  "10",
  0,
  180,
  "bold 145px Arial",
  "white",
  "transparent",
  true
);

// Correct the number's horizontal orientation
numberTexture.uScale = -1;
numberTexture.uOffset = 1;
numberTexture.vScale = 1;
numberTexture.vOffset = 0;

const numberMaterial = new BABYLON.StandardMaterial(
  "playerNumberMaterial",
  scene
);

numberMaterial.diffuseTexture = numberTexture;
numberMaterial.emissiveColor = new BABYLON.Color3(1, 1, 1);
numberMaterial.backFaceCulling = false;

const shirtNumber = BABYLON.MeshBuilder.CreatePlane(
  "shirtNumber",
  { width: 0.48, height: 0.48 },
  scene
);

shirtNumber.parent = kicker;
shirtNumber.position.set(0, 1.3, -0.355);
shirtNumber.rotation.y = Math.PI;
shirtNumber.material = numberMaterial;

// White shoulder details
const shoulderStripeMaterial = material(
  "shoulderStripeMaterial",
  new BABYLON.Color3(0.95, 0.95, 1)
);

for (const side of [-1, 1]) {
  const stripe = BABYLON.MeshBuilder.CreateBox(
    "shoulderStripe",
    { width: 0.07, height: 0.34, depth: 0.025 },
    scene
  );

  stripe.parent = kicker;
  stripe.position.set(side * 0.23, 1.65, -0.29);
  stripe.material = shoulderStripeMaterial;
}

  
// Professional side details on football shorts
for (const side of [-1, 1]) {
  const shortsStripe = BABYLON.MeshBuilder.CreateBox(
    "shortsStripe",
    { width: 0.035, height: 0.25, depth: 0.035 },
    scene
  );

  shortsStripe.parent = kicker;
  shortsStripe.position.set(side * 0.365, 0.65, -0.02);
  shortsStripe.material = shoulderStripeMaterial;
}



  // Position behind the football
  kicker.position.set(0, 0, -2.5);


  return scene;
}

function updateScoreboard() {
  document.getElementById("goals").textContent = goals;
  document.getElementById("saves").textContent = saves;
  document.getElementById("attempt").textContent =
    gameOver ? "FINISHED" : attempt + " / 5";
}

function shoot(direction) {
  if (shooting || gameOver) return;

  shooting = true;
  // Animate the penalty taker's kicking leg
const kickStart = performance.now();

function animatePlayerKick() {
  const progress = Math.min(
    (performance.now() - kickStart) / 450,
    1
  );

  kickingLeg.rotation.x =
    -0.95 * Math.sin(progress * Math.PI);

  if (progress < 1) {
    requestAnimationFrame(animatePlayerKick);
  } else {
    kickingLeg.rotation.x = 0;
  }
}

animatePlayerKick();

  document.getElementById("message").textContent =
    "The goalkeeper is preparing...";

  const shotX = lanes[direction];

  // Goalkeeper chooses a direction
  const keeperDirection = ["left","center","right"][
    Math.floor(Math.random() * 3)
  ];

  const keeperX = lanes[keeperDirection];

  const saved = direction === keeperDirection;

  const start = performance.now();
  const duration = 1150;

  const startBall = ball.position.clone();
  const startKeeper = goalkeeper.position.clone();

  const startRotation = goalkeeper.rotation.z;
  const diveRotation =
    keeperDirection === "left" ? -1.05 :
    keeperDirection === "right" ? 1.05 : 0;

  const keeperEndX = keeperX * 0.85;

  document.getElementById("message").textContent =
    "SHOT! Can the goalkeeper save it?";

  function animate() {
    const progress = Math.min(
      (performance.now() - start) / duration,
      1
    );

    const eased = 1 - Math.pow(1-progress,3);

    ball.position.x = startBall.x +
      (shotX-startBall.x)*eased;

    ball.position.z = startBall.z +
      (11.7-startBall.z)*eased;

    ball.position.y = 0.23 +
      progress * 1.1 +
      Math.sin(progress*Math.PI)*1.2;

    ball.rotation.x += 0.18;
    ball.rotation.z += 0.12;

    goalkeeper.position.x =
      startKeeper.x + (keeperEndX-startKeeper.x)*eased;

    goalkeeper.position.y =
      Math.sin(progress*Math.PI)*0.45;

    goalkeeper.rotation.z =
      startRotation + (diveRotation-startRotation)*eased;

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      finishShot(saved);
    }
  }

  requestAnimationFrame(animate);
}


function updateScoreboard() {
  const completedShots = goals + saves;

  document.getElementById("goals").textContent = goals;
  document.getElementById("saves").textContent = saves;

  document.getElementById("attempt").textContent =
    gameOver ? "FINISHED" : `${completedShots + 1} / 5`;
}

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
    ball.position.set(0, 0.23, 0);
    ball.rotation.set(0, 0, 0);
    kickingLeg.rotation.x = 0;

    goalkeeper.position.set(0, 0, 10.8);
    goalkeeper.rotation.set(0, 0, 0);

    document.getElementById("message").textContent =
      "Next penalty! Choose your direction.";
  }, 900);
}

function resetGame() {
  goals = 0;
  saves = 0;
  attempt = 1;
  gameOver = false;
  shooting = false;

  ball.position.set(0, 0.23, 0);
  ball.rotation.set(0, 0, 0);

  goalkeeper.position.set(0, 0, 10.8);
  goalkeeper.rotation.set(0, 0, 0);
  kickingLeg.rotation.x = 0;

  updateScoreboard();

  document.getElementById("message").textContent =
    "New match! Take your first penalty.";
}

createGame();

document.getElementById("loading").style.display = "none";

updateScoreboard();

engine.runRenderLoop(() => {
  scene.render();
});

window.addEventListener("resize", () => {
  engine.resize();
});
